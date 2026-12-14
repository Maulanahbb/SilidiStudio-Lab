"""E01 production orchestration: real Edge TTS, proof verification, frame/audio assembly.
This module uses the same S03 pipeline and original source archive, not an alternate renderer."""
import argparse, asyncio, hashlib, json, math, re, shutil, subprocess, wave, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT=Path.cwd(); OUT=ROOT/"e01-out"; OUT.mkdir(exist_ok=True)
STORY=json.loads((ROOT/"toonstory-style-s03"/"episode_e01.json").read_text(encoding="utf-8"))
FPS=30; N=1440; DURATION=48; PER=90; SR=48000; W=720; H=1280
CUTS={i*PER+1 for i in range(1,16)}
PROOFS={i*PER+45 for i in range(16)}
ZIP_SHA="63a07f0cfe15d68404a332bae0162dc2ebbdd7b75b3504b171d21448c2ef885e"
def need(ok,msg):
    if not ok: raise RuntimeError(msg)
def run(*args): subprocess.run([str(a) for a in args],check=True)
def dump(p,x): p.write_text(json.dumps(x,indent=2,ensure_ascii=False),encoding="utf-8")
def load(p): return json.loads(p.read_text(encoding="utf-8"))
def sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
    return h.hexdigest()
def normalize(s): return re.sub("[^a-z0-9]","",s.lower())
def write_wav(p,x):
    with wave.open(str(p),"wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes(np.round(np.clip(x,-.999,.999)*32767).astype("<i2").tobytes())
def read_wav(p):
    with wave.open(str(p),"rb") as f:
        need(f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==SR,"Wrong PCM")
        return np.frombuffer(f.readframes(f.getnframes()),dtype="<i2").astype(np.float64)/32768
def validate_story():
    need(STORY["duration"]==DURATION and STORY["fps"]==FPS and STORY["fiction"] is True,"Story lock")
    shots=STORY["shots"]; need(len(shots)==16,"Expected 16 shots")
    for i,s in enumerate(shots):
        need(s["shot"]==i+1 and s["f0"]==i*PER+1 and s["f1"]==(i+1)*PER,"Shot timing")
        need(len(s["vo"].split())>3 and s["visual"],"Missing story beat")
    return shots
async def synth(line,path):
    import edge_tts
    for attempt in range(3):
        try:
            marks=[]
            with path.open("wb") as f:
                async for c in edge_tts.Communicate(line,"id-ID-ArdiNeural",rate="+12%",boundary="WordBoundary").stream():
                    if c["type"]=="audio": f.write(c["data"])
                    elif c["type"]=="WordBoundary":
                        marks.append(dict(text=c["text"],start=c["offset"]/1e7,end=(c["offset"]+c["duration"])/1e7))
            need(path.stat().st_size>1000 and [normalize(w) for w in line.split()]==[normalize(m["text"]) for m in marks],"TTS word coverage")
            return marks
        except Exception:
            if attempt==2: raise
            await asyncio.sleep(4*(attempt+1))
def ass_time(s):
    t=round(s*100); return f"{t//360000}:{t//6000%60:02d}:{t//100%60:02d}.{t%100:02d}"
def audio():
    shots=validate_story()
    archive=ROOT/"toonstory.zip"; need(sha(archive)==ZIP_SHA,"Original source ZIP changed")
    fonts=OUT/"fonts"; fonts.mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as z: (fonts/"Poppins-Bold.ttf").write_bytes(z.read("toonstory/engine/fonts/Poppins-Bold.ttf"))
    voice=np.zeros(DURATION*SR,dtype=np.float64); words=[]; timing=[]
    stems=OUT/"voice-stems"; stems.mkdir(exist_ok=True)
    for i,s in enumerate(shots):
        p=stems/f"{i+1:02d}.mp3"; raw=asyncio.run(synth(s["vo"],p))
        start=max(0,raw[0]["start"]-.035); end=raw[-1]["end"]+.055
        speed=max(.84,(end-start)/2.72); need(speed<=1.55,f"Shot {i+1}: narration too long")
        wav=stems/f"{i+1:02d}.wav"
        run("ffmpeg","-v","error","-y","-i",p,"-af",f"atrim=start={start:.7f}:end={end:.7f},asetpts=PTS-STARTPTS,atempo={speed:.7f}","-ac","1","-ar",SR,"-c:a","pcm_s16le",wav)
        v=read_wav(wav); offset=round((i*3+.105)*SR); need(offset+len(v)<=(i+1)*3*SR,"Narration exceeds shot")
        voice[offset:offset+len(v)]=v
        for token,m in zip(s["vo"].split(),raw):
            words.append(dict(text=token,shot=i+1,start=i*3+.105+(m["start"]-start)/speed,end=i*3+.105+(m["end"]-start)/speed))
        timing.append(dict(shot=i+1,tempo=speed,voice_sec=len(v)/SR))
    # Original quiet score and ambience; scene-specific Foley timed to visual actions.
    rng=np.random.default_rng(1847); n=len(voice); t=np.arange(n)/SR
    noise=rng.standard_normal(n)
    bed=.014*np.convolve(noise,np.ones(48)/48,mode="same")
    # Gentle tonal underscore, no borrowed music or sampled reference audio.
    for j in range(16):
        i=j*3*SR; m=3*SR; tt=np.arange(m)/SR
        chord=(130.81,164.81,196.) if j<8 else (146.83,174.61,220.) if j<13 else (130.81,164.81,261.63)
        env=np.minimum(1,tt/.22)*np.minimum(1,(3-tt)/.35)
        bed[i:i+m]+=.0035*env*sum(np.sin(2*np.pi*f*tt+.1*k) for k,f in enumerate(chord))
    def cue(at,length,amp,hz,noise_mix=.45):
        i=round(at*SR); m=min(round(length*SR),n-i)
        if m<=0:return
        tt=np.arange(m)/SR; env=np.exp(-tt/max(.01,length/4))*np.minimum(1,tt/.006)
        bed[i:i+m]+=amp*env*((1-noise_mix)*np.sin(2*np.pi*hz*tt)+noise_mix*rng.standard_normal(m))
    for at,length,amp,hz,mix in [
      (.42,.20,.07,145,.8),(1.24,.24,.055,90,.6),(4.55,.16,.033,320,.7),(7.6,.22,.020,650,.2),
      (10.25,.20,.055,150,.8),(15.25,.38,.055,120,.65),(16.50,.33,.045,145,.6),
      (19.4,.20,.07,90,.7),(21.9,.33,.07,140,.8),(23.2,.16,.05,100,.6),
      (25.0,.20,.045,230,.8),(28.2,.26,.028,580,.15),(31.3,.17,.034,450,.55),
      (34.4,.20,.028,370,.2),(37.1,.13,.045,190,.7),(40.3,.20,.045,250,.8),
      (43.1,.25,.035,760,.1),(46.2,.24,.04,520,.3)]: cue(at,length,amp,hz,mix)
    for start,end,step in [(12.1,14.9,.34),(36.2,38.8,.39)]:
        for at in np.arange(start,end,step): cue(float(at),.13,.042,75,.7)
    for at in np.arange(45.1,47.8,.33): cue(float(at),.10,.033,145,.88)
    write_wav(OUT/"narration.wav",voice); write_wav(OUT/"ambience.wav",bed)
    run("ffmpeg","-v","error","-y","-i",OUT/"narration.wav","-i",OUT/"ambience.wav","-filter_complex","[0:a][1:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=8[a]","-map","[a]","-ar",SR,"-t",DURATION,"-c:a","pcm_s16le",OUT/"mix.wav")
    ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Poppins,88,&H00FFFFFF,&H000000FF,&H001C1920,&H70000000,-1,0,0,0,100,100,0,0,1,6,2,2,64,64,510,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    captions=[]
    for i,s in enumerate(shots):
        group=[m for m in words if m["shot"]==i+1]
        for j in range(0,len(group),2):
            g=group[j:j+2]; a=g[0]["start"]; b=min((i+1)*3-.015,g[-1]["end"]+.055)
            if j+2<len(group): b=min(b,group[j+2]["start"]-.012)
            need(b>a,"Caption overlaps")
            cap=dict(start=a,end=b,text=" ".join(w["text"] for w in g),shot=i+1);captions.append(cap)
            ass+=f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Default,,0,0,0,,{cap['text']}\n"
    (OUT/"captions.ass").write_text(ass,encoding="utf-8")
    dump(OUT/"audio-timing.json",dict(voice="id-ID-ArdiNeural",words=words,captions=captions,shots=timing))
    validate_audio()
def validate_audio():
    a=load(OUT/"audio-timing.json")
    expected=[normalize(w) for s in validate_story() for w in s["vo"].split()]
    need([normalize(w["text"]) for w in a["words"]]==expected,"Narration mismatch")
    need([normalize(w) for c in a["captions"] for w in c["text"].split()]==expected,"Caption coverage mismatch")
    need(all(0<=w["start"]<w["end"]<=DURATION for w in a["words"]),"Word timing bounds")
    need(all(0<=c["start"]<c["end"]<=DURATION and 1<=len(c["text"].split())<=2 for c in a["captions"]),"Caption timing")
    need(all(p["end"]<=q["start"]+1e-6 for p,q in zip(a["captions"],a["captions"][1:])),"Caption overlap")
    need(len(read_wav(OUT/"narration.wav"))==SR*DURATION and np.max(np.abs(read_wav(OUT/"narration.wav")))>.03,"Real voice missing")
def montage(paths,dest):
    w,h=180,320; cols=4; rows=(len(paths)+cols-1)//cols
    im=Image.new("RGB",(w*cols,(h+25)*rows),(24,28,34)); d=ImageDraw.Draw(im)
    for i,p in enumerate(paths):
        xy=(i%cols*w,i//cols*(h+25))
        with Image.open(p) as a: im.paste(a.convert("RGB").resize((w,h),Image.Resampling.LANCZOS),xy)
        d.text((xy[0]+6,xy[1]+h+5),f"{i+1:02d} | {(i*3)+1.47:.1f}s",fill="white")
    im.save(dest,quality=94)
def pose_report(records):
    need([r["frame"] for r in records]==list(range(1,N+1)),"Full pose coverage")
    need(all(r["shot"]==(r["frame"]-1)//PER+1 for r in records),"Shot/frame mismatch")
    contacts=[v for r in records for v in r["contacts"]]
    need(len(contacts)>=500,"Too few measured prop contact targets")
    need(all(math.isfinite(v) and v>=0 for v in contacts),"Invalid contact measurement")
    framing=[]; primary_missing=[]; foot=[]; speed=[]; angle=[]
    for i,r in enumerate(records):
        need(bool(r["focus"]),"Missing intentional subject")
        for n,(x,y,z) in r["focus"].items():
            if not (.035<=x<=.965 and .035<=y<=.965 and z>0): framing.append(dict(frame=r["frame"],subject=n,xy=[x,y]))
        if not any(.035<=x<=.965 and .035<=y<=.965 and z>0 for x,y,z in r["focus"].values()): primary_missing.append(r["frame"])
        if i and r["frame"] not in CUTS:
            p=records[i-1]; a=np.array(r["rotation"]); b=np.array(p["rotation"])
            angle.append(math.degrees(2*math.acos(min(1.,abs(float(np.dot(a,b)))/(np.linalg.norm(a)*np.linalg.norm(b))))))
            speed.append(float(np.linalg.norm(np.array(r["camera"])-np.array(p["camera"])))*FPS)
            for q,s in zip(p["foot_samples"],r["foot_samples"]):
                if q["side"]==s["side"] and q["stance"] and s["stance"] and q["cycle"]==s["cycle"]:
                    foot.append(float(np.linalg.norm(np.array(q["world"][:2])-np.array(s["world"][:2]))))
    return dict(pose_frames=len(records),contact_samples=len(contacts),max_contact_error_m=max(contacts),
      contact_gate_pass=max(contacts)<=.04,focus_flags=framing,all_subjects_outside_frames=primary_missing,
      max_camera_step_deg=max(angle),max_camera_speed_m_s=max(speed),stance_samples=len(foot),
      max_stance_drift_m=max(foot) if foot else None,shot_count=16,
      limitations=["Focus-center projection is not full silhouette or occlusion detection.","Hand target reach is not verified finger grip.","Creative review requires the actual video."])
def proof():
    validate_story()
    records=load(OUT/"motion.json")
    report=pose_report(records)
    paths=[OUT/f"proof_{f:04d}.png" for f in sorted(PROOFS)]
    for p in paths:
        need(p.is_file(),f"Missing proof {p}")
        with Image.open(p) as im:
            need(im.size==(W,H) and im.format=="PNG","Proof format")
            need(np.std(np.asarray(im.convert("L").resize((64,112))))>3,"Blank proof")
            im.verify() if False else None
    montage(paths,OUT/"episode-proof-sheet.jpg")
    report["proof_images"]=len(paths);report["status"]="technical_proof_pass_requires_creative_review"
    dump(OUT/"episode-proof.json",report); print(json.dumps({k:v for k,v in report.items() if k!="focus_flags"},indent=2))
    need(report["contact_gate_pass"],"Prop contact exceeds 4 cm")
    need(not report["all_subjects_outside_frames"],"No intentional subject within framing")
    need(report["max_camera_step_deg"]<4 and report["max_camera_speed_m_s"]<8,"Intra-shot camera discontinuity")
    need(report["stance_samples"]>=60 and report["max_stance_drift_m"]<=.045,"Distance-driven walking drift")
def assemble():
    validate_story(); validate_audio()
    frozen=load(ROOT/"e01-proof"/"e01-out"/"motion.json")
    proof_report=load(ROOT/"e01-proof"/"e01-out"/"episode-proof.json")
    need(proof_report["contact_gate_pass"] and proof_report["proof_images"]==16,"Missing passed proof")
    frames=OUT/"frames"; frames.mkdir(exist_ok=True)
    paths=sorted((ROOT/"e01-shards").glob("*/"));need(len(paths)==8,"Expected eight render shards")
    records=[]; seen=set()
    for folder in paths:
        shard=load(folder/"motion.json"); records+=shard
        for p in folder.glob("*.png"):
            need(re.fullmatch(r"\d{4}",p.stem) is not None,"Unexpected frame name")
            i=int(p.stem); need(i not in seen,"Duplicate frame");seen.add(i)
            shutil.move(str(p),str(frames/p.name))
    need(seen==set(range(1,N+1)),"Incomplete frame set")
    records.sort(key=lambda r:r["frame"])
    report=pose_report(records)
    need(report["contact_gate_pass"] and not report["all_subjects_outside_frames"],"Rendered poses failed")
    for a,b in zip(records,frozen):
        need(a["frame"]==b["frame"] and a["shot"]==b["shot"] and a["stage"]==b["stage"] and a["lens"]==b["lens"],"Shot drift")
        need(np.allclose(a["camera"],b["camera"],rtol=0,atol=1e-5) and np.allclose(a["rotation"],b["rotation"],rtol=0,atol=1e-5),"Camera drift")
        need(len(a["contacts"])==len(b["contacts"]) and np.allclose(a["contacts"],b["contacts"],rtol=0,atol=1e-4),"Contact drift")
        need(a["focus"].keys()==b["focus"].keys() and all(np.allclose(a["focus"][k],b["focus"][k],atol=1e-4,rtol=0) for k in a["focus"]),"Focus drift")
    prev=None; diffs=[]; per=[[] for _ in range(16)]; flat=[]; jumps=[]; freezes=[]; start=None
    for i in range(1,N+1):
        with Image.open(frames/f"{i:04d}.png") as im:
            need(im.size==(W,H) and im.format=="PNG",f"Frame format {i}")
            a=np.asarray(im.convert("L").resize((64,112),Image.Resampling.BILINEAR),dtype=np.float32)
        if float(a.std())<2:flat.append(i)
        if prev is not None and i not in CUTS:
            d=float(np.abs(a-prev).mean());diffs.append(d);per[(i-1)//PER].append(d)
            if d>20:jumps.append(i)
            if d<.15:start=i if start is None else start
            elif start is not None:
                if i-start>=15:freezes.append([start,i-1])
                start=None
        else:
            if start is not None and i-start>=15:freezes.append([start,i-1])
            start=None
        prev=a
    if start is not None and N+1-start>=15:freezes.append([start,N])
    need(not flat,"Blank rendered frame")
    montage([frames/f"{i:04d}.png" for i in sorted(PROOFS)],OUT/"episode-contact-sheet.jpg")
    report.update(verified_rendered_frames=N,blank_frames=flat,near_freeze_ranges=freezes,large_delta_frames=jumps,
                  median_visual_delta=float(np.median(diffs)),per_shot_median_delta=[float(np.median(x)) for x in per])
    dump(OUT/"motion-report.json",report)
    video=OUT/"ToonStory-S03-E01.mp4"
    run("ffmpeg","-v","error","-y","-framerate",FPS,"-i",frames/"%04d.png","-i",OUT/"mix.wav","-vf","scale=1080:1920:flags=lanczos,subtitles=e01-out/captions.ass:fontsdir=e01-out/fonts","-map","0:v:0","-map","1:a:0","-c:v","libx264","-preset","medium","-crf",18,"-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-t",DURATION,"-movflags","+faststart",video)
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-show_streams","-show_format","-of","json",str(video)],text=True))
    v=next(x for x in probe["streams"] if x["codec_type"]=="video"); a=next(x for x in probe["streams"] if x["codec_type"]=="audio")
    need((v["width"],v["height"],v["avg_frame_rate"],int(v["nb_read_frames"]))==(1080,1920,"30/1",N),"Output frame format")
    need(a["codec_name"]=="aac" and abs(float(probe["format"]["duration"])-DURATION)<.10,"A/V mismatch")
    ff=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(video),"-vn","-af","loudnorm=I=-14:TP=-1.5:LRA=8:print_format=json","-f","null","-"],capture_output=True,text=True,check=True)
    loud=json.loads(re.findall(r'\{\s*"input_i".*?\}',ff.stderr,re.S)[-1]);level=float(loud["input_i"]);peak=float(loud["input_tp"])
    need(math.isfinite(level) and -20<=level<=-9 and peak<=.2,"Invalid mix")
    vo=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(OUT/"narration.wav"),"-af","silencedetect=noise=-45dB:d=0.8","-f","null","-"],capture_output=True,text=True,check=True)
    gaps=[float(s) for s in re.findall(r"silence_duration:\s*([\d.]+)",vo.stderr)]
    warnings=[]
    if freezes or jumps:warnings.append("Inspect temporal flags in actual video.")
    if report["focus_flags"]:warnings.append("Review partial subject framing; center checks do not prove unobstructed props.")
    if gaps:warnings.append("Narration gaps >=0.8 sec.")
    if any(x<.5 for x in report["per_shot_median_delta"]):warnings.append("Review low-motion shots; no random jitter used to inflate motion.")
    qa=dict(status="technical_render_pass_creative_review_required",title=STORY["title"],fiction=True,
      duration=DURATION,fps=FPS,frames=N,shot_count=16,native_resolution=[W,H],output_resolution=[1080,1920],
      sha256=sha(video),integrated_lufs=level,true_peak_dbtp=peak,narration_pauses_over_0_8s=gaps,
      median_visual_delta=report["median_visual_delta"],max_prop_contact_error_m=report["max_contact_error_m"],
      warnings=warnings,creative_approved=False)
    dump(OUT/"qa.json",qa); print(json.dumps(qa,indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("task",choices=["proof","audio","assemble"]);a=p.parse_args()
    {"proof":proof,"audio":audio,"assemble":assemble}[a.task]()
