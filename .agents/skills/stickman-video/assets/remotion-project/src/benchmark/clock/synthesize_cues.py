"""Reusable cue synthesis helper derived from the successful V4 Supertonic run.

This wrapper is NEW: syntax/CLI tested in packaging, real synthesis requires
separate network/model/runtime verification. Never falls back to another TTS.
"""
from pathlib import Path
import argparse, json, hashlib, math, subprocess, re, difflib

def parse():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cues', type=Path, required=True)
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--model-dir', type=Path, help='Use local pinned model directory instead of downloading')
    p.add_argument('--skip-asr', action='store_true', help='All caption timings marked estimated')
    p.add_argument('--speed', type=float, default=1.08)
    p.add_argument('--tempo', type=float, default=1.22)
    p.add_argument('--refinement-tempo', type=float, default=1.0554089709762533)
    return p.parse_args()

def main():
    args = parse()
    import numpy as np
    import soundfile as sf
    from huggingface_hub import snapshot_download
    from supertonic import TTS
    root = Path(__file__).resolve().parent
    lock = json.loads((root/'model-lock.json').read_text())
    data = json.loads(args.cues.read_text(encoding='utf-8'))
    cues = data['cues']; lang = data.get('language','en'); voice = data.get('voice','M1')
    if not cues or len(cues)>100 or any(not all(isinstance(c.get(k),str) and c[k].strip() for k in ('key','world','text')) for c in cues):
        raise ValueError('Expected 1-100 valid nonempty cue objects')
    if len({c['key'] for c in cues}) != len(cues): raise ValueError('Cue keys must be unique')
    if voice != 'M1': raise ValueError('Only M1 is currently hash-locked. Verify a new preset in a separate release first.')
    if not (0.5 <= args.speed <= 2 and 0.5 <= args.tempo <= 2 and 0.5 <= args.refinement_tempo <= 2):
        raise ValueError('Tempo outside supported guardrail')
    sr, fps = 48000, 30
    out = args.out.resolve(); out.mkdir(parents=True, exist_ok=True)
    if (out/'voiceover.wav').exists(): raise FileExistsError('Use a new output directory; existing stems are preserved')
    model = args.model_dir or Path(snapshot_download(repo_id=lock['tts']['repo'], revision=lock['tts']['revision'], allow_patterns=list(lock['tts']['sha256'])))
    for rel, expected in lock['tts']['sha256'].items():
        h = hashlib.sha256()
        with (model/rel).open('rb') as f:
            for b in iter(lambda: f.read(1048576), b''): h.update(b)
        if h.hexdigest() != expected: raise ValueError(f'Model checksum mismatch: {rel}')
    tts = TTS(model='supertonic-3', model_dir=model, auto_download=False)
    style = tts.get_voice_style(voice_name=voice)
    np.random.seed(1945)
    def ff(*xs): subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,xs)],check=True)
    def trim(x):
        n=len(x)//480
        if n<2: raise ValueError('Too short')
        env=np.sqrt(np.mean(x[:n*480].reshape(n,480)**2,axis=1))
        ix=np.flatnonzero(env>max(.0015,env.max()*.025))
        if not len(ix): raise ValueError('Silent cue')
        return x[max(0,(ix[0]-3)*480):min(len(x),(ix[-1]+5)*480)].copy()
    def norm(x):
        rms=float(np.sqrt(np.mean(x*x))); peak=float(np.max(np.abs(x)))
        if not np.isfinite(rms) or rms<=1e-5: raise ValueError('Silent or invalid cue')
        x=x*min(.13/rms,.88/max(peak,1e-6),3.5); f=min(240,len(x)//2)
        x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f)
        return x
    def words(s): return re.findall(r"[^\W\d_]+(?:'[^\W\d_]+)?",s.lower(),flags=re.UNICODE)
    asr=None; asr_error='disabled by explicit request' if args.skip_asr else None
    if not args.skip_asr:
        try:
            from faster_whisper import WhisperModel
            a=lock['asr']; ap=snapshot_download(repo_id=a['repo'],revision=a['revision'])
            asr=WhisperModel(ap,device='cpu',compute_type='int8',cpu_threads=2)
        except Exception as e:
            asr_error=repr(e);print('ASR unavailable; caption timing will be estimated:',asr_error,flush=True)
    shots=[]; captions=[]; chunks=[]; report=[]; frames=0
    for i,c in enumerate(cues):
        line,world,key=c['text'],c['world'],c['key']
        raw,pcm,stem=(out/f'raw-{i:02}.wav',out/f'pcm-{i:02}.wav',out/f'cue-{i:02}.wav')
        wav,_=tts.synthesize(text=line,voice_style=style,lang=lang,total_steps=10,speed=args.speed)
        tts.save_audio(wav,str(raw))
        ff('-i',raw,'-af',f'atempo={args.tempo:.9f},atempo={args.refinement_tempo:.9f}','-ar',sr,'-ac',1,pcm)
        x,_=sf.read(pcm,dtype='float32'); x=norm(trim(x)); sf.write(stem,x,sr,subtype='PCM_16')
        raw.unlink();pcm.unlink()
        pre=.04; post=float(c.get('tail_seconds',.12)); dur=len(x)/sr
        if not (0 <= post <= 2): raise ValueError('Tail duration outside guardrail')
        count=math.ceil((dur+pre+post)*fps); start=frames/fps; end=(frames+count)/fps
        chunk=np.zeros(count*sr//fps,np.float32); k=round(pre*sr); chunk[k:k+len(x)]=x;chunks.append(chunk)
        tokens=line.split(); ref=words(line); found=[]
        if asr:
            segments,_=asr.transcribe(str(stem),language=lang,beam_size=5,word_timestamps=True,condition_on_previous_text=False)
            for seg in segments:
                for w in seg.words or []:
                    for term in words(w.word):found.append((term,float(w.start),float(w.end)))
        matcher=difflib.SequenceMatcher(a=ref,b=[w[0] for w in found],autojunk=False);mapped={}
        for block in matcher.get_matching_blocks():
            for n in range(block.size): mapped[block.a+n]=found[block.b+n]
        aligned=len(mapped)==len(tokens)==len(ref)
        # Validate all timestamp groups before accepting ASR for a cue.
        groups=[]
        if aligned:
            for j in range(0,len(tokens),2):
                st=max(0,min(dur,mapped[j][1]));en=max(0,min(dur,mapped[min(j+1,len(tokens)-1)][2]))
                if j+2<len(tokens): en=min(en,mapped[j+2][1])
                if en<=st or (groups and st<groups[-1][1]-1e-6): aligned=False;break
                groups.append((st,en))
        if not aligned:
            groups=[(dur*j/len(tokens),dur*min(j+2,len(tokens))/len(tokens)) for j in range(0,len(tokens),2)]
        for (st,en),j in zip(groups,range(0,len(tokens),2)):
            captions.append([start+pre+st,start+pre+en,' '.join(tokens[j:j+2])])
        shots.append(dict(start=start,end=end,world=world,key=key,line=line,speech_start=start+pre,speech_end=start+pre+dur))
        report.append(dict(index=i,key=key,speech_seconds=dur,shot_seconds=count/fps,asr_words=found,matched=len(mapped),expected=len(ref),alignment='asr' if aligned else 'estimated'))
        frames+=count; print('CUE',i,key,round(dur,3), 'aligned',aligned,flush=True)
    sf.write(out/'voiceover.wav',np.concatenate(chunks),sr,subtype='PCM_16')
    timeline=dict(fps=fps,duration=frames/fps,shots=shots,captions=captions,voice=f'Supertonic 3 {voice} ({lang}), speed {args.speed}, atempo {args.tempo} x {args.refinement_tempo}, 10 steps')
    (out/'timeline.json').write_text(json.dumps(timeline,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    def stamp(t):
        ms=round(t*1000);ss,ms=divmod(ms,1000);mm,ss=divmod(ss,60);hh,mm=divmod(mm,60)
        return f'{hh:02}:{mm:02}:{ss:02},{ms:03}'
    (out/'captions.srt').write_text('\n'.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{txt}\n' for i,(a,b,txt) in enumerate(captions)),encoding='utf-8')
    (out/'voice_report.json').write_text(json.dumps(dict(engine='Supertonic 3',voice=voice,model_revision=lock['tts']['revision'],sdk='1.3.1 target',language=lang,speed=args.speed,tempo=args.tempo,refinement_tempo=args.refinement_tempo,inference_steps=10,frames=frames,duration=frames/fps,asr_error=asr_error,listener_approved=False,cues=report),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    ff('-xerror','-i',out/'voiceover.wav','-f','null','-')
    print('VOICE_COMPLETE',frames,frames/fps,flush=True)

if __name__=='__main__':main()
