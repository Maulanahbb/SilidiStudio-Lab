"""Build continuous original ambience and event-timed foley from measured Supertonic cues."""
from pathlib import Path
import sys,json,subprocess
import numpy as np
import soundfile as sf
p=Path(sys.argv[1]);pub=Path(sys.argv[2]);pub.mkdir(parents=True,exist_ok=True)
t=json.loads((p/"timeline.json").read_text());report=json.loads((p/"voice_report.json").read_text())
vo,sr=sf.read(p/"voiceover.wav",dtype="float32");n=len(vo);assert sr==48000 and n==report["frames"]*1600 and vo.ndim==1
assert len(t["shots"])==5 and abs(t["duration"]-n/sr)<1e-8
rng=np.random.default_rng(812);x=np.arange(n)/sr
noise=rng.normal(0,1,n).astype(np.float32)
smooth=np.convolve(noise,np.ones(48,dtype=np.float32)/48,mode="same")
amb=(.006*np.sin(2*np.pi*57*x+.22*np.sin(2*np.pi*.19*x))+.004*np.sin(2*np.pi*114*x)+.028*smooth+.0015*noise).astype(np.float32)
amb*=np.minimum(1,np.minimum(x/.12,(n/sr-x)/.20)).clip(0,1)
fx=np.zeros(n,np.float32);events=[]
def burst(key,fraction,dur,amp,freq,noise_ratio):
    s=next(s for s in t["shots"] if s["key"]==key);at=s["start"]+(s["end"]-s["start"])*fraction
    k=round(at*sr);m=min(n-k,round(dur*sr))
    if m<=0:return
    z=np.arange(m)/sr
    signal=np.minimum(1,z/.006)*np.exp(-z/max(.018,dur*.32))*(noise_ratio*rng.normal(0,1,m)+(1-noise_ratio)*np.sin(2*np.pi*freq*z))
    fx[k:k+m]+=amp*signal;events.append(dict(cue=key,seconds=at,frame=round(at*30),fraction=fraction))
for f in [.11,.25,.38,.50,.65,.78]:burst("rush",f,.105,.045,102,.72)
burst("reach",.53,.14,.048,650,.87)
burst("swap",.18,.22,.041,500,.92);burst("swap",.86,.11,.055,170,.68)
for f in [.18,.40,.63]:burst("swap",f,.095,.025,110,.80)
burst("proof",.38,.10,.045,210,.58);burst("reaction",.20,.28,.033,87,.28)
sf.write(p/"ambience.wav",amb,sr,subtype="PCM_16");sf.write(p/"foley.wav",fx,sr,subtype="PCM_16")
sf.write(p/"premix.wav",np.clip(vo+amb+fx,-.96,.96),sr,subtype="PCM_16")
subprocess.run(["ffmpeg","-v","error","-y","-i",str(p/"premix.wav"),"-af",f"loudnorm=I=-14:TP=-2:LRA=7,aresample=48000,apad,atrim=end_sample={n}","-ar","48000","-ac","2",str(pub/"mix.wav")],check=True)
sf.write(p/"mix.wav",sf.read(pub/"mix.wav",dtype="float32")[0],sr,subtype="PCM_16")
assert sf.info(pub/"mix.wav").frames==n
(p/"events.json").write_text(json.dumps(events,indent=2))
(p/"props.json").write_text(json.dumps(dict(timeline=t,frames=report["frames"],audioPath="independent-motion/mix.wav"),indent=2))
print("VOICE_TIMELINE_READY",report["frames"],report["duration"],[(c["key"],c["alignment"]) for c in report["cues"]])
