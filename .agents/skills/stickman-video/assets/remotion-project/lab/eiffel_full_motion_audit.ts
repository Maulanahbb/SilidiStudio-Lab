import {MEMBERS,pose,panelPose,galleryPose,TOTAL} from "../src/episodes/EiffelRepairModel";
import {writeFileSync} from "node:fs";
// Numerically compare settled-frame velocity/acceleration against a rigid staged path.
// Exclude the intentional leg-angle alignment interval from individual landing metrics.
let maxStep=0,maxLandingStep=0,maxLengthError=0,maxPanelLandingStep=0;
let full=0;
for(const m of MEMBERS.filter(m=>m.end<TOTAL)){
 const len=pose(m,m.end).a.distanceTo(pose(m,m.end).b);
 for(let f=m.start-10;f<=m.end+2;f++){
  const a=pose(m,f),b=pose(m,f-1);
  maxLengthError=Math.max(maxLengthError,Math.abs(a.a.distanceTo(a.b)-len));
  const step=Math.max(a.a.distanceTo(b.a),a.b.distanceTo(b.b));maxStep=Math.max(maxStep,step);
  if(f===m.end&&!(m.leg&&f>=365&&f<=490))maxLandingStep=Math.max(maxLandingStep,step);
  if(f===m.end&&(!a.settled||a.opacity<.99999))throw Error("Unsettled member "+m.id);
 }full++;
}
for(const level of [1,2] as const)for(let i=0;i<4;i++)for(let f=630;f<TOTAL;f++){
 const a=panelPose(f,level,i),b=panelPose(f-1,level,i);
 if(a.settled&&!b.settled)maxPanelLandingStep=Math.max(maxPanelLandingStep,Math.hypot(...a.p.map((v,j)=>v-b.p[j])));
}
for(let f=1470;f<1530;f++){
 const a=galleryPose(f),b=galleryPose(f-1);
 if(a.settled&&!b.settled)maxPanelLandingStep=Math.max(maxPanelLandingStep,Math.hypot(...a.p.map((v,j)=>v-b.p[j])));
}
if(full!==MEMBERS.length||maxLengthError>1e-6||maxLandingStep>.006||maxPanelLandingStep>.006)throw Error("Landing discontinuity");
const r={members_within_episode:full,max_step_world_units:maxStep,max_final_landing_step_world_units:maxLandingStep,max_panel_final_landing_step_world_units:maxPanelLandingStep,max_rigid_length_error:maxLengthError,note:"Numerical kinematic audit, not swept-solid collision or visual playback proof."};
writeFileSync("output/motion-audit.json",JSON.stringify(r,null,2));console.log(r);
