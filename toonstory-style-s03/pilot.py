"""S03: real narration, 180-frame assembly and diagnostics. No creative auto-approval."""
import argparse, asyncio, hashlib, json, math, re, shutil, subprocess, wave, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
ROOT=Path.cwd(); OUT=ROOT/"s03-out"; OUT.mkdir(exist_ok=True)
SR=48000; FPS=30; N=180; DURATION=N/FPS
CUTS=(73,115)
LINE="Budi memasukkan kartu absen, tapi mesinnya menolak. Ternyata dia sudah terlambat satu jam."
ZIP_SHA="63a07f0cfe15d68404a332bae0162dc2ebbdd7b75b3504b171d21448c2ef885e"
def need(x,m):
    if not x: raise RuntimeError(m)
def run(*args): subprocess.run([str(x) for x in args],check=True)
def dump(name,x): (OUT/name).write_text(json.dumps(x,indent=2,ensure_ascii=False),encoding="utf-8")
def normalize(s): return re.sub("[^a-z0-9]","",s.lower())
def write_wav(p,x):
    with wave.open(str(p),"wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes(np.round(np.clip(x,-.999,.999)*32767).astype("<i2").tobytes())
def read_wav(p):
    with wave.open(str(p),"rb") as f:
        need(f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==SR,"Bad audio PCM")
        return np.frombuffer(f.readframes(f.getnframes()),dtype="<i2").astype(np.float64)/32768
async def synth():
    import edge_tts
    for i in range(3):
        try:
            words=[]
            with (OUT/"vo.mp3").open("wb") as f:
                async for c in edge_tts.Communicate(LINE,"id-ID-ArdiNeural",rate="+4%",boundary="WordBoundary").stream():
                    if c["type"]=="audio": f.write(c["data"])
                    elif c["type"]=="WordBoundary":
                        words.append(dict(text=c["text"],start=c["offset"]/1e7,end=(c["offset"]+c["duration"])/1e7))
            need([normalize(w) for w in LINE.split()]==[normalize(w["text"]) for w in words],"Missing real word boundaries")
            return words
        except Exception:
            if i==2: raise
            await asyncio.sleep(4*(i+1))
def ass_time(s):
    t=round(s*100); return f"{t//360000}:{t//6000%60:02d}:{t//100%60:02d}.{t%100:02d}"
def audio():
    archive=ROOT/"toonstory.zip"
    need(hashlib.sha256(archive.read_bytes()).hexdigest()==ZIP_SHA,"Original source ZIP changed")
    fonts=OUT/"fonts"; fonts.mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as z:
        (fonts/"Poppins-Bold.ttf").write_bytes(z.read("toonstory/engine/fonts/Poppins-Bold.ttf"))
    raw=asyncio.run(synth()); start=max(0,raw[0]["start"]-.045); end=raw[-1]["end"]+.09
    speed=max(.84,(end-start)/5.61); need(speed<=1.45,"Narration does not fit pilot")
    run("ffmpeg","-v","error","-y","-i",OUT/"vo.mp3","-af",
        f"atrim=start={start:.7f}:end={end:.7f},asetpts=PTS-STARTPTS,atempo={speed:.7f}",
        "-ac","1","-ar",SR,"-c:a","pcm_s16le",OUT/"vo-trim.wav")
    v=read_wav(OUT/"vo-trim.wav"); offset=round(.12*SR)
    need(offset+len(v)<=N*SR//FPS,"Voice exceeds timeline")
    narration=np.zeros(round(DURATION*SR)); narration[offset:offset+len(v)]=v
    words=[dict(text=w,start=.12+(m["start"]-start)/speed,end=.12+(m["end"]-start)/speed) for w,m in zip(LINE.split(),raw)]
    rng=np.random.default_rng(1703); t=np.arange(len(narration))/SR
    bed=.027*np.convolve(rng.standard_normal(len(t)),np.ones(64)/64,mode="same")+.004*np.sin(2*np.pi*61*t)
    # Physical Foley synchronized to card insertion and machine rejection.
    for at,length,amp,hz,noise in [(1.98,.14,.06,190,.72),(2.38,.23,.045,880,.04),(2.63,.20,.043,660,.04),(4.05,.18,.027,130,.55)]:
        k=round(at*SR); m=min(round(length*SR),len(t)-k); tt=np.arange(m)/SR
        env=np.exp(-tt/(length/5))*np.minimum(1,tt/.007)
        bed[k:k+m]+=amp*env*((1-noise)*np.sin(2*np.pi*hz*tt)+noise*rng.standard_normal(m))
    write_wav(OUT/"narration.wav",narration); write_wav(OUT/"ambience.wav",bed)
    run("ffmpeg","-v","error","-y","-i",OUT/"narration.wav","-i",OUT/"ambience.wav",
        "-filter_complex","[0:a][1:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=8[a]",
        "-map","[a]","-ar",SR,"-t",DURATION,"-c:a","pcm_s16le",OUT/"mix.wav")
    ass="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Poppins,76,&H00FFFFFF,&H000000FF,&H001D1B22,&H60000000,-1,0,0,0,100,100,0,0,1,5,1,2,60,60,415,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    caps=[]
    for i in range(0,len(words),2):
        g=words[i:i+2]; a=g[0]["start"]; b=min(DURATION-.02,g[-1]["end"]+.075)
        if i+2<len(words): b=min(b,words[i+2]["start"]-.014)
        need(b>a,"Caption overlap")
        cap=dict(start=a,end=b,text=" ".join(w["text"] for w in g)); caps.append(cap)
        ass+=f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Default,,0,0,0,,{cap['text']}\n"
    (OUT/"captions.ass").write_text(ass,encoding="utf-8")
    dump("audio-timing.json",dict(voice="id-ID-ArdiNeural",words=words,captions=caps,tempo=speed))
def montage(paths,out):
    need(bool(paths),"Empty montage")
    w,h=216,384; cols=min(4,len(paths)); rows=(len(paths)+cols-1)//cols
    s=Image.new("RGB",(w*cols,(h+25)*rows),(27,31,36)); d=ImageDraw.Draw(s)
    for i,p in enumerate(paths):
        xy=(i%cols*w,i//cols*(h+25))
        with Image.open(p) as im: s.paste(im.convert("RGB").resize((w,h),Image.Resampling.LANCZOS),xy)
        d.text((xy[0]+6,xy[1]+h+5),p.stem,fill="white")
    s.save(out,quality=93)
def assemble():
    frames=OUT/"frames"; frames.mkdir(exist_ok=True)
    proofs=OUT/"proofs"; proofs.mkdir(exist_ok=True)
    seen=set(); records=[]
    gate_dir=ROOT/"s03-proof"/"s03-out"
    gate=json.loads((gate_dir/"proof-review.json").read_text())
    camera=json.loads((gate_dir/"insert-camera.json").read_text())
    validated=json.loads((gate_dir/"motion-all.json").read_text())
    need(gate["contact_gate_pass"] and gate["display_gate_pass"] and camera["gate_pass"],"Proof gate not passed")
    need(gate["head_topology"]["nonmanifold_edges"]==0 and gate["master_images"]==12 and gate["scene_proofs"]==6,"Proof incomplete")
    need([r["frame"] for r in validated]==list(range(1,N+1)),"Missing frozen pose records")
    folders=sorted((ROOT/"s03-shards").glob("*/"))
    need(len(folders)==3,"Expected exactly three render shards")
    for folder in folders:
        need(json.loads((folder/"insert-camera.json").read_text())==camera,"Frozen insert changed")
        records+=json.loads((folder/"motion.json").read_text())
        for p in folder.glob("*.png"):
            if p.stem.startswith("proof_"):
                with Image.open(p) as im: need(im.size==(720,1280),"Proof resolution")
                need(not (proofs/p.name).exists(),"Duplicate proof")
                shutil.copyfile(p,proofs/p.name); continue
            need(re.fullmatch(r"\d{4}",p.stem) is not None,"Unknown frame filename")
            k=int(p.stem); need(k not in seen,"Duplicate frame")
            seen.add(k); shutil.copyfile(p,frames/p.name)
    need(seen==set(range(1,N+1)),"Incomplete frame set")
    records.sort(key=lambda x:x["frame"]); need([x["frame"] for x in records]==list(range(1,N+1)),"Motion coverage")
    need({p.name for p in proofs.glob("*.png")}=={f"proof_{i:04d}.png" for i in (12,48,76,103,132,166)},"Proof coverage")
    # Recheck the rendered poses, not just the separate proof run.
    for actual,expected in zip(records,validated):
        need(actual["shot"]==expected["shot"] and actual["lens"]==expected["lens"],"Shot/lens drift")
        need(np.allclose(actual["camera"],expected["camera"],rtol=0,atol=1e-5),"Camera drift")
        need(abs(abs(float(np.dot(actual["rotation"],expected["rotation"])))-1)<1e-5,"Camera orientation drift")
        for k in ("contact_m","display_visible_fraction","display_projected_width","display_projected_height"):
            a,b=actual[k],expected[k]
            need((a is None and b is None) or (a is not None and b is not None and abs(a-b)<1e-4),"Rendered pose differs: "+k)
    timing=json.loads((OUT/"audio-timing.json").read_text())
    words=timing["words"]; caps=timing["captions"]
    need([normalize(w["text"]) for w in words]==[normalize(w) for w in LINE.split()],"Narration word mismatch")
    need([normalize(w) for c in caps for w in c["text"].split()]==[normalize(w["text"]) for w in words],"Caption word coverage")
    need(all(0<=w["start"]<w["end"]<=DURATION for w in words),"Word timing range")
    need(all(0<=c["start"]<c["end"]<=DURATION and 1<=len(c["text"].split())<=2 for c in caps),"Caption timing range")
    need(all(a["end"]<=b["start"] for a,b in zip(caps,caps[1:])),"Caption overlap")
    need((OUT/"vo.mp3").stat().st_size>1000 and np.max(np.abs(read_wav(OUT/"narration.wav")))>.01,"Real voice missing")
    prev=None; diffs=[]; angles=[]; flat=[]; freeze_runs=[]; start=None; framing=[]; jumps=[]
    for i,r in enumerate(records,1):
        with Image.open(frames/f"{i:04d}.png") as im:
            need(im.size==(540,960) and im.format=="PNG","Unexpected source format")
            a=np.array(im.convert("L").resize((64,112),Image.Resampling.BILINEAR),dtype=np.float32)
        if float(a.std())<2: flat.append(i)
        for key,(x,y,z) in r["focus"].items():
            if not (.06<=x<=.94 and .08<=y<=.95 and z>0): framing.append(dict(frame=i,subject=key,x=x,y=y))
        if prev is not None and i not in CUTS:
            d=float(np.abs(a-prev).mean()); diffs.append(d)
            if d>20: jumps.append(i)
            if d<.15: start=i if start is None else start
            elif start is not None:
                if i-start>=15: freeze_runs.append([start,i-1])
                start=None
            dot=abs(sum(a*b for a,b in zip(r["rotation"],records[i-2]["rotation"])))
            angles.append(math.degrees(2*math.acos(min(1,max(0,dot)))))
        else:
            if start is not None and i-start>=15: freeze_runs.append([start,i-1])
            start=None
        prev=a
    if start is not None and N+1-start>=15: freeze_runs.append([start,N])
    contacts=[r["contact_m"] for r in records if r["contact_m"] is not None]
    need(len(contacts)>=100,"Insufficient measured hand-to-card contact")
    inserts=[r for r in records if r["display_visible_fraction"] is not None]
    need(len(inserts)==42,"Missing insert frame measurements")
    need(max(contacts)<=.04,"Rendered contact gate failed")
    need(all(r["display_visible_fraction"]>=8/9 and r["display_projected_width"]>=.35 and r["display_projected_height"]>=.055 for r in inserts),"Rendered display gate failed")
    shutil.copyfile(gate_dir/"proof-review.json",OUT/"proof-review.json")
    shutil.copyfile(gate_dir/"insert-camera.json",OUT/"insert-camera.json")
    shutil.copyfile(gate_dir/"head-topology.json",OUT/"head-topology.json")
    motion=dict(verified_frames=N,intentional_cut_frames=list(CUTS),median_visual_delta=float(np.median(diffs)),
        blank_frames=flat,near_freeze_ranges=freeze_runs,large_delta_frames=jumps,max_camera_step_degrees=max(angles),
        max_ik_clamp_m=max(r["ik_error"] for r in records),held_card_contact_samples=len(contacts),
        max_card_contact_error_m=max(contacts),focus_framing_flags=framing)
    dump("motion-report.json",motion)
    montage(sorted(proofs.glob("*.png")),OUT/"pilot-contact-sheet.jpg")
    need(not flat,"Blank frames"); need(max(angles)<4,"Intra-shot camera rotation discontinuity")
    # Hand-contact tolerance and focus-center flags are reported for creative correction, not concealed.
    run("ffmpeg","-v","error","-y","-framerate",FPS,"-i",frames/"%04d.png","-i",OUT/"mix.wav",
        "-vf","scale=1080:1920:flags=lanczos,subtitles=s03-out/captions.ass:fontsdir=s03-out/fonts",
        "-map","0:v:0","-map","1:a:0","-c:v","libx264","-preset","medium","-crf",18,"-pix_fmt","yuv420p",
        "-c:a","aac","-b:a","192k","-t",DURATION,"-movflags","+faststart",OUT/"ToonStory-S03-Pilot.mp4")
    p=OUT/"ToonStory-S03-Pilot.mp4"
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-show_streams","-show_format","-of","json",str(p)],text=True))
    v=next(x for x in probe["streams"] if x["codec_type"]=="video"); a=next(x for x in probe["streams"] if x["codec_type"]=="audio")
    need((v["width"],v["height"],v["avg_frame_rate"],int(v["nb_read_frames"]))==(1080,1920,"30/1",N),"Video mismatch")
    need(a["codec_name"]=="aac" and abs(float(probe["format"]["duration"])-DURATION)<.08,"A/V mismatch")
    ff=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(p),"-vn","-af","loudnorm=I=-14:TP=-1.5:LRA=8:print_format=json","-f","null","-"],capture_output=True,text=True,check=True)
    loud=json.loads(re.findall(r'\{\s*"input_i".*?\}',ff.stderr,re.S)[-1])
    level,peak=float(loud["input_i"]),float(loud["input_tp"]); need(math.isfinite(level) and -20<=level<=-9 and peak<=.2,"Invalid audio")
    ff=subprocess.run(["ffmpeg","-hide_banner","-nostats","-i",str(OUT/"narration.wav"),"-af","silencedetect=noise=-45dB:d=0.8","-f","null","-"],capture_output=True,text=True,check=True)
    gaps=[float(s) for s in re.findall(r"silence_duration:\s*([\d.]+)",ff.stderr)]
    warnings=[]
    if max(contacts)>.04: warnings.append("Hand/card contact exceeds 4 cm; inspect actual proof.")
    if framing: warnings.append("Focus center outside safe framing; inspect actual proof.")
    if freeze_runs or jumps: warnings.append("Motion flags require playback review.")
    if gaps: warnings.append("Narration gaps >= 0.8 s.")
    qa=dict(status="technical_candidate_pass_creative_review_required",duration=DURATION,frames=N,fps=FPS,
        native_resolution=[540,960],output_resolution=[1080,1920],shot_count=3,
        integrated_lufs=level,true_peak_dbtp=peak,narration_pauses_over_0_8s=gaps,
        max_card_contact_error_m=max(contacts),min_display_visible_fraction=min(r["display_visible_fraction"] for r in inserts),
        min_display_projected_width=min(r["display_projected_width"] for r in inserts),
        min_display_projected_height=min(r["display_projected_height"] for r in inserts),
        verified_frozen_pose_count=N,warnings=warnings,creative_gate="Compare actual S03 vs S02 and original reference; no automatic promotion.")
    dump("qa.json",qa); print(json.dumps(qa,indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser(); p.add_argument("task",choices=["audio","assemble","master-sheet"]); a=p.parse_args()
    if a.task=="audio": audio()
    elif a.task=="assemble": assemble()
    else:
        images=sorted(OUT.glob("character_*.png"))+sorted(OUT.glob("expression_*.png"))
        need(len(images)==12,"Character master incomplete")
        montage(images,OUT/"character-master-sheet.jpg")
