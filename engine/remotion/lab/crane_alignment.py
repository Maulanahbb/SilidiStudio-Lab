"""Indonesian CTC forced alignment using the same Wav2Vec2 language model
listed by WhisperX; independent implementation, no claim that WhisperX package ran.
Use actual fitted WAV stems and known script. Preserve estimates if alignment fails."""
import os,sys,json,hashlib,subprocess,re,math
from pathlib import Path
import numpy as np
import torch
from transformers import AutoProcessor,AutoModelForCTC
from huggingface_hub import HfApi,snapshot_download
root=Path(sys.argv[1]);repo="cahya/wav2vec2-large-xlsr-indonesian"
torch.set_num_threads(3)
rev=HfApi().model_info(repo).sha
model_dir=Path(snapshot_download(repo_id=repo,revision=rev,allow_patterns=["config.json","pytorch_model.bin","preprocessor_config.json","vocab.json","tokenizer_config.json","special_tokens_map.json","README.md"]))
processor=AutoProcessor.from_pretrained(str(model_dir),trust_remote_code=False)
model=AutoModelForCTC.from_pretrained(str(model_dir),trust_remote_code=False).eval()
vocab=processor.tokenizer.get_vocab();blank=model.config.pad_token_id;delimiter=processor.tokenizer.word_delimiter_token
def stamp(t):
    ms=max(0,round(t*1000));h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
def align(wav,text):
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(wav),"-ar","16000","-ac","1","-f","f32le","-"])
    a=np.frombuffer(raw,dtype=np.float32).copy();original=text.split()
    words=[re.sub("[^a-z]","",w.lower().replace("crane","kren")) for w in original]
    tokens=[];owners=[]
    for i,w in enumerate(words):
        if not w:raise RuntimeError("empty normalized word")
        if i:tokens.append(vocab[delimiter]);owners.append(-1)
        for c in w:
            v=c if c in vocab else c.upper()
            if v not in vocab:raise RuntimeError("unknown char "+c)
            tokens.append(vocab[v]);owners.append(i)
    inp=processor(a,sampling_rate=16000,return_tensors="pt")
    with torch.inference_mode():lp=model(inp.input_values).logits[0].log_softmax(-1).cpu().numpy()
    T,V=lp.shape;states=np.full(2*len(tokens)+1,blank,dtype=np.int64);states[1::2]=tokens;S=len(states)
    if T<len(tokens):raise RuntimeError("insufficient CTC frames")
    # Viterbi path with mandatory blanks between repeated tokens.
    dp=np.full(S,-np.inf);dp[0]=lp[0,blank];dp[1]=lp[0,states[1]];prev=np.zeros((T,S),dtype=np.int8)
    skip=np.zeros(S,bool);skip[2:]=(states[2:]!=blank)&(states[2:]!=states[:-2])
    for t in range(1,T):
        same=dp;one=np.r_[-np.inf,dp[:-1]];two=np.r_[-np.inf,-np.inf,dp[:-2]];two=np.where(skip,two,-np.inf)
        choices=np.stack([same,one,two]);ix=np.argmax(choices,axis=0);prev[t]=ix;dp=choices[ix,np.arange(S)]+lp[t,states]
    pos=S-1 if dp[-1]>=dp[-2] else S-2
    if not np.isfinite(dp[pos]):raise RuntimeError("no CTC path")
    track=np.empty(T,np.int32)
    for t in range(T-1,-1,-1):
        track[t]=pos
        if t:pos=int(pos)-int(prev[t,pos])
    secs=len(a)/16000;scale=secs/T;rows=[]
    for i,w in enumerate(original):
        state_indices=[2*j+1 for j,owner in enumerate(owners) if owner==i]
        k=np.flatnonzero(np.isin(track,state_indices))
        if not len(k):raise RuntimeError("missing word "+w)
        conf=float(np.exp(np.mean(lp[k,states[track[k]]])))
        rows.append({"word":w,"start":round(k[0]*scale,4),"end":round((k[-1]+1)*scale,4),"mean_token_probability":round(conf,4)})
    return rows
for v in ["C","D"]:
    d=root/v;t=json.loads((d/"timeline.json").read_text());rows=[];lines=[];n=0;err=[]
    for i,s in enumerate(t["scenes"]):
        try:
            a=align(d/"voice"/f"{i+1:02d}.wav",s["text"])
            base=s["start_frame"]/60+s["lead_seconds"]
            for w in a:w["start"]+=base;w["end"]+=base
            group=[]
            for w in a:
                group.append(w)
                if len(group)>=6 or w["word"].endswith((".","?","!")):
                    n+=1;lines.extend([str(n),stamp(group[0]["start"])+" --> "+stamp(group[-1]["end"])," ".join(x["word"] for x in group),""]);group=[]
            if group:n+=1;lines.extend([str(n),stamp(group[0]["start"])+" --> "+stamp(group[-1]["end"])," ".join(x["word"] for x in group),""])
            rows.append({"scene":i+1,"words":a,"mean_token_probability":sum(x["mean_token_probability"] for x in a)/len(a),"review_required":any(x["mean_token_probability"]<.35 for x in a)})
        except Exception as e:err.append({"scene":i+1,"error":str(e)})
    status="ctc_aligned" if not err and len(rows)==6 else "estimated_retained"
    if status=="ctc_aligned":(d/"captions.srt").write_text("\n".join(lines)+"\n")
    t["alignment"]=status+"; known-text CTC timestamps, human review required"
    (d/"timeline.json").write_text(json.dumps(t,ensure_ascii=False,indent=2))
    report={"model":repo,"revision":rev,"license":"Apache-2.0 model card","status":status,"method":"CTC Viterbi using Indonesian model listed by WhisperX, not WhisperX runtime","scenes":rows,"errors":err,"review_required":True,"weights_sha256":hashlib.sha256((model_dir/"pytorch_model.bin").read_bytes()).hexdigest()}
    (d/"alignment-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    paths=[line.split("  ",1)[1] for line in (d/"input.sha256").read_text().splitlines()]+["alignment-audit.json"]
    (d/"input.sha256").write_text("".join(hashlib.sha256((d/p).read_bytes()).hexdigest()+"  "+p+"\n" for p in paths))
    print("ALIGN",v,status,len(rows),err,flush=True)
