"""Report temporal discontinuity candidates outside authored cuts; not a creative signoff."""
import json, subprocess, sys, hashlib
from pathlib import Path
import numpy as np
video=Path(sys.argv[1]); props=json.loads(Path("src/generated/video-props.json").read_text())
W,H=90,160;sz=W*H
p=subprocess.Popen(["ffmpeg","-v","error","-i",str(video),"-map","0:v:0","-vf",f"scale={W}:{H},format=gray","-f","rawvideo","-"],stdout=subprocess.PIPE)
shot_counts=json.loads(Path("lab/monas_triptych_counts.json").read_text());counts=[shot_counts[s["id"]] for s in props["scenes"]];cuts=[];n=0
for s,k in zip(props["scenes"],counts):
    cuts.extend([n+round(s["durationInFrames"]*i/k) for i in range(k)]);n+=s["durationInFrames"]
prev=None;pp=None;diff=[];flags=[];duplicates=0;black=0;f=0
while True:
    b=p.stdout.read(sz)
    if not b:break
    if len(b)!=sz:raise RuntimeError("truncated frame")
    a=np.frombuffer(b,dtype=np.uint8).astype(np.int16)
    if a.mean()<5:black+=1
    if prev is not None:
        d=float(np.abs(a-prev).mean());diff.append(d);duplicates+=int(d==0)
        if pp is not None and all(abs(f-c)>3 for c in cuts):
            dprev=diff[-2] if len(diff)>1 else 0
            if d>18 and dprev>18 and float(np.abs(a-pp).mean())<4:flags.append({"frame":f-1,"incoming":round(dprev,2),"outgoing":round(d,2)})
    pp,prev=prev,a;f+=1
assert p.wait()==0
assert f==props["totalFrames"],(f,props["totalFrames"])
report={"frames":f,"expected":props["totalFrames"],"authored_cuts":cuts,"black_candidates":black,"duplicate_samples":duplicates,"aba_candidates":flags,"mean_difference":round(float(np.mean(diff)),3),"sha256":hashlib.sha256(video.read_bytes()).hexdigest(),"note":"Sampled luma flags only; actual human visual and audio review pending"}
Path("output/cloud-report/temporal.json").write_text(json.dumps(report,indent=2));print(json.dumps(report))
