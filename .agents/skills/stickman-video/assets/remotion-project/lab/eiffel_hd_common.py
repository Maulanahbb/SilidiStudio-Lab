"""Retain byte-identical original narration+music; convert frame timing to native 60fps."""
import json,hashlib,subprocess,sys,shutil
from pathlib import Path
src=Path(sys.argv[1]);prior=Path(sys.argv[2]);out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
p=json.loads((src/"props.json").read_text());t=json.loads((src/"timeline.json").read_text())
assert p["fps"]==30 and p["totalFrames"]==1773 and len(p["scenes"])==5
p.update(fps=60,totalFrames=3546)
for s in p["scenes"]:s["durationInFrames"]*=2
(out/"props.json").write_text(json.dumps(p,ensure_ascii=False,indent=2))
t["source_fps"]=30;t["fps"]=60;t["frames"]=3546
t["scene_bounds"]=[x*2 for x in t["scene_bounds"]];t["segments"]=[[0,479],[480,1009],[1010,1451],[1452,2007],[2008,2531],[2532,2995],[2996,3545]]
for s in t["scenes"]:
    for k in ("start_frame","end_frame_exclusive"):s[k]*=2
t["audio"]="exact original encoded AAC stream, copied without re-encoding or speed adjustment"
(out/"timeline.json").write_text(json.dumps(t,ensure_ascii=False,indent=2))
for name in ("voice_report.json","pronunciation_asr.json"):
    if (src/name).is_file():shutil.copy2(src/name,out/name)
for s in t["scenes"]:
    f=src/s["source_audio"]
    assert hashlib.sha256(f.read_bytes()).hexdigest()==s["sha256"]
shutil.copy2(src/"mix.wav",out/"mix.wav")
shutil.copy2(src/"dry.wav",out/"dry.wav")
video=prior/"MADEVERSE_Eiffel_Editorial_Continuity_Preview.mp4"
assert video.is_file()
def ff(*a):subprocess.run(["ffmpeg","-v","error","-y",*map(str,a)],check=True)
ff("-i",video,"-map","0:a:0","-c:a","copy",out/"voice-mix.m4a")
def packet_hash(f):return subprocess.check_output(["ffmpeg","-v","error","-i",str(f),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"]).decode().strip()
h=packet_hash(video);assert packet_hash(out/"voice-mix.m4a")==h
(out/"audio-packets.sha256").write_text(h+"\n")
print("Common audio packet hash",h,"; native frames",p["totalFrames"])
