import sys,subprocess,json,hashlib
from pathlib import Path
import numpy as np
video=Path(sys.argv[1]);timeline=json.loads(Path(sys.argv[2]).read_text())
W,H=270,480;cuts={c+j for c in timeline["cuts"] for j in range(-4,5)}
p=subprocess.Popen(["ffmpeg","-v","error","-i",str(video),"-map","0:v:0","-vf",f"scale={W}:{H},format=gray","-f","rawvideo","-"],stdout=subprocess.PIPE)
prev=old=dp=None;flags=[];edges=[];black=0;f=0
def tile(a):return a.reshape(16,30,9,30).mean(axis=(1,3))
while True:
    b=p.stdout.read(W*H)
    if not b:break
    assert len(b)==W*H
    x=np.frombuffer(b,np.uint8).reshape(H,W).astype(np.int16);black+=int(x.mean()<5)
    if prev is not None:
        d=tile(np.abs(x-prev))
        if old is not None and f-1 not in cuts:
            m=np.minimum(dp,d);c=(m>=6)&(tile(np.abs(x-old))<=np.maximum(1.2,m*.42))
            if c.any():flags.append({"frame":f-1,"tiles":int(c.sum()),"max":float(m[c].max())})
            e=lambda a:np.pad(np.abs(np.diff(a,axis=1)),((0,0),(0,1)))
            a,b,c=e(old),e(prev),e(x);m=np.minimum(tile(np.abs(a-b)),tile(np.abs(b-c)));q=(m>=5)&(tile(np.abs(a-c))<=np.maximum(1,m*.42))
            if q.any():edges.append({"frame":f-1,"tiles":int(q.sum()),"max":float(m[q].max())})
        dp=d
    old,prev=prev,x;f+=1
assert p.wait()==0 and f==timeline["total_frames"] and black==0
out={"frames":f,"black_frames":black,"local_luma_candidates":flags,"local_edge_candidates":edges,"sha256":hashlib.sha256(video.read_bytes()).hexdigest(),"note":"Temporal proxies, not guarantee of visual smoothness."}
Path("output/temporal-audit.json").write_text(json.dumps(out,indent=2))
print(json.dumps({k:len(v) if isinstance(v,list) else v for k,v in out.items()}))
