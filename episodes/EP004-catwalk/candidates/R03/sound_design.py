"""MADEVERSE EP004 R03-SFX2. Original synthesized action Foley, not site recordings.
Usage: python sound_design.py ORIGINAL_INPUT NEW_OUTPUT. Never edit original inputs.
"""
import sys, json, hashlib, math, wave, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
src, out = map(Path, sys.argv[1:3]); out.mkdir(parents=True,exist_ok=True)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
expected={}
for line in (src/"voice.sha256").read_text().splitlines():
    h,name=line.split("  ",1);assert Path(name).name==name and sha(src/name)==h
    if name in ["props.json","timeline.json","dry.wav","music.wav"]:expected[name]=h
assert len(expected)==4
p=json.loads((src/'props.json').read_text()); frames=p['shotFrames']; starts=np.cumsum([0]+frames)
assert len(frames)==12 and all(n>=72 for n in frames)
sr=44100; spf=735; N=int(starts[-1])*spf; t=np.arange(N)/sr
rng=np.random.default_rng(40431)
def read(name):
    with wave.open(str(src/name),'rb') as w:
        assert (w.getnchannels(),w.getsampwidth(),w.getframerate(),w.getnframes())==(1,2,sr,N)
        return np.frombuffer(w.readframes(N),dtype='<i2').astype(np.float64)/32768

def save(name,x):
    assert np.max(np.abs(x))<1
    with wave.open(str(out/name),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(np.round(x*32767).astype('<i2').tobytes())

def band(lo,hi,n):
    x=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'),rng.standard_normal(n));return x/max(.00001,np.sqrt(np.mean(x*x)))

def db(x): return float(20*np.log10(max(1e-9,np.sqrt(np.mean(x*x)))))
def fade(n,seconds=.12):
    z=np.arange(n)/sr;return np.clip(z/seconds,0,1)*np.clip((n-1)/sr/seconds-z/seconds,0,1)

dry=read('dry.wav'); music=read('music.wav'); foley=np.zeros(N); ui=np.zeros(N); cues=[]
# Continuous outdoor bed, gentle gusts and water. Reduced in explanatory macro shots.
keys=np.array([1,1,.9,.83,.74,.79,.13,.13,.24,.81,.85,.95]);weights=np.interp(np.arange(N)/spf,(starts[:-1]+starts[1:])/2,keys)
wind=.019*band(95,760,N)*(.66+.24*np.sin(2*np.pi*.39*t)+.10*np.sin(2*np.pi*.87*t))
water=.0060*band(480,1450,N)*(.65+.35*np.sin(2*np.pi*.61*t)**2)
amb=(wind+water)*weights*fade(N,.3)

def hit(frame,kind,amp,sec,target=foley):
    j=int(frame)*spf;k=min(int(sec*sr),N-j)
    if k<=0:return
    z=np.arange(k)/sr
    freq={'seat':[148,355,738,1290],'latch':[205,510,1120],'tick':[760,1140],'reveal':[120,240,480],'footstep':[112,267,570,1080]}[kind]
    x=sum((.65**i)*np.sin(2*np.pi*h*z)*np.exp(-z*(9+7*i)) for i,h in enumerate(freq))
    x+=.25*band(280,2600,k)*np.exp(-z*35)
    x*=np.minimum(1,z/.004)*np.minimum(1,(sec-z)/.06);x/=max(.01,np.max(np.abs(x)))
    target[j:j+k]+=amp*x;cues.append({'kind':kind,'logical_frame':int(frame),'duration_seconds':k/sr,'peak_gain':amp})

# Exact same action onset/duration as model.ts. Velocity follows the derivative of quintic easing.
for i,label,base,amp in [(4,'panel_hoist',75,.082),(5,'strand_winch',114,.105),(7,'bundle_compaction',58,.048),(9,'deck_hoist',51,.118)]:
    n=frames[i]; ev=p['events'][str(i)]; onset=max(0,ev-12); travel=max(24,(n-ev)*.82)
    local=np.arange(n*spf)/spf; u=np.clip((local-onset)/travel,0,1); vel=16*u*u*(1-u)*(1-u); progress=u**3*(10+u*(-15+6*u))
    z=np.arange(n*spf)/sr
    phase=2*np.pi*np.cumsum(base*(.80+.24*vel))/sr
    motor=.56*np.sin(phase)+.20*np.sin(phase*2.01)+.10*np.sin(phase*3.03)+.20*band(190,1800,len(z))
    # Ratchet/roller pulses depend on traveled distance, not an unrelated clock.
    pulse=np.exp(-((progress*(13 if i==5 else 8))%1)*13);motor+=.16*pulse*band(500,3200,len(z))
    segment=amp*vel*motor; a,b=int(starts[i])*spf,int(starts[i+1])*spf;foley[a:b]+=segment
    end=int(starts[i])+math.ceil(onset+travel)
    assert end<int(starts[i+1])
    cues.append({'kind':label,'shot':i+1,'start_frame':int(starts[i])+onset,'end_frame':end,'driver':'model.ts action derivative; distance-indexed ratchet','gain':amp})
    if i in (4,9):hit(end,'seat',.145 if i==4 else .174,.5)
    # No locking sound: the carrier and schematic bundle simply stop.
# Subtle editorial cues only; no fake impacts on static structural diagrams.
# Each close-view contact follows the same 1.35 Hz two-foot gait as model.ts.
for k in range(1,math.ceil(starts[2]/60*2*1.35)):
    f=round(k/(2*1.35)*60)
    if f<starts[2]:hit(f,'footstep',.045 if f<starts[1] else .024,.12)
if "1" in p["events"]:hit(int(starts[1])+p["events"]["1"],'tick',.030,.15,ui)
for i in (6,7,10):hit(int(starts[i]+round(frames[i]*.23)),'tick',.038,.16,ui)
for i in (1,2,6,11):
    j=int(starts[i])*spf;k=min(int(.42*sr),N-j);z=np.arange(k)/sr
    ui[j:j+k]+=(.018 if i==1 else .033)*band(330,2100,k)*np.sin(np.pi*z/.42)**2
    cues.append({'kind':'scale_reveal_whoosh','logical_frame':int(starts[i]),'duration_seconds':k/sr})
# Speech priority: continuous ducking from RMS of original dry narration, not hard muting.
block=441; pad=(-N)%block; levels=np.sqrt(np.mean(np.pad(dry,(0,pad)).reshape(-1,block)**2,axis=1));
win=np.hanning(17);win/=win.sum();sm=np.convolve(levels,win,mode='same');env=np.interp(np.arange(N),np.arange(len(sm))*block+block/2,sm)
duck=1-.30*np.clip(env/.075,0,1)
foley*=duck;ui*=duck;amb*=duck
mix=.94*dry+music+amb+foley+ui
mix*=min(1,.90/max(.001,np.max(np.abs(mix))))
for name,x in [('ambience-sfx1.wav',amb),('foley-sfx1.wav',foley),('ui-sfx1.wav',ui),('mix-sfx1.wav',mix)]:save(name,x)
cmd=['ffmpeg','-nostdin','-v','error','-y','-i',str(out/'mix-sfx1.wav'),'-af','loudnorm=I=-14:TP=-2:LRA=9','-ar','44100','-ac','1','-c:a','aac','-b:a','192k',str(out/'voice-mix-sfx1.m4a')]
subprocess.run(cmd,check=True,stdin=subprocess.DEVNULL)
packet=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(out/'voice-mix-sfx1.m4a'),'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-'],text=True,stdin=subprocess.DEVNULL).strip()
(out/'audio-packets-sfx1.sha256').write_text(packet+'\n')
subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(out/'voice-mix-sfx1.m4a'),'-f','null','-'],check=True,stdin=subprocess.DEVNULL)
for k,v in expected.items():assert sha(src/k)==v
report={'candidate':'EP004 R03-SFX2','frozen_r01_run':49444794956,'frozen_r01_input_artifact':16833859196,'source_inputs':expected,'frames':int(starts[-1]),'sample_rate':sr,'pcm_samples':N,'duration_seconds':N/sr,'cues':cues,'rms_dbfs':{'voice':db(dry),'foley':db(foley),'ambience':db(amb),'ui':db(ui),'mix':db(mix)},'mix_peak':float(np.max(np.abs(mix))),'audio_packet_hash':packet,'outputs':{p.name:sha(p) for p in out.iterdir() if p.is_file() and p.suffix in ('.wav','.m4a')},'scope':'Original synthesized Foley; new consistent male narrator and measured R03 timeline; original R02 files unchanged. No field recordings, no structural simulation. Actual listening and full editorial review pending.'}
(out/'sound-audit.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
