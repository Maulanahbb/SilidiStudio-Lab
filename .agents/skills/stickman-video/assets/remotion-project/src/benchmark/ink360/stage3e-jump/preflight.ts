import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applySquat} from '../stage3b/squat.ts';
import {applyJump,jumpTargets,FPS,FRAMES} from './jump.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const neutral=applySquat(scene,rig,0).row,rows=Array.from({length:FRAMES},(_,f)=>applyJump(scene,rig,f).row);
const v=(a:number[])=>new T.Vector3().fromArray(a),dist=(a:number[],b:number[])=>v(a).distanceTo(v(b));
const keys=['hip','knee','ankle','shoulder','elbow','wrist'] as const;
function audit(samples:any[]){
 if(samples.length!==FRAMES)return {pass:false,issues:['frame count']};
 const issues:any[]=[];const fail=(f:number,kind:string,value:any)=>issues.push({f,kind,value});
 let peak=0,peakFoot=0,airFrames=0,maxStep=0,maxSlip=0,maxReach=0,neutralError=0,maxPenetration=0,maxBallisticError=0,minKnee=180,maxKnee=0;
 for(let f=0;f<FRAMES;f++){
  const r=samples[f],p=samples[f-1],q=jumpTargets(f);
  if(r.f!==f||!r.rootWorld.every(Number.isFinite)||dist(r.rootWorld,[0,q.y,0])>1e-7||dist(r.hipWorld,[0,q.y+.728-.26*q.b,-.14*q.b])>1e-7||r.flight!==q.flight)fail(f,'root/hip/flight trace',r.rootWorld);
  if(r.collision.hits.length||r.collision.maxPenetrationM>.0005)fail(f,'collision',r.collision.hits);
  maxPenetration=Math.max(maxPenetration,r.collision.maxPenetrationM);peak=Math.max(peak,r.rootWorld[1]);if(r.flight)airFrames++;
  if(f>48&&f<60)maxBallisticError=Math.max(maxBallisticError,Math.abs((samples[f+1].rootWorld[1]-2*r.rootWorld[1]+p.rootWorld[1])*FPS**2+9.81));
  for(let i=0;i<2;i++){
   const j=r.joints[i],ft=r.feet[i],w=r.footWorld[i],target=[i===0?-.112:.112,.025+q.y+q.tuck,0],k=v(j.hip).sub(v(j.knee)).angleTo(v(j.ankle).sub(v(j.knee)))*180/Math.PI;
   minKnee=Math.min(minKnee,k);maxKnee=Math.max(maxKnee,k);maxReach=Math.max(maxReach,j.armResidualM,j.legResidualM);peakFoot=Math.max(peakFoot,w[1]-.025);
   if(!keys.every(key=>j[key].every(Number.isFinite))||!w.every(Number.isFinite)||!Number.isFinite(k)||dist(w,target)>.001||dist(ft.target,target)>.001||dist(j.ankle,w)>.001||ft.planted===q.flight||ft.mode!==(q.flight?'air':'flat')||ft.pitch!==0)fail(f,'contact/pose',{i,w});
   if(j.legResidualM>.002||j.armResidualM>.003||Math.abs(dist(j.hip,j.knee)-.355)>.0001||Math.abs(dist(j.knee,j.ankle)-.355)>.0001||Math.abs(dist(j.shoulder,j.elbow)-.255)>.0001||Math.abs(dist(j.elbow,j.wrist)-.265)>.0001||k<75||k>177)fail(f,'bone/reach/knee',{i,k});
   if(q.flight&&w[1]-.025<.025)fail(f,'airborne clearance',w[1]);
   if(p){maxStep=Math.max(maxStep,...keys.map(key=>dist(j[key],p.joints[i][key])));if(ft.planted&&p.feet[i].planted)maxSlip=Math.max(maxSlip,dist(w,p.footWorld[i]));}
   if(f<=18||f>=99)for(const key of keys)neutralError=Math.max(neutralError,dist(j[key],neutral.joints[i][key]));
  }
 }
 if(airFrames!==11||Math.abs(peak-.1962)>.0001||Math.abs(peakFoot-.2362)>.001||maxBallisticError>1e-7||maxSlip>.001||neutralError>.0001||maxStep>.115)fail(-1,'flight/landing summary',{airFrames,peak,peakFoot,maxBallisticError,maxSlip,neutralError,maxStep});
 return {pass:issues.length===0,issues:issues.slice(0,25),issueCount:issues.length,airFrames,peak,peakFoot,maxBallisticError,maxSlip,maxStep,maxReach,neutralError,maxPenetration,minKnee,maxKnee};
}
const qa=audit(rows),mutate=(fn:(r:any,f:number)=>any)=>rows.map(fn);
const controls={frozen:!audit(mutate((r,f)=>({...rows[0],f}))).pass,missing:!audit(rows.slice(1)).pass,groundSlide:!audit(mutate((r,f)=>f===35?{...r,footWorld:[[r.footWorld[0][0]+.01,...r.footWorld[0].slice(1)],r.footWorld[1]]}:r)).pass,fakeSupport:!audit(mutate((r,f)=>f===54?{...r,feet:r.feet.map((ft:any)=>({...ft,planted:true}))}:r)).pass,rootSpike:!audit(mutate((r,f)=>f===54?{...r,rootWorld:[0,.5,0]}:r)).pass,landingDrift:!audit(mutate((r,f)=>f===110?{...r,hipWorld:[0,.7,.05]}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Original rig, symmetric preparation, ballistic root flight, toe clearance and contact, knee tuck, landing compression and recovery. Not validated force dynamics.'};
fs.writeFileSync(path.join(out,'jump-QA.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(out,'jump-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
