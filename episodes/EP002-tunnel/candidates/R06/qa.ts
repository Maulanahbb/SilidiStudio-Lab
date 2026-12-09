import {state,DEFAULT,total,cameraFor,grabX,pipeX} from './model';
import {layout} from './guidance';
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as typeof DEFAULT;
const expected=[522,422,308,307,283,460,496,529];
if(JSON.stringify(p.sceneFrames)!==JSON.stringify(expected))throw Error('R06 frozen measured timeline mismatch');
const rows=[];
for(let i=0;i<8;i++){
 let planned=0,visible=0,maxLine=0,inside=0,minGap=Infinity,barMovement=0,maxProtectedOverlap=0,maxCameraStep=0,beatBoundaryCameraStep=0,minEquipmentClearance=Infinity;
 const start=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0);let last:ReturnType<typeof layout>|null=null,lastShot=-1,lastCamera:ReturnType<typeof cameraFor>|null=null;
 for(let j=0;j<p.sceneFrames[i];j++){
  const s=state(start+j,p),l=layout(s),c=cameraFor(s);
  if(!Number.isFinite(l.p.x+l.p.y+l.p.z))throw Error('Invalid projection');
  if(l.active)planned++;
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
console.log(JSON.stringify({totalFrames:total(p),scenes:rows,note:'Projected critical action box and equipment-axis clearance are analytic proxies; actual video still required. Scenes 2/3 intentionally leave callout-free handoff intervals.'},null,2));
if(rows.some(r=>r.visible!==r.planned||r.anchorInsideCard>0||r.maxLine>360.01||r.barMovement!==0||r.minGap<25||r.maxProtectedOverlap>1e-7))throw Error('Callout/critical action gate failed');
if(rows.filter(r=>r.scene===2||r.scene===3).some(r=>r.maxCameraStep>.22||r.beatBoundaryCameraStep>.22))throw Error('Camera continuity gate failed');
if((rows[2].minEquipmentClearance??0)<2.5)throw Error('Equipment lane clearance failed');
