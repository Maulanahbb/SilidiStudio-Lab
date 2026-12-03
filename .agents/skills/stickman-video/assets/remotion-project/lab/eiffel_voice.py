"""Verified Supertonic-3 CPU narration. No hidden provider fallback."""
import hashlib, json, subprocess, sys, tempfile, wave, os
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import soundfile as sf
from huggingface_hub import snapshot_download
from supertonic import TTS
path=Path(sys.argv[1]); spec=json.loads(path.read_text(encoding="utf-8"))
lock=json.loads(Path("lab/monas_voice_lock.json").read_text())["tts"]
out=Path("output/audio"); out.mkdir(parents=True,exist_ok=True)
raw_out=Path("output/audio-raw");raw_out.mkdir(parents=True,exist_ok=True)
report=Path("output/cloud-report");report.mkdir(parents=True,exist_ok=True)
model=Path(snapshot_download(repo_id=lock["repo"],revision=lock["revision"],allow_patterns=list(lock["sha256"])))
for rel,expected in lock["sha256"].items():
    h=hashlib.sha256()
    with (model/rel).open("rb") as f:
        for b in iter(lambda:f.read(1048576),b""):h.update(b)
    if h.hexdigest()!=expected:raise RuntimeError("voice model hash mismatch: "+rel)
np.random.seed(1945)
tts=TTS(model="supertonic-3",model_dir=model,auto_download=False)
style=tts.get_voice_style(voice_name="M1")
now=datetime.now(timezone.utc).isoformat();provider="local-supertonic-3"
manifest={"version":1,"activeProvider":provider,"scenesPath":str(path),"generatedAt":now,"scenes":{}}
voice_report={"provider":provider,"sdk":"1.3.1","revision":lock["revision"],"voice":"M1","language":"id","speed":1.06,"atempo":1.08,"steps":14,"alignment":"estimated; not acoustic forced alignment","audition_approved":False,"scenes":[]}
def ff(*args):subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)
for s in spec["scenes"]:
    sid=s["id"]; text=s["text"];key=hashlib.sha256((lock["revision"]+"|M1|id|1.06|1.08|14|eiffel-v1|"+text).encode()).hexdigest()[:16]
    name=f"{sid}_{key}.wav";wavpath=out/name
    with tempfile.TemporaryDirectory() as d:
        raw=Path(d)/"raw.wav";pcm=Path(d)/"pcm.wav"
        spoken=text.replace("Eiffel","Eifel").replace("crane","kren").replace("Crane","Kren")
        audio,_=tts.synthesize(text=spoken,voice_style=style,lang="id",total_steps=14,speed=1.06)
        tts.save_audio(audio,str(raw))
        dry=raw_out/(sid+"_raw.wav")
        ff("-i",raw,"-ar",44100,"-ac",1,dry)
        ff("-i",raw,"-af","atempo=1.08,highpass=f=75,afftdn=nr=7:nf=-48:tn=1,lowpass=f=10500,deesser=i=0.28:m=0.42:f=0.5,acompressor=threshold=0.09:ratio=2:attack=12:release=110:makeup=1","-ar",44100,"-ac",1,pcm)
        x,sr=sf.read(pcm,dtype="float32"); assert sr==44100 and x.ndim==1
        hop=441;n=len(x)//hop; assert n>1
        rms=np.sqrt(np.mean(x[:n*hop].reshape(n,hop)**2,axis=1))
        ix=np.flatnonzero(rms>max(.0015,rms.max()*.025));assert len(ix)
        x=x[max(0,(ix[0]-6)*hop):min(len(x),(ix[-1]+7)*hop)].copy()
        r=float(np.sqrt(np.mean(x*x)));peak=float(np.max(np.abs(x)))
        assert np.isfinite(r) and r>1e-5
        x*=min(.12/r,.80/max(peak,1e-6),2.5);f=min(300,len(x)//2)
        x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f)
        sf.write(wavpath,x,44100,subtype="PCM_16")
    with wave.open(str(wavpath),"rb") as w:duration=w.getnframes()/w.getframerate()
    entry={"sceneId":sid,"cacheKey":key,"provider":provider,"voiceId":"M1","modelId":lock["revision"],"style":"Indonesian narrator","rate":"speed 1.06; atempo 1.08","pitch":"native","durationSec":duration,"audioFileName":name}
    meta={**entry,"format":"wav","sampleRate":44100,"channels":1,"charCount":len(text),"createdAt":now}
    (out/f"{sid}_{key}.meta.json").write_text(json.dumps(meta,indent=2),encoding="utf-8");manifest["scenes"][sid]=entry
    voice_report["scenes"].append({"id":sid,"duration":duration,"file":name,"sha256":hashlib.sha256(wavpath.read_bytes()).hexdigest()})
    def stats(file):
        a,sr=sf.read(file,dtype="float32")
        a=np.asarray(a)
        q=np.abs(np.fft.rfft(a*np.hanning(len(a))))**2
        hz=np.fft.rfftfreq(len(a),1/sr)
        return {"rms":round(float(np.sqrt(np.mean(a*a))),6),"peak":round(float(np.max(np.abs(a))),6),"high_band_ratio_db":round(float(10*np.log10((q[(hz>=6000)&(hz<=12000)].sum()+1e-12)/(q.sum()+1e-12))),2)}
    voice_report["scenes"][-1]["raw_stats"]=stats(dry)
    voice_report["scenes"][-1]["clean_stats"]=stats(wavpath)
    print(sid,round(duration,3),name,voice_report["scenes"][-1]["clean_stats"],flush=True)
(out/"tts-manifest.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
voice_report["processing"]="highpass 75 Hz; conservative FFT reduction; de-esser; lowpass 11 kHz; 2:1 compression; soft fades; raw preserved; no noise layer"
(report/"voice_report.json").write_text(json.dumps(voice_report,indent=2),encoding="utf-8")
