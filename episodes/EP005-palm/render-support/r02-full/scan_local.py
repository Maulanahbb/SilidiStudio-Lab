"""Full decoded local triplet screen; exclude only declared editorial cuts."""
import json,hashlib,subprocess
from pathlib import Path
from collections import defaultdict
import cv2
import numpy as np
root=Path.cwd();inp=root/'ep005-input';out=root/'native-candidate'
v=out/'MADEVERSE_EP05_R02_Full_Candidate_1080p60.mp4'
audit=json.JSONDecoder().raw_decode((inp/'analytic-report.json').read_text())[0]
assert audit['frames']==3486 and audit['anchor_outside_safe']==0 and audit['anchor_behind']==0
cuts=set(np.cumsum(json.loads((inp/'props.json').read_text())['shotFrames'])[:-1].tolist())
boundaries={x['start'] for x in json.loads((inp/'full-matrix.json').read_text())['include'] if x['start']>0}
ends=np.cumsum(json.loads((inp/'props.json').read_text())['shotFrames'])
cv2.setNumThreads(2);cap=cv2.VideoCapture(str(v))
def read():
 ok,f=cap.read()
 return cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(540,960),interpolation=cv2.INTER_AREA) if ok else None
yy,xx=np.mgrid[:960,:540].astype(np.float32)
rows=defaultdict(list);seams=[];skipped=[];a=read();c=read();b=read();i=1
assert a is not None and c is not None
while b is not None:
 if i in cuts or i+1 in cuts:skipped.append(i)
 else:
  g=cv2.resize(c,(270,480))
  def warp(v):
   flow=cv2.calcOpticalFlowFarneback(g,cv2.resize(v,(270,480)),None,.5,3,15,3,5,1.1,0)
   flow=cv2.resize(flow,(540,960))*2
   return cv2.remap(v,xx+flow[:,:,0],yy+flow[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
  p,q=warp(a),warp(b);cf=c.astype(np.float32)
  r=np.minimum(abs(cf-p),abs(cf-q));r[(cf-p)*(cf-q)<=0]=0;r[abs(p-q)>10]=0
  scores=[]
  for y in range(120,720,48):
   for x in range(0,500,48):
    t=r[y:y+48,x:x+48];scores.append((float((t>15).mean()),float(t.mean()),x,y))
  peak=max(scores);row=dict(frame=i,peak_fraction=peak[0],mean=peak[1],x=2*peak[2],y=2*peak[3])
  scene=int(np.searchsorted(ends,i,side='right'))+1;rows[scene].append(row)
  if i in boundaries or i+1 in boundaries:seams.append(row)
 a,c,b=c,b,read();i+=1
cap.release();assert i+1==3486,(i,3486)
summary=[]
for scene,rs in sorted(rows.items()):
 worst=sorted(rs,key=lambda x:(x['peak_fraction'],x['mean']),reverse=True)
 summary.append(dict(scene=scene,triplets=len(rs),mean_tile_fraction=float(np.mean([x['peak_fraction'] for x in rs])),p95_tile_fraction=float(np.percentile([x['peak_fraction'] for x in rs],95)),worst=worst[:5]))
report=dict(video_sha256=hashlib.sha256(v.read_bytes()).hexdigest(),decoded_frames=3486,screened_triplets=sum(len(r) for r in rows.values()),skipped_editorial_cut_triplets=skipped,scenes=summary,chunk_boundary_triplets=seams,note='Local reversal screening proxy, not zero flicker certification.')
(out/'local-temporal-review.json').write_text(json.dumps(report,indent=2))
for scene in summary:
 f=scene['worst'][0]['frame']
 for j in (f-1,f,f+1):
  subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(v),'-vf',f'select=eq(n\\,{j})','-frames:v','1',str(out/f'local-scene-{scene["scene"]}-frame-{j}.png')],check=True,stdin=subprocess.DEVNULL)
print(json.dumps(report,indent=2))
