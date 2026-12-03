"""Reuse exact prior approved preview input; isolate complete legs/join narration (24.2 s)."""
import json, wave, shutil, sys, hashlib
from pathlib import Path
import numpy as np
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
p=json.loads((src/"props.json").read_text());ledger=json.loads((src/"timeline.json").read_text())
assert p["episodeStage"]=="madeverse_eiffel_repair" and p["fps"]==30
scenes=p["scenes"][:2];assert [s["durationInFrames"] for s in scenes]==[336,390]
assert [s["id"] for s in scenes]==["eiffel_b_04_legs","eiffel_b_05_join"]
N=726*1470
for row in ledger["scenes"][:2]:
    f=src/row["source_audio"];assert hashlib.sha256(f.read_bytes()).hexdigest()==row["sha256"]
    shutil.copy2(f,out/f.name)
def load(name):
    with wave.open(str(src/name),"rb") as w:
        assert w.getframerate()==44100 and w.getnchannels()==1 and w.getsampwidth()==2
        x=np.frombuffer(w.readframes(N),dtype="<i2").astype(np.float32)/32768
    assert len(x)==N
    return x
dry=load("dry.wav");oldmix=load("mix.wav")
# Keep all voice samples; fade only the estimated remaining backing bed at the end.
bed=oldmix-.85*dry;fade=13230
bed[-fade:]*=np.linspace(1,0,fade,dtype=np.float32)
mix=.85*dry+bed
for name,x in [("dry.wav",dry),("mix.wav",mix)]:
    with wave.open(str(out/name),"wb") as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(44100);w.writeframes((np.clip(x,-1,1)*32767).astype("<i2").tobytes())
p.update(title="EIFFEL Motion + Annotation V2 Pilot",totalFrames=726,scenes=scenes)
(out/"props.json").write_text(json.dumps(p,ensure_ascii=False,indent=2))
ledger.update(frames=726,segments=[[0,335],[336,725]],scenes=ledger["scenes"][:2],prior_input_run=47120009040,pilot="V2: unchanged original Supertonic stems, truncated at whole-scene boundary")
(out/"timeline.json").write_text(json.dumps(ledger,indent=2))
print("Verified two original stems; 726 frames; 24.2 seconds")
