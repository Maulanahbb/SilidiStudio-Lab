"""Two independent approved MADEVERSE presets: clean original M1 VO candidates, exact measured slots, no synthetic noise bed."""
import json,hashlib,subprocess,sys,shutil,wave,tempfile,math,re
from pathlib import Path
import numpy as np
from huggingface_hub import snapshot_download,HfApi
from supertonic import TTS
from faster_whisper import WhisperModel
src=Path(sys.argv[1]);out=Path(sys.argv[2]);spec=json.loads(Path(sys.argv[3]).read_text());profile=sys.argv[4]
assert profile in ("D","C")
out.mkdir(parents=True,exist_ok=True)
p=json.loads((src/"props.json").read_text());t=json.loads((src/"timeline.json").read_text())
sr=44100;N=round(59.1*sr);hop=441;bounds=[0,672,1452,2296,2996,3546]
assert p["fps"]==60 and p["totalFrames"]==3546 and len(p["scenes"])==5 and t["scene_bounds"]==bounds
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

# Use verified Supertonic model bytes. ASR is an independent stronger multilingual
# model than the previous tiny screening; store the resolved immutable revision.
lock=json.loads(Path("lab/monas_voice_lock.json").read_text())["tts"]
model_dir=Path(snapshot_download(repo_id=lock["repo"],revision=lock["revision"],allow_patterns=list(lock["sha256"])))
for rel,h in lock["sha256"].items():assert digest(model_dir/rel)==h,rel
np.random.seed(1945)
tts=TTS(model="supertonic-3",model_dir=model_dir,auto_download=False)
style=tts.get_voice_style(voice_name="M1")
asr_repo="Systran/faster-whisper-small";asr_revision=HfApi().model_info(asr_repo).sha
asr_dir=Path(snapshot_download(repo_id=asr_repo,revision=asr_revision,allow_patterns=["config.json","model.bin","tokenizer.json","vocabulary.*","preprocessor_config.json"]))
asr=WhisperModel(str(asr_dir),device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
def normalize(s):
    s=s.lower().replace("eiffel","eifel").replace("1800-an","seribu delapan ratusan").replace("1800an","seribu delapan ratusan")
    s=re.sub(r"\b1\s*(mm|milimeter)\b","satu milimeter",s)
    s=re.sub(r"\b2\b","dua",s);s=re.sub(r"\b4\b","empat",s)
    s=re.sub(r"\b18[., ]?038\b","delapan belas ribu tiga puluh delapan",s)
    s=re.sub(r"\b18\b","delapan belas",s)
    s=re.sub(r"\b(di|ke)\s+(?=(?:bangun|rakit|pasang|bor|potong|gambar|sambung|angkat|hitung|siap|satukan|gunakan|empat))",r"\1",s)
    return re.findall(r"\w+",s)
def edit(a,b):
    d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        row=[i]+[0]*len(b)
        for j,y in enumerate(b,1):row[j]=min(row[j-1]+1,d[j]+1,d[j-1]+(x!=y))
        d=row
    return d[-1]
def transcribe(x,expected):
    with tempfile.TemporaryDirectory() as d:
        f=Path(d)/"sample.wav";save(f,x)
        pcm=subprocess.check_output(["ffmpeg","-v","error","-i",str(f),"-ar","16000","-ac","1","-f","f32le","-"])
    segments,_=asr.transcribe(np.frombuffer(pcm,dtype=np.float32).copy(),language="id",beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0)
    heard=" ".join(q.text.strip() for q in segments);a,b=normalize(expected),normalize(heard)
    return {"expected":expected,"transcribed":heard,"word_error_rate":round(edit(a,b)/max(1,len(a)),4),"character_error_rate":round(edit("".join(a),"".join(b))/max(1,len("".join(a))),4)}
def fit(x,target):
    x=trim_ends(x);x,removed=compress_pauses(x)
    factor=len(x)/target
    if not .78<=factor<=1.28:return None
    with tempfile.TemporaryDirectory() as d:
        raw=Path(d)/"raw.wav";dst=Path(d)/"fit.wav";save(raw,x)
        for attempt in range(4):
            ff("-i",raw,"-af",f"atempo={factor:.9f}","-ar",sr,"-ac",1,dst)
            y=read(dst)
            if abs(len(y)-target)<=int(.018*sr):break
            factor*=len(y)/target
            if not .77<=factor<=1.29:return None
    if abs(len(y)-target)>int(.045*sr):return None
    # No aggressive denoiser, spectral gate, de-esser or broadband compressor.
    # Gain and short fades alone preserve the original consonant transients.
    rms=float(np.sqrt(np.mean(y*y)));peak=float(np.max(np.abs(y)))
    y*=min(.108/max(rms,1e-6),.80/max(peak,1e-6),2.0)
    fade=min(176,len(y)//2);y[:fade]*=np.linspace(0,1,fade);y[-fade:]*=np.linspace(1,0,fade)
    return y,factor,removed/sr
def generate(text,split,speed,seed):
    spoken=text.replace("Eiffel","Eifel").replace("crane","kren").replace("Crane","Kren")
    chunks=re.split(r"(?<=[.!?])\s+",spoken) if split else [spoken]
    chunks=[c.strip() for c in chunks if c.strip()]
    # Avoid tiny isolated fragments.
    parts=[]
    for c in chunks:
        if parts and len(c.split())<4:parts[-1]+=" "+c
        else:parts.append(c)
    result=[]
    for j,phrase in enumerate(parts):
        np.random.seed(seed+j)
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/"raw.wav";b=Path(d)/"light.wav"
            speech,_=tts.synthesize(text=phrase,voice_style=style,lang="id",total_steps=20,speed=speed)
            tts.save_audio(speech,str(a))
            ff("-i",a,"-af","highpass=f=60,lowpass=f=12500","-ar",sr,"-ac",1,b)
            x=trim_ends(read(b))
            r=float(np.sqrt(np.mean(x*x)));peak=float(np.max(np.abs(x)))
            assert r>1e-5 and np.isfinite(r)
            x*=min(.10/r,.80/max(peak,1e-6),2.0)
            fade=min(176,len(x)//2);x[:fade]*=np.linspace(0,1,fade);x[-fade:]*=np.linspace(1,0,fade)
            if result:result.append(np.zeros(round(.065*sr),np.float32))
            result.append(x)
    return np.concatenate(result),parts
dry=np.zeros(N,np.float32);ledger=[];reports=[];voice_entries=[]
stems=out/"voice";stems.mkdir(exist_ok=True);candidates=out/"voice_candidates";candidates.mkdir(exist_ok=True)
for i,(scene,template,prior) in enumerate(zip(spec["scenes"],p["scenes"],t["scenes"])):
    sid=scene["id"];text=scene["text"]
    assert text==prior["text"],"Locked script must not change during audio repair"
    lo=round(bounds[i]*sr/60);hi=round(bounds[i+1]*sr/60);lead=round(.035*sr);target=hi-lo-lead-round(.075*sr)
    baseline=src/prior["source_audio"];assert digest(baseline)==prior["sha256"]
    base=read(baseline);old_asr=transcribe(base,text)
    options=[]
    for j,(name,split,speed) in enumerate([("continuous",False,1.00),("phrase",True,1.035)]):
        x,parts=generate(text,split,speed,1945+i*79+j*13)
        raw=candidates/(sid+"_"+name+"_raw.wav");save(raw,x)
        fitted=fit(x,target)
        if fitted is None:
            options.append({"name":name,"valid":False,"reason":"duration outside existing tempo bounds","raw_sha256":digest(raw),"raw_seconds":len(x)/sr});continue
        y,factor,removed=fitted;f=candidates/(sid+"_"+name+"_fit.wav");save(f,y)
        a=transcribe(y,text);q=stats(y)
        score=a["word_error_rate"]+.40*a["character_error_rate"]+.10*abs(math.log(factor))+.16*q["gaps_over_0_35_sec"]
        options.append({"name":name,"valid":True,"file":f.name,"raw_file":raw.name,"sha256":digest(f),"raw_sha256":digest(raw),"speed":speed,"split":split,"parts":parts,"atempo":factor,"removed_quiet_seconds":removed,"score":score,"asr":a,"quiet":q})
    valid=[x for x in options if x["valid"]]
    # Baseline is retained as an explicit candidate, not a hidden provider fallback.
    # Prefer a fresh candidate whenever its independent recognition is comparable.
    if valid:
        best=min(valid,key=lambda q:q["score"])
    else:best=None
    if best is not None and (best["asr"]["word_error_rate"]<=old_asr["word_error_rate"]+.075 or best["asr"]["character_error_rate"]<=old_asr["character_error_rate"]+.035):
        name=sid+"_"+best["name"]+".wav";chosen=stems/name;shutil.copy2(candidates/best["file"],chosen)
        y=read(chosen);selected=best["name"];heard=best["asr"];factor=best["atempo"];raw_sha=best["raw_sha256"]
    else:
        name=sid+"_baseline_retained.wav";chosen=stems/name;shutil.copy2(baseline,chosen)
        y=read(chosen);selected="baseline_retained";heard=old_asr;factor=prior["additional_atempo"];raw_sha=prior["raw_voice_sha256"]
    assert len(y)+lead<=hi-lo-round(.02*sr),"Voice exceeds locked scene"
    dry[lo+lead:lo+lead+len(y)]=y
    duration=len(y)/sr;words=text.split();weights=np.array([max(2,len(w.rstrip(".,?!:"))) for w in words],float);cursor=lead/sr;timing=[]
    for w,k in zip(words,weights):
        a=cursor;cursor+=duration*k/weights.sum();timing.append({"word":w,"startSec":round(a,4),"endSec":round(cursor,4),"startMs":round(a*1000),"endMs":round(cursor*1000)})
    template.update(words=timing,cleanText=text,text=text,visualCues=[],sfxEvents=[],autoSfxEvents=[],sfxPublicPaths=[]);template.pop("audioPublicPath",None)
    row={"id":sid,"text":text,"start_frame":bounds[i],"end_frame_exclusive":bounds[i+1],"speech_samples":len(y),"source_audio":"voice/"+name,"sha256":digest(chosen),"raw_voice_sha256":raw_sha,"additional_atempo":factor,"speech_seconds":duration,"lead_seconds":lead/sr,"tail_seconds":(hi-lo-lead-len(y))/sr,"quiet_analysis":stats(y),"selected":selected}
    ledger.append(row);voice_entries.append({"id":sid,"file":name,"sha256":digest(chosen),"duration":duration,"selected":selected,"raw_voice_sha256":raw_sha})
    reports.append({"id":sid,"baseline":old_asr,"candidates":options,"selected":selected,**heard,"review_required":heard["word_error_rate"]>0 or selected=="baseline_retained"})
    print(json.dumps({"scene":sid,"old_wer":old_asr["word_error_rate"],"selected":selected,"new_wer":heard["word_error_rate"],"duration":duration},ensure_ascii=False),flush=True)
p.update(captionStyle="none");(out/"props.json").write_text(json.dumps(p,ensure_ascii=False,indent=2))
# Clean tonal bed and contact sounds, no stochastic noise, no continuous hum or wind layer.
ts=np.arange(N,dtype=np.float32)/sr;music=np.zeros(N,np.float32);sfx=np.zeros(N,np.float32);ambience=np.zeros(N,np.float32)
chords=[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)]
for k in range(13):
    start=k*5.4-1;end=start+7.5;lo=max(0,int(start*sr));hi=min(N,int(end*sr))
    if hi<=lo:continue
    a=ts[lo:hi]-start;env=np.minimum(1,np.maximum(0,a/1.3))*np.minimum(1,np.maximum(0,(end-start-a)/1.5))
    for n in chords[k%4]:music[lo:hi]+=.0042*np.sin(2*np.pi*(440*2**((n-69)/12))*a)*env
music*=np.minimum(1,ts/.55)*np.minimum(1,(N/sr-ts)/.8)
for k,f in enumerate([56,108,174,226,304,478,568,631,705,710,788,842,902,949,996,1052,1102,1138,1255,1373,1489,1570,1604,1623]):
    pos=f*1470;n=min(int(.22*sr),N-pos);a=np.arange(n)/sr;hz=210+(k%5)*17
    sfx[pos:pos+n]+=.012*(np.sin(2*np.pi*hz*a)+.25*np.sin(2*np.pi*hz*2.91*a))*np.exp(-a*26)*np.minimum(1,a/.004)
mix=.92*dry+music+sfx;mix*=min(1,.92/max(1e-8,float(np.max(np.abs(mix)))))
for name,x in [("dry",dry),("music",music),("ambience",ambience),("sfx",sfx),("mix",mix)]:save(out/(name+".wav"),x)
# D retains selectable subtitles (estimated word timing), no overlay blockage.
def stamp(x):
    ms=max(0,round(x*1000));h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
lines=[];counter=0
for i,s in enumerate(p["scenes"]):
    group=[];groups=[]
    for w in s["words"]:
        group.append(w)
        if len(group)>=6 or sum(len(q["word"])+1 for q in group)>=39 or w["word"].endswith((".","?","!")):groups.append(group);group=[]
    if group:groups.append(group)
    for g in groups:
        counter+=1;start=bounds[i]/60
        lines.extend([str(counter),stamp(start+g[0]["startSec"])+" --> "+stamp(start+g[-1]["endSec"])," ".join(q["word"] for q in g),""])
(out/"captions.srt").write_text("\n".join(lines)+"\n",encoding="utf-8")
ff("-i",out/"mix.wav","-af","loudnorm=I=-14:TP=-2:LRA=9","-ar",sr,"-c:a","aac","-b:a","192k",out/"voice-mix.m4a")
h=subprocess.check_output(["ffmpeg","-v","error","-i",str(out/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"]).decode().strip()
(out/"audio-packets.sha256").write_text(h+"\n")
t.update(scenes=ledger,provider="local-supertonic-3",alignment="estimated proportional; fitted-stem ASR is recognition check, not forced alignment",audio="clean VO, quiet tonal music and contact effects; noise bed disabled; candidate selection documented",audition_approved=False,approved_visual_preset=profile)
(out/"timeline.json").write_text(json.dumps(t,ensure_ascii=False,indent=2))
vr={"provider":"local-supertonic-3","sdk":"1.3.1","revision":lock["revision"],"model_lock":lock,"voice":"M1","language":"id","new_candidate_steps":20,"new_candidate_processing":"highpass 60 Hz; lowpass 12.5 kHz; gain; short fades; bounded pitch-preserving fit","scenes":voice_entries,"audition_approved":False}
(out/"voice_report.json").write_text(json.dumps(vr,ensure_ascii=False,indent=2))
ar={"model":{"repo":asr_repo,"revision":asr_revision},"language":"id","status":"completed","normalization":"punctuation, selected number spellings, Eiffel spelling and Indonesian orthographic prefixes; same for baseline and candidates","note":"same stronger independent ASR on actual fitted audio; errors are review candidates, not proof of phonetic defects","scenes":reports}
(out/"pronunciation_asr.json").write_text(json.dumps(ar,ensure_ascii=False,indent=2))
old=read(src/"dry.wav");pacing={"old":stats(old),"new":stats(dry),"narration_stem_coverage_pct":100*sum(q["speech_seconds"] for q in ledger)/59.1,"max_inter_stem_gap_sec":max(ledger[i]["tail_seconds"]+ledger[i+1]["lead_seconds"] for i in range(4)),"word_count":sum(len(q["text"].split()) for q in ledger),"new_candidates_selected":sum(q["selected"]!="baseline_retained" for q in ledger),"baseline_retained":sum(q["selected"]=="baseline_retained" for q in ledger)}
(out/"pacing-audit.json").write_text(json.dumps(pacing,ensure_ascii=False,indent=2))
rms=lambda x:float(np.sqrt(np.mean(x*x)))
aud={"profile":profile,"noise_generator_enabled":False,"ambience_peak":float(np.max(np.abs(ambience))),"music_rms":rms(music),"sfx_rms":rms(sfx),"dry_rms":rms(dry),"mix_peak":float(np.max(np.abs(mix))),"baseline_mean_normalized_wer":sum(q["baseline"]["word_error_rate"] for q in reports)/len(reports),"selected_mean_normalized_wer":sum(q["word_error_rate"] for q in reports)/len(reports),"review_required":any(q["review_required"] for q in reports),"note":"Noise-source removal verified in generated stems, not claim zero TTS artifacts or human listening."}
assert aud["ambience_peak"]==0 and aud["mix_peak"]<=.921
(out/"audio-refine-audit.json").write_text(json.dumps(aud,ensure_ascii=False,indent=2))
print("Audio refinement",json.dumps(aud,ensure_ascii=False),flush=True)
