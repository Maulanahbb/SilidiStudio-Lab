"""Render a logical window with discarded warm-up frames and check actual decoded head."""
import argparse,hashlib,json,statistics,subprocess
from pathlib import Path
PAD=3
W,H=180,320
def run(args,**kw):
    return subprocess.run(args,check=True,stdin=subprocess.DEVNULL,**kw)
def decode(path):
    b=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(path),"-map","0:v:0","-frames:v","5","-vf","scale=180:320,format=gray","-f","rawvideo","-"],stdin=subprocess.DEVNULL)
    assert len(b)% (W*H)==0
    return [b[i:i+W*H] for i in range(0,len(b),W*H)]
def roi(f):
    return [f[y*W+x] for y in range(50,245) for x in range(8,172)]
def mad(a,b):
    return statistics.mean(abs(x-y) for x,y in zip(a,b))
def edge_density(f):
    edges=sum(abs(f[y*W+x]-f[y*W+x-1])>8 or abs(f[y*W+x]-f[(y-1)*W+x])>8 for y in range(51,245) for x in range(9,172))
    return edges/(194*163)
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--props",required=True,type=Path)
    p.add_argument("--start",required=True,type=int)
    p.add_argument("--count",required=True,type=int)
    p.add_argument("--out",required=True,type=Path)
    a=p.parse_args()
    props=json.loads(a.props.read_text());total=sum(props["shotFrames"])
    assert 0<=a.start<a.start+a.count<=total and a.count>=24
    a.out.parent.mkdir(parents=True,exist_ok=True)
    raw=a.out.with_suffix(".warmup.mp4")
    run(["npx","--no-install","remotion","render","dist","MadeverseColdSprayPortrait",str(raw),f"--frames={a.start}-{a.start+a.count+PAD-1}","--scale=1.5","--crf=12","--gl=swangle","--concurrency=1","--props="+str(a.props.resolve()),"--overwrite"])
    raw_meta=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=width,height,nb_frames","-of","json",str(raw)],stdin=subprocess.DEVNULL))["streams"][0]
    assert (raw_meta["width"],raw_meta["height"],int(raw_meta["nb_frames"]))==(1620,2880,a.count+PAD),raw_meta
    run(["ffmpeg","-nostdin","-v","error","-y","-i",str(raw),"-map","0:v:0","-vf",f"trim=start_frame={PAD}:end_frame={PAD+a.count},setpts=PTS-STARTPTS,scale=1080:1920:flags=lanczos","-c:v","libx264","-preset","medium","-crf","15","-pix_fmt","yuv420p","-r","60","-movflags","+faststart",str(a.out)])
    meta=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=nb_read_frames,width,height,r_frame_rate","-of","json",str(a.out)],text=True,stdin=subprocess.DEVNULL))["streams"][0]
    assert (int(meta["nb_read_frames"]),meta["width"],meta["height"],meta["r_frame_rate"])==(a.count,1080,1920,"60/1")
    run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(a.out),"-f","null","-"])
    before,after=decode(raw),decode(a.out)
    raw_mads=[mad(roi(x),roi(y)) for x,y in zip(before,before[1:])]
    head_mads=[mad(roi(x),roi(y)) for x,y in zip(after,after[1:])]
    stds=[statistics.pstdev(roi(x)) for x in after]
    edges=[edge_density(x) for x in after]
    # Proxy for this episode, not a universal certification. Visual review remains required.
    passed=min(stds)>7 and min(edges)>.004 and max(head_mads)<10
    report=dict(logical_start=a.start,frames=a.count,width=1080,height=1920,fps=60,internal_raster=[1620,2880],spatial_supersample=1.5,preroll_discarded=PAD,raw_head_mad=raw_mads,output_head_mad=head_mads,output_roi_std=stds,output_edge_density=edges,first_frame_gate=passed,sha256=hashlib.sha256(a.out.read_bytes()).hexdigest(),note="Actual-video head check. The gate is a proxy; compare visual frames and inspect full motion separately. Preview was re-encoded after exact frame trim.")
    a.out.with_suffix(".json").write_text(json.dumps(report,indent=2))
    for i in sorted(set([0,1,2,a.count//4,a.count//2,3*a.count//4,a.count-1])):
        run(["ffmpeg","-nostdin","-v","error","-y","-i",str(a.out),"-vf",f"select=eq(n\\,{i})","-frames:v","1",str(a.out.with_name(a.out.stem+f"-head{i}.png"))])
    print(json.dumps(report,indent=2),flush=True)
    if not passed:raise SystemExit("FIRST FRAME VISIBILITY / MOTION GATE FAILED")
    raw.unlink()
if __name__=="__main__":main()
