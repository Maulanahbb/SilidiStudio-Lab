"""Actual image-content QA, independent from render exit codes.
Uses distro numpy + ffmpeg. Checks both A and B and four-view diversity.
Thresholds are screening, not proof of artistic quality.
"""
import json,sys,subprocess,hashlib
from pathlib import Path
import numpy as np
p=Path(sys.argv[1]);names=["G1_01_face","G1_02_profile","G1_03_reverse","G1_04_twoshot"]
def stats(a):
    v=(.2126*a[:,:,0]+.7152*a[:,:,1]+.0722*a[:,:,2])
    colors=(a[::3,::3]//16).reshape(-1,3)
    count=len(np.unique(colors,axis=0));std=float(v.std());range_=float(np.percentile(v,99)-np.percentile(v,1))
    return dict(luma_std=std,luma_p99_p1=range_,color_bins=count,pass_content=bool(std>=7 and count>=24 and range_>=22))
assert not stats(np.zeros((128,72,3),dtype=np.uint8)+181)["pass_content"]
assert not stats(np.zeros((128,72,3),dtype=np.uint8))["pass_content"]
rng=np.random.default_rng(42)
assert stats(rng.integers(0,256,(128,72,3),dtype=np.uint8))["pass_content"]
results=[];bad=[];frames={}
for mode in ("native","web"):
    for name in names:
        f=p/mode/(name+".png")
        raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(f),"-vf","scale=180:320","-f","rawvideo","-pix_fmt","rgb24","-frames:v","1","-"])
        a=np.frombuffer(raw,np.uint8).reshape(320,180,3)
        v=stats(a);v.update(renderer=mode,shot=name,sha256=hashlib.sha256(f.read_bytes()).hexdigest());results.append(v)
        if not v["pass_content"]:bad.append(mode+"/"+name+" blank or low detail")
        frames[(mode,name)]=a.astype(np.float32)
diversity=[]
for mode in ("native","web"):
    for a,b in zip(names,names[1:]):
        mae=float(np.abs(frames[(mode,a)]-frames[(mode,b)]).mean())
        diversity.append(dict(renderer=mode,a=a,b=b,mean_abs_rgb=mae))
        if mae<3:bad.append(mode+" camera diversity "+a+" / "+b)
report=dict(status="technical_pass" if not bad else "failed",images=results,camera_diversity=diversity,errors=bad,artistic_approval=False)
(p/"image-content-qa.json").write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
if bad:raise SystemExit("Image content QA failed")
