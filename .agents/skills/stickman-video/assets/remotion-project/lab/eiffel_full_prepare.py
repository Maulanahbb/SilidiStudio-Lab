"""Extract immutable original Supertonic speech; build one continuous timeline and independent mix."""
import json, hashlib, wave, sys
from pathlib import Path
import numpy as np
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
p=json.loads((src/"cloud-report/video-props-original.json").read_text())
assert p["episodeStage"]=="madeverse_eiffel_duo" and p["fps"]==30
ids=["eiffel_b_04_legs","eiffel_b_05_join","eiffel_b_07_rise","eiffel_b_08_wind","eiffel_b_09_final"]
scenes=[next(s for s in p["scenes"] if s["id"]==i) for i in ids]
assert [s["durationInFrames"] for s in scenes[:3]]==[336,390,333]
# Retain all actual speech samples. Add only the short scene pads needed
# to fit the new final beat schedule, never stretch or truncate narration.
for s,n in zip(scenes,[336,390,333,318,396]):
    s["durationInFrames"]=n
    s["durationSec"]=n/30
manifest=json.loads((src/"audio/tts-manifest.json").read_text())
voice_report=json.loads((src/"cloud-report/voice_report.json").read_text())
assert manifest["activeProvider"]=="local-supertonic-3"
sr=44100;total=1773;N=total*1470;mix=np.zeros(N,dtype=np.float32);dry=np.zeros_like(mix)
cursor=0;ledger=[]
for s in scenes:
    name=manifest["scenes"][s["id"]]["audioFileName"]
    path=src/"audio"/name
    expected=next(x["sha256"] for x in voice_report["scenes"] if x["id"]==s["id"])
    assert hashlib.sha256(path.read_bytes()).hexdigest()==expected
    with wave.open(str(path),"rb") as w:
        assert (w.getnchannels(),w.getframerate(),w.getsampwidth())==(1,sr,2)
        x=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
    pos=(cursor+3)*1470
    assert pos+len(x)<=(cursor+s["durationInFrames"])*1470,"Narration would truncate"
    dry[pos:pos+len(x)]=x
    (out/name).write_bytes(path.read_bytes())
    ledger.append({"id":s["id"],"source_audio":name,"sha256":expected,"start_frame":cursor,"end_frame_exclusive":cursor+s["durationInFrames"],"samples":len(x)})
    s.pop("audioPublicPath",None);s["sfxPublicPaths"]=[];s["sfxEvents"]=[];s["autoSfxEvents"]=[]
    cursor+=s["durationInFrames"]
assert cursor==total
p.update(title="EIFFEL — Empat Kaki Sampai Puncak",episodeStage="madeverse_eiffel_repair",totalFrames=total,captionStyle="none",scenes=scenes);p.pop("bgm",None)
(out/"props.json").write_text(json.dumps(p,ensure_ascii=False,indent=2))
t=np.arange(N,dtype=np.float32)/sr
bed=np.zeros(N,np.float32)
chords=[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)]
for k in range(13):
    start=k*5.4-1.0;end=start+7.5
    lo=max(0,int(start*sr));hi=min(N,int(end*sr))
    if hi<=lo:continue
    x=t[lo:hi]-start;env=np.minimum(1,np.maximum(0,x/1.4))*np.minimum(1,np.maximum(0,(end-start-x)/1.5))
    for j,n in enumerate(chords[k%4]):
        hz=440*2**((n-69)/12)
        bed[lo:hi]+=.009*np.sin(2*np.pi*hz*x)*env
bed*=np.minimum(1,t/.8)*np.minimum(1,(N/sr-t)/1.2)
# Low-volume original metallic tonal impacts; no synthesized broadband noise.
for f in [62,124,186,248,505,535,625,780,835,890,945,1038,1083,1143,1176,1234,1292,1350,1408,1466,1495,1538,1568]:
    pos=f*1470;n=min(int(.28*sr),N-pos);x=np.arange(n)/sr
    bed[pos:pos+n]+=.019*(np.sin(2*np.pi*246*x)+.42*np.sin(2*np.pi*713*x))*np.exp(-x*22)*np.minimum(1,x/.003)
mix=.85*dry+bed
mix*=min(1,.9/max(1e-8,float(np.max(np.abs(mix)))))
def save(name,x):
    with wave.open(str(out/name),"wb") as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(x,-1,1)*32767).astype("<i2").tobytes())
save("dry.wav",dry);save("mix.wav",mix)
(out/"timeline.json").write_text(json.dumps({"original_run":47100355873,"artifact_id":15719382251,"frames":total,"fps":30,"segments":[[0,335],[336,725],[726,1058],[1059,1376],[1377,1772]],"scenes":ledger,"provider":manifest["activeProvider"],"mix":"five unchanged original voice stems, continuous original tonal music and soft clanks; no TTS regeneration; prior pronunciation flags remain","scope":"59.1-second reconstructed episode; prior 24.2-second pilot extended through summit"},indent=2))
print("Prepared",total,"frames",N,"samples",len(scenes),"original verified stems")
