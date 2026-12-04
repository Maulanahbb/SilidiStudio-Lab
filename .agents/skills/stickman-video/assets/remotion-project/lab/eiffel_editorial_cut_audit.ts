import {MEMBERS,pose,panelPose,galleryPose,actionWindows,CUTS,SCENE_BOUNDS,SEGMENTS,TOTAL,LANDING_HOLD,SHOTS,project} from "../src/episodes/EiffelRepairModel";
import {writeFileSync} from "node:fs";
const windows=actionWindows();
const boundaries=[...new Set([...CUTS,...SCENE_BOUNDS,...SEGMENTS.map(s=>s[0]),TOTAL])].sort((a,b)=>a-b);
const violations:{cut:number;action:string;start:number;end:number}[]=[];
const holds=boundaries.filter(c=>c>0).map(c=>{
 const bad=windows.filter(a=>a.start<c&&a.end>c-LANDING_HOLD);
 bad.forEach(a=>violations.push({cut:c,action:a.id,start:a.start,end:a.end}));
 const previous=Math.max(0,...windows.filter(a=>a.start<c).map(a=>a.end));
 return {cut:c,seconds:c/30,hold_frames:c-previous,active_or_unsettled_actions:bad.length};
});
if(windows.some(a=>a.start<0||a.end<a.start||a.end>=TOTAL))throw Error("Out-of-range action");
if(violations.length)throw Error("CUT GATE: "+JSON.stringify(violations.slice(0,50)));
if(!MEMBERS.every(m=>pose(m,TOTAL-1).settled)||!galleryPose(TOTAL-1).settled)throw Error("Final structure incomplete");
for(const level of [1,2] as const)for(let i=0;i<4;i++)if(!panelPose(TOTAL-1,level,i).settled)throw Error("Unsettled panel");
const framing=SHOTS.map(s=>{
 const completed=MEMBERS.filter(m=>m.start>=s.start&&m.end<=s.end-LANDING_HOLD);
 const groups=[...new Set(completed.map(m=>m.group))];
 const covered=groups.filter(g=>{
  const members=completed.filter(m=>m.group===g);
  return [s.end-LANDING_HOLD,s.end-1].every(f=>members.every(m=>{
   const q=pose(m,f),v=q.a.clone().add(q.b).multiplyScalar(.5);
   return q.visible&&project(f,[v.x,v.y,v.z]).visible;
  }));
 });
 return {shot:s.id,range:[s.start,s.end-1],completed_member_groups:groups.length,groups_in_final_hold_view:covered.length,visible_groups:covered};
});
const out={frames:TOTAL*2,timebase_fps:30,output_fps:60,minimum_native_hold:LANDING_HOLD*2,actions:windows.length,camera_cuts:CUTS.length-2,scene_bounds:SCENE_BOUNDS,min_hold_required:LANDING_HOLD,min_actual_hold:Math.min(...holds.map(x=>x.hold_frames)),premature_cuts:violations.length,holds,framing,note:"Every authored assembly/auxiliary window must finish at least eight frames before camera, narration or checkpoint boundary. Projection of member midpoints at hold endpoints is only a framing proxy; not complete pixel-level visibility, collision proof, or human approval."};
writeFileSync("output/cut-audit.json",JSON.stringify(out,null,2));console.log("Cut gate",JSON.stringify(out));
