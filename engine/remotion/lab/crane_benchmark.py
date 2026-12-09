import sys,json,subprocess,hashlib,os
from pathlib import Path
import numpy as np
root=Path(sys.argv[1]);frames=int(sys.argv[2]);out={}
def analyze(path):
    p=subprocess.Popen(["ffmpeg","-v","error","-i",str(path),"-map","0:v:0","-vf","scale=144:256,format=gray","-f","rawvideo","-"],stdout=subprocess.PIPE)
    f=0;black=0;flags=0;old=prev=dp=None
    while True:
        a=p.stdout.read(144*256)
        if not a:break
        assert len(a)==144*256
        x=np.frombuffer(a,np.uint8).reshape(256,144).astype(np.int16)
        black+=int(x.mean()<5)
        if prev is not None:
            delta=np.abs(x-prev).reshape(16,16,9,16).mean(axis=(1,3))
            if old is not None:
                m=np.minimum(dp,delta);d2=np.abs(x-old).reshape(16,16,9,16).mean(axis=(1,3));flags+=int(((m>=6)&(d2<=np.maximum(1.2,m*.42))).any())
            dp=delta
        old,prev=prev,x;f+=1
    assert p.wait()==0 and f==frames and black==0,(path,f,black)
    return {"frames":f,"black":black,"local_luma_candidates":flags,"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"wall_seconds":float((root/(path.stem+".seconds")).read_text())}
for name in ["base","pbr","ao"]:
    path=root/(name+".mp4")
    if path.exists():out[name]=analyze(path)
assert "base" in out and "pbr" in out
# No automatic promotion of temporally unstable effects. Use a measured,
# explicitly recorded safe mode if AO fails. PBR mandatory for this pilot.
if out["pbr"]["local_luma_candidates"]>out["base"]["local_luma_candidates"]+2:raise RuntimeError("PBR temporal regression")
chosen="pbr"
if "ao" in out and out["ao"]["local_luma_candidates"]<=out["pbr"]["local_luma_candidates"]+2 and out["ao"]["wall_seconds"]<=2.8*out["pbr"]["wall_seconds"]:chosen="ao"
(root/"benchmark.json").write_text(json.dumps({"modes":out,"selected":chosen,"note":"Low-resolution benchmark, automated screening only; visual quality not established. Full native QA still required."},indent=2))
print("HYBRID BENCHMARK",json.dumps({"modes":out,"selected":chosen}))
