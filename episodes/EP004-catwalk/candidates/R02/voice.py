"""EP004: locked F1, exact measured shot durations, transparent ASR normalization."""
import sys,json,hashlib,math,wave,subprocess,tempfile
from pathlib import Path
import numpy as np
from huggingface_hub import snapshot_download
from supertonic import TTS
from faster_whisper import WhisperModel
root=Path(__file__).resolve().parents[4]
ep=root/"episodes"/"EP004-catwalk"
out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True)
spec=json.loads((ep/"preproduction/v2/script.json").read_text())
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
import shutil
frozen=Path(sys.argv[2]).resolve()
frozen_t=json.loads((frozen/"timeline.json").read_text())
frozen_p=json.loads((frozen/"props.json").read_text())
assert sha(frozen/"timeline.json")=="7924a47de34a50b5df8d4d717840d9b1f1f4d8fe5d563958a212a652e3dbb6b1"
assert sha(frozen/"props.json")=="d7df2796cedb35560ec5952004d25b79965e0f378be2eb041efae4d4eeb76790"
assert sha(frozen/"dry.wav")=="8fe6e6c85778b71f017db17511ccfd06e0354e6f9cea10805b17bcfa98dbaac1"
for line in (frozen/"voice.sha256").read_text().splitlines():
    h,name=line.split("  ",1);assert Path(name).name==name and sha(frozen/name)==h
frozen_pcm=read(frozen/"dry.wav")
assert len(frozen_pcm)==3430*735 and len(frozen_t["beats"])==12
assert spec["beats"][0]["vo"]==spec["selected_hook"] and spec["beats"][1]["vo"].startswith("Ternyata gini...")

frames=[];rows=[];buffers=[];cursor=0;events={}
cue_words={4:"membentuk",5:"ditarik",7:"dirapatkan",9:"menggantungkan"}
for i,beat in enumerate(spec["beats"]):
    p=out/f"voice-{i+1:02d}.wav";choices=[];t=beat["vo"]
    if i>=2:
        old=frozen_t["beats"][i];assert old["text"]==t and old["beat"]==beat["id"]
        original=frozen/p.name;assert sha(original)==old["voice_sha256"]
        shutil.copyfile(original,p);assert sha(p)==old["voice_sha256"]
        a,b=old["start_frame"],old["end_frame_exclusive"];n=b-a
        assert n==old["frames"]==frozen_p["shotFrames"][i]
        buffers.append(frozen_pcm[a*735:b*735].copy());frames.append(n)
        if str(i) in frozen_t["events"]:events[str(i)]=frozen_t["events"][str(i)]
        rows.append({**old,"start_frame":cursor,"end_frame_exclusive":cursor+n,"voice_reused":True})
        cursor+=n
        print("REUSED",beat["id"],n,sha(p),flush=True);continue
    for k in range(2):
        x=gen(t,4041+61*i+19*k);save(p,x);heard,words=transcribe(p)
        raw=wer(t,heard);normalized=spacing_wer(t,heard)
        choices.append((normalized,raw,heard,words,x))
        if normalized<=.10:break
    score,raw,heard,words,x=min(choices,key=lambda z:(z[0],z[1]));save(p,x)
    if i==1:assert "".join(norm(heard)).startswith("ternyatagini"),("Signature ASR review required",heard)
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
amb=.009*np.convolve(noise,np.ones(35,dtype=np.float32)/35,mode="same")
bed=np.zeros(len(dry),np.float32)
for hz,a in [(65.4,.0025),(98,.0022),(130.8,.0016)]:bed+=(a*np.sin(2*np.pi*hz*t+.2*np.sin(t*.8))).astype(np.float32)
fade=np.minimum(1,t/.15)*np.minimum(1,(duration-t)/.25)
amb*=fade;bed*=fade
sfx=np.zeros_like(dry)
for key,event in events.items():
    i=int(key);pos=(sum(frames[:i])+event["frame"])*735;k=min(11025,len(sfx)-pos)
    z=np.arange(k)/44100
    sfx[pos:pos+k]+=(.025*np.sin(2*np.pi*(125 if i==4 else 82)*z)*np.minimum(1,z/.008)*np.exp(-z*19)).astype(np.float32)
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
proof=[window("aerial-catwalk",0),window("panel",4,120,props["events"]["4"]/frames[4]),window("haul",5,120,props["events"]["5"]/frames[5]),window("strand-macro",6),window("bundle-macro",7),window("deck-lift",9,120,props["events"]["9"]/frames[9]),window("future-reveal",11)]
(out/"proof-matrix.json").write_text(json.dumps({"include":proof},separators=(",",":")))
parts=[];pos=0
for i,n in enumerate(frames):
    k=math.ceil(n/160)
    for j in range(k):
        a=pos+round(n*j/k);b=pos+round(n*(j+1)/k);parts.append({"id":f"{len(parts)+1:02d}","start":a,"count":b-a,"shot":i})
    pos+=n
(out/"full-matrix.json").write_text(json.dumps({"include":parts},separators=(",",":")))
# Restore exact original downstream PCM bytes after quantization.
with wave.open(str(frozen/"dry.wav"),"rb") as w:
    w.setpos(sum(frozen_p["shotFrames"][:2])*735);frozen_tail=w.readframes(w.getnframes()-w.tell())
with wave.open(str(out/"dry.wav"),"rb") as w:
    params=w.getparams();prefix=w.readframes(sum(frames[:2])*735)
with wave.open(str(out/"dry.wav"),"wb") as w:
    w.setparams(params);w.writeframes(prefix+frozen_tail)
with wave.open(str(out/"dry.wav"),"rb") as w:
    assert w.getnframes()==sum(frames)*735
    w.setpos(sum(frames[:2])*735);assert w.readframes(w.getnframes()-w.tell())==frozen_tail
# The full two opening beats demonstrate order and actual spoken phrase.
proof=[{"id":"hook","start":0,"count":frames[0]},{"id":"signature","start":frames[0],"count":frames[1]}]
for name,i in [("panel-seat",4),("haul",5),("deck-arrival",9)]:
    ev=props["events"][str(i)];end=min(frames[i]-1,math.ceil(max(0,ev-12)+max(24,(frames[i]-ev)*.82)))
    proof.append(window(name,i,120,end/frames[i] if i!=5 else (ev+end)/2/frames[i]))
(out/"proof-matrix.json").write_text(json.dumps({"include":proof},separators=(",",":")))
(out/"voice.sha256").write_text("".join(sha(p)+"  "+p.name+"\n" for p in sorted(out.iterdir()) if p.is_file() and p.name!="voice.sha256"))
print("MEASURED",duration,frames,"normalized WER",mean,flush=True)
if mean>.18 or any(r["spacing_wer"]>.30 for r in rows):raise SystemExit("F1 transcription gate requires review")
