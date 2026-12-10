import * as T from "three";
import fs from "node:fs";
import path from "node:path";
import {makeActingRig} from "../acting.ts";
import {applyFullBody,motions,FRAMES,type BendReference} from "./motions.ts";
const out=process.argv[2]??"body-out",pub=process.argv[3]??"public/ink360";
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(pub,{recursive:true});
const ref=JSON.parse(fs.readFileSync(path.join(pub,"bend-reference.json"),"utf8")) as BendReference;
const dist=(a:number[],b:number[])=>Math.hypot(...a.map((x,i)=>x-b[i]));
function angle(a:number[],b:number[],c:number[]){let u=a.map((x,i)=>x-b[i]),v=c.map((x,i)=>x-b[i]);return 180/Math.PI*Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))))}
const results:any[]=[],allRows:any[]=[];
for(const m of motions){
 const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722})),rows:any[]=[],issues:any[]=[];
 let maxDepth=0,maxFootError=0,maxFootSlip=0,maxStep=0,maxElbow=0,maxHead=0,minKnee=180,maxKnee=0,minHeadClearance=10;
 for(let f=0;f<FRAMES;f++){
  let row=applyFullBody(scene,rig,m,f,ref).row,prev=rows[f-1];rows.push(row);
  maxDepth=Math.max(maxDepth,row.collision.maxPenetrationM);minHeadClearance=Math.min(minHeadClearance,row.headGroundClearanceM);
  if(row.collision.hits.length)issues.push({f,kind:"collision",hits:row.collision.hits});
  if(row.headGroundClearanceM<.02)issues.push({f,kind:"head_ground"});
  if(row.feet.every(x=>!x.planted))issues.push({f,kind:"no_support"}); // no flight actions in this initial bank
  row.joints.forEach((p,i)=>{
   const k=angle(p.hip,p.knee,p.ankle),e=angle(p.shoulder,p.elbow,p.wrist);
   minKnee=Math.min(minKnee,k);maxKnee=Math.max(maxKnee,k);
   if(k<22||k>179.9||e<22||e>179.9||p.armResidualM>.008||p.legResidualM>.008||Math.abs(dist(p.hip,p.knee)-.355)>.001||Math.abs(dist(p.knee,p.ankle)-.355)>.001)issues.push({f,side:i,kind:"kinematics",k,e,legResidual:p.legResidualM,armResidual:p.armResidualM});
   const err=dist(row.feet[i].target,row.footWorld[i]);maxFootError=Math.max(maxFootError,err);
   if(err>.008)issues.push({f,side:i,kind:"foot_anchor",error:err});
   if(prev){
    const q=prev.joints[i],step=Math.max(dist(p.wrist,q.wrist),dist(p.knee,q.knee),dist(p.ankle,q.ankle)),elbow=dist(p.elbow,q.elbow),head=dist(row.headWorld,prev.headWorld);
    maxStep=Math.max(maxStep,step);maxElbow=Math.max(maxElbow,elbow);maxHead=Math.max(maxHead,head);
    if(step>.14||elbow>.14||head>.13)issues.push({f,side:i,kind:"continuity",step,elbow,head});
    if(row.feet[i].planted&&prev.feet[i].planted){const slip=dist(row.footWorld[i],prev.footWorld[i]);maxFootSlip=Math.max(maxFootSlip,slip);if(slip>.002)issues.push({f,side:i,kind:"foot_slip",slip})}
   }
  });
 }
 const report={id:m.id,title:m.title,family:m.family,frames:rows.length,status:issues.length?"blocked":"technical-pass",maxPenetrationM:maxDepth,maxFootErrorM:maxFootError,maxFootSlipM:maxFootSlip,maxJointStepM:maxStep,maxElbowStepM:maxElbow,maxHeadStepM:maxHead,kneeAngleRangeDeg:[minKnee,maxKnee],minHeadGroundClearanceM:minHeadClearance,issueCount:issues.length,issues:issues.slice(0,20)};
 results.push(report);allRows.push(...rows);console.log("MOTION_TEST",JSON.stringify({...report,issues:report.issues.slice(0,2)}));
}
const passed=results.filter(x=>x.status==="technical-pass"),preferred=["hip_hinge","deep_hip_hinge","squat_deep","walk_neutral","gesture_explain","reaction_surprise"];
const chosen:any[]=[];
for(const id of preferred){let r=passed.find(p=>p.id===id);if(r&&!chosen.some(x=>x.id===r.id))chosen.push(r)}
for(const r of passed)if(chosen.length<6&&!chosen.some(x=>x.id===r.id))chosen.push(r);
const summary={schema:1,attempted:results.length,passed:passed.length,blocked:results.length-passed.length,framesPerMotion:FRAMES,results,preview:chosen.map(x=>({id:x.id,title:x.title})),scope:"Actual posed Ink360 limbs versus self and sidewalk; no registered interaction props in this empty-space test. Human visual approval pending."};
fs.writeFileSync(path.join(out,"motion-library-QA.json"),JSON.stringify(summary,null,2));
fs.writeFileSync(path.join(out,"motion-rows.ndjson"),allRows.map(r=>JSON.stringify(r)).join("\n")+"\n");
if(chosen.length<6||!chosen.some(x=>x.family==="bend")||!chosen.some(x=>x.family==="gait"))throw Error("Not enough independently passing motions for a meaningful reel");
fs.writeFileSync(path.join(pub,"fullbody-plan.json"),JSON.stringify({clips:chosen.map(x=>({id:x.id,title:x.title})),framesPerClip:FRAMES}));
fs.writeFileSync(path.join(out,"fullbody-plan.json"),fs.readFileSync(path.join(pub,"fullbody-plan.json")));
console.log("MOTION_LIBRARY_SUMMARY",JSON.stringify({attempted:summary.attempted,passed:summary.passed,blocked:summary.blocked,preview:summary.preview}));
