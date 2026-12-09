import {state,DEFAULT,total,cameraFor,grabX,pipeX,dockBeamBoxes,V,FPS} from './model';
import {layout,annotations} from './guidance';
import fs from 'node:fs';
import {auditCamera} from './camera-qa';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as typeof DEFAULT;
const expected=[522,422,308,307,283,460,496,529];
if(JSON.stringify(p.sceneFrames)!==JSON.stringify(expected))throw Error('R07 frozen measured timeline mismatch');
const cameraAudit=auditCamera(Array.from({length:total(p)},(_,frame)=>{
 const s=state(frame,p);return {frame,scene:s.i,shot:s.shot,...cameraFor(s)};
}),FPS);
if(cameraAudit.checkedPairs!==3318||cameraAudit.checkedTriples!==3309||cameraAudit.editorialCuts.length!==8||cameraAudit.beatBoundaries.length!==7)throw Error('R07 camera coverage mismatch');
function hit(a:V,b:V,c:V,e:V){
 let lo=0,hi=.985;
 for(let k=0;k<3;k++){const d=b[k]-a[k],min=c[k]-e[k],max=c[k]+e[k];
  if(Math.abs(d)<1e-9){if(a[k]<min||a[k]>max)return false;continue;}
  let t1=(min-a[k])/d,t2=(max-a[k])/d;if(t1>t2)[t1,t2]=[t2,t1];
  lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false;
 }return hi>=0&&lo<.985;
}
const rows=[];let dockRays=0,dockBlocked=0;
for(let i=0;i<8;i++){
 let planned=0,visible=0,maxLine=0,inside=0,minGap=Infinity,barMovement=0,maxProtectedOverlap=0,maxCameraStep=0,beatBoundaryCameraStep=0,minEquipmentClearance=Infinity;
 const start=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0);let last:ReturnType<typeof layout>|null=null,lastShot=-1,lastCamera:ReturnType<typeof cameraFor>|null=null;
 for(let j=0;j<p.sceneFrames[i];j++){
  const s=state(start+j,p),l=layout(s),c=cameraFor(s);
  if(!Number.isFinite(l.p.x+l.p.y+l.p.z))throw Error('Invalid projection');
  if(l.active)planned++;
  if(i===1&&l.active){const p=annotations(s).a;
   for(const dx of [-.15,0,.15])for(const dy of [-.25,0,.25])for(const dz of [-.16,0,.16]){
    dockRays++;if(dockBeamBoxes.some(box=>hit(c.pos,[p[0]+dx,p[1]+dy,p[2]+dz],box.c,box.e)))dockBlocked++;
   }
  }
  if(l.visible){visible++;maxLine=Math.max(maxLine,Math.hypot(l.p.x-l.q.x,l.p.y-l.q.y));minGap=Math.min(minGap,l.distance);}
  if(l.active&&l.p.x>=l.x&&l.p.x<=l.x+l.w&&l.p.y>=l.y&&l.p.y<=l.y+l.h)inside++;
  maxProtectedOverlap=Math.max(maxProtectedOverlap,l.protectedOverlap);
  if(last&&lastShot===s.shot)barMovement=Math.max(barMovement,Math.hypot(l.x-last.x,l.y-last.y),Math.hypot(l.q.x-last.q.x,l.q.y-last.q.y));
  if(lastCamera){const d=Math.hypot(...c.pos.map((v,k)=>v-lastCamera!.pos[k]));maxCameraStep=Math.max(maxCameraStep,d);if(lastShot!==s.shot)beatBoundaryCameraStep=d;}
  if(i===2)minEquipmentClearance=Math.min(minEquipmentClearance,pipeX(s)-grabX(s)-1.30);
  last=l;lastShot=s.shot;lastCamera=c;
 }
 rows.push({scene:i+1,frames:p.sceneFrames[i],planned,visible,maxLine,anchorInsideCard:inside,minGap,barMovement,maxProtectedOverlap,maxCameraStep,beatBoundaryCameraStep,minEquipmentClearance:i===2?minEquipmentClearance:null});
}
console.log(JSON.stringify({totalFrames:total(p),dockRays,dockBlocked,scenes:rows,cameraAudit,note:'Projected critical action box and equipment-axis clearance are analytic proxies; actual video still required. Scenes 2/3 intentionally leave callout-free handoff intervals.'},null,2));
if(rows.some(r=>r.visible!==r.planned||r.anchorInsideCard>0||r.maxLine>360.01||r.barMovement!==0||r.minGap<25||r.maxProtectedOverlap>1e-7))throw Error('Callout/critical action gate failed');
if(!cameraAudit.passed)throw Error('Camera continuity gate failed: '+JSON.stringify(cameraAudit.violations.slice(0,10)));
if(dockBlocked!==0)throw Error('Rear runway occludes critical dock rays');
if((rows[2].minEquipmentClearance??0)<2.5)throw Error('Equipment lane clearance failed');
