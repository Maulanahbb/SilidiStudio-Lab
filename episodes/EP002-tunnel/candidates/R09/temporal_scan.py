"""Local triplet screen on decoded video. Motion and optical-flow errors may be false positives."""
import argparse,hashlib,json
from pathlib import Path
import cv2
import numpy as np
def scan(path):
 cap=cv2.VideoCapture(str(path));frames=[]
 while True:
    ok,f=cap.read()
    if not ok:break
    frames.append(cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(540,960),interpolation=cv2.INTER_AREA))
 cap.release()
 if len(frames)<3:raise RuntimeError('Need decoded motion')
 yy,xx=np.mgrid[:960,:540].astype(np.float32);scores=[]
 for i in range(1,len(frames)-1):
    c,p0,p1=frames[i],frames[i-1],frames[i+1];g=cv2.resize(c,(270,480))
    def warp(v):
        flow=cv2.calcOpticalFlowFarneback(g,cv2.resize(v,(270,480)),None,.5,3,15,3,5,1.1,0)
        flow=cv2.resize(flow,(540,960))*2
        return cv2.remap(v,xx+flow[:,:,0],yy+flow[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    a,b=warp(p0),warp(p1);c=c.astype(np.float32)
    r=np.minimum(abs(c-a),abs(c-b));r[(c-a)*(c-b)<=0]=0;r[abs(a-b)>10]=0
    tiles=[]
    for y in range(120,720,48):
        for x in range(0,500,48):
            t=r[y:y+48,x:x+48];tiles.append((float((t>15).mean()),float(t.mean()),x,y))
    peak=max(tiles);scores.append(dict(frame=i,peak_fraction=peak[0],mean=peak[1],x=peak[2]*2,y=peak[3]*2))
 peaks=sorted(scores,key=lambda x:(x['peak_fraction'],x['mean']),reverse=True)
 return dict(frames=len(frames),sha256=hashlib.sha256(path.read_bytes()).hexdigest(),max_tile_fraction=peaks[0]['peak_fraction'],p95_tile_fraction=float(np.percentile([x['peak_fraction'] for x in scores],95)),mean_tile_fraction=float(np.mean([x['peak_fraction'] for x in scores])),worst=peaks[:6])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('video',type=Path);p.add_argument('--baseline',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 new=scan(a.video);r={'candidate':new,'method':'540x960;48px tiles; motion compensated triplet reversal >15 luma, neighbors within 10; screening proxy only'}
 if a.baseline:
    old=scan(a.baseline)
    if old['frames']!=new['frames']:raise RuntimeError('Comparison must match logical window')
    r['baseline']=old;r['p95_ratio']=new['p95_tile_fraction']/max(old['p95_tile_fraction'],1e-9);r['mean_ratio']=new['mean_tile_fraction']/max(old['mean_tile_fraction'],1e-9)
    r['local_regression_review_required']=r['p95_ratio']>1.15 or r['mean_ratio']>1.15
 else:r['baseline']='No matching R08 render; browser download failure'
 a.out.write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2),flush=True)
