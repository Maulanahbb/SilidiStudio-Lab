#!/usr/bin/env python3
"""E2 candidate-specific encoded jump proof, not a universal motion detector."""
import json,pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'stage3a'))
from temporal_qa import decode,timestamps,pts_ok,mad,patch,N,SIZE,W
ROI=(65,85,205,400)
ACTIVE=tuple(range(30,39))+tuple(range(45,53))+tuple(range(56,65))
def crop(a):
 x0,y0,x1,y1=ROI
 return b''.join(a[y*W+x0:y*W+x1] for y in range(y0,y1))
def score(frames):
 if len(frames)!=2*N or any(len(x)!=SIZE for x in frames):return {'errors':['frame count/dimensions'],'views':[]}
 views=[];errors=[]
 for v in range(2):
  a=frames[v*N:(v+1)*N];b=[crop(x) for x in a];p=[patch(x) for x in a]
  d=[mad(b[i],b[i-1]) for i in range(1,N)];full=[mad(a[i],a[i-1]) for i in range(1,N)];bg=[mad(p[i],p[i-1]) for i in range(1,N)]
  excursion=max(mad(b[0],b[i]) for i in (42,54,66));limit=max(.30,.40*excursion)
  low=[i for i in ACTIVE if d[i-1]<.012]
  jumps=[i for i in range(1,N) if d[i-1]>limit or full[i-1]>(3.,5.5)[v]]
  flicker=[i for i in range(1,N) if bg[i-1]>1]
  recovery=mad(b[0],b[120])
  if low or jumps or flicker or excursion<.5 or recovery>max(.20,.05*excursion):errors.append({'view':v,'low':low,'jumps':jumps,'flicker':flicker,'excursion':excursion})
  views.append({'view':v,'activeMinMAD':min(d[i-1] for i in ACTIVE),'maxActorMAD':max(d),'excursion':excursion,'recovery':recovery,'jumpLimit':limit,'maxFullMAD':max(full),'maxStaticPatchMAD':max(bg),'lowMotionFrames':low,'jumpFrames':jumps,'patchChangeFrames':flicker})
 return {'errors':errors,'views':views,'roi':ROI}
def controls(frames,ts):
 dup=frames.copy();jump=frames.copy();local=frames.copy();pulse=frames.copy()
 x0,y0,x1,y1=ROI
 for v in range(2):
  k=v*N;dup[k+38]=dup[k+37];jump[k+1]=jump[k+54];a=bytearray(local[k+38]);old=local[k+37]
  for y in range(y0,y1):a[y*W+x0:y*W+x1]=old[y*W+x0:y*W+x1]
  local[k+38]=bytes(a)
 pulse[200]=pulse[200].translate(bytes(min(255,x+20) for x in range(256)));badts=ts.copy();badts[60]=badts[59]
 d,j,l,p=score(dup),score(jump),score(local),score(pulse)
 return {'duplicateBothViews':all(38 in v['lowMotionFrames'] for v in d['views']),'jumpBothViews':all(1 in v['jumpFrames'] for v in j['views']),'localizedFreezeBothViews':all(38 in v['lowMotionFrames'] for v in l['views']),'brightnessPulse':any(56 in v['patchChangeFrames'] for v in p['views'] if v['view']==1),'missingFrame':bool(score(frames[:-1])['errors']),'duplicateTimestamp':not pts_ok(badts)}
if __name__=='__main__':
 p=pathlib.Path(sys.argv[1]);frames=decode(p/'Ink360_Jump3E_1080p.mp4',sys.argv[2]);ts=timestamps(p/'Ink360_Jump3E_1080p.mp4',sys.argv[3]);r=score(frames);r['decodedFrames']=len(frames);r['timestampPass']=pts_ok(ts);r['negativeControls']=controls(frames,ts) if len(frames)==2*N and len(ts)==2*N else {};r['status']='pass' if not r['errors'] and r['timestampPass'] and len(r['negativeControls'])==6 and all(r['negativeControls'].values()) else 'fail';r['scope']='Initial fixed-camera actor-region thresholds for this vertical jump; native calibration and artistic review required.';(p/'temporal-QA.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));sys.exit(r['status']!='pass')
