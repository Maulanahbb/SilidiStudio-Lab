#!/usr/bin/env python3
"""Fixed-camera gesture continuity: measure the moving limb, not empty pavement."""
import json, pathlib, sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'stage3a'))
from temporal_qa import decode,timestamps,pts_ok,mad,patch,N,SIZE,W,H
ACTIVE=set(range(27,46))|set(range(84,102))
# Fixed sweep ROI (x0,y0,x1,y1) in 270x480 space, enclosing actual C1
# projected shoulder/elbow/wrist in BOTH views, with room for hand thickness.
ROI=(70,195,210,310)
def crop(a):
 x0,y0,x1,y1=ROI
 return b''.join(a[y*W+x0:y*W+x1] for y in range(y0,y1))
def score(frames):
 if len(frames)!=2*N or any(len(x)!=SIZE for x in frames):return {'errors':['wrong decoded frame count or dimensions'],'views':[]}
 errors=[];views=[]
 for v in range(2):
  a=frames[v*N:(v+1)*N];b=[crop(x) for x in a];p=[patch(x) for x in a]
  d=[mad(b[i],b[i-1]) for i in range(1,N)]
  full=[mad(a[i],a[i-1]) for i in range(1,N)]
  bg=[mad(p[i],p[i-1]) for i in range(1,N)]
  low=[i for i in sorted(ACTIVE) if d[i-1]<.10]
  excursion=mad(b[0],b[61]);full_excursion=mad(a[0],a[61])
  jump_limit=max(.25,.60*excursion)
  full_limit=min((3.0,5.5)[v],max(.25,.60*full_excursion))
  jumps=[i for i in range(1,N) if d[i-1]>jump_limit or full[i-1]>full_limit]
  flicker=[i for i in range(1,N) if bg[i-1]>1]
  if low or jumps or flicker or excursion<1:errors.append({'view':v,'low':low,'jumps':jumps,'flicker':flicker,'excursion':excursion})
  views.append({'view':v,'activeMinRoiMAD':min(d[i-1] for i in ACTIVE),'maxRoiMAD':max(d),'maxFullMAD':max(full),'maxStaticPatchMAD':max(bg),'excursionRoiMAD':excursion,'excursionFullMAD':full_excursion,'roiJumpLimitMAD':jump_limit,'fullJumpLimitMAD':full_limit,'lowMotionFrames':low,'jumpFrames':jumps,'patchChangeFrames':flicker})
 return {'errors':errors,'views':views,'roi':ROI}
def controls(frames,ts):
 dup=frames.copy();jump=frames.copy();local=frames.copy();x0,y0,x1,y1=ROI
 for v in range(2):
  k=v*N;dup[k+34]=dup[k+33];jump[k+1]=jump[k+61]
  # Freeze only the moving region; the rest of the real image stays current.
  a=bytearray(local[k+34]);old=local[k+33]
  for y in range(y0,y1):a[y*W+x0:y*W+x1]=old[y*W+x0:y*W+x1]
  local[k+34]=bytes(a)
 pulse=frames.copy();pulse[200]=pulse[200].translate(bytes(min(255,x+20) for x in range(256)))
 badts=ts.copy();badts[60]=badts[59]
 d,j,l,p=score(dup),score(jump),score(local),score(pulse)
 return {'duplicateBothViews':all(34 in v['lowMotionFrames'] for v in d['views']),'jumpBothViews':all(1 in v['jumpFrames'] for v in j['views']),'localizedFreezeBothViews':all(34 in v['lowMotionFrames'] for v in l['views']),'brightnessPulse':any(56 in v['patchChangeFrames'] for v in p['views'] if v['view']==1),'missingFrame':bool(score(frames[:-1])['errors']),'duplicateTimestamp':not pts_ok(badts)}
if __name__=='__main__':
 p=pathlib.Path(sys.argv[1]);video=p/'Ink360_Gesture3C_1080p.mp4';frames=decode(video,sys.argv[2]);ts=timestamps(video,sys.argv[3]);r=score(frames);r['decodedFrames']=len(frames);r['timestampPass']=pts_ok(ts);r['negativeControls']=controls(frames,ts) if len(frames)==2*N and len(ts)==2*N else {};r['status']='pass' if not r['errors'] and r['timestampPass'] and len(r['negativeControls'])==6 and all(r['negativeControls'].values()) else 'fail';r['scope']='Fixed gesture sweep ROI continuity, retained full-frame jump cap and static patch, PTS and real-frame negative controls. Not general optical flow or artistic approval.';(p/'temporal-QA.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));sys.exit(r['status']!='pass')
