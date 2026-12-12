import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applyBend,bendAmount} from '../stage3b-hinge/bend.ts';
import {applyGesture,FPS,FRAMES} from './gesture.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const neutral=applyBend(scene,rig,0).row;
const rows=Array.from({length:FRAMES},(_,f)=>applyGesture(scene,rig,f).row);
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
const keys=['hip','knee','ankle','shoulder','elbow','wrist'] as const;
function angle(a:number[],b:number[],c:number[]){const u=a.map((x,i)=>x-b[i]),v=c.map((x,i)=>x-b[i]);return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;}
function center(r:any){
 const c=r.hipWorld.map((v:number,k:number)=>.4*(v+.37*(r.headWorld[k]-v))+.2*r.headWorld[k]);
 for(const j of r.joints)for(let k=0;k<3;k++)c[k]+=.10*(j.hip[k]+j.knee[k])/2+.05*(j.knee[k]+j.ankle[k])/2+.035*(j.shoulder[k]+j.elbow[k])/2+.015*(j.elbow[k]+j.wrist[k])/2;
 return c;
}
function audit(samples:any[]){
 const issues:any[]=[],fail=(f:number,kind:string,value:any)=>issues.push({f,kind,value});
 if(samples.length!==FRAMES)return {pass:false,issues:[{kind:'frame_count'}]};
 let maxFootError=0,maxSlip=0,maxContactError=0,maxPenetration=0,maxJointStep=0,maxWristAcceleration=0,neutralPoseError=0,maxFrozenBodyError=0,maxTargetError=0,minElbow=180,maxElbow=0,peakExcursion=0,maxProxyX=0,minProxyZ=Infinity,maxProxyZ=-Infinity;
 const centers=samples.map(center);
 for(let f=0;f<samples.length;f++){
  const r=samples[f],p=samples[f-1],q=samples[f-2],g=bendAmount(f/FPS),atRest=f<=18||f>=110,hold=f>=51&&f<=72;
  if(r.f!==f||!r.hipWorld.every(Number.isFinite)||!r.headWorld.every(Number.isFinite))fail(f,'frame_or_nonfinite',r.f);
  if(r.collision.hits.length||r.collision.maxPenetrationM>.0005||r.collision.checkedPairs!==neutral.collision.checkedPairs||JSON.stringify(r.collision.parts)!==JSON.stringify(neutral.collision.parts))fail(f,'collision_or_coverage',r.collision);
  maxPenetration=Math.max(maxPenetration,r.collision.maxPenetrationM);
  maxFrozenBodyError=Math.max(maxFrozenBodyError,dist(r.hipWorld,neutral.hipWorld),dist(r.headWorld,neutral.headWorld));
  for(let i=0;i<2;i++){
   const j=r.joints[i],ft=r.feet[i],w=r.footWorld[i],anchor=neutral.footWorld[i];
   const e=Math.max(dist(anchor,w),dist(neutral.feet[i].target,ft.target));maxFootError=Math.max(maxFootError,e);
   const ground=Math.abs(w[1]+ft.contactOffset[1]-.004);maxContactError=Math.max(maxContactError,ground);
   if(!ft.planted||ft.pitch!==0||ft.mode!=='flat'||e>.001||ground>.001)fail(f,'foot_anchor',{i,e,ground});
   if(j.legResidualM>.002||j.armResidualM>.003||Math.abs(dist(j.hip,j.knee)-.355)>.0001||Math.abs(dist(j.knee,j.ankle)-.355)>.0001||Math.abs(dist(j.shoulder,j.elbow)-.255)>.0001||Math.abs(dist(j.elbow,j.wrist)-.265)>.0001)fail(f,'reach_or_bone',i);
   for(const key of keys){
    if(!j[key].every(Number.isFinite))fail(f,'nonfinite_joint',key);
    if(i===0||key==='hip'||key==='knee'||key==='ankle'||key==='shoulder')maxFrozenBodyError=Math.max(maxFrozenBodyError,dist(j[key],neutral.joints[i][key]));
    if(atRest)neutralPoseError=Math.max(neutralPoseError,dist(j[key],neutral.joints[i][key]));
    if(p)maxJointStep=Math.max(maxJointStep,dist(j[key],p.joints[i][key]));
   }
   if(p)maxSlip=Math.max(maxSlip,dist(w,p.footWorld[i]));
  }
  const arm=r.joints[1],k=angle(arm.shoulder,arm.elbow,arm.wrist);
  minElbow=Math.min(minElbow,k);maxElbow=Math.max(maxElbow,k);
  const target=[.245+.305*g,.625+.435*g,.035+.185*g],error=dist(arm.wrist,target);
  maxTargetError=Math.max(maxTargetError,error);peakExcursion=Math.max(peakExcursion,dist(arm.wrist,neutral.joints[1].wrist));
  if(!Number.isFinite(k)||k<80||k>150||error>.001||hold&&(k<108||k>118))fail(f,'gesture_pose',{k,error});
  if(q)maxWristAcceleration=Math.max(maxWristAcceleration,Math.hypot(...arm.wrist.map((x:number,i:number)=>(x-2*p.joints[1].wrist[i]+q.joints[1].wrist[i])*FPS**2)));
  if(f>0&&f<samples.length-1){
   const c=centers[f],a=centers[f-1],b=centers[f+1],x=c[0]-(c[1]-.004)*(a[0]-2*c[0]+b[0])*FPS**2/9.81,z=c[2]-(c[1]-.004)*(a[2]-2*c[2]+b[2])*FPS**2/9.81;
   maxProxyX=Math.max(maxProxyX,Math.abs(x));minProxyZ=Math.min(minProxyZ,z);maxProxyZ=Math.max(maxProxyZ,z);
   if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>.09||z<-.023||z>.073)fail(f,'support_proxy',{x,z});
  }
 }
 if(maxSlip>.001||maxJointStep>.04||maxWristAcceleration>3.2||neutralPoseError>.0001||maxFrozenBodyError>.0001||maxTargetError>.001||peakExcursion<.55||peakExcursion>.575)fail(-1,'trajectory_or_neutral',{maxSlip,maxJointStep,maxWristAcceleration,neutralPoseError,maxFrozenBodyError,maxTargetError,peakExcursion});
 return {pass:issues.length===0,issues:issues.slice(0,30),issueCount:issues.length,maxFootError,maxSlip,maxContactError,maxPenetration,maxJointStep,maxWristAcceleration,neutralPoseError,maxFrozenBodyError,maxTargetError,minElbow,maxElbow,peakExcursion,maxProxyX,minProxyZ,maxProxyZ};
}
const qa=audit(rows);
const controls={frozen:!audit(rows.map((r,f)=>({...neutral,f}))).pass,missing:!audit(rows.slice(1)).pass,sliding:!audit(rows.map((r,f)=>f===60?{...r,footWorld:r.footWorld.map((p,i)=>i===0?[p[0],p[1],p[2]+.01]:p)}:r)).pass,wrongArm:!audit(rows.map(r=>({...r,joints:r.joints.map((j,i)=>i===1?{...j,wrist:neutral.joints[1].wrist}:j)}))).pass,teleport:!audit(rows.map((r,f)=>f===30?{...rows[61],f}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Actual original rig, one right-arm explanatory extension with C2 wrist target and fixed lower body, verified limb lengths and actual mesh collision; assumed-mass support proxy, no physical balance or finger acting claim.'};
fs.writeFileSync(path.join(out,'gesture-QA.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(out,'gesture-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
