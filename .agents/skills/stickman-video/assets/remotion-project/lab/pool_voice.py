"""MADEVERSE pool duo: measured new Indonesian preset, independent scripts, shared engine.
No proprietary API, voice cloning, inserted broadband noise or word truncation."""
import json,hashlib,subprocess,sys,shutil,wave,tempfile,math,re
from pathlib import Path
import numpy as np
from huggingface_hub import snapshot_download
from supertonic import TTS
from faster_whisper import WhisperModel
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
spec=json.loads(Path("public/scenes_madeverse_pool.json").read_text())
sr=44100;hop=441;FPS=60;SAMPLES=735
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


lock=json.loads(Path("lab/monas_voice_lock.json").read_text())["tts"]
names=["M1","M2","M3","F1"]
model_dir=Path(snapshot_download(repo_id=lock["repo"],revision=lock["revision"],allow_patterns=list(lock["sha256"])+["voice_styles/"+v+".json" for v in names]))
for rel,h in lock["sha256"].items():assert digest(model_dir/rel)==h,rel
voice_hash={v:digest(model_dir/"voice_styles"/(v+".json")) for v in names}
tts=TTS(model="supertonic-3",model_dir=model_dir,auto_download=False)
styles={v:tts.get_voice_style(voice_name=v) for v in names}
asr_repo="Systran/faster-whisper-small";asr_revision="536b0662742c02347bc0e980a01041f333bce120"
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

def generate(text,voice,split=False,speed=1.05,seed=1945):
    phrases=re.split(r"(?<=[.!?])\s+",text.strip()) if split else [text.strip()]
    parts=[]
    for i,q in enumerate(phrases):
        if not q:continue
        np.random.seed(seed+i)
        with tempfile.TemporaryDirectory() as d:
            raw=Path(d)/"raw.wav";pcm=Path(d)/"pcm.wav"
            x,_=tts.synthesize(text=q,voice_style=styles[voice],lang="id",total_steps=18,speed=speed)
            tts.save_audio(x,str(raw))
            ff("-i",raw,"-af","highpass=f=60,lowpass=f=12500","-ar",sr,"-ac",1,pcm)
            x=trim_ends(read(pcm));rms=float(np.sqrt(np.mean(x*x)));peak=float(np.max(np.abs(x)))
            assert rms>1e-5 and np.isfinite(rms)
            x*=min(.11/rms,.80/max(peak,1e-6),2.0)
            n=min(176,len(x)//2);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
            if parts:parts.append(np.zeros(round(.065*sr),np.float32))
            parts.append(x)
    x=np.concatenate(parts);x,removed=compress_pauses(x)
    return x,removed/sr
# Blind to voice ID in score: same Indonesian sample, independent ASR and
# gap proxy. Alternate preset required; M1 is control only.
sample="Bagaimana kolam renang dibangun dari tanah kosong? Beton dan baja menahan beban. Pompa mengalirkan air melalui filter, lalu mengembalikannya ke kolam."
casting=[];cast=out/"casting";cast.mkdir(exist_ok=True)
if (out/"casting.json").exists():
    prior_casting=json.loads((out/"casting.json").read_text())
    assert prior_casting["model"]["revision"]==lock["revision"] and prior_casting["voice_style_hashes"]==voice_hash and prior_casting["asr"]["revision"]==asr_revision
    casting=prior_casting["candidates"]
    for row in casting:assert digest(cast/(row["voice"]+".wav"))==row["sha256"]
    chosen=prior_casting["selected"]
    assert chosen=="F1"
    print("Reusing verified casting",chosen,flush=True)
else:
    for i,v in enumerate(names):
        x,removed=generate(sample,v,True,1.04,2026+i*17)
        file=cast/(v+".wav");save(file,x);a=transcribe(x,sample);q=stats(x)
        score=a["word_error_rate"]+.35*a["character_error_rate"]+.12*q["gaps_over_0_35_sec"]+.02*abs(len(x)/sr-9.6)
        casting.append({"voice":v,"sha256":digest(file),"preset_sha256":voice_hash[v],"asr":a,"quiet":q,"score":score})
        print("Casting",json.dumps(casting[-1],ensure_ascii=False),flush=True)
    chosen=min([v for v in casting if v["voice"]!="M1"],key=lambda v:v["score"])["voice"]
    (out/"casting.json").write_text(json.dumps({"selected":chosen,"control":"M1","model":lock,"voice_style_hashes":voice_hash,"asr":{"repo":asr_repo,"revision":asr_revision},"candidates":casting,"note":"Automatic ranking estimates pronunciation and pacing; human audition pending. No emotional quality claims."},ensure_ascii=False,indent=2))
matrix=[]
for profile,desc in spec["profiles"].items():
    dest=out/profile;dest.mkdir(exist_ok=True);stems=dest/"voice";stems.mkdir(exist_ok=True);raws=dest/"raw";raws.mkdir(exist_ok=True)
    if (dest/"input.sha256").exists() and (dest/"timeline.json").exists():
        for line in (dest/"input.sha256").read_text().splitlines():
            h,path=line.split("  ",1);assert digest(dest/path)==h,path
        t=json.loads((dest/"timeline.json").read_text())
        assert t["voice"]==chosen and len(t["scenes"])==6 and [z["text"] for z in t["scenes"]]==desc["scenes"]
        scene_frames=t["scene_frames"]
        for i,n in enumerate(scene_frames):
            a=sum(scene_frames[:i]);matrix.append({"variant":profile,"part":f"{i+1:02d}","frames":f"{a}-{a+n-1}","count":n})
        print("Reusing completed profile",profile,flush=True)
        continue
    inputs=[];reports=[]
    for i,text in enumerate(desc["scenes"]):
        candidates=[]
        for j,split in enumerate([False,True]):
            file=raws/(f"{i+1:02d}_{'phrases' if split else 'continuous'}.wav")
            if file.exists():
                x=read(file);removed=None
            else:
                x,removed=generate(text,chosen,split,1.05,2050+i*53+j*11);save(file,x)
            a=transcribe(x,text);q=stats(x)
            score=a["word_error_rate"]+.4*a["character_error_rate"]+.12*q["gaps_over_0_35_sec"]+.02*abs(len(x)/sr-9)
            candidates.append((score,x,{"file":file.name,"sha256":digest(file),"asr":a,"quiet":q,"split":split,"removed_quiet_sec":removed}))
        best=min(candidates,key=lambda a:a[0]);inputs.append(best[1]);reports.append({"id":i+1,"text":text,"selected":best[2],"candidates":[q[2] for q in candidates]})
    raw_seconds=sum(len(x) for x in inputs)/sr
    # Fit entire narration first, derive shot timing from actual WAVs.
    # Small natural gaps, fixed speaker, no cuts through words.
    target=max(47.0,min(58.8,raw_seconds+.84))
    factor=raw_seconds/(target-.84)
    if not .80<=factor<=1.27:raise RuntimeError(f"{profile} narration outside safe tempo: {factor}")
    fitted=[];scene_frames=[];ledger=[]
    for i,x in enumerate(inputs):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/"raw.wav";b=Path(d)/"fit.wav";save(a,x)
            ff("-i",a,"-af",f"atempo={factor:.9f}","-ar",sr,"-ac",1,b)
            y=read(b)
        lead=round(.045*sr);tail=round(.080*sr);n=math.ceil((len(y)+lead+tail)/SAMPLES)
        assert n>=300 and n<=900,(profile,i,n)
        y*=min(1,.82/max(.000001,float(np.max(np.abs(y)))))
        voicefile=stems/f"{i+1:02d}.wav";save(voicefile,y)
        buf=np.zeros(n*SAMPLES,np.float32);buf[lead:lead+len(y)]=y;fitted.append(buf);scene_frames.append(n)
        a=transcribe(y,desc["scenes"][i]);reports[i]["fitted_asr"]=a
        ledger.append({"scene":i+1,"text":desc["scenes"][i],"speech_samples":len(y),"frames":n,"voice_sha256":digest(voicefile),"lead_seconds":lead/sr,"tail_seconds":(n*SAMPLES-lead-len(y))/sr,"quiet":stats(y),"asr":a})
    N=sum(scene_frames)*SAMPLES;duration=N/sr
    assert 45<=duration<=60,(profile,duration)
    dry=np.concatenate(fitted);ts=np.arange(N,dtype=np.float32)/sr;music=np.zeros(N,np.float32);sfx=np.zeros(N,np.float32);silence=np.zeros(N,np.float32)
    chords=[(48,55,62,67),(45,52,60,64),(41,48,57,64),(43,50,59,62)]
    for k in range(math.ceil(duration/5)+1):
        start=k*5.1-.9;lo=max(0,int(start*sr));hi=min(N,int((start+7.1)*sr))
        if hi<=lo:continue
        a=ts[lo:hi]-start;env=np.minimum(1,np.maximum(0,a/1.1))*np.minimum(1,np.maximum(0,(7.1-a)/1.2))
        for note in chords[k%4]:music[lo:hi]+=(.0048 if profile=="C" else .0039)*np.sin(2*np.pi*(440*2**((note-69)/12))*a)*env
    music*=np.minimum(1,ts/.4)*np.minimum(1,(duration-ts)/.7)
    cursor=0;cutlist=[0];captions=[];events=[];counter=0
    def stamp(x):
        ms=max(0,round(x*1000));h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
    for i,n in enumerate(scene_frames):
        half=n//2;cutlist.extend([cursor+half,cursor+n]);ledger[i].update(start_frame=cursor,end_frame_exclusive=cursor+n)
        # Contact accents aligned to the end of each bounded installation phase.
        for end in [cursor+half,cursor+n]:
            pos=max(0,(end-22)*SAMPLES);m=min(round(.24*sr),N-pos);a=np.arange(m)/sr;hz=[96,260,380,140,450,230][i]
            sfx[pos:pos+m]+=.010*(np.sin(2*np.pi*hz*a)+.22*np.sin(2*np.pi*hz*2.41*a))*np.exp(-a*21)*np.minimum(1,a/.006)
            events.append({"frame":end-22,"kind":"phase_completion","scene":i+1})
        words=desc["scenes"][i].split();weights=[max(2,len(w.rstrip(".,?!:"))) for w in words];elapsed=ledger[i]["lead_seconds"]+cursor/FPS;dur=ledger[i]["speech_samples"]/sr;group=[];a=elapsed
        for w,k in zip(words,weights):
            if not group:a=elapsed
            group.append(w);elapsed+=dur*k/sum(weights)
            if len(group)>=6 or w.endswith((".","?","!")):
                counter+=1;captions.extend([str(counter),stamp(a)+" --> "+stamp(elapsed)," ".join(group),""]);group=[]
        if group:counter+=1;captions.extend([str(counter),stamp(a)+" --> "+stamp(elapsed)," ".join(group),""])
        cursor+=n
    mix=.92*dry+music+sfx;mix*=min(1,.91/max(.000001,float(np.max(np.abs(mix)))))
    for name,x in [("dry",dry),("music",music),("sfx",sfx),("ambience",silence),("mix",mix)]:save(dest/(name+".wav"),x)
    ff("-i",dest/"mix.wav","-af","loudnorm=I=-14:TP=-2:LRA=9","-ar",sr,"-c:a","aac","-b:a","192k",dest/"voice-mix.m4a")
    h=subprocess.check_output(["ffmpeg","-v","error","-i",str(dest/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"]).decode().strip()
    (dest/"audio-packets.sha256").write_text(h+"\n")
    props={"variant":profile,"sceneFrames":scene_frames,"title":spec["title"]}
    (dest/"props.json").write_text(json.dumps(props,ensure_ascii=False,indent=2))
    timeline={"profile":profile,"title":spec["title"],"fps":60,"total_frames":sum(scene_frames),"duration_seconds":duration,"scene_frames":scene_frames,"cuts":cutlist,"scenes":ledger,"events":events,"voice":chosen,"atempo":factor,"alignment":"proportional estimated subtitle timing; fitted speech independently screened","human_approved":False}
    (dest/"timeline.json").write_text(json.dumps(timeline,ensure_ascii=False,indent=2))
    (dest/"captions.srt").write_text("\n".join(captions)+"\n")
    audit={"voice":chosen,"model_revision":lock["revision"],"voice_style_sha256":voice_hash[chosen],"noise_generator_enabled":False,"ambience_peak":0.0,"raw_speech_seconds":raw_seconds,"duration":duration,"atempo":factor,"narration_coverage":sum(z["speech_samples"] for z in ledger)/N,"quiet":stats(dry),"mean_fitted_wer":sum(z["asr"]["word_error_rate"] for z in ledger)/6,"asr_revision":asr_revision,"scenes":reports,"note":"ASR is a screening proxy; human audition required."}
    (dest/"audio-audit.json").write_text(json.dumps(audit,ensure_ascii=False,indent=2));print("Voice audit",profile,json.dumps({k:v for k,v in audit.items() if k!="scenes"}),flush=True)
    shutil.copy2(out/"casting.json",dest/"casting.json");shutil.copy2("public/scenes_madeverse_pool.json",dest/"script.json")
    for i,n in enumerate(scene_frames):
        a=sum(scene_frames[:i]);matrix.append({"variant":profile,"part":f"{i+1:02d}","frames":f"{a}-{a+n-1}","count":n})
    files=[dest/"props.json",dest/"timeline.json",dest/"script.json",dest/"voice-mix.m4a",dest/"audio-packets.sha256",dest/"audio-audit.json",dest/"casting.json",dest/"captions.srt",dest/"dry.wav",dest/"mix.wav",*stems.glob("*.wav")]
    (dest/"input.sha256").write_text("".join(digest(x)+"  "+str(x.relative_to(dest))+"\n" for x in files))
(out/"matrix.json").write_text(json.dumps({"include":matrix},separators=(",",":")))
