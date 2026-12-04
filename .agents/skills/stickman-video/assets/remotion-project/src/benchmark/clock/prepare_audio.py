"""Measured Remotion props, original continuous ambience and procedural foley."""
from pathlib import Path
import json, subprocess, sys
import numpy as np
import soundfile as sf
p=Path(sys.argv[1]); public=Path(sys.argv[2]); public.mkdir(parents=True,exist_ok=True)
t=json.loads((p/'timeline.json').read_text()); report=json.loads((p/'voice_report.json').read_text())
vo,sr=sf.read(p/'voiceover.wav',dtype='float32')
assert sr==48000 and vo.ndim==1
n=len(vo); time=np.arange(n)/sr; rng=np.random.default_rng(625)
amb=(.011*np.sin(2*np.pi*58*time+.16*np.sin(2*np.pi*.23*time))+.005*np.sin(2*np.pi*116*time)+.0025*rng.normal(0,1,n)).astype(np.float32)
amb*=np.minimum(1,np.minimum(time/.14,(n/sr-time)/.18)).clip(0,1)
sfx=np.zeros(n,np.float32)
def burst(at,dur,freq,amp,noise_mix=0.):
    i=int(at*sr); length=min(n-i,int(dur*sr))
    if length<=0:return
    x=np.arange(length)/sr; fade=np.minimum(1,x/.006)*np.exp(-x/max(.015,dur*.28))
    sfx[i:i+length]+=amp*fade*((1-noise_mix)*np.sin(2*np.pi*freq*x)+noise_mix*rng.normal(0,1,length))
for s in t['shots']:
    a,b=s['start'],s['end'];d=b-a
    if s['key']=='reach':
        for f in [.33,.46,.60,.74]:burst(a+d*f,.075,980,.045,.55)
    elif s['key']=='dial':burst(a+.10,.12,720,.04,.45)
    elif s['key']=='observer':burst(a+.12,.18,170,.035,.30)
    elif s['key']=='receipt':burst(a+d*.35,.17,1380,.065,.05);burst(a+d*.47,.15,890,.026,.65)
    elif s['key']=='reaction':burst(a+d*.37,.24,98,.042,.2)
sf.write(p/'ambience.wav',amb,sr,subtype='PCM_16');sf.write(p/'foley.wav',sfx,sr,subtype='PCM_16')
sf.write(p/'premix.wav',np.clip(vo+amb+sfx,-.95,.95),sr,subtype='PCM_16')
subprocess.run(['ffmpeg','-v','error','-y','-i',str(p/'premix.wav'),'-af',f'loudnorm=I=-14:TP=-2:LRA=7,aresample=48000,apad,atrim=end_sample={n}','-ar','48000','-ac','2',str(public/'mix.wav')],check=True)
mix,sr=sf.read(public/'mix.wav');assert len(mix)==n,(len(mix),n)
cues=[]
for j,s in enumerate(t['shots']):
    start=round(s['start']*30);end=round(s['end']*30);captions=[]
    for a,b,txt in t['captions']:
        if s['start']<=a<s['end']:
            x=max(0,round(a*30)-start);y=min(end-start,max(x+1,round(b*30)-start))
            if y>x:captions.append({'from':x,'to':y,'text':txt})
    cues.append(dict(id=s['key'],text=s['line'],frames=end-start,alignment=report['cues'][j]['alignment'],captions=captions))
assert sum(c['frames'] for c in cues)==report['frames']
props=dict(cues=cues,audioPath='clock-pilot-audio/mix.wav',mode='story',audioStatus='supertonic3-m1-measured')
(p/'props.json').write_text(json.dumps(props,indent=2))
print('MEASURED_FRAME_COUNT',report['frames'],'ASR_CUES',sum(c['alignment']=='asr' for c in cues),'/',len(cues))
