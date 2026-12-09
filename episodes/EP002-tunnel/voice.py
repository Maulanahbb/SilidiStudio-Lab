"""EP002: keep the approved F1 Indonesian voice, measure every beat."""
import sys,json,hashlib,math,wave,subprocess,tempfile
from pathlib import Path
import numpy as np
from huggingface_hub import snapshot_download
from supertonic import TTS
from faster_whisper import WhisperModel
root=Path(__file__).resolve().parents[2]
ep=root/"episodes"/"EP002-tunnel"
out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True)
spec=json.loads((ep/"script.json").read_text())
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
frames=[];ledger=[];buffers=[];cursor=0
for i,scene in enumerate(spec["scenes"]):
    t=scene["voice"];voice=out/f"voice-{i+1:02d}.wav";choices=[]
    for k in range(2):
        x=gen(t,2026+53*i+17*k);save(voice,x)
        pcm=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(voice),"-ar","16000","-ac","1","-f","f32le","-"],stdin=subprocess.DEVNULL)
        seg,_=asr.transcribe(np.frombuffer(pcm,dtype=np.float32).copy(),language="id",beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0)
        heard=" ".join(q.text.strip() for q in seg);score=wer(t,heard)
        choices.append((score,heard,x))
        if score<=.10:break
    score,heard,x=min(choices,key=lambda z:z[0]);save(voice,x)
    lead=round(.08*44100);tail=round(.15*44100);n=math.ceil((lead+len(x)+tail)/735)
    assert 180<=n<=1200,(i,n)
    buf=np.zeros(n*735,np.float32);buf[lead:lead+len(x)]=x;buffers.append(buf);frames.append(n)
    ledger.append({"scene":i+1,"text":t,"transcribed":heard,"wer":score,"speech_samples":len(x),"frames":n,"start_frame":cursor,"end_frame_exclusive":cursor+n,"voice_sha256":sha(voice)})
    cursor+=n
    print("VOICE",i+1,"frames",n,"wer",score,heard,flush=True)
dry=np.concatenate(buffers);duration=len(dry)/44100
assert 35<=duration<=85,duration
# Original synthesized subtle tonal underscore, not a third-party song or artificial broadband noise.
ts=np.arange(len(dry),dtype=np.float64)/44100;music=np.zeros(len(dry),np.float32)
for k in range(math.ceil(duration/6)+1):
    lo=int(k*6*44100);hi=min(len(dry),lo+int(7*44100));t=ts[lo:hi]-k*6
    if hi<=lo:continue
    env=np.minimum(1,t/.8)*np.minimum(1,(7-t)/1.1)
    for hz in [98,146.83,196]:music[lo:hi]+=(.004*np.sin(2*np.pi*hz*t)*env).astype(np.float32)
music*=np.minimum(1,ts/.4)*np.minimum(1,(duration-ts)/.7)
sfx=np.zeros_like(dry)
for j in [4,5,6,7]:
    start=max(0,(sum(frames[:j])-22)*735);n=min(13230,len(sfx)-start);t=np.arange(n)/44100
    sfx[start:start+n]+=(.014*np.sin(2*np.pi*(150+j*25)*t)*np.exp(-t*17)*np.minimum(1,t/.008)).astype(np.float32)
mix=.94*dry+music+sfx;mix*=min(1,.90/max(1e-6,float(np.max(np.abs(mix)))))
for name,arr in [("dry",dry),("music",music),("sfx",sfx),("mix",mix)]:save(out/(name+".wav"),arr)
ff("-i",out/"mix.wav","-af","loudnorm=I=-14:TP=-2:LRA=9","-ar",44100,"-c:a","aac","-b:a","192k",out/"voice-mix.m4a")
audio_hash=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(out/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"],stdin=subprocess.DEVNULL,text=True)
(out/"audio-packets.sha256").write_text(audio_hash)
(out/"props.json").write_text(json.dumps({"sceneFrames":frames}))
(out/"timeline.json").write_text(json.dumps({"episode_id":spec["episode_id"],"fps":60,"total_frames":sum(frames),"duration_seconds":duration,"scene_frames":frames,"scenes":ledger,"voice":"F1","model_revision":lock["revision"],"speed":1.05,"atempo":1.0,"human_review_pending":True,"mean_wer":sum(x["wer"] for x in ledger)/len(ledger)},indent=2,ensure_ascii=False))
matrix={"include":[{"part":f"{j+1:02d}","frames":f"{sum(frames[:j])}-{sum(frames[:j+1])-1}","count":n} for j,n in enumerate(frames)]}
(out/"matrix.json").write_text(json.dumps(matrix,separators=(",",":")))
(out/"input.sha256").write_text("".join(sha(p)+"  "+p.name+"\n" for p in sorted(out.iterdir()) if p.is_file() and p.name!="input.sha256"))
print("MEASURED",duration,frames,flush=True)
