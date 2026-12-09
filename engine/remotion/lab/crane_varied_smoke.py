"""Render all ten exact representative shot frames without shared stdin."""
import hashlib
import json
from pathlib import Path
import subprocess

out=Path("output")
plan=json.loads((out/"detail-callouts.json").read_text())["frames"]
review=[]
for shot in range(1,11):
    ids=[i for i,p in enumerate(plan) if p and p["shot"]==shot]
    f=ids[len(ids)//2]
    assert f+4 < len(plan) and all(plan[i] and plan[i]["shot"]==shot for i in range(f,f+5))
    review.append(f)
assert review==[399,682,920,1200,1500,1792,2076,2365,2658,2948], review
(out/"review-frames.txt").write_text("".join(f"{f}\n" for f in review))
def run(args):
    print("SMOKE", " ".join(map(str,args)), flush=True)
    subprocess.run(list(map(str,args)),check=True,stdin=subprocess.DEVNULL)
def render(f,path):
    assert isinstance(f,int) and 0<=f<=f+4<3380
    run(["npx","--no-install","remotion","render","dist","MadeverseCranePortrait",path,f"--frames={f}-{f+4}","--scale=.5","--crf=17","--gl=swangle","--concurrency=1","--props=output/detail-props.json","--overwrite"])
    n=subprocess.check_output(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=nb_read_frames","-of","csv=p=0",str(path)],stdin=subprocess.DEVNULL,text=True).strip()
    assert n=="5",(path,n)
def raw_hash(path):
    b=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(path),"-map","0:v:0","-f","rawvideo","-pix_fmt","rgb24","-"],stdin=subprocess.DEVNULL)
    return hashlib.sha256(b).hexdigest()
for f in review:
    path=out/f"smoke-{f}.mp4"
    render(f,path)
    run(["ffmpeg","-nostdin","-v","error","-xerror","-y","-i",path,"-vf","select=eq(n\\,2)","-frames:v","1",out/f"detail-{f}.png"])
repeat=out/"repeat.mp4"
render(review[0],repeat)
a,b=raw_hash(out/f"smoke-{review[0]}.mp4"),raw_hash(repeat)
(out/"pixel-a.sha256").write_text(a+"\n")
(out/"pixel-b.sha256").write_text(b+"\n")
assert a==b,("repeat smoke pixels differ",a,b)
print("SMOKE PASS",json.dumps({"clips":len(review),"frames":review,"repeatHash":a}),flush=True)
