import * as T from "three";
import fs from "node:fs";
import path from "node:path";
import {makeActingRig,makeCartRig,applyActing,profiles,type Profile} from "./acting.ts";
const out=process.argv[2]??"ink-out",publicDir=process.argv[3]??"public/ink360",FRAMES=120,SAMPLES=72;
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(publicDir,{recursive:true});
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
const vec=(a:number[])=>new T.Vector3().fromArray(a);
function angle(a:number[],b:number[],c:number[]){
 const u=a.map((x,i)=>x-b[i]),v=c.map((x,i)=>x-b[i]);
 return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;
}
const scene=new T.Scene(),mat=new T.MeshBasicMaterial({color:0x261722});
const actor=makeActingRig(scene,mat),cart=makeCartRig(scene,{oak:mat,steel:mat,card:mat,tape:mat,rubber:mat,paper:mat});
type Row=ReturnType<typeof applyActing>["row"];
function poseFailures(row:Row){
 const f=row.f,failures:string[]=[];
 if(row.collision.hits.length)failures.push("collision "+f+" "+row.collision.worstPair);
 if(row.contactActive&&(dist(row.gripWorld,row.propGripWorld)>.008||row.palmReachError>.002))failures.push("grip "+f);
 if(row.footWorld.some((p,i)=>dist(p,row.footAnchorWorld[i])>.008))failures.push("foot "+f);
 row.armPose.forEach((p,i)=>{
  const a=angle(p.shoulder,p.elbow,p.wrist);
  if(a<45||a>165||Math.abs(dist(p.shoulder,p.elbow)-.255)>.001||Math.abs(dist(p.elbow,p.wrist)-.265)>.001)failures.push("arm range "+f+"/"+i);
 });
 return failures;
}
function evaluate(profile:Profile){
 const rows:Row[]=[],failures:string[]=[];let worst=0,minAngle=180,maxAngle=0,maxWrist=0,maxElbow=0,maxAngular=0,maxElbowAcceleration=0,maxWristAcceleration=0;
 for(let f=0;f<FRAMES;f++){
  const row=applyActing(scene,actor,cart,profile,f).row,prev=rows[f-1],old=rows[f-2];
  rows.push(row);worst=Math.max(worst,row.collision.maxPenetrationM);failures.push(...poseFailures(row));
  row.armPose.forEach((p,i)=>{
   const a=angle(p.shoulder,p.elbow,p.wrist);minAngle=Math.min(minAngle,a);maxAngle=Math.max(maxAngle,a);
   if(prev){
    const q=prev.armPose[i],w=dist(p.wrist,q.wrist),e=dist(p.elbow,q.elbow),s=dist(p.shoulder,q.shoulder),da=Math.abs(a-angle(q.shoulder,q.elbow,q.wrist));
    maxWrist=Math.max(maxWrist,w);maxElbow=Math.max(maxElbow,e);maxAngular=Math.max(maxAngular,da);
    if(w>.12||e>.14||s>.05||da>35)failures.push("arm continuity "+f+"/"+i);
    if(old){
     const r=old.armPose[i],ea=Math.hypot(...p.elbow.map((x,j)=>x-2*q.elbow[j]+r.elbow[j])),wa=Math.hypot(...p.wrist.map((x,j)=>x-2*q.wrist[j]+r.wrist[j]));
     maxElbowAcceleration=Math.max(maxElbowAcceleration,ea);maxWristAcceleration=Math.max(maxWristAcceleration,wa);
     if(ea>.10||wa>.10)failures.push("arm acceleration "+f+"/"+i);
    }
   }
  });
 }
 return {profile,rows,report:{profile:profile.id,frames:rows.length,worstPenetrationM:worst,elbowAngle:[minAngle,maxAngle],maxWristStepM:maxWrist,maxElbowStepM:maxElbow,maxAngleStepDeg:maxAngular,maxElbowVelocityChangeMPerFrame:maxElbowAcceleration,maxWristVelocityChangeMPerFrame:maxWristAcceleration,failures}};
}
// Globally plan the swivel (elbow position on its feasible IK circle). Each
// candidate is evaluated against the same real Three.js tube/hand/collider
// geometry as the rendered frame. Dynamic programming chooses a coherent path
// across the whole clip, rather than choosing independent per-frame IK poles.
type Candidate={pole:number[];elbow:number[];cost:number};
function candidateGrid(profile:Profile){
 const grid:Candidate[][]=[];
 for(let f=0;f<FRAMES;f++){
  const baseline=applyActing(scene,actor,cart,profile,f).row,p=baseline.armPose[1];
  const n=vec(p.wrist).sub(vec(p.shoulder)).applyQuaternion(actor.root.quaternion.clone().invert()).normalize();
  const axes=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)];
  axes.sort((a,b)=>Math.abs(a.dot(n))-Math.abs(b.dot(n)));
  const e0=axes[0].clone().addScaledVector(n,-axes[0].dot(n)).normalize(),e1=n.clone().cross(e0).normalize();
  const frame:Candidate[]=[];
  // A relaxed, hanging/outward elbow is the aesthetic preference. Obstacles
  // and exact contact have priority over this soft preference.
  const preferred=actor.root.worldToLocal(vec(p.shoulder)).add(new T.Vector3(.115,-.18,.12));
  for(let k=0;k<SAMPLES;k++){
   const a=2*Math.PI*k/SAMPLES,pole=e0.clone().multiplyScalar(Math.cos(a)).addScaledVector(e1,Math.sin(a));
   const row=applyActing(scene,actor,cart,profile,f,pole).row;
   if(poseFailures(row).length)continue;
   const elbow=row.armPose[1].elbow,local=actor.root.worldToLocal(vec(elbow));
   const cost=local.distanceToSquared(preferred)+.3*Math.pow(Math.max(0,elbow[1]-row.armPose[1].shoulder[1]),2);
   frame.push({pole:pole.toArray(),elbow,cost});
  }
  if(!frame.length)throw Error("No collision-safe elbow candidate at frame "+f);
  grid.push(frame);
 }
 return grid;
}
function solveTrack(grid:Candidate[][],limit:number){
 let prev=grid[0].map(x=>x.cost),back:number[][]=[grid[0].map(()=>-1)];
 for(let f=1;f<grid.length;f++){
  const curr=grid[f].map(()=>Infinity),idx=grid[f].map(()=>-1);
  for(let j=0;j<grid[f].length;j++)for(let i=0;i<grid[f-1].length;i++){
   if(!Number.isFinite(prev[i]))continue;
   const step=dist(grid[f][j].elbow,grid[f-1][i].elbow);if(step>limit)continue;
   const value=prev[i]+grid[f][j].cost+24*step*step;
   if(value<curr[j]){curr[j]=value;idx[j]=i}
  }
  if(curr.every(x=>!Number.isFinite(x)))return null;
  prev=curr;back.push(idx);
 }
 let j=prev.indexOf(Math.min(...prev)),track:number[][]=[];
 for(let f=grid.length-1;f>=0;f--){track.push(grid[f][j].pole);j=back[f][j]}
 return track.reverse();
}
function smoothTrack(track:number[][],radius:number){
 if(radius===0)return track;
 return track.map((_,i)=>{
  const sum=new T.Vector3();
  for(let j=-radius;j<=radius;j++)sum.addScaledVector(vec(track[Math.max(0,Math.min(track.length-1,i+j))]),radius+1-Math.abs(j));
  return sum.lengthSq()>1e-8?sum.normalize().toArray():track[i];
 });
}
const attempts:any[]=[];let chosen:ReturnType<typeof evaluate>|null=null;
for(const profile of profiles){
 // The previous run proved static poles could be collision-free but could flip
 // 25 cm in one frame. Do not lower the gate; replace the pole strategy.
 const baseline=evaluate(profile);attempts.push({...baseline.report,method:"static-regression"});
 console.log("MOTION_PREFLIGHT",JSON.stringify(attempts[attempts.length-1]));
 let grid:Candidate[][];
 try{grid=candidateGrid(profile)}catch(e){attempts.push({profile:profile.id,method:"global-grid",error:String(e)});continue}
 const counts=grid.map(g=>g.length);
 console.log("SWIVEL_GRID",JSON.stringify({profile:profile.id,frames:grid.length,samplesPerFrame:SAMPLES,minFeasible:Math.min(...counts),totalFeasible:counts.reduce((a,b)=>a+b,0)}));
 for(const limit of [.09,.11,.135]){
  const track=solveTrack(grid,limit);if(!track)continue;
  const candidates=[];
  for(const radius of [3,2,1,0]){
   const candidate={...profile,id:profile.id+"-global-r"+radius,poleTrack:smoothTrack(track,radius)};
   const result=evaluate(candidate),summary={...result.report,method:"global-swivel",transitionLimitM:limit,smoothingRadiusFrames:radius};
   attempts.push(summary);console.log("MOTION_PREFLIGHT",JSON.stringify(summary));
   if(!result.report.failures.length)candidates.push(result);
  }
  if(candidates.length){
   candidates.sort((a,b)=>a.report.maxElbowVelocityChangeMPerFrame-b.report.maxElbowVelocityChangeMPerFrame||a.report.maxElbowStepM-b.report.maxElbowStepM);
   chosen=candidates[0];break;
  }
 }
 if(chosen)break;
}
fs.writeFileSync(path.join(out,"motion-selection.json"),JSON.stringify({attempts,selected:chosen?{id:chosen.profile.id,report:chosen.report,poleTrackSamples:chosen.profile.poleTrack?.length}:null},null,2));
if(!chosen)throw Error("No globally planned motion passed actual geometry, contact, and kinematic gates");
fs.writeFileSync(path.join(publicDir,"motion-profile.json"),JSON.stringify(chosen.profile));
fs.writeFileSync(path.join(out,"motion-profile.json"),JSON.stringify(chosen.profile,null,2));
fs.writeFileSync(path.join(out,"preflight.log"),chosen.rows.map(r=>"INK360_CONTACT "+JSON.stringify(r)).join("\n")+"\n");
console.log("SELECTED_GLOBAL_SWIVEL",JSON.stringify(chosen.report));
