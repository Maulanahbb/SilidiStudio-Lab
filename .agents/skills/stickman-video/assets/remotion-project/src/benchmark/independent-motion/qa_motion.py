"""Technical evidence; numerical thresholds do not prove natural motion."""
from pathlib import Path
import sys,json,re,subprocess,hashlib
import numpy as np
p=Path(sys.argv[1]);v=p/"Dispatch_Motion_Gate_1080p.mp4";vr=json.loads((p/"voice/voice_report.json").read_text())
pr=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-show_streams","-show_format","-of","json",str(v)]))
vid=next(s for s in pr["streams"] if s["codec_type"]=="video");aud=next(s for s in pr["streams"] if s["codec_type"]=="audio")
assert (vid["width"],vid["height"],vid["r_frame_rate"],int(vid["nb_read_frames"]))==(1080,1920,"30/1",vr["frames"])
assert aud["codec_name"]=="aac" and abs(float(aud["duration"])-vr["duration"])<.12
subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(v),"-f","null","-"],check=True)
data=subprocess.check_output(["ffmpeg","-v","error","-i",str(v),"-vf","scale=90:160","-f","rawvideo","-pix_fmt","rgb24","-"])
a=np.frombuffer(data,np.uint8).reshape(-1,160,90,3);assert len(a)==vr["frames"]
std=a.astype(np.float32).std(axis=(1,2,3));luma=(.2126*a[:,:,:,0]+.7152*a[:,:,:,1]+.0722*a[:,:,:,2]).std(axis=(1,2))
bad=np.where(luma<5)[0].tolist();assert not bad,("Blank frames",bad)
motion=np.abs(np.diff(a.astype(np.float32),axis=0)).mean(axis=(1,2,3))/255*100
samples={}
for line in (p/"render.log").read_text(errors="replace").splitlines():
    if "MOTION_QA" not in line:continue
    m=re.search(r'MOTION_QA\s+(\{.*\})',line)
    if m:
        try:d=json.loads(m.group(1));samples[d["frame"]]=d
        except ValueError:pass
contacts=[v for d in samples.values() for v in d["contacts"].values()]
report=dict(status="technical_candidate",frames=len(a),native_resolution=[1080,1920],audio=aud["codec_name"],duration=vr["duration"],blank_frames=bad,min_luma_std=float(luma.min()),p95_frame_change=float(np.percentile(motion,95)),exact_duplicate_frames=int((motion==0).sum()),motion_log_samples=len(samples),palm_contact_samples=len(contacts),palm_max_error_m=max(contacts,default=None),foot_max_reach_clamp_m=max([d["footClampMax"] for d in samples.values()],default=None),asr_alignment=[c["alignment"] for c in vr["cues"]],sha256=hashlib.sha256(v.read_bytes()).hexdigest(),artistic_approval=False,notes="IK reach and palm position are numerical; contact, limb penetration, visual motion and audio require playback. No claim of quality parity.")
report["prior_g2_palm_max_error_m"]=0.1526322841498866
report["contact_gate_5cm"]=bool(contacts and max(contacts)<=.05)
report["contact_improved_vs_g2"]=bool(contacts and max(contacts)<report["prior_g2_palm_max_error_m"])
(p/"qa.json").write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
# Preserve rendered evidence even if artistic/contact gate fails. Technical success is not approval.
