"""Fresh shared M1 narration. Fit measured stems to existing safe action windows; never cut words."""
import json,hashlib,subprocess,sys,shutil,wave,tempfile,math
from pathlib import Path
import numpy as np
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
p=json.loads((src/"props.json").read_text());t=json.loads((src/"timeline.json").read_text())
spec=json.loads(Path("public/scenes_madeverse_dna_eiffel.json").read_text())
vr=json.loads(Path("output/cloud-report/voice_report.json").read_text())
manifest=json.loads(Path("output/audio/tts-manifest.json").read_text())
assert p["fps"]==60 and p["totalFrames"]==3546 and len(p["scenes"])==5 and manifest["activeProvider"]=="local-supertonic-3"
sr=44100;N=round(59.1*sr);hop=441;bounds=[0,672,1452,2296,2996,3546]
assert t["scene_bounds"]==bounds
def digest(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
def ff(*args):subprocess.run(["ffmpeg","-v","error","-y",*map(str,args)],check=True)
def read(path):
    with wave.open(str(path),"rb") as w:
        assert w.getnchannels()==1 and w.getsampwidth()==2 and w.getframerate()==sr
        return np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
def save(path,x):
    with wave.open(str(path),"wb") as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(np.clip(x*32767,-32768,32767).astype("<i2").tobytes())
def quiet_runs(x):
    n=len(x)//hop
    if n==0:return []
    rms=np.sqrt(np.mean(x[:n*hop].reshape(n,hop)**2,axis=1))
    quiet=rms<max(.0016,float(rms.max())*.016)
    edges=np.flatnonzero(np.diff(np.r_[False,quiet,False].astype(np.int8)))
    return [(int(a*hop),int(b*hop)) for a,b in edges.reshape(-1,2)]
def compress_pauses(x):
    # Remove only the middle of sustained near-silence, with small equal-power
    # fades. Retain breathing/prosody; no word-level silence gating.
    keep=int(.16*sr);cut=int(.32*sr)
    chunks=[];cursor=0;removed=0
    for a,b in quiet_runs(x):
        if a==0 or b>=len(x)-hop or b-a<cut:continue
        lo=a+keep//2;hi=b-keep//2
        if hi<=lo:continue
        fade=min(220,lo-cursor,len(x)-hi)
        part=x[cursor:lo].copy()
        if fade>0:part[-fade:]*=np.linspace(1,0,fade)
        chunks.append(part);cursor=hi;removed+=hi-lo
    chunks.append(x[cursor:].copy())
    return np.concatenate(chunks),removed
def trim_ends(x):
    qr=quiet_runs(x)
    lo=qr[0][1]-int(.045*sr) if qr and qr[0][0]==0 else 0
    hi=qr[-1][0]+int(.045*sr) if qr and qr[-1][1]>=len(x)-hop else len(x)
    return x[max(0,lo):min(len(x),hi)].copy()
def stats(x):
    runs=quiet_runs(x);dur=[(b-a)/sr for a,b in runs]
    return {"duration_sec":len(x)/sr,"longest_low_energy_gap_sec":round(max(dur,default=0),3),"gaps_over_0_35_sec":sum(v>.35 for v in dur),"low_energy_sec":round(sum(dur),3),"threshold":"10ms RMS below max(-56dBFS, 1.6% peak RMS); proxy not phonetic VAD"}
dry=np.zeros(N,np.float32);ledger=[];stems=out/"voice";stems.mkdir(exist_ok=True);orig=out/"original_stems";orig.mkdir(exist_ok=True)
for i,(scene,template) in enumerate(zip(spec["scenes"],p["scenes"])):
    sid=scene["id"];name=manifest["scenes"][sid]["audioFileName"];source=Path("output/audio")/name
    expected=next(r["sha256"] for r in vr["scenes"] if r["id"]==sid);assert digest(source)==expected
    shutil.copy2(source,orig/name)
    x=trim_ends(read(source));x,removed=compress_pauses(x)
    start=round(bounds[i]*sr/60);end=round(bounds[i+1]*sr/60)
    lead=round(.035*sr);tail=round(.075*sr);target=end-start-lead-tail
    # Only pitch-preserving time adjustment. Iterate using real output sample counts.
    factor=len(x)/target
    if not .78<=factor<=1.28:raise RuntimeError(f"{sid}: measured pacing {factor:.3f} outside bounded .78..1.28; rewrite rather than clip")
    with tempfile.TemporaryDirectory() as d:
        raw=Path(d)/"trim.wav";fit=Path(d)/"fit.wav";save(raw,x)
        y=None
        for attempt in range(4):
            ff("-i",raw,"-af",f"atempo={factor:.9f}","-ar",sr,"-ac",1,fit)
            y=read(fit)
            if abs(len(y)-target)<=int(.023*sr):break
            factor*=len(y)/target
            if not .77<=factor<=1.29:raise RuntimeError("Fit tempo outside safety bound: "+sid)
    assert y is not None
    if len(y)>end-start-lead-int(.025*sr) or abs(len(y)-target)>int(.055*sr):raise RuntimeError("Speech cannot fit safe window: "+sid)
    # Conservative gain normalization, no clipping and no inserted noise.
    rms=float(np.sqrt(np.mean(y*y)));peak=float(np.max(np.abs(y)));y*=min(.115/max(rms,1e-6),.80/max(peak,1e-6),1.6)
    fade=min(220,len(y)//2);y[:fade]*=np.linspace(0,1,fade);y[-fade:]*=np.linspace(1,0,fade)
    f=stems/name;save(f,y);dry[start+lead:start+lead+len(y)]=y
    words=scene["text"].split();weights=np.array([max(2,len(w.rstrip(".,?!:"))) for w in words],dtype=float);cursor=lead/sr;dur=len(y)/sr
    word_timings=[]
    for w,k in zip(words,weights):
        a=cursor;cursor+=dur*k/weights.sum();word_timings.append({"word":w,"startSec":round(a,4),"endSec":round(cursor,4),"startMs":round(a*1000),"endMs":round(cursor*1000)})
    template.update(id=sid,text=scene["text"],cleanText=scene["text"],words=word_timings,visualCues=[],sfxEvents=[],autoSfxEvents=[],sfxPublicPaths=[])
    template.pop("audioPublicPath",None)
    row={"id":sid,"text":scene["text"],"start_frame":bounds[i],"end_frame_exclusive":bounds[i+1],"speech_samples":len(y),"source_audio":"voice/"+name,"sha256":digest(f),"raw_voice_sha256":expected,"additional_atempo":factor,"speech_seconds":dur,"lead_seconds":lead/sr,"tail_seconds":(end-start-lead-len(y))/sr,"removed_quiet_seconds":removed/sr,**{"quiet_analysis":stats(y)}}
    ledger.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
p.update(title=spec["meta"]["title"],captionStyle="none")
(out/"props.json").write_text(json.dumps(p,ensure_ascii=False,indent=2))
# Same continuous original synthesized score design, shared verbatim across three comparisons.
ts=np.arange(N,dtype=np.float32)/sr;bed=np.zeros(N,np.float32)
chords=[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)]
for k in range(13):
    start=k*5.4-1;end=start+7.5;lo=max(0,int(start*sr));hi=min(N,int(end*sr))
    if hi<=lo:continue
    a=ts[lo:hi]-start;env=np.minimum(1,np.maximum(0,a/1.3))*np.minimum(1,np.maximum(0,(end-start-a)/1.5))
    for n in chords[k%4]:bed[lo:hi]+=.008*np.sin(2*np.pi*(440*2**((n-69)/12))*a)*env
bed*=np.minimum(1,ts/.7)*np.minimum(1,(N/sr-ts)/1.0)
music=bed.copy()
rng=np.random.default_rng(1889)
white=rng.standard_normal(N).astype(np.float32)
air=np.convolve(white,np.ones(131,dtype=np.float32)/131,mode="same")
air*=.009/max(1e-8,float(np.sqrt(np.mean(air*air))))
ambience=air*(.55+.25*np.sin(2*np.pi*.137*ts))+.002*np.sin(2*np.pi*62*ts)
ambience*=np.minimum(1,ts/.35)*np.minimum(1,(N/sr-ts)/.65)
sfx=np.zeros(N,np.float32)
for k,pos in enumerate(range(0,N,int(.48*sr))):
    n=min(int(.22*sr),N-pos);a=np.arange(n)/sr
    amp=.006*(.7+.3*pos/N)*(1 if k%4==0 else .55)
    music[pos:pos+n]+=amp*(np.sin(2*np.pi*(64*a-14*a*a))+.25*np.sin(2*np.pi*128*a))*np.exp(-a*18)*np.minimum(1,a/.005)
for k,f in enumerate([56,108,174,226,304,478,568,631,705,710,788,842,902,949,996,1052,1102,1138,1255,1373,1489,1570,1604,1623]):
    pos=f*1470;n=min(int(.28*sr),N-pos);a=np.arange(n)/sr;hz=210+(k%5)*17
    sfx[pos:pos+n]+=.021*(np.sin(2*np.pi*hz*a)+.36*np.sin(2*np.pi*(hz*2.91)*a)+.14*rng.standard_normal(n))*np.exp(-a*24)*np.minimum(1,a/.003)
for fa,fb in [(746,836),(864,984),(1016,1118)]:
    lo=fa*1470;hi=fb*1470;a=np.arange(hi-lo)/sr;dur=(hi-lo)/sr
    env=np.minimum(1,a/.3)*np.minimum(1,(dur-a)/.3)
    sfx[lo:hi]+=.005*(np.sin(2*np.pi*46*a)+.30*np.sin(2*np.pi*92*a))*(.6+.4*np.sin(2*np.pi*3.1*a))*env
mix=.85*dry+music+ambience+sfx;mix*=min(1,.9/max(1e-8,float(np.max(np.abs(mix)))))
save(out/"dry.wav",dry);save(out/"music.wav",music);save(out/"ambience.wav",ambience);save(out/"sfx.wav",sfx);save(out/"mix.wav",mix)
# Selectable subtitles; timing is proportional to measured speech, not forced alignment.
def srt_time(x):
    ms=max(0,round(x*1000));h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
captions=[];counter=0
for i,s in enumerate(p["scenes"]):
    words=s["words"];start=bounds[i]/60;groups=[];group=[]
    for w in words:
        group.append(w)
        if len(group)>=6 or sum(len(q["word"])+1 for q in group)>=39 or w["word"].endswith((".","?","!")):
            groups.append(group);group=[]
    if group:groups.append(group)
    for g in groups:
        counter+=1;a=start+g[0]["startSec"];b=start+g[-1]["endSec"]
        captions.extend([str(counter),srt_time(a)+" --> "+srt_time(b)," ".join(q["word"] for q in g),""])
(out/"captions.srt").write_text("\n".join(captions)+"\n",encoding="utf-8")
ff("-i",out/"mix.wav","-af","loudnorm=I=-14:TP=-2:LRA=9","-ar",sr,"-c:a","aac","-b:a","192k",out/"voice-mix.m4a")
h=subprocess.check_output(["ffmpeg","-v","error","-i",str(out/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"]).decode().strip()
(out/"audio-packets.sha256").write_text(h+"\n")
t.update(scenes=ledger,provider=manifest["activeProvider"],alignment="estimated proportional; not acoustic forced alignment",audio="independent Brand DNA D M1 narration and tactile mix",audition_approved=False,brand_profile="MADEVERSE DNA v1.0 experimental",bank_id="02",bank_episode="EP.008")
(out/"timeline.json").write_text(json.dumps(t,ensure_ascii=False,indent=2))
shutil.copy2("output/cloud-report/voice_report.json",out/"voice_report.json")
if Path("output/cloud-report/pronunciation_asr.json").exists():shutil.copy2("output/cloud-report/pronunciation_asr.json",out/"pronunciation_asr.json")
old=read(src/"dry.wav");report={"old":stats(old),"new":stats(dry),"narration_stem_coverage_pct":100*sum(x["speech_seconds"] for x in ledger)/59.1,"max_inter_stem_gap_sec":max(ledger[i]["tail_seconds"]+ledger[i+1]["lead_seconds"] for i in range(4)),"word_count":sum(len(x["text"].split()) for x in ledger),"target":"short natural pauses; long near-silence gaps flagged, not literal zero silence","asr_scope":"original cleaned stems before bounded time fit; human audition pending"}
(out/"pacing-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2));print("Pacing",json.dumps(report,ensure_ascii=False))
