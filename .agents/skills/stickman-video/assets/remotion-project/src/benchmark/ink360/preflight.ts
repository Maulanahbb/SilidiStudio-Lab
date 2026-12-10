import * as T from "three";
import fs from "node:fs";
import path from "node:path";
import {makeActingRig,makeCartRig,applyActing,profiles} from "./acting.ts";
const out=process.argv[2]??"ink-out",publicDir=process.argv[3]??"public/ink360";
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(publicDir,{recursive:true});
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
function angle(a:number[],b:number[],c:number[]){
 const u=a.map((x,i)=>x-b[i]),v=c.map((x,i)=>x-b[i]);
 return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))))*180/Math.PI;
}
const attempts:any[]=[];let chosen:any=null;
for(const profile of profiles){
 const scene=new T.Scene(),mat=new T.MeshBasicMaterial({color:0x261722});
 const actor=makeActingRig(scene,mat),cart=makeCartRig(scene,{oak:mat,steel:mat,card:mat,tape:mat,rubber:mat,paper:mat});
 const rows=[];const failures:string[]=[];let worst=0,minAngle=180,maxAngle=0,maxWrist=0,maxElbow=0,maxAngular=0;
 for(let f=0;f<120;f++){
  const row=applyActing(scene,actor,cart,profile,f).row,prev=rows[f-1];
  rows.push(row);worst=Math.max(worst,row.collision.maxPenetrationM);
  if(row.collision.hits.length)failures.push("frame "+f+" "+row.collision.worstPair);
  if(row.contactActive&&(dist(row.gripWorld,row.propGripWorld)>.008||row.palmReachError>.002))failures.push("grip "+f);
  if(row.footWorld.some((p,i)=>dist(p,row.footAnchorWorld[i])>.008))failures.push("foot "+f);
  row.armPose.forEach((p,i)=>{
   const a=angle(p.shoulder,p.elbow,p.wrist);minAngle=Math.min(minAngle,a);maxAngle=Math.max(maxAngle,a);
   if(a<45||a>165||Math.abs(dist(p.shoulder,p.elbow)-.255)>.001||Math.abs(dist(p.elbow,p.wrist)-.265)>.001)failures.push("arm range "+f+"/"+i);
   if(prev){const q=prev.armPose[i],w=dist(p.wrist,q.wrist),e=dist(p.elbow,q.elbow),s=dist(p.shoulder,q.shoulder),da=Math.abs(a-angle(q.shoulder,q.elbow,q.wrist));maxWrist=Math.max(maxWrist,w);maxElbow=Math.max(maxElbow,e);maxAngular=Math.max(maxAngular,da);if(w>.12||e>.14||s>.05||da>35)failures.push("arm continuity "+f+"/"+i)}
  });
 }
 const item={profile:profile.id,frames:rows.length,worstPenetrationM:worst,elbowAngle:[minAngle,maxAngle],maxWristStepM:maxWrist,maxElbowStepM:maxElbow,maxAngleStepDeg:maxAngular,failures};
 attempts.push(item);console.log("MOTION_PREFLIGHT",JSON.stringify(item));
 if(!failures.length){chosen={profile,rows};break;}
}
fs.writeFileSync(path.join(out,"motion-selection.json"),JSON.stringify({attempts,selected:chosen?.profile??null},null,2));
if(!chosen)throw Error("No authored motion profile passed real Three.js posed-geometry and kinematic checks");
fs.writeFileSync(path.join(publicDir,"motion-profile.json"),JSON.stringify(chosen.profile));
fs.writeFileSync(path.join(out,"motion-profile.json"),JSON.stringify(chosen.profile,null,2));
fs.writeFileSync(path.join(out,"preflight.log"),chosen.rows.map((r:any)=>"INK360_CONTACT "+JSON.stringify(r)).join("\n")+"\n");
