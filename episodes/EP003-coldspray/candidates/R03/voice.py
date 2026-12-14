"""EP003: locked F1 voice, measured beat durations and ASR-assisted phrase timing."""
import sys,json,hashlib,math,wave,subprocess,tempfile
from pathlib import Path
import numpy as np
from huggingface_hub import snapshot_download
from supertonic import TTS
from faster_whisper import WhisperModel
root=Path(__file__).resolve().parents[4]
ep=root/"episodes"/"EP003-coldspray"
out=Path(sys.argv[1]).resolve();out.mkdir(parents=True,exist_ok=True)
spec=json.loads((ep/"preproduction/v1/script.json").read_text())
lock=json.loads((root/"engine/remotion/lab/monas_voice_lock.json").read_text())["tts"]
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def ff(*a):subprocess.run(["ffmpeg","-nostdin","-v","error","-y",*map(str,a)],stdin=subprocess.DEVNULL,check=True)
def save(p,x):
    with wave.open(str(p),"wb") as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(44100);w.writeframes(np.clip(x*32767,-32768,32767).astype("<i2").tobytes())
def read(p):
    with wave.open(str(p),"rb") as w:
        assert w.getnchannels()==1 and w.getframerate()==44100 and w.getsampwidth()==2
        return np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
model=Path(snapshot_download(repo_id=lock["repo"],revision=lock["revision"],allow_patterns=list(lock["sha256"])+["voice_styles/F1.json"]))
for f,h in lock["sha256"].items():assert sha(model/f)==h,f
assert sha(model/"voice_styles/F1.json")=="bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2"
tts=TTS(model="supertonic-3",model_dir=model,auto_download=False);style=tts.get_voice_style(voice_name="F1")
asr_dir=Path(snapshot_download(repo_id="Systran/faster-whisper-small",revision="536b0662742c02347bc0e980a01041f333bce120",allow_patterns=["config.json","model.bin","tokenizer.json","vocabulary.*","preprocessor_config.json"]))
asr=WhisperModel(str(asr_dir),device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
def norm(t):
    import re
    return re.findall(r"\w+",t.lower())
def wer(a,b):
    a,b=norm(a),norm(b);d=list(range(len(b)+1))
    for i,v in enumerate(a,1):
        row=[i]+[0]*len(b)
        for j,w in enumerate(b,1):row[j]=min(row[j-1]+1,d[j]+1,d[j-1]+(v!=w))
        d=row
    return d[-1]/max(1,len(a))
def gen(t,seed):
    np.random.seed(seed)
    with tempfile.TemporaryDirectory() as d:
        raw=Path(d)/"raw.wav";pcm=Path(d)/"pcm.wav"
        x,_=tts.synthesize(text=t,voice_style=style,lang="id",total_steps=18,speed=1.05)
        tts.save_audio(x,str(raw));ff("-i",raw,"-af","highpass=f=60,lowpass=f=12500","-ar",44100,"-ac",1,pcm);x=read(pcm)
    n=len(x)//441;rms=np.sqrt(np.mean(x[:n*441].reshape(n,441)**2,axis=1));active=np.flatnonzero(rms>max(.0016,float(rms.max())*.016))
    assert len(active)>3
    x=x[max(0,int(active[0]*441)-1985):min(len(x),int((active[-1]+1)*441)+1985)].copy()
    x*=min(.11/float(np.sqrt(np.mean(x*x))),.8/max(1e-6,float(np.max(np.abs(x)))),2)
    x[:176]*=np.linspace(0,1,176);x[-176:]*=np.linspace(1,0,176)
    return x

# Phrase boundaries are exact substrings of the director-approved draft.
from difflib import SequenceMatcher
phrases=[
 ["Logam yang aus ini bisa dibangun kembali","dengan semprotan serbuk logam, tanpa meleburkannya."],
 ["Namanya cold spray. Gas bertekanan","mempercepat serbuk melalui nosel. Gasnya bisa dipanaskan, tetapi partikelnya tetap padat."],
 ["Saat menghantam permukaan,","partikel memipih. Lapisan oksidanya pecah,","sehingga bagian logam yang terbuka dapat membentuk ikatan dengan permukaan."],
 ["Lintasan nosel berikutnya menambah lapisan baru.","Material yang hilang perlahan terisi, lalu permukaannya dapat dirapikan kembali."],
 ["Masalahnya, sisa oksida bisa terperangkap","di sambungan antarpartikel dan melemahkan ikatan."],
 ["Dalam eksperimen Cornell pada aluminium,","perlakuan panas terkontrol mengubah oksida terperangkap menjadi kristalin.","Antarmuka yang diuji menahan setidaknya empat kali tegangan saat antarmuka tanpa perlakuan itu gagal."],
 ["Hasil itu khusus kondisi eksperimen tersebut, bukan berarti semua komponen empat kali lebih kuat.","Logam bisa dibangun kembali, satu tumbukan demi satu tumbukan."]
]
assert len(phrases)==len(spec["beats"]) and sum(map(len,phrases))==16
def asr_words(p):
    pcm=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(p),"-ar","16000","-ac","1","-f","f32le","-"],stdin=subprocess.DEVNULL)
    seg,_=asr.transcribe(np.frombuffer(pcm,dtype=np.float32).copy(),language="id",beam_size=5,vad_filter=False,condition_on_previous_text=False,temperature=0,word_timestamps=True)
    rows=[];txt=[]
    for s in seg:
        txt.append(s.text.strip())
        for w in s.words or []:
            for token in norm(w.word):
                rows.append(dict(word=token,start=float(w.start),end=float(w.end),probability=float(w.probability)))
    return " ".join(txt),rows
frames=[];beat_frames=[];ledger=[];buffers=[];cursor=0;shot_rows=[];word_rows=[];unmatched=[]
for i,beat in enumerate(spec["beats"]):
    t=beat["vo"];assert norm(" ".join(phrases[i]))==norm(t),(i,t)
    p=out/f"voice-{i+1:02d}.wav";choices=[]
    for k in range(2):
        x=gen(t,2031+53*i+17*k);save(p,x);heard,rows=asr_words(p);score=wer(t,heard)
        choices.append((score,heard,rows,x))
        if score<=.10:break
    score,heard,rows,x=min(choices,key=lambda z:z[0]);save(p,x)
    lead=round(.08*44100);tail=round(.15*44100);n=math.ceil((lead+len(x)+tail)/735)
    assert 120<=n<=1500,(i,n)
    buf=np.zeros(n*735,np.float32);buf[lead:lead+len(x)]=x;buffers.append(buf);beat_frames.append(n)
    tokens=norm(t);heard_tokens=[z["word"] for z in rows]
    matches={}
    for b in SequenceMatcher(None,tokens,heard_tokens,autojunk=False).get_matching_blocks():
        for j in range(b.size):matches[b.a+j]=b.b+j
    assert len(matches)>=max(2,.60*len(tokens)),("ASR phrase coverage insufficient",i,score,len(matches))
    duration=len(x)/44100
    def word_time(k,which="start"):
        if k in matches:
            return min(duration,max(0,rows[matches[k]][which])),"asr_matched"
        ks=sorted(matches)
        lo=max((j for j in ks if j<k),default=-1);hi=min((j for j in ks if j>k),default=len(tokens))
        a=rows[matches[lo]]["end"] if lo>=0 else 0;b=rows[matches[hi]]["start"] if hi<len(tokens) else duration
        return min(duration,max(0,a+(b-a)*(k-lo)/(hi-lo))),"interpolated_unmatched_word"
    offsets=[0];boundaries=[];idx=0
    for j,phrase in enumerate(phrases[i][:-1]):
        idx+=len(norm(phrase));sec,method=word_time(idx)
        requested=round((lead+sec*44100)/735)
        actual=max(offsets[-1]+36,min(n-36*(len(phrases[i])-j-1),requested))
        if actual!=requested:method+="; constrained_minimum_36_frames"
        offsets.append(actual);boundaries.append(dict(next_word=tokens[idx],frame=cursor+actual,method=method))
        if method!="asr_matched":unmatched.append(dict(beat=beat["id"],word=tokens[idx],method=method))
    offsets.append(n)
    for j,phrase in enumerate(phrases[i]):
        count=offsets[j+1]-offsets[j];assert count>=36
        shot_rows.append(dict(id=f"S{len(frames)+1:02d}",beat=beat["id"],text=phrase,start_frame=cursor+offsets[j],end_frame_exclusive=cursor+offsets[j+1],frames=count))
        frames.append(count)
    for k,word in enumerate(tokens):
        sec,meth=word_time(k);end,em=word_time(k,"end")
        word_rows.append(dict(beat=beat["id"],word=word,start_frame=cursor+round((lead+sec*44100)/735),end_frame_exclusive=cursor+round((lead+max(sec,end)*44100)/735),method=meth,probability=rows[matches[k]]["probability"] if k in matches else None))
    ledger.append(dict(beat=beat["id"],text=t,transcribed=heard,wer=score,matched_words=len(matches),words=len(tokens),frames=n,start_frame=cursor,end_frame_exclusive=cursor+n,voice_sha256=sha(p),phrase_boundaries=boundaries))
    cursor+=n
    print("VOICE",beat["id"],n,score,len(matches),"/",len(tokens),heard,flush=True)
assert len(frames)==16
mean_wer=sum(x["wer"] for x in ledger)/len(ledger)
# Preserve measurements even when review is required; fail before rendering for poor ASR.
def bound(shot):return shot_rows[shot-1]["start_frame"],shot_rows[shot-1]["end_frame_exclusive"]
def event(beat,word,shot,lo_pad=3,hi_pad=3,which="start_frame"):
    row=next(x for x in word_rows if x["beat"]==beat and x["word"]==word)
    a,b=bound(shot);raw=row[which];f=max(a+lo_pad,min(b-hi_pad,raw))
    return f,dict(word=word,raw_frame=raw,frame=f,method=row["method"],clamped=f!=raw)
impact,ei=event("B03","menghantam",5,12,5)
deform,ed=event("B03","memipih",6,14,4,"end_frame_exclusive")
crack,ec=event("B03","pecah",6,10,4)
ts,et=event("B06","mengubah",13,4,12)
te,ee=event("B06","kristalin",13,18,3,"end_frame_exclusive")
te=max(ts+8,te);te=min(bound(13)[1]-2,te)
ratio,er=event("B06","empat",14,5,4)
events=dict(impact=impact,deformEnd=deform,oxideCrack=crack,transformStart=ts,transformEnd=te,ratioReveal=ratio)
assert impact<deform<bound(7)[0] and ts<te<bound(14)[0]
dry=np.concatenate(buffers);duration=len(dry)/44100
assert 35<=duration<=90,duration
# Original synthesized continuous underscore/ambience, no licensed external track claimed.
t=np.arange(len(dry),dtype=np.float64)/44100
bed=np.zeros(len(dry),np.float32)
for hz,amp in [(73.42,.0028),(110,.0024),(146.83,.0018),(220,.0012)]:
    bed+=(amp*np.sin(2*np.pi*hz*t+.35*np.sin(2*np.pi*.13*t))).astype(np.float32)
bed*=np.minimum(1,t/.12)*np.minimum(1,(duration-t)/.30)
rng=np.random.default_rng(3103)
# Low-level filtered texture, deterministic; not recorded factory audio.
noise=rng.standard_normal(len(dry)).astype(np.float32)
noise=np.convolve(noise,np.ones(27,dtype=np.float32)/27,mode="same")
amb=.0035*noise*np.minimum(1,t/.08)*np.minimum(1,(duration-t)/.2)
sfx=np.zeros_like(dry)
def cue(frame,hz,amp,seconds,decay):
    j=frame*735;k=min(round(seconds*44100),len(sfx)-j)
    if k<=0:return
    z=np.arange(k)/44100;env=np.minimum(1,z/.007)*np.exp(-z*decay)*np.minimum(1,(seconds-z)/.03)
    sfx[j:j+k]+=(amp*(np.sin(2*np.pi*hz*z)+.20*np.sin(2*np.pi*hz*2.7*z))*env).astype(np.float32)
cue(impact,105,.045,.20,20)
for f in [bound(8)[0]+round((bound(8)[1]-bound(8)[0])*u) for u in [.14,.36,.57,.79]]:cue(f,160,.016,.14,22)
cue(ratio,330,.018,.35,9)
# Subtle gas rush localized to shop and nozzle, fade ramps prevent reset clicks.
for shot in [1,2,3,4,9]:
    a,b=bound(shot);j=a*735;k=b*735;z=np.arange(k-j)/44100
    env=np.minimum(1,z/.12)*np.minimum(1,((k-j)/44100-z)/.15)
    sfx[j:k]+=(.014*noise[j:k]*env).astype(np.float32)
mix=.94*dry+bed+amb+sfx;mix*=min(1,.9/max(1e-6,float(np.max(np.abs(mix)))))
for name,arr in [("dry",dry),("music",bed),("ambience",amb),("sfx",sfx),("mix",mix)]:save(out/(name+".wav"),arr)
ff("-i",out/"mix.wav","-af","loudnorm=I=-14:TP=-2:LRA=9","-ar",44100,"-c:a","aac","-b:a","192k",out/"voice-mix.m4a")
audio_hash=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(out/"voice-mix.m4a"),"-map","0:a:0","-c","copy","-f","hash","-hash","sha256","-"],stdin=subprocess.DEVNULL,text=True)
(out/"audio-packets.sha256").write_text(audio_hash)
props=dict(shotFrames=frames,events=events)
(out/"props.json").write_text(json.dumps(props,separators=(",",":")))
report=dict(episode_id=spec["episode_id"],fps=60,total_frames=sum(frames),duration_seconds=duration,shot_frames=frames,beats=ledger,shots=shot_rows,words=word_rows,events=events,event_alignment=[ei,ed,ec,et,ee,er],unmatched_phrase_boundaries=unmatched,voice="F1",model_revision=lock["revision"],speed=1.05,atempo=1.0,alignment="ASR word timestamps and exact token match; unmatched boundaries explicitly estimated; not human-verified",human_review_pending=True,mean_wer=mean_wer)
(out/"timeline.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
# Six real motion windows, each chosen using measured shot boundaries or impact event.
def window(id,shot,count,center=.5):
    a,b=bound(shot);n=min(count,b-a);start=max(a,min(b-n,a+round((b-a)*center)-n//2));return dict(id=id,start=start,count=n)
windows=[window("opening",1,120,.5),window("nozzle",4,120,.45),dict(id="impact",start=max(bound(5)[0],impact-22),count=min(bound(6)[1],deform+28)-max(bound(5)[0],impact-22)),window("buildup",8,120,.52),window("oxide",13,100,.55),window("lab-result",14,100,.68)]
assert all(w["count"]>=24 and w["start"]+w["count"]<=sum(frames) for w in windows)
(out/"proof-matrix.json").write_text(json.dumps({"include":windows},separators=(",",":")))
# A complete candidate is addressable in shot-local chunks; full render is a separate post-proof request.
parts=[]
for s in shot_rows:
    k=math.ceil(s["frames"]/160)
    for j in range(k):
        a=s["start_frame"]+round(s["frames"]*j/k);b=s["start_frame"]+round(s["frames"]*(j+1)/k)
        parts.append(dict(id=f"{len(parts)+1:02d}",start=a,count=b-a,shot=s["id"]))
assert sum(p["count"] for p in parts)==sum(frames)
(out/"full-matrix.json").write_text(json.dumps({"include":parts},separators=(",",":")))
(out/"voice.sha256").write_text("".join(sha(p)+"  "+p.name+"\n" for p in sorted(out.iterdir()) if p.is_file() and p.name!="voice.sha256"))
print("MEASURED",duration,frames,"WER",mean_wer,flush=True)
if mean_wer>.18 or any(x["wer"]>.30 for x in ledger):raise SystemExit("F1 ASR gate requires review")
