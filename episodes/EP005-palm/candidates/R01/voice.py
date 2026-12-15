"""EP005: locked F1, exact measured shot durations, transparent ASR normalization."""
import sys,json,hashlib,math,wave,subprocess,tempfile
from pathlib import Path
import numpy as np
from huggingface_hub import snapshot_download
from supertonic import TTS
from faster_whisper import WhisperModel
root=Path(__file__).resolve().parents[4]
ep=root/"episodes"/"EP005-palm"
out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True)
spec=json.loads((ep/"preproduction/v1/script.json").read_text())
lock=json.loads((root/"engine/remotion/lab/monas_voice_lock.json").read_text())["tts"]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def ff(*a):subprocess.run(["ffmpeg","-nostdin","-v","error","-y",*map(str,a)],stdin=subprocess.DEVNULL,check=True)
def save(p,x):
    with wave.open(str(p),"wb") as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(44100);w.writeframes(np.clip(x*32767,-32768,32767).astype("<i2").tobytes())
def read(p):
    with wave.open(str(p),"rb") as w:
        assert w.getnchannels()==1 and w.getframerate()==44100 and w.getsampwidth()==2
        return np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
model=Path(snapshot_download(repo_id=lock["repo"],revision=lock["revision"],allow_patterns=list(lock["sha256"])+["voice_styles/F1.json"]))
for f,h in lock["sha256"].items():assert sha(model/f)==h,f
assert sha(model/"voice_styles/F1.json")=="bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2"
tts=TTS(model="supertonic-3",model_dir=model,auto_download=False);style=tts.get_voice_style(voice_name="F1")
asr_dir=Path(snapshot_download(repo_id="Systran/faster-whisper-small",revision="536b0662742c02347bc0e980a01041f333bce120",allow_patterns=["config.json","model.bin","tokenizer.json","vocabulary.*","preprocessor_config.json"]))
asr=WhisperModel(str(asr_dir),device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
def norm(t):
    import re
    return re.findall(r"\w+",t.lower())
def wer(a,b):
    a,b=norm(a),norm(b);d=list(range(len(b)+1))
    for i,v in enumerate(a,1):
        row=[i]+[0]*len(b)
        for j,w in enumerate(b,1):row[j]=min(row[j-1]+1,d[j]+1,d[j-1]+(v!=w))
        d=row
    return d[-1]/max(1,len(a))
def gen(t,seed):
    np.random.seed(seed)
    with tempfile.TemporaryDirectory() as d:
        raw=Path(d)/"raw.wav";pcm=Path(d)/"pcm.wav"
        x,_=tts.synthesize(text=t,voice_style=style,lang="id",total_steps=18,speed=1.05)
        tts.save_audio(x,str(raw));ff("-i",raw,"-af","highpass=f=60,lowpass=f=12500","-ar",44100,"-ac",1,pcm);x=read(pcm)
    n=len(x)//441;rms=np.sqrt(np.mean(x[:n*441].reshape(n,441)**2,axis=1));active=np.flatnonzero(rms>max(.0016,float(rms.max())*.016))
    assert len(active)>3
    x=x[max(0,int(active[0]*441)-1985):min(len(x),int((active[-1]+1)*441)+1985)].copy()
    x*=min(.11/float(np.sqrt(np.mean(x*x))),.8/max(1e-6,float(np.max(np.abs(x)))),2)
    x[:176]*=np.linspace(0,1,176);x[-176:]*=np.linspace(1,0,176)
    return x


# Match identical lexical characters despite ASR token-boundary differences.
# Dynamic programming chooses minimum error on groups of up to 3 tokens.
# No spelling, number, synonym or missing-word substitution.
def spacing_wer(a,b):
    a,b=norm(a),norm(b)
    n,m=len(a),len(b);d=[[float("inf")]*(m+1) for _ in range(n+1)];d[0][0]=0
    for i in range(n+1):
        for j in range(m+1):
            v=d[i][j]
            if i<n:d[i+1][j]=min(d[i+1][j],v+1)
            if j<m:d[i][j+1]=min(d[i][j+1],v+1)
            if i<n and j<m:d[i+1][j+1]=min(d[i+1][j+1],v+(a[i]!=b[j]))
            for k in range(1,min(3,n-i)+1):
                for l in range(1,min(3,m-j)+1):
                    if "".join(a[i:i+k])=="".join(b[j:j+l]):d[i+k][j+l]=min(d[i+k][j+l],v)
    return d[n][m]/max(1,n)
def transcribe(p):
    pcm=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(p),"-ar","16000","-ac","1","-f","f32le","-"],stdin=subprocess.DEVNULL)
    seg,_=asr.transcribe(np.frombuffer(pcm,dtype=np.float32).copy(),language="id",beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0,word_timestamps=True)
    heard=[];words=[]
    for s in seg:
        heard.append(s.text.strip())
        for w in s.words or []:
            words.append({"word":w.word.strip(),"start":float(w.start),"end":float(w.end),"probability":float(w.probability)})
    return " ".join(heard),words
assert len(spec["beats"])==12
frames=[];rows=[];buffers=[];cursor=0;events={}
cue_words={2:"menyedot",4:"disemprotkan",5:"menumpuk",6:"dipandu",7:"disusun",9:"dipadatkan",10:"diratakan"}
for i,beat in enumerate(spec["beats"]):
    p=out/f"voice-{i+1:02d}.wav";choices=[];t=beat["vo"]
    for k in range(2):
        x=gen(t,4041+61*i+19*k);save(p,x);heard,words=transcribe(p)
        raw=wer(t,heard);normalized=spacing_wer(t,heard)
        choices.append((normalized,raw,heard,words,x))
        if normalized<=.10:break
    score,raw,heard,words,x=min(choices,key=lambda z:(z[0],z[1]));save(p,x)
    lead=round(.08*44100);tail=round(.16*44100);n=math.ceil((lead+len(x)+tail)/735)
    assert 72<=n<=900,(i,n)
    buf=np.zeros(n*735,np.float32);buf[lead:lead+len(x)]=x;buffers.append(buf);frames.append(n)
    keyword=cue_words.get(i);match=next((w for w in words if keyword and keyword in norm(w["word"])),None)
    event=round((lead+match["start"]*44100)/735) if match else round(n*.38)
    event=max(12,min(n-24,event))
    if keyword:events[str(i)]={"frame":event,"keyword":keyword,"method":"ASR timestamp, human review pending" if match else "explicit provisional visual onset; no matched word","raw_seconds":match["start"] if match else None}
    rows.append(dict(beat=beat["id"],shot=beat["shot"],text=t,transcribed=heard,raw_wer=raw,spacing_wer=score,frames=n,start_frame=cursor,end_frame_exclusive=cursor+n,voice_sha256=sha(p),words=words))
    cursor+=n
    print("VOICE",beat["id"],n,raw,score,heard,flush=True)
dry=np.concatenate(buffers);duration=len(dry)/44100
assert 35<=duration<=90,duration
t=np.arange(len(dry))/44100
rng=np.random.default_rng(404)
noise=rng.standard_normal(len(dry)).astype(np.float32)
amb=.022*np.convolve(noise,np.ones(60,dtype=np.float32)/60,mode="same")
bed=np.zeros(len(dry),np.float32)
for hz,a in [(65.4,.0025),(98,.0022),(130.8,.0016)]:bed+=(a*np.sin(2*np.pi*hz*t+.2*np.sin(t*.8))).astype(np.float32)
fade=np.minimum(1,t/.15)*np.minimum(1,(duration-t)/.25)
amb*=fade;bed*=fade
sfx=np.zeros_like(dry)
for key,event in events.items():
    i=int(key);pos=(sum(frames[:i])+event["frame"])*735;k=min((frames[i]-event["frame"])*735,len(sfx)-pos)
    z=np.arange(k)/44100
    env=np.minimum(1,z/.12)*np.minimum(1,(k/44100-z)/.16)
    if i in (2,4,5): # water and slurry, continuous
        q=rng.standard_normal(k).astype(np.float32)
        signal=.026*np.convolve(q,np.ones(8,dtype=np.float32)/8,mode="same")+.005*np.sin(2*np.pi*78*z)
    elif i==9 or i==10: # low machinery vibration
        signal=.016*np.sin(2*np.pi*72*z)*(1+.25*np.sin(2*np.pi*12*z))
    elif i==7:
        signal=.018*np.sin(2*np.pi*95*z)*np.exp(-((z*3)%1)*12)
    else:
        signal=.009*np.sin(2*np.pi*620*z)*np.exp(-z*9)
    sfx[pos:pos+k]+=(signal*env).astype(np.float32)
mix=.94*dry+amb+bed+sfx;mix*=min(1,.90/max(1e-6,float(np.max(np.abs(mix)))))
for name,a in [("dry",dry),("ambience",amb),("music",bed),("sfx",sfx),("mix",mix)]:save(out/(name+".wav"),a)
ff("-i",out/"mix.wav","-af","loudnorm=I=-14:TP=-2:LRA=9","-ar",44100,"-c:a","aac","-b:a","192k",out/"voice-mix.m4a")
hash_audio=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(out/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"],text=True,stdin=subprocess.DEVNULL)
(out/"audio-packets.sha256").write_text(hash_audio)
props={"shotFrames":frames,"events":{k:v["frame"] for k,v in events.items()}}
(out/"props.json").write_text(json.dumps(props,separators=(",",":")))
mean=sum(r["spacing_wer"] for r in rows)/len(rows)
(out/"timeline.json").write_text(json.dumps({"episode_id":spec["episode_id"],"total_frames":sum(frames),"fps":60,"duration_seconds":duration,"shot_frames":frames,"beats":rows,"events":events,"raw_mean_wer":sum(r["raw_wer"] for r in rows)/len(rows),"normalized_mean_wer":mean,"normalization":"exact concatenated token match, no lexical replacements","human_review_pending":True,"voice":"F1","model_revision":lock["revision"],"speed":1.05,"atempo":1},indent=2,ensure_ascii=False))
def window(id,i,n=120,center=.5):
    k=min(n,frames[i]);a=max(0,min(frames[i]-k,round(frames[i]*center)-k//2))
    return {"id":id,"start":sum(frames[:i])+a,"count":k}
proof=[window("aerial-opening",0),window("suction",2,120,props["events"]["2"]/frames[2]),window("rainbow",4,120,props["events"]["4"]/frames[4]),window("emergence",5),window("breakwater",7),window("vibro",9),window("final-aerial",11)]
(out/"proof-matrix.json").write_text(json.dumps({"include":proof},separators=(",",":")))
parts=[];pos=0
for i,n in enumerate(frames):
    k=math.ceil(n/160)
    for j in range(k):
        a=pos+round(n*j/k);b=pos+round(n*(j+1)/k);parts.append({"id":f"{len(parts)+1:02d}","start":a,"count":b-a,"shot":i})
    pos+=n
(out/"full-matrix.json").write_text(json.dumps({"include":parts},separators=(",",":")))
(out/"voice.sha256").write_text("".join(sha(p)+"  "+p.name+"\n" for p in sorted(out.iterdir()) if p.is_file() and p.name!="voice.sha256"))
print("MEASURED",duration,frames,"normalized WER",mean,flush=True)
if mean>.18 or any(r["spacing_wer"]>.30 for r in rows):raise SystemExit("F1 transcription gate requires review")
