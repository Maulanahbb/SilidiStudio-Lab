import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applyBend} from '../stage3b-hinge/bend.ts';
import {applyHead,headAngles,FPS,FRAMES} from './head.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const neutral=applyBend(scene,rig,0).row;
const rows=Array.from({length:FRAMES},(_,f)=>applyHead(scene,rig,f).row);
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
const quat=(a:number[])=>new T.Quaternion().fromArray(a);
const valid=(x:any,n:number)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite);
function audit(samples:any[]){
 const issues:any[]=[],fail=(f:number,kind:string,value:any)=>issues.push({f,kind,value});
 if(samples.length!==FRAMES)return {pass:false,issues:[{kind:'frame_count'}]};
 let peak=0,maxStep=0,maxAngularAccel=0,maxFrozenBodyError=0,maxForwardError=0,maxContactError=0,maxPenetration=0;
 let previous:T.Quaternion|undefined,previousVelocity:T.Vector3|undefined;
 for(let f=0;f<FRAMES;f++){
  const r=samples[f];
  if(r.f!==f||!valid(r.headQuaternion,4)||!valid(r.headForward,3)||!valid(r.headWorld,3)){fail(f,'invalid_head_trace',null);continue;}
  const q=quat(r.headQuaternion),wanted=new T.Quaternion().setFromEuler(new T.Euler(...headAngles(f),'XYZ'));
  if(Math.abs(q.length()-1)>1e-8||q.angleTo(wanted)>1e-6)fail(f,'head_quaternion',r.headQuaternion);
  const forward=new T.Vector3(0,0,.288).applyQuaternion(q).add(new T.Vector3().fromArray(r.headWorld)).toArray();
  const err=dist(forward,r.headForward);maxForwardError=Math.max(err,maxForwardError);if(err>1e-6)fail(f,'face_forward_landmark',err);
  peak=Math.max(peak,q.angleTo(new T.Quaternion()));
  if(previous){
   const d=q.clone().multiply(previous.clone().invert()).normalize();if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);
   const s=Math.hypot(d.x,d.y,d.z),angle=2*Math.atan2(s,d.w),velocity=new T.Vector3(d.x,d.y,d.z).multiplyScalar(s>1e-10?angle*FPS/s:0);
   maxStep=Math.max(maxStep,angle);if(previousVelocity)maxAngularAccel=Math.max(maxAngularAccel,velocity.distanceTo(previousVelocity)*FPS);previousVelocity=velocity;
  }previous=q;
  if(r.collision.hits.length||r.collision.maxPenetrationM>.0005||r.collision.checkedPairs!==neutral.collision.checkedPairs||JSON.stringify(r.collision.parts)!==JSON.stringify(neutral.collision.parts))fail(f,'collision_or_coverage',r.collision);
  maxPenetration=Math.max(maxPenetration,r.collision.maxPenetrationM);
  maxFrozenBodyError=Math.max(maxFrozenBodyError,dist(r.hipWorld,neutral.hipWorld),dist(r.headWorld,neutral.headWorld));
  for(let i=0;i<2;i++){
   const j=r.joints[i],ft=r.feet[i],w=r.footWorld[i];
   for(const k of ['hip','knee','ankle','shoulder','elbow','wrist']){
    if(!valid(j[k],3))fail(f,'invalid_joint',k);
    else maxFrozenBodyError=Math.max(maxFrozenBodyError,dist(j[k],neutral.joints[i][k]));
   }
   const contact=Math.abs(w[1]+ft.contactOffset[1]-.004);maxContactError=Math.max(maxContactError,contact);
   if(!ft.planted||ft.mode!=='flat'||ft.pitch!==0||dist(w,neutral.footWorld[i])>.001||dist(w,ft.target)>.001||contact>.001||j.legResidualM>.002||j.armResidualM>.003)fail(f,'foot_or_reach',i);
   if(Math.abs(dist(j.hip,j.knee)-.355)>.0001||Math.abs(dist(j.knee,j.ankle)-.355)>.0001||Math.abs(dist(j.shoulder,j.elbow)-.255)>.0001||Math.abs(dist(j.elbow,j.wrist)-.265)>.0001)fail(f,'bone_length',i);
  }
 }
 if(![peak,maxStep,maxAngularAccel,maxFrozenBodyError,maxForwardError,maxContactError,maxPenetration].every(Number.isFinite)||peak<.55||peak>.57||maxStep>.04||maxAngularAccel>3.5||maxFrozenBodyError>.0001||maxForwardError>1e-6)fail(-1,'trajectory',{peak,maxStep,maxAngularAccel,maxFrozenBodyError});
 return {pass:issues.length===0,issueCount:issues.length,issues:issues.slice(0,30),peakAngleRad:peak,maxAngularStepRad:maxStep,maxAngularAccelRadS2:maxAngularAccel,maxFrozenBodyError,maxForwardError,maxContactError,maxPenetration};
}
const qa=audit(rows);
const change=(fn:(r:any,f:number)=>any)=>rows.map(fn);
const controls={
 frozen:!audit(change(r=>({...r,headQuaternion:rows[0].headQuaternion,headForward:rows[0].headForward}))).pass,
 missing:!audit(rows.slice(1)).pass,
 teleport:!audit(change((r,f)=>f===30?{...rows[61],f}:r)).pass,
 wrongForward:!audit(change((r,f)=>f===61?{...r,headForward:rows[0].headForward}:r)).pass,
 sliding:!audit(change((r,f)=>f===60?{...r,footWorld:r.footWorld.map((p:number[],i:number)=>i===0?[p[0],p[1],p[2]+.01]:p)}:r)).pass,
 invalidQuaternion:!audit(change((r,f)=>f===60?{...r,headQuaternion:[0,0,0,0]}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Original actual rig, isolated head orientation and face-forward landmark; fixed body, exact contact and posed-mesh collision. No eye, facial, physical balance or artistic approval claim.'};
fs.writeFileSync(path.join(out,'head-QA.json'),JSON.stringify(report,null,2));
fs.writeFileSync(path.join(out,'head-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
