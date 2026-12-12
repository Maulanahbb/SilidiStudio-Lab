import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {makeActingRig} from '../acting.ts';
import {applyHead} from '../stage3d/head.ts';
import {applyExpression,expressionAmount,FRAMES} from './expression.ts';
const out=process.argv[2]??'walk-out';fs.mkdirSync(out,{recursive:true});
const scene=new T.Scene(),rig=makeActingRig(scene,new T.MeshBasicMaterial({color:0x261722}));
const neutral=applyHead(scene,rig,61).row;
const rows=Array.from({length:FRAMES},(_,f)=>applyExpression(scene,rig,f).row);
function audit(samples:any[]){
 if(samples.length!==FRAMES)return {pass:false,issues:['frame_count']};
 const issues:string[]=[];let peak=0,maxStep=0,active=0;
 for(let f=0;f<FRAMES;f++){
  const r=samples[f],{f:frame,shock,...pose}=r,{f:baseFrame,...base}=neutral;
  if(frame!==f||JSON.stringify(pose)!==JSON.stringify(base)||r.collision.hits.length||r.collision.maxPenetrationM>.0005)issues.push('pose/contact/collision '+f);
  if(typeof shock!=='number'||!Number.isFinite(shock)||shock<0||shock>.58||Math.abs(shock-expressionAmount(f))>1e-10)issues.push('shock trace '+f);
  peak=Math.max(peak,shock);if(shock>0)active++;
  if(f>0)maxStep=Math.max(maxStep,Math.abs(shock-samples[f-1].shock));
 }
 if(Math.abs(peak-.58)>1e-10||active!==53||maxStep>.061||samples[0].shock!==0||samples[FRAMES-1].shock!==0)issues.push('shock envelope');
 return {pass:issues.length===0,issues:issues.slice(0,20),peak,active,maxStep};
}
const qa=audit(rows),mutate=(fn:(r:any,f:number)=>any)=>rows.map(fn);
const controls={frozen:!audit(mutate(r=>({...r,shock:0}))).pass,missing:!audit(rows.slice(1)).pass,spike:!audit(mutate((r,f)=>f===20?{...r,shock:.58}:r)).pass,poseDrift:!audit(mutate((r,f)=>f===60?{...r,headWorld:[0,0,0]}:r)).pass,nonFinite:!audit(mutate((r,f)=>f===60?{...r,shock:NaN}:r)).pass};
const report={status:qa.pass&&Object.values(controls).every(Boolean)?'technical-pass':'fail',frames:rows.length,qa,negativeControls:controls,scope:'Actual fixed D1 rig and contact/collision trace; isolated authored surprise scalar. Raster and encoded validation required separately.'};
fs.writeFileSync(path.join(out,'expression-QA.json'),JSON.stringify(report,null,2));
fs.writeFileSync(path.join(out,'expression-rows.ndjson'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
console.log(JSON.stringify(report,null,2));process.exitCode=report.status==='technical-pass'?0:1;
