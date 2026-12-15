"""Assemble only contiguous measured opening shots. Never promote a candidate."""
import json,hashlib,subprocess,shutil
from pathlib import Path
p=Path("ep004-input");out=Path("opening-candidate");out.mkdir(exist_ok=True)
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def run(*a):subprocess.run(list(map(str,a)),stdin=subprocess.DEVNULL,check=True)
def meta(f):return json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=width,height,r_frame_rate,nb_read_frames","-of","json",str(f)],stdin=subprocess.DEVNULL))["streams"][0]
def check(f,n):
    m=meta(f);assert (m["width"],m["height"],m["r_frame_rate"],int(m["nb_read_frames"]))==(1080,1920,"60/1",n),m
    run("ffmpeg","-nostdin","-v","error","-xerror","-i",f,"-f","null","-")
props=json.loads((p/"props.json").read_text())
t=json.loads((p/"timeline.json").read_text())
rows=json.loads((p/"proof-matrix.json").read_text())["include"]
assert [r["id"] for r in rows]==["hook-track","signature-orbit","aerial-reveal"]
cursor=0;lines=[];clips=[]
for i,r in enumerate(rows):
    assert r["start"]==cursor and r["count"]==props["shotFrames"][i]
    d=Path("part-"+r["id"]);v=d/(r["id"]+".mp4")
    report=json.loads((d/(r["id"]+".json")).read_text())
    assert report["sha256"]==sha(v) and report["first_frame_gate"] and report["frames"]==r["count"]
    check(v,r["count"]);cursor+=r["count"];lines.append("file '"+str(v.resolve())+"'")
    clips.append({"id":r["id"],"frames":r["count"],"sha256":sha(v)})
    shutil.copyfile(d/(r["id"]+"-temporal.json"),out/(r["id"]+"-temporal.json"))
assert cursor==sum(props["shotFrames"][:3])
Path("concat-opening.txt").write_text("\n".join(lines)+"\n")
f=out/"TERNYATA_GINI_EP04_R03_Opening_1080p60.mp4"
audio=p/"voice-mix-sfx1.m4a"
run("ffmpeg","-nostdin","-v","error","-y","-f","concat","-safe","0","-i","concat-opening.txt","-i",audio,"-map","0:v:0","-map","1:a:0","-af",f"atrim=end_sample={cursor*735},asetpts=PTS-STARTPTS","-c:v","copy","-c:a","aac","-b:a","192k","-movflags","+faststart",f)
check(f,cursor)
for name in ["voice-audition.json","audition-M2.wav","audition-M4.wav","timeline.json","sound-audit.json","analytic-report.json","props.json","voice.sha256","sfx.sha256"]:
    shutil.copyfile(p/name,out/name)
report={"status":"technical_opening_candidate_rendered","frames":cursor,"duration_seconds":cursor/60,"signature_start_seconds":props["shotFrames"][0]/60,"voice":t["voice"],"width":1080,"height":1920,"fps":60,"sha256":sha(f),"clips":clips,"audio":"excerpt reencoded from measured R03 SFX mix; full audio source unchanged","previous_R02_two_beat_seconds":11.3,"new_two_beat_seconds":sum(props["shotFrames"][:2])/60,"scope":"actual native opening; human listening and motion review required; no full episode approval"}
(out/"opening-report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2),flush=True)
