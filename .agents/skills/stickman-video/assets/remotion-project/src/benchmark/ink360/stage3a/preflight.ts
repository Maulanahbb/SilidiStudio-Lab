import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
import {makeActingRig} from '../acting.ts';
import {applyWalk,FPS,FRAMES,events} from './walk.ts';
import {profileQA,swingTraceQA,swingClearance} from './swing.ts';
import {lateralSupportProxy} from './balance.ts';
const rigScene=new T.Scene(),rig=makeActingRig(rigScene,new T.MeshBasicMaterial({color:0x261722}));
const rows:any[]=[],issues:any[]=[];
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
function angle(a:number[],b:number[],c:number[]){const u=a.map((x,i)=>x-b[i]),v=c.map((x,i)=>x-b[i]);return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;}
let neutralMin=180,neutralMax=0,kneeMin=180,maxDepth=0,maxSlip=0,maxFootError=0,maxSpeed=0,maxAccel=0,maxJerk=0,maxJointStep=0,midMin=Infinity,midMax=0,prevVel=0,prevAcc=0,maxPelvisVertAccel=0,maxPelvisLatAccel=0,maxPelvisStep=0,maxRollSlip=0,maxContactError=0,maxSwingClearance=0,rollFrames=0;
for(let f=0;f<FRAMES;f++){
 const r=applyWalk(rigScene,rig,f).row,p=rows[f-1];rows.push(r);
 maxDepth=Math.max(maxDepth,r.collision.maxPenetrationM);
 if(r.collision.hits.length)issues.push({f,kind:'collision',hits:r.collision.hits});
 if(r.feet.every(x=>!x.planted))issues.push({f,kind:'no_support'});
 r.joints.forEach((j,i)=>{const k=angle(j.hip,j.knee,j.ankle);kneeMin=Math.min(kneeMin,k);if(f<=10||f>=120){neutralMin=Math.min(neutralMin,k);neutralMax=Math.max(neutralMax,k);if(k<155||k>177)issues.push({f,i,kind:'neutral_knee',k});}
  const e=dist(r.feet[i].target,r.footWorld[i]);maxFootError=Math.max(e,maxFootError);if(e>.002||j.legResidualM>.002||j.armResidualM>.003)issues.push({f,i,kind:'reach',e,arm:j.armResidualM});
  if(k<95||k>179.9)issues.push({f,i,kind:'walk_knee',k});
  if(Math.abs(dist(j.hip,j.knee)-.355)>.0001||Math.abs(dist(j.knee,j.ankle)-.355)>.0001)issues.push({f,i,kind:'bone_length'});
  const ft=r.feet[i],c=ft.contactOffset,world=r.footWorld[i];
  const floor=world[1]+c[1]-.004;
  if(ft.planted){maxContactError=Math.max(maxContactError,Math.abs(floor));if(Math.abs(floor)>.001)issues.push({f,i,kind:'stance_contact',floor});if(ft.mode!=='flat')rollFrames++;}
  else{maxSwingClearance=Math.max(maxSwingClearance,floor);if(floor<-.0005)issues.push({f,i,kind:'swing_ground',floor});}
  if(p){const old=p.feet[i];if(ft.planted&&old.planted){
   if(ft.mode==='flat'&&old.mode==='flat'){const slip=dist(world,p.footWorld[i]);maxSlip=Math.max(maxSlip,slip);if(slip>.001)issues.push({f,i,kind:'foot_slip',slip});}
   else{const dp=ft.pitch-old.pitch,dy=(c[1]+old.contactOffset[1])/2,dz=(c[2]+old.contactOffset[2])/2;
    // Finite-difference approximation of the velocity of the material point at ground contact.
    const rollSlip=Math.hypot(world[1]-p.footWorld[i][1]-dp*dz,world[2]-p.footWorld[i][2]+dp*dy);
    maxRollSlip=Math.max(maxRollSlip,rollSlip);if(rollSlip>.001)issues.push({f,i,kind:'roll_slip',rollSlip});}
  }
   const step=Math.max(...['hip','knee','ankle','shoulder','elbow','wrist'].map(k=>dist(j[k],p.joints[i][k])));maxJointStep=Math.max(maxJointStep,step);if(step>.12)issues.push({f,i,kind:'joint_step',step});}
 });
 if(p){const vel=(r.rootZ-p.rootZ)*FPS,acc=(vel-prevVel)*FPS,jerk=(acc-prevAcc)*FPS;maxSpeed=Math.max(maxSpeed,vel);maxAccel=Math.max(maxAccel,Math.abs(acc));maxJerk=Math.max(maxJerk,Math.abs(jerk));
  if(vel<-.0001||Math.abs(acc)>2.0||Math.abs(jerk)>16)issues.push({f,kind:'root_trajectory',vel,acc,jerk});
  if(f>=39&&f<=82){midMin=Math.min(midMin,vel);midMax=Math.max(midMax,vel);if(vel<.32)issues.push({f,kind:'mid_walk_stall',vel});}
  maxPelvisStep=Math.max(maxPelvisStep,dist(r.hipWorld,p.hipWorld));if(f>1){const q=rows[f-2];maxPelvisVertAccel=Math.max(maxPelvisVertAccel,Math.abs(r.hipWorld[1]-2*p.hipWorld[1]+q.hipWorld[1])*FPS**2);maxPelvisLatAccel=Math.max(maxPelvisLatAccel,Math.abs(r.hipWorld[0]-2*p.hipWorld[0]+q.hipWorld[0])*FPS**2);if(maxPelvisVertAccel>1.5||maxPelvisLatAccel>3.0)issues.push({f,kind:"pelvis_acceleration",vertical:maxPelvisVertAccel,lateral:maxPelvisLatAccel});}
  prevVel=vel;prevAcc=acc;}
}
// Assess relative wrist-to-shoulder sagittal motion against actual ankle separation.
function reciprocal(samples:any[]){
 const p=samples.map(r=>{const [a,b]=r.joints;return {x:a.ankle[2]-b.ankle[2],y:(a.wrist[2]-a.shoulder[2])-(b.wrist[2]-b.shoulder[2])}}).filter(p=>Math.abs(p.x)>.08);
 const n=p.length, mx=p.reduce((s,p)=>s+p.x,0)/n,my=p.reduce((s,p)=>s+p.y,0)/n;
 const cov=p.reduce((s,p)=>s+(p.x-mx)*(p.y-my),0),vx=p.reduce((s,p)=>s+(p.x-mx)**2,0),vy=p.reduce((s,p)=>s+(p.y-my)**2,0);
 const correlation=cov/Math.sqrt(vx*vy),opposition=p.filter(p=>p.x*p.y<0).length/n,minSwing=Math.min(...p.map(p=>Math.abs(p.y)));
 return {samples:n,correlation,opposition,minSwing,pass:n>=40&&Number.isFinite(correlation)&&correlation<=-.85&&opposition>=.95&&minSwing>=.04};
}
const reciprocalQA=reciprocal(rows);
// Negative controls: swap the relative wrist trajectories, and eliminate swing.
// Both must fail the very same gate; guard against a vacuous or sign-inverted test.
const transformed=(kind:string)=>rows.map(r=>({...r,joints:r.joints.map((j:any,i:number)=>({...j,wrist:[j.wrist[0],j.wrist[1],j.shoulder[2]+(kind==='freeze'?0:r.joints[1-i].wrist[2]-r.joints[1-i].shoulder[2])]}))}));
const negativeControls={mirrored:!reciprocal(transformed('mirror')).pass,frozen:!reciprocal(transformed('freeze')).pass};
if(!reciprocalQA.pass||!negativeControls.mirrored||!negativeControls.frozen)issues.push({kind:'reciprocal_swing',reciprocalQA,negativeControls});
// R5: lateral support-alignment proxy, not a dynamic balance or mass model.
// 0.112 m is the existing stance half-width. Require load to begin before
// the first swing and to remain on the correct side throughout single support.
function supportLoad(samples:any[]){
 const single=samples.flatMap(r=>r.feet.flatMap((ft:any,i:number)=>ft.planted&&!r.feet[1-i].planted?[{r,i}]:[]));
 const n=single.length,errors=single.map(({r,i})=>Math.abs(r.hipWorld[0]-r.footWorld[i][0]));
 const mean=errors.reduce((s,x)=>s+x,0)/Math.max(1,n),max=Math.max(...errors);
 const correct=single.filter(({r,i})=>r.hipWorld[0]*r.footWorld[i][0]>0).length;
 const first=single[0],before=first?samples[Math.max(0,first.r.f-2)]:null;
 const sign=first?Math.sign(first.r.footWorld[first.i][0]):0;
 const firstLoad=first?first.r.hipWorld[0]*sign:0,preload=before?before.hipWorld[0]*sign:0;
 const trunkMean=single.reduce((s,{r,i})=>s+Math.abs((r.hipWorld[0]+r.headWorld[0])/2-r.footWorld[i][0]),0)/Math.max(1,n);
 return {samples:n,meanPelvisOffsetM:mean,maxPelvisOffsetM:max,correctSide:correct,firstLiftLoadM:firstLoad,preLiftLoadM:preload,trunkMidpointMeanOffsetM:trunkMean,pass:n>=50&&correct===n&&mean<=.065&&max<=.09&&firstLoad>=.045&&preload>=.035};
}
const supportQA=supportLoad(rows);
const transformLoad=(factor:number)=>rows.map(r=>({...r,hipWorld:[r.hipWorld[0]*factor,...r.hipWorld.slice(1)],headWorld:[r.headWorld[0]*factor,...r.headWorld.slice(1)]}));
const supportNegativeControls={noLoad:!supportLoad(transformLoad(0)).pass,wrongSide:!supportLoad(transformLoad(-1)).pass};
if(!supportQA.pass||!supportNegativeControls.noLoad||!supportNegativeControls.wrongSide)issues.push({kind:'support_alignment_proxy',supportQA,supportNegativeControls});
// R7: use measured world-space joint axes, not requested Euler angles.
 // Ignore small leg separations; check meaningful counterrotation amplitude,
 // correlation, and the correct relation of pelvis rotation to advancing foot.
function counterMotion(samples:any[]){
 const axis=(r:any,key:string)=>Math.atan2(r.joints[0][key][2]-r.joints[1][key][2],r.joints[1][key][0]-r.joints[0][key][0]);
 const a=samples.map(r=>({hip:axis(r,'hip'),shoulder:axis(r,'shoulder'),foot:r.joints[0].ankle[2]-r.joints[1].ankle[2]})).filter(r=>Math.abs(r.foot)>.08);
 const n=a.length,mean=(x:number[])=>x.reduce((s,v)=>s+v,0)/Math.max(1,x.length);
 const corr=(x:number[],y:number[])=>{const mx=mean(x),my=mean(y);const xx=x.map(v=>v-mx),yy=y.map(v=>v-my);return xx.reduce((s,v,i)=>s+v*yy[i],0)/Math.sqrt(xx.reduce((s,v)=>s+v*v,0)*yy.reduce((s,v)=>s+v*v,0));};
 const hip=a.map(r=>r.hip),shoulder=a.map(r=>r.shoulder),foot=a.map(r=>r.foot);
 const correlation=corr(hip,shoulder),hipFootCorrelation=corr(hip,foot),opposition=mean(a.map(r=>Number(r.hip*r.shoulder<0))),hipAmplitude=mean(hip.map(Math.abs)),shoulderAmplitude=mean(shoulder.map(Math.abs));
 return {samples:n,correlation,hipFootCorrelation,opposition,hipAmplitudeRad:hipAmplitude,shoulderAmplitudeRad:shoulderAmplitude,pass:n>=40&&Number.isFinite(correlation)&&correlation<=-.85&&hipFootCorrelation>=.85&&opposition>=.95&&hipAmplitude>=.025&&shoulderAmplitude>=.025&&Math.max(...hip.map(Math.abs),...shoulder.map(Math.abs))<=.15};
}
const counterQA=counterMotion(rows);
const alterShoulders=(freeze:boolean)=>rows.map(r=>{const a=r.joints[0].shoulder,b=r.joints[1].shoulder,m=(a[2]+b[2])/2;return {...r,joints:r.joints.map((j:any)=>({...j,shoulder:[j.shoulder[0],j.shoulder[1],freeze?m:2*m-j.shoulder[2]]}))};});
const counterNegativeControls={samePhase:!counterMotion(alterShoulders(false)).pass,frozen:!counterMotion(alterShoulders(true)).pass};
if(!counterQA.pass||!counterNegativeControls.samePhase||!counterNegativeControls.frozen)issues.push({kind:'counter_motion',counterQA,counterNegativeControls});
const lateralProxy=lateralSupportProxy(rows,FPS);
const lateralProxyNegativeControls={frozen:!lateralSupportProxy(rows,FPS,'frozen').pass,mirror:!lateralSupportProxy(rows,FPS,'mirror').pass};
if(!lateralProxy.pass||!lateralProxyNegativeControls.frozen||!lateralProxyNegativeControls.mirror)issues.push({kind:'lateral_inertial_proxy',lateralProxy,lateralProxyNegativeControls});
const clearanceProfile=profileQA(swingClearance),clearanceTrace=swingTraceQA(rows,events,FPS);
const oldProfile=(u:number)=>u<=0||u>=1?0:.070*Math.sin(Math.PI*u)**2;
const clearanceNegativeControls={oldC1:!profileQA(oldProfile).pass,frozen:!profileQA(()=>0).pass,shiftedTrace:!swingTraceQA(rows.map(r=>({...r,footWorld:r.footWorld.map((p:number[],i:number)=>[p[0],p[1]+(r.feet[i].planted?0:.005),p[2]])})),events,FPS).pass};
if(!clearanceProfile.pass||!clearanceTrace.pass||Object.values(clearanceNegativeControls).some(x=>!x))issues.push({kind:'swing_clearance_continuity',clearanceProfile,clearanceTrace,clearanceNegativeControls});
// R14: evaluate the actual stance knee when exactly one foot carries support.
// Candidate-specific art-direction target, not a normative human gait threshold.
// Compare old .035m walking drop using the very same real geometry rig.
function stanceExtension(samples:any[]){
 const angles:number[]=[];
 for(const r of samples)for(let i=0;i<2;i++)if(r.feet[i].planted&&!r.feet[1-i].planted){
  const j=r.joints[i];angles.push(angle(j.hip,j.knee,j.ankle));
 }
 const n=angles.length,mean=angles.reduce((s,k)=>s+k,0)/Math.max(1,n),min=Math.min(...angles),max=Math.max(...angles);
 return {samples:n,meanDeg:mean,minDeg:min,maxDeg:max,pass:n>=50&&angles.every(Number.isFinite)&&mean>=145&&min>=142&&max<=177};
}
const stanceExtensionQA=stanceExtension(rows);
const previousRows=Array.from({length:FRAMES},(_,f)=>applyWalk(rigScene,rig,f,.035).row);
const previousStance=stanceExtension(previousRows);
const stanceExtensionControls={oldCrouchRejected:!previousStance.pass,emptyRejected:!stanceExtension([]).pass};
if(!stanceExtensionQA.pass||Object.values(stanceExtensionControls).some(v=>!v)||stanceExtensionQA.meanDeg-previousStance.meanDeg<5)issues.push({kind:'stance_extension',stanceExtensionQA,previousStance,stanceExtensionControls});
const summary={stanceExtensionQA,previousStance,stanceExtensionControls,clearanceProfile,clearanceTrace,clearanceNegativeControls,lateralProxy,lateralProxyNegativeControls,counterQA,counterNegativeControls,supportQA,supportNegativeControls,reciprocalQA,negativeControls,status:issues.length?'fail':'technical-pass',frames:rows.length,neutralKneeDeg:[neutralMin,neutralMax],minWalkingKneeDeg:kneeMin,maxPenetrationM:maxDepth,maxFootErrorM:maxFootError,maxPlantedFootSlipM:maxSlip,maxStanceRollResidualMPerFrame:maxRollSlip,maxGroundContactErrorM:maxContactError,maxSwingClearanceM:maxSwingClearance,rollFootFrames:rollFrames,maxRootSpeedMps:maxSpeed,midWalkSpeedMps:[midMin,midMax],maxRootAccelerationMps2:maxAccel,maxRootJerkMps3:maxJerk,maxJointStepM:maxJointStep,maxPelvisVerticalAccelerationMps2:maxPelvisVertAccel,maxPelvisLateralAccelerationMps2:maxPelvisLatAccel,maxPelvisStepM:maxPelvisStep,issueCount:issues.length,issues:issues.slice(0,30),scope:'Actual Three.js posed mesh checks on empty stage/self/ground, anchored feet, kinematic root motion; sagittal ellipsoid stance roll; reciprocal sagittal arm opposition and lateral support-alignment proxy, measured pelvis/shoulder counterrotation and assumed-mass lateral inertial support proxy with negative controls; C2 shoe clearance profile and sampled actual mesh trace; single-support knee extension compared with same-rig prior crouched profile; no validated dynamic balance/COM, artistic approval pending.'};
fs.writeFileSync(path.join(out,'walk-QA.json'),JSON.stringify(summary,null,2));fs.writeFileSync(path.join(out,'walk-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');console.log(JSON.stringify(summary,null,2));process.exitCode=issues.length?1:0;
