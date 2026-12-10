"""R02 native silent proof. Exact preroll discard and decoded frame checks."""
import hashlib,json,statistics,subprocess
from pathlib import Path
START,COUNT,PAD=235,240,3
OUT=Path.cwd().parent.parent/"ep003-r02-proof"
OUT.mkdir(exist_ok=True)
raw=OUT/"warmup.mp4"; video=OUT/"MADEVERSE_EP03_R02_Micro_Proof_1080p60.mp4"
def run(args): subprocess.run(args,check=True,stdin=subprocess.DEVNULL)
def output(args): return subprocess.check_output(args,stdin=subprocess.DEVNULL)
run(["npx","--no-install","remotion","render","dist-ep003-r02","MadeverseColdSprayMicroProof",str(raw),f"--frames={START-PAD}-{START+COUNT-1}","--scale=1","--crf=12","--gl=swangle","--concurrency=1","--overwrite"])
run(["ffmpeg","-nostdin","-v","error","-y","-i",str(raw),"-map","0:v:0","-vf",f"trim=start_frame={PAD}:end_frame={PAD+COUNT},setpts=PTS-STARTPTS","-c:v","libx264","-preset","medium","-crf","15","-pix_fmt","yuv420p","-r","60","-movflags","+faststart",str(video)])
meta=json.loads(output(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=nb_read_frames,width,height,r_frame_rate","-of","json",str(video)]))["streams"][0]
assert (int(meta["nb_read_frames"]),meta["width"],meta["height"],meta["r_frame_rate"])==(COUNT,1080,1920,"60/1")
run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(video),"-f","null","-"])
b=output(["ffmpeg","-nostdin","-v","error","-i",str(video),"-vf","scale=180:320,format=gray","-f","rawvideo","-"])
assert len(b)==COUNT*180*320
frames=[b[i:i+180*320] for i in range(0,len(b),180*320)]
def roi(f):return [f[y*180+x] for y in range(60,200) for x in range(12,168)]
rois=[roi(f) for f in frames];sd=[statistics.pstdev(x) for x in rois];mads=[statistics.mean(abs(x-y) for x,y in zip(a,b)) for a,b in zip(rois,rois[1:])]
passed=min(sd)>6 and max(mads)<12
report={"frames":COUNT,"width":1080,"height":1920,"fps":60,"duration_seconds":COUNT/60,"logical_shot_start":START,"source_episode_start":1320+START,"preroll_discarded":PAD,"full_decode":True,"silent":True,"roi_std_min":min(sd),"roi_adjacent_mad_max":max(mads),"temporal_proxy_pass":passed,"sha256":hashlib.sha256(video.read_bytes()).hexdigest(),"note":"Pixel ROI proxy only; manual motion review and material accuracy not certified."}
(OUT/"render-report.json").write_text(json.dumps(report,indent=2))
for f in [0,50,100,155,239]:
    run(["ffmpeg","-nostdin","-v","error","-y","-i",str(video),"-vf",f"select=eq(n\\,{f})","-frames:v","1",str(OUT/f"frame-{f:03d}.png")])
print(json.dumps(report,indent=2),flush=True)
if passed:raw.unlink()
else:raise SystemExit("temporal ROI proxy failed")
