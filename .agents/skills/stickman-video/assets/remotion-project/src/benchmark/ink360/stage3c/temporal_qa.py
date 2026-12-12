#!/usr/bin/env python3
"""3C one-arm gesture encoded proof. Prior stage gates are unchanged."""
import json, pathlib, sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'stage3a'))
from temporal_qa import decode,timestamps,pts_ok,mad,patch,N,SIZE
# Only mid-descent and mid-rise are mandatory moving intervals. Intentional
# neutral/deep holds and the editorial view cut must not be flagged as freezes.
ACTIVE=set(range(27,46))|set(range(84,102))
def score(frames):
 if len(frames)!=2*N or any(len(x)!=SIZE for x in frames):return {'errors':['wrong decoded frame count or dimensions'],'views':[]}
 errors=[];views=[]
 for v in range(2):
  a=frames[v*N:(v+1)*N];d=[mad(a[i],a[i-1]) for i in range(1,N)]
  bg=[mad(patch(a[i]),patch(a[i-1])) for i in range(1,N)]
  # New squat-specific thresholds, not a replacement for walking. Low-motion
  # threshold conservative for fixed centered actor; verify on actual artifact.
  low=[i for i in sorted(ACTIVE) if d[i-1]<.05]
  excursion=mad(a[0],a[61])
  # Isolated arm: keep absolute cap and reject jumps relative to full excursion.
  jump_limit=min((3.0,5.5)[v],max(.25,.60*excursion))
  jumps=[i for i in range(1,N) if d[i-1]>jump_limit]
  flicker=[i for i in range(1,N) if bg[i-1]>1]
  # Full extension must have nontrivial visible change from neutral.
  if low or jumps or flicker or excursion<.5:errors.append({'view':v,'low':low,'jumps':jumps,'flicker':flicker,'excursion':excursion})
  views.append({'view':v,'activeMinMAD':min(d[i-1] for i in ACTIVE),'maxMAD':max(d),'maxStaticPatchMAD':max(bg),'excursionMAD':excursion,'jumpLimitMAD':jump_limit,'lowMotionFrames':low,'jumpFrames':jumps,'patchChangeFrames':flicker})
 return {'errors':errors,'views':views}
def controls(frames,ts):
 dup=frames.copy();dup[34]=dup[33]
 jump=frames.copy();jump[1]=jump[61]
 pulse=frames.copy();pulse[200]=pulse[200].translate(bytes(min(255,x+20) for x in range(256)))
 badts=ts.copy();badts[60]=badts[59]
 return {'duplicate':any(34 in v['lowMotionFrames'] for v in score(dup)['views']),'jump':any(1 in v['jumpFrames'] for v in score(jump)['views']),'brightnessPulse':any(56 in v['patchChangeFrames'] for v in score(pulse)['views'] if v['view']==1),'missingFrame':bool(score(frames[:-1])['errors']),'duplicateTimestamp':not pts_ok(badts)}
if __name__=='__main__':
 p=pathlib.Path(sys.argv[1]);video=p/'Ink360_Gesture3C_1080p.mp4';frames=decode(video,sys.argv[2]);ts=timestamps(video,sys.argv[3]);r=score(frames);r['decodedFrames']=len(frames);r['timestampPass']=pts_ok(ts);r['negativeControls']=controls(frames,ts) if len(frames)==2*N and len(ts)==2*N else {};r['status']='pass' if not r['errors'] and r['timestampPass'] and len(r['negativeControls'])==5 and all(r['negativeControls'].values()) else 'fail';r['scope']='Gesture-only fixed view encoded continuity, static patch, full-extension excursion and PTS; not full optical flow or artistic proof.';(p/'temporal-QA.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));sys.exit(r['status']!='pass')
