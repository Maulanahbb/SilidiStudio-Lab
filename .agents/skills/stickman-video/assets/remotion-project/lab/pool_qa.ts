import {readFileSync,writeFileSync} from "node:fs";
import {cuts,state,total,cameraAudit,cameraAt,floorBars,wallBars,excavationCells,stagger,type PoolProps} from "../src/episodes/PoolModel";
const p=JSON.parse(readFileSync(process.argv[2],"utf8")) as PoolProps,r=cuts(p),N=total(p);
if(p.sceneFrames.length!==6||N<2700||N>3600||r.length!==13)throw Error("invalid measured timeline");
let cutViolations=0,framingViolations=0,maxStep=0,minHold=Infinity;
for(let i=0;i<12;i++){const len=r[i+1]-r[i];minHold=Math.min(minHold,21);const last=state(r[i+1]-1,p);if(len<180||last.motion!==1||state(r[i+1]-17,p).motion!==1)cutViolations++;}
for(let f=0;f<N;f+=3){const pts=cameraAudit(f,p);for(const q of pts)if(q.x<45||q.x>1035||q.y<280||q.y>1585||q.z<-1||q.z>1)framingViolations++;if(f>0){const a=cameraAt(f-1,p),b=cameraAt(f,p);if(a.shot===b.shot)maxStep=Math.max(maxStep,Math.hypot(...a.p.map((v,j)=>v-b.p[j])));}}
if(cutViolations||framingViolations)throw Error(JSON.stringify({cutViolations,framingViolations}));
const last=state(N-1,p),all=Array.from({length:6},(_,i)=>[0,1].map(j=>last.progress(i,j)));
if(all.some(a=>a.some(v=>v!==1))||stagger(1,59,60)!==1)throw Error("unfinished assembly");
const audit={variant:p.variant,frames:N,fps:60,shots:12,cuts:r,minimum_landing_hold_native_frames:minHold,cutViolations,framingViolations,maxCameraStepWorldUnits:maxStep,excavationCells,reinforcementBars:floorBars.length+wallBars.length,finalStages:all,note:"Camera fits authored focus bounds, not full pixel-level occlusion. Phased excavation, spray and water are schematic time-lapse, not structural or fluid simulation. Human review required."};
writeFileSync("output/pool-geometry-audit.json",JSON.stringify(audit,null,2));console.log(JSON.stringify(audit));
