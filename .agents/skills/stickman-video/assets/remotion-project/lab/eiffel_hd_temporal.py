"""Local tile and edge temporal screening; flags are candidates, not a quality guarantee."""
import json,subprocess,sys,hashlib
from pathlib import Path
import numpy as np
video=Path(sys.argv[1]);W,H=270,480
cuts=[x*2 for x in [0,118,240,336,505,640,726,850,1004,1148,1266,1382,1498,1632,1773]]
exclude={c+i for c in cuts for i in range(-4,5)}
p=subprocess.Popen(["ffmpeg","-v","error","-i",str(video),"-map","0:v:0","-vf",f"scale={W}:{H},format=gray","-f","rawvideo","-"],stdout=subprocess.PIPE)
def tile(a):return a.reshape(16,30,9,30).mean(axis=(1,3))
prev=None;old=None;dp=None;flags=[];edge_flags=[];f=0;black=0
while True:
 b=p.stdout.read(W*H)
 if not b:break
 assert len(b)==W*H
 x=np.frombuffer(b,np.uint8).reshape(H,W).astype(np.int16)
 black+=int(x.mean()<5)
 if prev is not None:
    d1=tile(np.abs(x-prev))
    if old is not None and f-1 not in exclude:
        d2=tile(np.abs(x-old));m=np.minimum(dp,d1);candidate=(m>=6)&(d2<=np.maximum(1.2,m*.42))
        if candidate.any():flags.append({"frame":f-1,"tiles":int(candidate.sum()),"max_local_delta":float(m[candidate].max())})
        # More sensitive to fine lattice/shadow aliasing: local high frequency reversals.
        e=lambda a: np.pad(np.abs(np.diff(a,axis=1)),((0,0),(0,1)))
        eo,ep,ex=e(old),e(prev),e(x)
        d=tile(np.abs(ep-eo));q=tile(np.abs(ex-ep));r=tile(np.abs(ex-eo));m2=np.minimum(d,q)
        c=(m2>=5)&(r<=np.maximum(1,m2*.42))
        if c.any():edge_flags.append({"frame":f-1,"tiles":int(c.sum()),"max":float(m2[c].max())})
    dp=d1
 old,prev=prev,x;f+=1
assert p.wait()==0 and f==3546
r={"frames":f,"black":black,"local_luma_candidates":flags,"local_edge_candidates":edge_flags,"cuts":cuts,"sha256":hashlib.sha256(video.read_bytes()).hexdigest(),"note":"Screening only; moving detail can flag, fine persistent shimmer may escape. Human review required."}
Path("output/temporal-repair.json").write_text(json.dumps(r,indent=2));print(json.dumps({k:(len(v) if k.endswith("candidates") else v) for k,v in r.items()}))
