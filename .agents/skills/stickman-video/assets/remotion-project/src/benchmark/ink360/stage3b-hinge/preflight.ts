import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applyWalk} from '../stage3a/walk.ts';
import {applyBend,FPS,FRAMES} from './bend.ts';
import {applySquat} from '../stage3b/squat.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const rows=Array.from({length:FRAMES},(_,f)=>applyBend(scene,rig,f).row);
const neutralWalk=applyWalk(scene,rig,0).row;
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
function angle(a:number[],b:number[],c:number[]){const u=a.map((x,i)=>x-b[i]),v=c.map((x,i)=>x-b[i]);return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;}
function center(r:any){
 const c=r.hipWorld.map((v:number,k:number)=>.4*(v+.37*(r.headWorld[k]-v))+.2*r.headWorld[k]);
 for(const j of r.joints)for(let k=0;k<3;k++)c[k]+=.10*(j.hip[k]+j.knee[k])/2+.05*(j.knee[k]+j.ankle[k])/2+.035*(j.shoulder[k]+j.elbow[k])/2+.015*(j.elbow[k]+j.wrist[k])/2;
 return c;
}
const keys=['hip','knee','ankle','shoulder','elbow','wrist'] as const;
function audit(samples:any[]){
 const issues:any[]=[];const fail=(f:number,kind:string,value:any)=>issues.push({f,kind,value});
 if(samples.length!==FRAMES)return {pass:false,issues:[{kind:'frame_count'}]};
 let maxFootError=0,maxSlip=0,maxContactError=0,maxPenetration=0,maxJointStep=0,maxVertAccel=0,maxSagAccel=0,neutralPoseError=0,minKnee=180,maxKnee=0,minY=Infinity,peakLean=0,minProxyZ=Infinity,maxProxyZ=-Infinity,maxProxyX=0,maxDepthHoldDeviation=0;
 const centers=samples.map(center);
 for(let f=0;f<samples.length;f++){
  const r=samples[f],p=samples[f-1],q=samples[f-2],neutral=f<=18||f>=110,hold=f>=51&&f<=72;
  if(r.f!==f||!r.hipWorld.every(Number.isFinite)||!r.headWorld.every(Number.isFinite))fail(f,'frame_or_nonfinite',r.f);
  if(r.collision.hits.length||r.collision.maxPenetrationM>.0005)fail(f,'collision',r.collision.hits);
  maxPenetration=Math.max(maxPenetration,r.collision.maxPenetrationM);
  minY=Math.min(minY,r.hipWorld[1]);
  const shoulders=r.joints[0].shoulder.map((x:number,k:number)=>(x+r.joints[1].shoulder[k])/2);
  const lean=Math.atan2(shoulders[2]-r.hipWorld[2],shoulders[1]-r.hipWorld[1])*180/Math.PI;
  peakLean=Math.max(peakLean,lean);
  if(!Number.isFinite(lean)||lean<-.01||lean>42)fail(f,'trunk_lean',lean);
  if(hold){maxDepthHoldDeviation=Math.max(maxDepthHoldDeviation,Math.abs(r.hipWorld[1]-.653));if(Math.abs(r.hipWorld[2]+.21)>.002||lean<39||lean>41)fail(f,'hold_pose',{lean,hip:r.hipWorld});}
  if(neutral&&dist(r.hipWorld,[0,.728,0])>.0001)fail(f,'neutral_hip',r.hipWorld);
  if(p&&f>=19&&f<=51&&r.hipWorld[1]>p.hipWorld[1]+1e-8)fail(f,'descent_reversal',r.hipWorld);
  if(p&&f>=73&&f<=110&&r.hipWorld[1]<p.hipWorld[1]-1e-8)fail(f,'ascent_reversal',r.hipWorld);
  const angles:number[]=[];
  for(let i=0;i<2;i++){
   const j=r.joints[i],ft=r.feet[i],w=r.footWorld[i],anchor=[i===0?-.112:.112,.025,0],k=angle(j.hip,j.knee,j.ankle);angles.push(k);
   minKnee=Math.min(minKnee,k);maxKnee=Math.max(maxKnee,k);
   const e=Math.max(dist(anchor,w),dist(anchor,ft.target));maxFootError=Math.max(maxFootError,e);
   const ground=Math.abs(w[1]+ft.contactOffset[1]-.004);maxContactError=Math.max(maxContactError,ground);
   if(!ft.planted||ft.pitch!==0||ft.mode!=='flat'||e>.001||ground>.001)fail(f,'foot_anchor',{i,e,ground});
   if(j.legResidualM>.002||j.armResidualM>.003||Math.abs(dist(j.hip,j.knee)-.355)>.0001||Math.abs(dist(j.knee,j.ankle)-.355)>.0001||Math.abs(dist(j.shoulder,j.elbow)-.255)>.0001||Math.abs(dist(j.elbow,j.wrist)-.265)>.0001)fail(f,'reach_or_bone',i);
   if(!Number.isFinite(k)||k<130||k>177||neutral&&(k<155||k>177)||hold&&(k<135||k>141))fail(f,'knee_angle',{i,k});
   if(neutral){for(const key of keys){const baseline=neutralWalk.joints[i][key].map((x:number,n:number)=>n===2?x-neutralWalk.rootZ:x);neutralPoseError=Math.max(neutralPoseError,dist(j[key],baseline));}}
   if(p){maxSlip=Math.max(maxSlip,dist(w,p.footWorld[i]));maxJointStep=Math.max(maxJointStep,...keys.map(key=>dist(j[key],p.joints[i][key])));}
  }
  if(Math.abs(angles[0]-angles[1])>.2)fail(f,'asymmetry',angles);
  if(q){maxVertAccel=Math.max(maxVertAccel,Math.abs(r.hipWorld[1]-2*p.hipWorld[1]+q.hipWorld[1])*FPS**2);maxSagAccel=Math.max(maxSagAccel,Math.abs(r.hipWorld[2]-2*p.hipWorld[2]+q.hipWorld[2])*FPS**2);}
  if(f>0&&f<samples.length-1){
   // Assumed-mass inertial proxy, NOT physical CoM/force or validated balance.
   // Flat ellipsoid shoes: sagittal footprint [-.033,.083]m, use 10mm margin.
   const c=centers[f],a=centers[f-1],b=centers[f+1],x=c[0]-(c[1]-.004)*(a[0]-2*c[0]+b[0])*FPS**2/9.81,z=c[2]-(c[1]-.004)*(a[2]-2*c[2]+b[2])*FPS**2/9.81;
   minProxyZ=Math.min(minProxyZ,z);maxProxyZ=Math.max(maxProxyZ,z);maxProxyX=Math.max(maxProxyX,Math.abs(x));
   if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>.09||z<-.023||z>.073)fail(f,'support_proxy',{x,z});
  }
 }
 if(maxSlip>.001||maxJointStep>.04||maxVertAccel>1.5||maxSagAccel>1||neutralPoseError>.0001||maxDepthHoldDeviation>.002||minY<.650||minY>.656)fail(-1,'trajectory_or_neutral',{maxSlip,maxJointStep,maxVertAccel,maxSagAccel,neutralPoseError,maxDepthHoldDeviation,minY});
 return {pass:issues.length===0,issues:issues.slice(0,30),issueCount:issues.length,maxFootError,maxSlip,maxContactError,maxPenetration,maxJointStep,maxVertAccel,maxSagAccel,neutralPoseError,minKnee,maxKnee,minY,peakLean,minProxyZ,maxProxyZ,maxProxyX,maxDepthHoldDeviation};
}
const qa=audit(rows);
const squatRows=Array.from({length:FRAMES},(_,f)=>applySquat(scene,rig,f).row);
const controls={squatAsHinge:!audit(squatRows).pass,frozen:!audit(rows.map((r,f)=>({...rows[0],f}))).pass,sliding:!audit(rows.map((r,f)=>f===60?{...r,footWorld:r.footWorld.map((p,i)=>i===0?[p[0],p[1],p[2]+.01]:p)}:r)).pass,missing:!audit(rows.slice(1)).pass,unsupported:!audit(rows.map((r,f)=>f===60?{...r,headWorld:[r.headWorld[0],r.headWorld[1],r.headWorld[2]+.5]}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Actual original Three.js rig; fixed flat shoes, symmetric hip hinge/hold/recovery (distinct from squat), R14 neutral joint continuity, limb reach and bone lengths, self/ground collision, C2 authored descent/rise trajectory, assumed-mass support proxy only. No validated physical balance, prop interaction or artistic approval.'};
fs.writeFileSync(path.join(out,'bend-QA.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(out,'bend-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
