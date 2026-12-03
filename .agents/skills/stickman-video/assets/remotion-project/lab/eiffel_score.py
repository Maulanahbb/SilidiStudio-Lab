"""Original continuous score, no noise or external audio."""
import math, json, hashlib, wave, os
from pathlib import Path
import numpy as np
manifest=json.loads(Path("output/audio/tts-manifest.json").read_text())
seconds=math.ceil(sum(x["durationSec"] for x in manifest["scenes"].values())+len(manifest["scenes"])*.6+3)
sr=44100;n=int(sr*seconds);t=np.arange(n,dtype=np.float32)/sr
mix=np.zeros(n,dtype=np.float32)
# No white noise, pink noise or synthetic hiss. Soft tonal air only.
variant=os.getenv("VARIANT","a")
harmonies={"a":[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)],
"b":[(45,52,57,64),(48,55,60,62),(43,50,55,62),(41,48,53,60)],
"c":[(50,57,62,69),(46,53,58,65),(48,55,60,67),(43,50,58,62)]}
chords=harmonies[variant]
mix+=.008*np.sin(2*math.pi*92*t)*(.7+.3*np.sin(t*.53))
span={"a":5.6,"b":4.8,"c":6.4}[variant]
for k in range(math.ceil(seconds/span)+1):
    start=k*span-1.0;end=start+span+2.0
    lo=max(0,int(start*sr));hi=min(n,int(end*sr))
    if hi<=lo:continue
    s=t[lo:hi]-start
    env=np.minimum(1,np.maximum(0,s/1.4))*np.minimum(1,np.maximum(0,(end-start-s)/1.65))
    for j,midi in enumerate(chords[k%4]):
        hz=440*2**((midi-69)/12)
        phase=2*math.pi*hz*s
        mix[lo:hi]+=(np.sin(phase)+.25*np.sin(phase*2.0007)+.10*np.sin(phase*3))*env*(.052 if j else .08)
for k in range(int(seconds/.75)):
    at=int(k*.75*sr);l=min(int(.25*sr),n-at)
    if l<=0:continue
    z=np.arange(l)/sr
    mix[at:at+l]+=.055*np.sin(2*math.pi*57*z)*np.exp(-z*15)
fade=np.minimum(1,t/.8)*np.minimum(1,np.maximum(0,(seconds-t)/1.7))
mix*=fade
mix*=min(.52/(np.max(np.abs(mix))+1e-8),1.35)
dest=Path("public/sfx/eiffel_score.wav");dest.parent.mkdir(parents=True,exist_ok=True)
with wave.open(str(dest),"wb") as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(mix,-1,1)*32767).astype("<i2").tobytes())
print("bed duration",seconds,"sha256",hashlib.sha256(dest.read_bytes()).hexdigest(),flush=True)
