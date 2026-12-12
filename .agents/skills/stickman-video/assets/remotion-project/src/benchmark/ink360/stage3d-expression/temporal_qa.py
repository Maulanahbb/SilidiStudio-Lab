#!/usr/bin/env python3
"""D4: isolate encoded facial-region motion at fixed head pose, not D1 head sweep."""
import json,pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'stage3a'))
from temporal_qa import decode,timestamps,pts_ok,mad,patch,N,SIZE,W,H
ROI=((85,150,125,205),(94,137,153,201))
ACTIVE=tuple(range(48,57))+tuple(range(84,93))
def crop(a,roi):
 x0,y0,x1,y1=roi
 return b''.join(a[y*W+x0:y*W+x1] for y in range(y0,y1))
def score(frames):
 if len(frames)!=2*N or any(len(x)!=SIZE for x in frames):return {'errors':['frame count/dimensions'],'views':[]}
 errors=[];views=[]
 for v in range(2):
  a=frames[v*N:(v+1)*N];b=[crop(x,ROI[v]) for x in a];p=[patch(x) for x in a]
  d=[mad(b[i],b[i-1]) for i in range(1,N)];full=[mad(a[i],a[i-1]) for i in range(1,N)]
  bg=[mad(p[i],p[i-1]) for i in range(1,N)]
  excursion=mad(b[41],b[60]);recovery=mad(b[41],b[100])
  low=[i for i in ACTIVE if d[i-1]<.02]
  jumps=[i for i in range(1,N) if d[i-1]>max(.5,.75*excursion) or full[i-1]>(3.,5.5)[v]]
  flicker=[i for i in range(1,N) if bg[i-1]>1]
  if low or jumps or flicker or excursion<1 or recovery>max(.25,.15*excursion):errors.append({'view':v,'low':low,'jumps':jumps,'flicker':flicker,'excursion':excursion,'recovery':recovery})
  views.append({'view':v,'activeMinEyeMAD':min(d[i-1] for i in ACTIVE),'excursionEyeMAD':excursion,'recoveryEyeMAD':recovery,'maxFullMAD':max(full),'maxStaticPatchMAD':max(bg),'lowMotionFrames':low,'jumpFrames':jumps,'patchChangeFrames':flicker})
 return {'errors':errors,'views':views,'roi':ROI}
def controls(frames,ts):
 dup=frames.copy();jump=frames.copy();local=frames.copy();pulse=frames.copy()
 for v,(x0,y0,x1,y1) in enumerate(ROI):
  k=v*N;dup[k+54]=dup[k+53];jump[k+1]=jump[k+60]
  a=bytearray(local[k+54]);old=local[k+53]
  for y in range(y0,y1):a[y*W+x0:y*W+x1]=old[y*W+x0:y*W+x1]
  local[k+54]=bytes(a)
 pulse[200]=pulse[200].translate(bytes(min(255,x+20) for x in range(256)))
 badts=ts.copy();badts[60]=badts[59]
 d,j,l,p=score(dup),score(jump),score(local),score(pulse)
 return {'duplicateBothViews':all(54 in v['lowMotionFrames'] for v in d['views']),'jumpBothViews':all(1 in v['jumpFrames'] for v in j['views']),'localizedFreezeBothViews':all(54 in v['lowMotionFrames'] for v in l['views']),'brightnessPulse':any(56 in v['patchChangeFrames'] for v in p['views'] if v['view']==1),'missingFrame':bool(score(frames[:-1])['errors']),'duplicateTimestamp':not pts_ok(badts)}
if __name__=='__main__':
 p=pathlib.Path(sys.argv[1]);video=p/'Ink360_Expression3D_1080p.mp4';frames=decode(video,sys.argv[2]);ts=timestamps(video,sys.argv[3]);r=score(frames);r['decodedFrames']=len(frames);r['timestampPass']=pts_ok(ts);r['negativeControls']=controls(frames,ts) if len(frames)==2*N and len(ts)==2*N else {};r['status']='pass' if not r['errors'] and r['timestampPass'] and len(r['negativeControls'])==6 and all(r['negativeControls'].values()) else 'fail';r['scope']='Fixed two-view facial crops expanded from D3 eye ROI; native texture and encoded surprise visibility, not general facial acting.';(p/'temporal-QA.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));sys.exit(r['status']!='pass')
