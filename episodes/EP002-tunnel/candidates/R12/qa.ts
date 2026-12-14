import {state,DEFAULT,total,cameraFor,grabX,pipeX,dockBeamBoxes,V,FPS,bulkheadFace,project,orbitEase} from './model';
import {layout,annotations,helperMarks} from './guidance';
import fs from 'node:fs';
import path from 'node:path';
import {auditCamera} from './camera-qa';
import {auditVisibility} from './temporal-stability';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as typeof DEFAULT;
const expected=[522,422,308,307,283,460,496,529];
if(JSON.stringify(p.sceneFrames)!==JSON.stringify(expected))throw Error('R10 frozen measured timeline mismatch');
const cameraAudit=auditCamera(Array.from({length:total(p)},(_,frame)=>{
 const s=state(frame,p);return {frame,scene:s.i,shot:s.shot,...cameraFor(s)};
}),FPS);
if(cameraAudit.checkedPairs!==3318||cameraAudit.checkedTriples!==3309||cameraAudit.editorialCuts.length!==8||cameraAudit.beatBoundaries.length!==7)throw Error('R10 camera coverage mismatch');
function hit(a:V,b:V,c:V,e:V){
 let lo=0,hi=.985;
 for(let k=0;k<3;k++){const d=b[k]-a[k],min=c[k]-e[k],max=c[k]+e[k];
  if(Math.abs(d)<1e-9){if(a[k]<min||a[k]>max)return false;continue;}
  let t1=(min-a[k])/d,t2=(max-a[k])/d;if(t1>t2)[t1,t2]=[t2,t1];
  lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false;
 }return hi>=0&&lo<.985;
}
const rows=[];let dockRays=0,dockBlocked=0,frontFaceFrames=0,frontFaceInFrame=0,frontFaceRays=0,frontFaceBlocked=0;
const proofWindows:{id:string;start:number;count:number}[]=[];
const labels=['hook','dry-dock','dredging','towing','immersion','joining','pressure','backfill'];
for(let i=0;i<8;i++){
 let planned=0,visible=0,maxLine=0,inside=0,minGap=Infinity,barMovement=0,maxProtectedOverlap=0,maxCameraStep=0,beatBoundaryCameraStep=0,minEquipmentClearance=Infinity,helperFrames=0,run=0,bestRun=0,bestEnd=0;
 const helperCounts:Record<string,number>={};
 const start=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0);let last:ReturnType<typeof layout>|null=null,lastShot=-1,lastCamera:ReturnType<typeof cameraFor>|null=null;
 for(let j=0;j<p.sceneFrames[i];j++){
  const s=state(start+j,p),l=layout(s),c=cameraFor(s);
  if(!Number.isFinite(l.p.x+l.p.y+l.p.z))throw Error('Invalid projection');
  if(l.active)planned++;
  const helpers=helperMarks(s).filter(m=>m.alpha>=.10);
  if(helpers.length){helperFrames++;run++;if(run>bestRun){bestRun=run;bestEnd=j;}}else run=0;
  for(const h of helpers){
   helperCounts[h.key]=(helperCounts[h.key]??0)+1;
   const left=Math.min(h.a.x,h.b.x)-15,right=Math.max(h.a.x,h.b.x)+15,top=Math.min(h.a.y,h.b.y)-15,bottom=Math.max(h.a.y,h.b.y)+15;
   if(left<48||right>1024||top<235||bottom>1495)throw Error('Helper outside safe area');
   if(l.visible&&Math.min(right,l.x+l.w)>Math.max(left,l.x)&&Math.min(bottom,l.y+l.h)>Math.max(top,l.y))throw Error('Helper overlaps fixed card');
  }
  if(i===1&&s.u>=.72){
   frontFaceFrames++;const f=bulkheadFace(s);let good=true;
   for(const dy of [-1,1])for(const dz of [-1,1]){
    const p=project([f.c[0],f.c[1]+dy*f.e[1],f.c[2]+dz*f.e[2]],s);
    if(p.x<70||p.x>1010||p.y<230||p.y>1475||p.z<=-1||p.z>=1)good=false;
   }
   if(good)frontFaceInFrame++;
   for(let dy=-1;dy<=1;dy+=.5)for(let dz=-1;dz<=1;dz+=.5){
    frontFaceRays++;if(dockBeamBoxes.some(box=>hit(c.pos,[f.c[0],f.c[1]+dy*f.e[1],f.c[2]+dz*f.e[2]],box.c,box.e)))frontFaceBlocked++;
   }
  }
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
 rows.push({scene:i+1,frames:p.sceneFrames[i],planned,visible,maxLine,anchorInsideCard:inside,minGap,barMovement,maxProtectedOverlap,maxCameraStep,beatBoundaryCameraStep,helperFrames,helperCounts,minEquipmentClearance:i===2?minEquipmentClearance:null});
 const count=i===1?p.sceneFrames[i]:48;
 const local=i===1?0:Math.max(0,Math.min(p.sceneFrames[i]-count,Math.round(bestEnd-(bestRun-1)/2-count/2)));
 proofWindows.push({id:labels[i],start:start+local,count});
}
console.log(JSON.stringify({totalFrames:total(p),dockRays,dockBlocked,frontFaceFrames,frontFaceInFrame,frontFaceRays,frontFaceBlocked,scenes:rows,cameraAudit,proofWindows,note:'Projected critical action box and equipment-axis clearance are analytic proxies; actual video still required. Scenes 2/3 intentionally leave callout-free handoff intervals.'},null,2));
if(rows.some(r=>r.visible!==r.planned||r.anchorInsideCard>0||r.maxLine>360.01||r.barMovement!==0||r.minGap<25||r.maxProtectedOverlap>1e-7))throw Error('Callout/critical action gate failed');
if(!cameraAudit.passed)throw Error('Camera continuity gate failed: '+JSON.stringify(cameraAudit.violations.slice(0,10)));
if(dockBlocked!==0)throw Error('Rear runway occludes critical dock rays');
if((rows[2].minEquipmentClearance??0)<2.5)throw Error('Equipment lane clearance failed');

if(frontFaceFrames===0||frontFaceInFrame!==frontFaceFrames||frontFaceBlocked!==0)throw Error('Full frontal bulkhead framing / support ray gate failed');
const s=state(943,p),c=cameraFor(s),v=c.pos.map((x,k)=>x-c.target[k]),facing=Math.acos(v[0]/Math.hypot(...v))*180/Math.PI;
if(facing>4)throw Error('Final face normal angle gate failed');
if(rows.some(r=>r.helperFrames<12))throw Error('A scene has insufficient helper graphics coverage: '+JSON.stringify(rows.map(r=>({scene:r.scene,frames:r.helperFrames,counts:r.helperCounts}))));
if((rows[1].helperCounts['front-seal']??0)<24)throw Error('Front bracket coverage insufficient');
fs.writeFileSync(path.join(path.dirname(process.argv[2]),'proof-matrix.json'),JSON.stringify({include:proofWindows}));
console.log(JSON.stringify({frontFacingDegrees:facing,frontFaceFrames,frontFaceInFrame,frontFaceRays,frontFaceBlocked,proofWindows},null,2));

const tracks:Record<string,number[]>={};
for(let f=0;f<total(p);f++){for(const h of helperMarks(state(f,p))){(tracks[h.key]??(tracks[h.key]=Array(total(p)).fill(0)))[f]=h.alpha;}}
const temporalHelpers=Object.entries(tracks).map(([key,v])=>({key,...auditVisibility(v)}));
if(temporalHelpers.some(t=>!t.passed))throw Error('Helper opacity discontinuity: '+JSON.stringify(temporalHelpers));
fs.writeFileSync(path.join(path.dirname(process.argv[2]),'helper-temporal-audit.json'),JSON.stringify(temporalHelpers,null,2));
console.log(JSON.stringify({temporalHelpers},null,2));

// Preserve the full existing camera/visibility gates and add a stricter dock-specific speed check.
const samples=Array.from({length:422},(_,j)=>cameraFor(state(522+j,p)));
let peakSpeed=0,peakAngular=0;
for(let j=1;j<samples.length;j++){
 const a=samples[j-1],b=samples[j];
 peakSpeed=Math.max(peakSpeed,60*Math.hypot(...b.pos.map((v,k)=>v-a.pos[k])));
 const d=a.target.map((v,k)=>v-a.pos[k]),e=b.target.map((v,k)=>v-b.pos[k]);
 const cos=d.reduce((v,x,k)=>v+x*e[k],0)/(Math.hypot(...d)*Math.hypot(...e));
 peakAngular=Math.max(peakAngular,60*Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI);
}
if(peakSpeed>11||peakAngular>33)throw Error('R10 stricter dock speed gate failed');
if((rows[5].helperCounts['align']??0)<24||(rows[6].helperCounts['pump-up']??0)<24)throw Error('Repositioned direction cue lost coverage');
if(orbitEase(0)!==0||orbitEase(1)!==1)throw Error('Orbit endpoints changed');
fs.writeFileSync(path.join(path.dirname(process.argv[2]),'r10-dock-audit.json'),JSON.stringify({peakSpeed,peakAngular,alignFrames:rows[5].helperCounts['align'],pumpFrames:rows[6].helperCounts['pump-up'],positionLimit:11,angularLimit:33},null,2));
console.log(JSON.stringify({r10Dock:{peakSpeed,peakAngular}},null,2));
