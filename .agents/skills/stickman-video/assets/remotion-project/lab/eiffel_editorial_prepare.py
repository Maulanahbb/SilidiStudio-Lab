"""Fresh pinned Supertonic stems, exact fixed editorial slots; never truncate speech."""
import json,hashlib,wave,subprocess,sys,shutil,math
from pathlib import Path
import numpy as np
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
spec=json.loads(Path("public/scenes_eiffel_editorial.json").read_text())
props=json.loads((src/"props.json").read_text())
manifest=json.loads(Path("output/audio/tts-manifest.json").read_text())
vr=json.loads(Path("output/cloud-report/voice_report.json").read_text())
bounds=[0,336,726,1148,1498,1773]
assert manifest["activeProvider"]=="local-supertonic-3"
assert len(props["scenes"])==len(spec["scenes"])==5
sr=44100;N=bounds[-1]*1470
dry=np.zeros(N,np.float32);ledger=[];new_scenes=[]
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for i,(scene,template) in enumerate(zip(spec["scenes"],props["scenes"])):
    sid=scene["id"];name=manifest["scenes"][sid]["audioFileName"];source=Path("output/audio")/name
    expected=next(x["sha256"] for x in vr["scenes"] if x["id"]==sid)
    assert digest(source)==expected
    target=out/name
    start,end=bounds[i:i+2];budget=(end-start-8)*1470
    with wave.open(str(source),"rb") as w:
        assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(sr,1,2)
        original_samples=w.getnframes()
    factor=1
    if original_samples>budget:
        factor=original_samples/budget*1.015
        if factor>1.17:raise RuntimeError(f"{sid}: speech too long; shorten script instead of clipping or accelerating beyond limit ({factor:.3f})")
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(source),"-af",f"atempo={factor:.6f}","-ar","44100","-ac","1",str(target)],check=True)
    else:shutil.copy2(source,target)
    with wave.open(str(target),"rb") as w:
        x=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
    pos=(start+3)*1470
    if pos+len(x)>(end-3)*1470:raise RuntimeError("Speech does not fit; no truncation allowed: "+sid)
    dry[pos:pos+len(x)]=x
    words=scene["text"].split();weights=np.array([max(2,len(w.rstrip(".,?!"))) for w in words],dtype=float)
    cursor=0.;duration=len(x)/sr;word_timings=[]
    for w,k in zip(words,weights):
        a=cursor;cursor+=duration*k/weights.sum()
        word_timings.append({"word":w,"startSec":round(a,4),"endSec":round(cursor,4),"startMs":round(a*1000),"endMs":round(cursor*1000)})
    s=dict(template);s.update(id=sid,text=scene["text"],cleanText=scene["text"],durationInFrames=end-start,durationSec=(end-start)/30,words=word_timings,visualCues=[],sfxEvents=[],autoSfxEvents=[],sfxPublicPaths=[],cinematicScene="madeverse_eiffel_repair",transitionIn="none",transitionOut="none")
    s.pop("audioPublicPath",None);new_scenes.append(s)
    ledger.append({"id":sid,"text":scene["text"],"start_frame":start,"end_frame_exclusive":end,"speech_samples":len(x),"raw_voice_sha256":expected,"source_audio":name,"sha256":digest(target),"additional_atempo":factor,"speech_seconds":duration,"tail_seconds":(end-start-3)/30-duration})
    print(sid,"speech",round(duration,3),"slot",(end-start)/30,"extra tempo",round(factor,4),flush=True)
props.update(title=spec["meta"]["title"],totalFrames=bounds[-1],scenes=new_scenes,captionStyle="none",episodeStage="madeverse_eiffel_repair")
props.pop("bgm",None)
(out/"props.json").write_text(json.dumps(props,ensure_ascii=False,indent=2))
t=np.arange(N,dtype=np.float32)/sr;bed=np.zeros(N,np.float32)
chords=[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)]
for k in range(13):
    start=k*5.4-1;end=start+7.5;lo=max(0,int(start*sr));hi=min(N,int(end*sr))
    if hi<=lo:continue
    a=t[lo:hi]-start;env=np.minimum(1,np.maximum(0,a/1.3))*np.minimum(1,np.maximum(0,(end-start-a)/1.5))
    for j,n in enumerate(chords[k%4]):bed[lo:hi]+=.009*np.sin(2*np.pi*(440*2**((n-69)/12))*a)*env
bed*=np.minimum(1,t/.7)*np.minimum(1,(N/sr-t)/1.0)
# Impacts at authored completion frames, not arbitrary camera cuts.
for f in [56,108,174,226,304,478,568,631,705,710,788,842,902,949,996,1052,1102,1138,1255,1373,1489,1570,1604,1623]:
    pos=f*1470;n=min(int(.28*sr),N-pos);a=np.arange(n)/sr
    bed[pos:pos+n]+=.019*(np.sin(2*np.pi*246*a)+.42*np.sin(2*np.pi*713*a))*np.exp(-a*22)*np.minimum(1,a/.003)
mix=.85*dry+bed;mix*=min(1,.9/max(1e-8,float(np.max(np.abs(mix)))))
def save(name,x):
    with wave.open(str(out/name),"wb") as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(x,-1,1)*32767).astype("<i2").tobytes())
save("dry.wav",dry);save("mix.wav",mix)
shutil.copy2("output/cloud-report/voice_report.json",out/"voice_report.json")
if Path("output/cloud-report/pronunciation_asr.json").exists():shutil.copy2("output/cloud-report/pronunciation_asr.json",out/"pronunciation_asr.json")
(out/"timeline.json").write_text(json.dumps({"frames":bounds[-1],"fps":30,"scene_bounds":bounds,"segments":[[0,335],[336,725],[726,1147],[1148,1497],[1498,1772]],"scenes":ledger,"provider":manifest["activeProvider"],"alignment":"estimated proportional; no acoustic alignment claim","mix":"new full editorial VO, original continuous tonal score and assembly impacts; bounded tempo only if needed, no clipped words","audition_approved":False},ensure_ascii=False,indent=2))
