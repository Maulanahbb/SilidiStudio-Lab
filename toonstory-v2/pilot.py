"""Pilot audio, caption synchronization, shot coverage and audiovisual QA."""
import argparse, asyncio, hashlib, json, math, re, shutil, subprocess, time, wave, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT=Path.cwd(); OUT=ROOT/"v2-out"; OUT.mkdir(exist_ok=True)
DURATION=12; FPS=30; SR=48000
LINES=["Budi santai, jam kantor masih menunjukkan pukul delapan pagi.", "Tapi setelah dilihat lagi, jarumnya ternyata tidak bergerak sedikit pun.", "Bos menunjukkan jam tangannya. Budi ternyata sudah terlambat sejam!"]
CUTS=(76,121,169,241,301,328)
ORIGINAL_SHA="63a07f0cfe15d68404a332bae0162dc2ebbdd7b75b3504b171d21448c2ef885e"
def need(cond,msg):
    if not cond: raise RuntimeError(msg)
def cmd(*args): return subprocess.run(list(map(str,args)),check=True)
def write(name,obj): (OUT/name).write_text(json.dumps(obj,indent=2,ensure_ascii=False),encoding="utf-8")
def audio_wav(path,signal):
    with wave.open(str(path),"wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes(np.round(np.clip(signal,-.999,.999)*32767).astype("<i2").tobytes())
def read_wav(path):
    with wave.open(str(path),"rb") as f:
        need(f.getframerate()==SR and f.getnchannels()==1 and f.getsampwidth()==2,"Unexpected PCM")
        return np.frombuffer(f.readframes(f.getnframes()),dtype="<i2").astype(np.float64)/32768
def norm(s): return re.sub(r"[^a-z0-9]","",s.lower())
async def synth(line,file):
    import edge_tts
    marks=[]
    async for attempt in retry():
        try:
            marks=[]
            with file.open("wb") as f:
                async for ch in edge_tts.Communicate(line,"id-ID-ArdiNeural",rate="+4%",boundary="WordBoundary").stream():
                    if ch["type"]=="audio": f.write(ch["data"])
                    elif ch["type"]=="WordBoundary":
                        marks.append(dict(text=ch["text"],start=ch["offset"]/1e7,end=(ch["offset"]+ch["duration"])/1e7))
            need(marks and file.stat().st_size>1000,"No real narration or timing")
            return marks
        except Exception:
            if attempt==2: raise
            await asyncio.sleep(3*(attempt+1))
async def retry():
    for i in range(3): yield i
def ass_time(s):
    ticks=round(s*100); return f"{ticks//360000}:{ticks//6000%60:02d}:{ticks//100%60:02d}.{ticks%100:02d}"
def narration():
    import edge_tts
    arc=ROOT/"toonstory.zip"; need(hashlib.sha256(arc.read_bytes()).hexdigest()==ORIGINAL_SHA,"Frozen source changed")
    (OUT/"fonts").mkdir(exist_ok=True)
    with zipfile.ZipFile(arc) as z:
        (OUT/"fonts"/"Poppins-Bold.ttf").write_bytes(z.read("toonstory/engine/fonts/Poppins-Bold.ttf"))
    voice=np.zeros(DURATION*SR); marks=[]; report=[]
    for i,line in enumerate(LINES):
        mp3=OUT/f"voice_{i+1}.mp3"; wav=OUT/f"voice_{i+1}.wav"
        raw=asyncio.run(synth(line,mp3))
        expected=line.split()
        need([norm(x) for x in expected]==[norm(x["text"]) for x in raw],"WordBoundary mismatch; no estimated timings")
        start=max(0,raw[0]["start"]-.07); end=raw[-1]["end"]+.13
        speed=max(.88,(end-start)/3.60)
        need(speed<=1.28,"Narration too long for shot: revise line")
        cmd("ffmpeg","-v","error","-y","-i",mp3,
            "-af",f"atrim=start={start:.6f}:end={end:.6f},asetpts=PTS-STARTPTS,atempo={speed:.7f}","-ac","1","-ar",str(SR),"-c:a","pcm_s16le",wav)
        v=read_wav(wav); offset=int((i*4+.17)*SR); need(offset+len(v)<=(i+1)*4*SR,"Voice exceeds shot boundary")
        voice[offset:offset+len(v)]=v
        for text,m in zip(expected,raw):
            marks.append(dict(text=text,shot=i+1,start=i*4+.17+(m["start"]-start)/speed,
                              end=i*4+.17+(m["end"]-start)/speed))
        report.append(dict(shot=i+1,trim_seconds=start,speed=speed,voice_seconds=len(v)/SR))
    # Quiet original synthetic exterior ambience and physical Foley cues, no borrowed music.
    rng=np.random.default_rng(1701); n=DURATION*SR; tt=np.arange(n)/SR
    raw=rng.standard_normal(n); wind=np.convolve(raw,np.ones(48)/48,mode="same")
    bed=.031*wind+.006*np.sin(2*np.pi*54*tt)+.004*np.sin(2*np.pi*91*tt)
    def cue(start,length,amp,freq,noise=.3):
        i=int(start*SR); k=min(int(length*SR),n-i); t=np.arange(k)/SR
        env=np.exp(-t/max(.01,length/5))*np.minimum(1,t/.008)
        bed[i:i+k]+=amp*env*((1-noise)*np.sin(2*np.pi*freq*t)+noise*rng.standard_normal(k))
    for t in (.18,.45,.72,.99,1.26,1.53,1.80): cue(t,.16,.055,74,.65)
    cue(2.94,.16,.026,1100,.09); cue(4.30,.22,.035,670,.05); cue(10.18,.18,.028,1000,.05)
    cue(8.18,.20,.045,88,.7); cue(8.57,.15,.04,88,.7); cue(9.20,.24,.024,440,.08)
    audio_wav(OUT/"narration.wav",voice); audio_wav(OUT/"ambience.wav",bed)
    cmd("ffmpeg","-v","error","-y","-i",OUT/"narration.wav","-i",OUT/"ambience.wav",
        "-filter_complex","[0:a]volume=1.0[v];[1:a]volume=0.8[b];[v][b]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=8[a]",
        "-map","[a]","-ar",str(SR),"-t","12","-c:a","pcm_s16le",OUT/"mix.wav")
    ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Poppins,62,&H00F9F7F0,&H000000FF,&H001D1B22,&H60000000,-1,0,0,0,100,100,0,0,1,4,1,2,65,65,390,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    groups=[]
    for i in range(1,4):
        words=[m for m in marks if m["shot"]==i]
        for j in range(0,len(words),2):
            g=words[j:j+2]; a=g[0]["start"]; b=min(i*4-.025,g[-1]["end"]+.08)
            if j+2<len(words): b=min(b,words[j+2]["start"]-.015)
            need(b>a,"Caption overlap")
            groups.append(dict(start=a,end=b,text=" ".join(w["text"] for w in g)))
            ass+=f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Default,,0,0,0,,{groups[-1]['text']}\n"
    (OUT/"captions.ass").write_text(ass,encoding="utf-8")
    write("audio-timing.json",dict(voice="id-ID-ArdiNeural",rate="+4%",words=marks,captions=groups,shots=report))
def image_stats(p):
    with Image.open(p) as im:
        need(im.size==(540,960) and im.format=="PNG",f"Unexpected frame {p}")
        return np.asarray(im.convert("L").resize((64,112),Image.Resampling.BILINEAR),dtype=np.float32)
def montage(paths,out):
    w,h=180,320; n=len(paths); cols=min(4,n)
    sheet=Image.new("RGB",(w*cols,(h+25)*((n+cols-1)//cols)),(25,30,36)); d=ImageDraw.Draw(sheet)
    for i,p in enumerate(paths):
        xy=(i%cols*w,i//cols*(h+25))
        with Image.open(p) as im: sheet.paste(im.convert("RGB").resize((w,h),Image.Resampling.LANCZOS),xy)
        d.text((xy[0]+5,xy[1]+h+5),p.stem,fill="white")
    sheet.save(out,quality=92)
def assemble():
    frames=OUT/"frames"; frames.mkdir(exist_ok=True)
    proof=OUT/"proofs"; proof.mkdir(exist_ok=True)
    records=[]; seen=set()
    for folder in sorted((ROOT/"v2-shards").glob("*/")):
        recs=json.loads((folder/"motion.json").read_text())
        records+=recs
        for p in folder.glob("*.png"):
            if p.stem.startswith("proof_"):
                with Image.open(p) as im: need(im.size==(720,1280),"Wrong proof resolution")
                shutil.copyfile(p,proof/p.name); continue
            need(re.fullmatch(r"\d{4}",p.stem) is not None,"Unknown frame")
            idx=int(p.stem); need(idx not in seen,"Duplicate frame"); seen.add(idx)
            shutil.copyfile(p,frames/p.name)
    need(seen==set(range(1,361)),"Incomplete frame set")
    need(len(list(proof.glob("*.png")))==7,"Incomplete keyframe proofs")
    records.sort(key=lambda r:r["frame"])
    need([r["frame"] for r in records]==list(range(1,361)),"Motion record coverage")
    flat=[]; diffs=[]; freezes=[]; freeze_start=None; jumps=[]; angle_steps=[]; previous=None
    camera_speeds=[]; camera_accel=[]; lens_steps=[]; foot_steps=[]; foot_flags=[]; framing_flags=[]; last_velocity=None
    for i in range(1,361):
        im=image_stats(frames/f"{i:04d}.png")
        if float(im.std())<2: flat.append(i)
        for name,(x,y,z) in records[i-1]["focus"].items():
            if not (.06<=x<=.94 and .08<=y<=.95 and z>0): framing_flags.append({"frame":i,"subject":name,"xy":[x,y]})
        if previous is not None and i not in CUTS:
            delta=float(np.abs(im-previous).mean()); diffs.append(delta)
            if delta>20: jumps.append(i)
            if delta<.15:
                freeze_start=i if freeze_start is None else freeze_start
            elif freeze_start is not None:
                if i-freeze_start>=15: freezes.append([freeze_start,i-1])
                freeze_start=None
            p,q=records[i-2],records[i-1]; dot=abs(sum(a*b for a,b in zip(p["rotation"],q["rotation"])))
            angle_steps.append(math.degrees(2*math.acos(min(1,max(0,dot)))))
            velocity=(np.asarray(q["camera"])-np.asarray(p["camera"]))*FPS
            camera_speeds.append(float(np.linalg.norm(velocity)))
            if last_velocity is not None: camera_accel.append(float(np.linalg.norm((velocity-last_velocity)*FPS)))
            last_velocity=velocity; lens_steps.append(abs(q["focal_mm"]-p["focal_mm"]))
            for a,b in zip(p["feet"],q["feet"]):
                if a["side"]==b["side"] and a["stance"] and b["stance"] and a["cycle"]==b["cycle"]:
                    d=float(np.linalg.norm(np.asarray(a["world"][:2])-np.asarray(b["world"][:2])))
                    foot_steps.append(d)
                    if d>.02: foot_flags.append({"frame":i,"side":b["side"],"drift_m":d})
        else:
            last_velocity=None
            if freeze_start is not None:
                if i-freeze_start>=15: freezes.append([freeze_start,i-1])
                freeze_start=None
        previous=im
    if freeze_start is not None and 361-freeze_start>=15: freezes.append([freeze_start,360])
    need(not flat,"Blank/flat rendered frames")
    max_angle=max(angle_steps); need(max_angle<4,"Camera discontinuity inside shot")
    clamp=max(r["max_actor_ik_clamp_m"] for r in records)
    need(clamp<.15,"Large unreachable actor joint target")
    need(len(foot_steps)>=30,"Insufficient measured planted-foot samples")
    need(max(lens_steps)<1.0,"Unexpected intra-shot lens change")
    need(max(camera_speeds)<5,"Excessive intra-shot camera speed")
    need(max(camera_accel)<35,"Excessive intra-shot camera acceleration")
    montage(sorted(proof.glob("*.png")),OUT/"pilot-contact-sheet.jpg")
    write("motion-report.json",dict(verified_frames=360,blank_frames=flat,near_freeze_ranges=freezes,
          large_frame_delta_frames=jumps,median_visual_delta=float(np.median(diffs)),
          max_camera_rotation_deg_per_frame=max_angle,max_ik_target_clamp_m=clamp,
          max_camera_speed_m_s=max(camera_speeds),max_camera_acceleration_m_s2=max(camera_accel),
          max_focal_step_mm=max(lens_steps),planted_foot_samples=len(foot_steps),
          max_planted_foot_drift_m=max(foot_steps),foot_drift_flags=foot_flags,focus_framing_flags=framing_flags,
          intentional_cut_frames=list(CUTS)))
    # Diagnostic preview native 540x960; delivery is upscaled, not final native FHD.
    cmd("ffmpeg","-v","error","-y","-framerate","30","-i",frames/"%04d.png","-i",OUT/"mix.wav",
        "-vf","scale=1080:1920:flags=lanczos,subtitles=v2-out/captions.ass:fontsdir=v2-out/fonts",
        "-map","0:v:0","-map","1:a:0","-c:v","libx264","-preset","medium","-crf","18","-pix_fmt","yuv420p",
        "-c:a","aac","-b:a","192k","-t","12","-movflags","+faststart",OUT/"ToonStory-V2-C02-Pilot.mp4")
    p=OUT/"ToonStory-V2-C02-Pilot.mp4"
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-show_streams","-show_format","-of","json",str(p)],text=True))
    v=next(s for s in probe["streams"] if s["codec_type"]=="video"); a=next(s for s in probe["streams"] if s["codec_type"]=="audio")
    need((v["width"],v["height"],v["avg_frame_rate"],int(v["nb_read_frames"]))==(1080,1920,"30/1",360),"Bad output video")
    need(a["codec_name"]=="aac" and abs(float(probe["format"]["duration"])-12)<.08,"Bad A/V duration")
    ff=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(p),"-vn","-af",
        "loudnorm=I=-14:TP=-1.5:LRA=8:print_format=json","-f","null","-"],capture_output=True,text=True,check=True)
    loud=json.loads(re.findall(r'\{\s*"input_i".*?\}',ff.stderr,re.S)[-1])
    level=float(loud["input_i"]); peak=float(loud["input_tp"])
    need(math.isfinite(level) and -20<=level<=-9 and peak<=.2,"Bad loudness")
    vo=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(OUT/"narration.wav"),"-af",
                       "silencedetect=noise=-45dB:d=0.8","-f","null","-"],capture_output=True,text=True,check=True)
    gaps=[float(x) for x in re.findall(r"silence_duration:\s*([\d.]+)",vo.stderr)]
    write("qa.json",dict(status="technical_candidate_pass_creative_review_required",duration=12,fps=30,frames=360,
        native_resolution=[540,960],output_resolution=[1080,1920],integrated_lufs=level,true_peak_dbtp=peak,
        narration_pauses_over_0_8s=gaps,motion_flags=len(freezes)+len(jumps),
        shot_count=7,foot_drift_flags=len(foot_flags),focus_framing_flags=len(framing_flags),
        baseline_C01={"max_narration_gap_seconds":2.50233,"median_visual_delta":.6005859375},creative_review=[
            "Character silhouette & expression","Foot contacts and prop interaction","Shot composition & lighting",
            "Pacing & voice naturalness","Caption readability & sync","Do not promote to full episode automatically"]))
    print((OUT/"qa.json").read_text())
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("task",choices=["audio","assemble","master-sheet"]); a=p.parse_args()
    if a.task=="audio": narration()
    elif a.task=="assemble": assemble()
    else:
        paths=sorted(OUT.glob("character_*.png"))+sorted(OUT.glob("expression_*.png"))
        need(len(paths)==12,"Incomplete character master evidence")
        montage(paths,OUT/"character-master-sheet.jpg")
