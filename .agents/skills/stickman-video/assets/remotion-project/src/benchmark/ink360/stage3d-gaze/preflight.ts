import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applyExpression} from '../stage3d-expression/expression.ts';
import {applyGaze,gazeAmount,FRAMES} from './gaze.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const neutral=applyExpression(scene,rig,60).row;
const rows=Array.from({length:FRAMES},(_,f)=>applyGaze(scene,rig,f).row);
function audit(samples:any[]){
 if(samples.length!==FRAMES)return {pass:false,issues:['frame_count']};
 const issues:string[]=[];let min=0,max=0,maxStep=0;
 for(let f=0;f<FRAMES;f++){
  const {f:frame,glance,...pose}=samples[f],{f:baseFrame,...base}=neutral;
  if(frame!==f||JSON.stringify(pose)!==JSON.stringify(base)||pose.collision.hits.length||pose.collision.maxPenetrationM>.0005)issues.push('pose/contact/collision '+f);
  if(typeof glance!=='number'||!Number.isFinite(glance)||Math.abs(glance)>1.20000001||Math.abs(glance-gazeAmount(f))>1e-10)issues.push('glance trace '+f);
  min=Math.min(min,glance);max=Math.max(max,glance);if(f>0)maxStep=Math.max(maxStep,Math.abs(glance-samples[f-1].glance));
 }
 if(Math.abs(min+1.2)>1e-10||Math.abs(max-1.2)>1e-10||maxStep>.151||samples[0].glance!==0||samples[FRAMES-1].glance!==0)issues.push('gaze envelope');
 return {pass:issues.length===0,issues:issues.slice(0,20),min,max,maxStep};
}
const qa=audit(rows),mutate=(fn:(r:any,f:number)=>any)=>rows.map(fn);
const controls={frozen:!audit(mutate(r=>({...r,glance:0}))).pass,missing:!audit(rows.slice(1)).pass,spike:!audit(mutate((r,f)=>f===10?{...r,glance:1.2}:r)).pass,poseDrift:!audit(mutate((r,f)=>f===60?{...r,headWorld:[0,0,0]}:r)).pass,nonFinite:!audit(mutate((r,f)=>f===60?{...r,glance:NaN}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Fixed D4 geometry and expression; signed original gaze channel only. Native pupil centroid and encoded proof separate.'};
fs.writeFileSync(path.join(out,'gaze-QA.json'),JSON.stringify(report,null,2));
fs.writeFileSync(path.join(out,'gaze-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
