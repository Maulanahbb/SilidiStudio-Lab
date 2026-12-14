import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applyBend} from '../stage3b-hinge/bend.ts';
import {applyTurn,targets,FPS,FRAMES,TURN} from './turn.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const neutral=applyBend(scene,rig,0).row,rows=Array.from({length:FRAMES},(_,f)=>applyTurn(scene,rig,f).row);
const v=(a:number[])=>new T.Vector3().fromArray(a),dist=(a:number[],b:number[])=>v(a).distanceTo(v(b));
const keys=['hip','knee','ankle','shoulder','elbow','wrist'] as const;
const angle=(a:number[],b:number[],c:number[])=>v(a).sub(v(b)).angleTo(v(c).sub(v(b)))*180/Math.PI;
function audit(samples:any[]){
 const issues:any[]=[];if(samples.length!==FRAMES)return {pass:false,issues:['frame_count']};
 const fail=(f:number,kind:string,value:any)=>issues.push({f,kind,value});
 let maxSlip=0,maxYawSlip=0,maxStep=0,maxTurnStep=0,maxReach=0,minKnee=180,maxKnee=0,neutralError=0,maxPenetration=0,maxGroundError=0,maxAnchorError=0;
 const swings=[0,0],lift=[0,0],landedYaw=[0,0];
 for(let f=0;f<FRAMES;f++){
  const r=samples[f],p=samples[f-1],q=targets(f),check=[...r.rootWorld,...r.hipWorld,...r.headWorld,r.rootYaw,...r.footYaw];
  if(r.f!==f||!check.every(Number.isFinite)||Math.abs(r.rootYaw-q.yaw)>1e-7||dist(r.rootWorld,q.root.toArray())>1e-7||dist(r.hipWorld,[q.root.x,q.height,q.root.z])>1e-7)fail(f,'root trajectory',r.rootYaw);
  if(r.collision.hits.length||r.collision.maxPenetrationM>.0005)fail(f,'collision',r.collision.hits);
  maxPenetration=Math.max(maxPenetration,r.collision.maxPenetrationM);
  if(!r.feet.some((x:any)=>x.planted))fail(f,'no support',null);
  if(p){maxTurnStep=Math.max(maxTurnStep,Math.abs(r.rootYaw-p.rootYaw));if(r.rootYaw<p.rootYaw-1e-8)fail(f,'turn reversal',r.rootYaw);}
  for(let i=0;i<2;i++){
   const j=r.joints[i],ft=r.feet[i],w=r.footWorld[i],target=q.feet[i],k=angle(j.hip,j.knee,j.ankle);
   const e=Math.max(dist(w,target.target.toArray()),dist(ft.target,target.target.toArray()),dist(w,j.ankle));
   maxAnchorError=Math.max(maxAnchorError,e);maxReach=Math.max(maxReach,j.legResidualM,j.armResidualM);minKnee=Math.min(minKnee,k);maxKnee=Math.max(maxKnee,k);
   if(!keys.every(key=>j[key].every(Number.isFinite))||!w.every(Number.isFinite)||!Number.isFinite(k)||e>.001||Math.abs(r.footYaw[i]-target.heading)>1e-7||ft.planted!==target.planted||ft.mode!==(target.planted?'flat':'swing')||ft.pitch!==0)fail(f,'foot/pose trace',{i,e});
   if(j.legResidualM>.002||j.armResidualM>.003||Math.abs(dist(j.hip,j.knee)-.355)>.0001||Math.abs(dist(j.knee,j.ankle)-.355)>.0001||Math.abs(dist(j.shoulder,j.elbow)-.255)>.0001||Math.abs(dist(j.elbow,j.wrist)-.265)>.0001||k<115||k>177)fail(f,'reach/bone/knee',{i,k});
   const ground=w[1]-.025;if(ft.planted){maxGroundError=Math.max(maxGroundError,Math.abs(ground));landedYaw[i]=r.footYaw[i];if(Math.abs(ground)>.001)fail(f,'planted ground',ground);}
   else{swings[i]++;lift[i]=Math.max(lift[i],ground);if(ground<-.0005||Math.abs(ground-target.clearance)>.001)fail(f,'swing clearance',ground);}
   if(p){
    if(ft.planted&&p.feet[i].planted){maxSlip=Math.max(maxSlip,dist(w,p.footWorld[i]));maxYawSlip=Math.max(maxYawSlip,Math.abs(r.footYaw[i]-p.footYaw[i]));}
    maxStep=Math.max(maxStep,...keys.map(key=>dist(j[key],p.joints[i][key])));
   }
   if(f===0||f===FRAMES-1){
    const yaw=f===0?0:TURN;for(const key of keys)neutralError=Math.max(neutralError,dist(j[key],v(neutral.joints[i][key]).applyAxisAngle(new T.Vector3(0,1,0),yaw).toArray()));
   }
  }
 }
 if(maxSlip>.001||maxYawSlip>1e-7||maxStep>.04||maxTurnStep>.025||neutralError>.0001||swings.some(n=>n<18)||lift.some(n=>n<.049||n>.053)||landedYaw.some(n=>Math.abs(n-TURN)>1e-7)||Math.abs(samples[FRAMES-1].rootYaw-TURN)>1e-7)fail(-1,'support/turn summary',{maxSlip,maxYawSlip,maxStep,maxTurnStep,neutralError,swings,lift,landedYaw});
 return {pass:issues.length===0,issues:issues.slice(0,25),issueCount:issues.length,maxSlip,maxYawSlip,maxStep,maxTurnStep,maxReach,minKnee,maxKnee,neutralError,maxPenetration,maxGroundError,maxAnchorError,swings,lift,landedYaw};
}
const qa=audit(rows),mutate=(fn:(r:any,f:number)=>any)=>rows.map(fn);
const controls={frozen:!audit(mutate((r,f)=>({...rows[0],f}))).pass,missing:!audit(rows.slice(1)).pass,plantedSlide:!audit(mutate((r,f)=>f===38?{...r,footWorld:[r.footWorld[0],[r.footWorld[1][0]+.01,...r.footWorld[1].slice(1)]]}:r)).pass,plantedTwist:!audit(mutate((r,f)=>f===38?{...r,footYaw:[r.footYaw[0],.12]}:r)).pass,bodyOnly:!audit(mutate(r=>({...r,footYaw:[0,0]}))).pass,airborne:!audit(mutate((r,f)=>f===38?{...r,feet:r.feet.map((x:any)=>({...x,planted:false}))}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Actual original mesh rig, two sequential replant steps with locked world anchor and heading during support, measured joints, collision, stance and recovery. Not validated physical balance or general locomotion.'};
fs.writeFileSync(path.join(out,'turn-QA.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(out,'turn-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
