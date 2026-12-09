const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const esbuild=require('esbuild');
const {createCanvas}=require('@napi-rs/canvas');
const T=require('three');
global.document={createElement(name){if(name==='canvas')return createCanvas(1,1);throw Error(`Unexpected DOM element:${name}`)}};
const root=path.resolve(__dirname,'../../src/benchmark/ink360-minute');
const sourcePaths=['acting.ts','core.ts','scene.ts','camera.ts','timeline.json'];
const sourceHashes=Object.fromEntries(sourcePaths.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')]));
esbuild.buildSync({stdin:{contents:'export {frameState} from "./acting"; export {actor} from "./core"; export {createWorld} from "./scene";',resolveDir:root,sourcefile:'motion-entry.ts',loader:'ts'},bundle:true,platform:'node',format:'cjs',external:['three','three/*'],outfile:path.join(__dirname,'motion.cjs')});
const {frameState,actor,createWorld}=require('./motion.cjs');
const timeline=JSON.parse(fs.readFileSync(path.join(root,'timeline.json'),'utf8'));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,9/16,.035,80),world=createWorld(scene,{paving:new T.MeshStandardMaterial(),brick:new T.MeshStandardMaterial()}),courier=actor(scene,'courier'),supervisor=actor(scene,'supervisor');
const rt={scene,camera,world,courier,supervisor};
const limits={handContact:0.015,footAnchor:0.01,plantSlipPerFrame:0.006,cameraClearance:0.04};
const quick=process.env.INK_MOTION_QUICK==='1',step=quick?6:1,suffix=quick?'.quick':'';
const records=[],perKey={},cameraFlags=[],occlusionFlags=[],footSlips=[],boundaries=[],footObstacles=[],bumpSamples=[];
const selected=new Set([0,1799,...timeline.shots.flatMap(s=>[s.startFrame,Math.floor((s.startFrame+s.endFrame-1)/2),s.endFrame-1])]),expected=new Map();
const hash=a=>crypto.createHash('sha256').update(a).digest('hex');
const imageHash=c=>hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data);
function snap(qa){return{qa,face:[imageHash(courier.face),imageHash(supervisor.face)],labelIdentity:world.parcels.map(p=>world.parcels.findIndex(other=>p.label.material.map===other.label.material.userData.originalMap)),transforms:[courier,supervisor].map(a=>[a.root,a.torso,a.head,...a.arms.map(l=>l.hand),...a.legs.map(l=>l.hand)].map(o=>[...o.position.toArray(),...o.quaternion.toArray()])),keys:[...world.keys.position.toArray(),...world.keys.quaternion.toArray()],door:[world.door.rotation.y,world.cargoDoor.rotation.y]};}
const V=a=>new T.Vector3(...a);
function inBox(p,min,max,pad=0){return p.every((x,i)=>x>=min[i]-pad&&x<=max[i]+pad)}
const blockers=[
 {name:'office-front-left-wall',min:[-1.955,0,-4.60],max:[-.585,2.35,-4.30]},
 {name:'office-front-right-wall',min:[.585,0,-4.60],max:[1.955,2.35,-4.30]},
 {name:'office-left-wall',min:[-2.01,0,-8.60],max:[-1.89,2.92,-4.30]},
 {name:'office-right-wall',min:[1.89,0,-8.60],max:[2.01,2.92,-4.30]},
 {name:'office-back-wall',min:[-2,0,-8.64],max:[2,2.92,-8.52]},
 {name:'office-ceiling',min:[-1.95,2.90,-8.60],max:[1.95,3,-4.4]},
 {name:'van-volume',min:[-4.67,.30,2.72],max:[-1.73,1.79,4.06]},
];
const ray=new T.Raycaster();
let worstHand={distance:0},worstFoot={distance:0},totalContacts=0,badContacts=0,totalFeet=0,badFeet=0,prev=null;
for(let f=0;f<timeline.frames;f+=step){
 const qa=frameState(rt,f,timeline);records.push(qa);const stats=perKey[qa.key]??={frames:0,maxHand:null,maxFoot:null,badHandSamples:0,badFootSamples:0};stats.frames++;
 for(const a of qa.actors){for(const h of a.contacts){totalContacts++;const r={...h,role:a.role,frame:f,key:qa.key};if(!stats.maxHand||h.distance>stats.maxHand.distance)stats.maxHand=r;if(h.distance>worstHand.distance)worstHand=r;if(h.distance>limits.handContact){badContacts++;stats.badHandSamples++;}}
 a.feet.forEach((ft,i)=>{totalFeet++;const r={...ft,role:a.role,foot:i,frame:f,key:qa.key};if(!stats.maxFoot||ft.distance>stats.maxFoot.distance)stats.maxFoot=r;if(ft.distance>worstFoot.distance)worstFoot=r;if(ft.distance>limits.footAnchor){badFeet++;stats.badFootSamples++;}const pa=prev?.key===qa.key?prev.actors.find(p=>p.role===a.role)?.feet[i]:null;if(pa&&ft.anchor[1]<.03&&pa.anchor[1]<.03){const d=V(ft.anchor).distanceTo(V(pa.anchor));if(d>limits.plantSlipPerFrame)footSlips.push({frame:f,key:qa.key,role:a.role,foot:i,distance:d,previous:pa.anchor,anchor:ft.anchor});}});}
 for(const b of blockers)if(inBox(qa.camera,b.min,b.max,limits.cameraClearance))cameraFlags.push({frame:f,key:qa.key,blocker:b.name,camera:qa.camera});
 for(const a of qa.actors)for(let i=0;i<a.feet.length;i++){const foot=a.feet[i].actual;if(inBox(foot,[-.675,0,-.065],[.675,.18,.665]))footObstacles.push({frame:f,key:qa.key,role:a.role,foot:i,blocker:'under-cart',position:foot});if(inBox(foot,[-4.67,0,2.72],[-1.73,.3,4.06]))footObstacles.push({frame:f,key:qa.key,role:a.role,foot:i,blocker:'under-van',position:foot});}
 if(qa.key==='hands_full'&&qa.actors[0].elbows){const wp=V(qa.actors[0].elbows[1]),p=world.parcels[1].group.worldToLocal(wp.clone());const d=Math.hypot(Math.max(Math.abs(p.x)-.22,0),Math.max(-p.y,p.y-.26,0),Math.max(Math.abs(p.z)-.18,0));bumpSamples.push({frame:f,u:qa.u,elbow:wp.toArray(),parcelLocal:p.toArray(),surfaceGap:d-.016,parcelPosition:qa.parcels[1].position});}
 const cp=V(qa.camera),tp=V(qa.target),dist=cp.distanceTo(tp);ray.set(cp,tp.clone().sub(cp).normalize());ray.near=.04;ray.far=Math.max(.04,dist-.11);const hits=ray.intersectObjects([world.staticGroup,world.van,world.door],true);if(hits.length){const h=hits[0];occlusionFlags.push({frame:f,key:qa.key,distance:h.distance,targetDistance:dist,point:h.point.toArray(),object:h.object.parent===world.staticGroup?'static-city':h.object.parent?.name||h.object.type});}
 if(prev&&prev.key!==qa.key)boundaries.push({frame:f,from:prev.key,to:qa.key,courierJump:V(qa.courier).distanceTo(V(prev.courier)),supervisorJump:V(qa.supervisor).distanceTo(V(prev.supervisor)),parcelJumps:qa.parcels.map((p,i)=>V(p.position).distanceTo(V(prev.parcels[i].position)))});
 if(selected.has(f))expected.set(f,snap(qa));prev=qa;
 if(f%300===299)console.log(`frame ${f+1}/${timeline.frames}: maxHand=${worstHand.distance.toFixed(4)}m maxFoot=${worstFoot.distance.toFixed(4)}m`);
}
const order=[...expected.keys()].reverse();let seed=48017;for(let i=order.length-1;i>0;i--){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}
const determinismFailures=[];for(const f of order){const got=snap(frameState(rt,f,timeline)),exp=expected.get(f);for(const k of Object.keys(exp))if(JSON.stringify(got[k])!==JSON.stringify(exp[k]))determinismFailures.push({frame:f,field:k});}
function ranges(list){const result=[];for(const r of list){const last=result[result.length-1],key=r.key+'|'+(r.blocker||r.object||r.role||'');if(last&&last._key===key&&r.frame===last.endFrame+1){last.endFrame=r.frame;last.count++;}else result.push({_key:key,key:r.key,blocker:r.blocker,object:r.object,role:r.role,startFrame:r.frame,endFrame:r.frame,count:1,example:r});}return result.map(({_key,...r})=>r);}
const loadShot=timeline.shots.find(s=>s.key==='check_then_load');
const report={frames:timeline.frames,fps:timeline.fps,sourceHashes,sourcesStable:sourcePaths.every(p=>hash(fs.readFileSync(path.join(root,p)))===sourceHashes[p]),limits,totalContacts,badContacts,totalFeet,badFeet,worstHand,worstFoot,perKey,cameraUnsafeRanges:ranges(cameraFlags),cameraOcclusionRanges:ranges(occlusionFlags),plantSlipEvents:footSlips,footObstacleSamples:footObstacles,bumpSamples,boundaries,editingEllipses:[{key:'check_then_load',normalizedU:.35,frame:Math.ceil(loadShot.startFrame+.35*(loadShot.durationFrames-1)),meaning:'Motivated cut from office label check/pickup to final two metres before loading; intervening travel is omitted.'}],determinism:{checkedFrames:order.length,includesPixels:true,includesLabelMaps:true,failures:determinismFailures},notes:['Camera blocker boxes are conservative position checks. Van volume includes hollow cargo; flags there need visual interpretation.','Camera target ray checks only static city, van and office door; actors, cart and parcels are excluded.','Hand samples include authored gestures as well as intended prop contacts.','Elbow-to-parcel surfaceGap subtracts actual limb radius0.016m; negative values indicate visible contact/penetration.']};
fs.writeFileSync(path.join(__dirname,`motion-qa${suffix}.json`),JSON.stringify({...report,sampledFrames:records.length},null,2));
fs.writeFileSync(path.join(__dirname,`motion-frames${suffix}.json`),JSON.stringify(records));
const lines=['# Motion QA — all 1,800 frames','',`- Contact samples above ${limits.handContact}m: ${badContacts}/${totalContacts}`,`- Feet above ${limits.footAnchor}m from anchor: ${badFeet}/${totalFeet}`,`- Worst hand: ${worstHand.distance.toFixed(4)}m (${worstHand.role}, ${worstHand.key}, frame ${worstHand.frame})`,`- Worst foot: ${worstFoot.distance.toFixed(4)}m (${worstFoot.role}, ${worstFoot.key}, frame ${worstFoot.frame})`,`- Unsafe camera positions: ${cameraFlags.length} frame flags`,`- Camera-target blockers: ${occlusionFlags.length} frames`,`- Random-seek failures: ${determinismFailures.length} fields / ${order.length} frames`,'','| Cue | Worst hand (m) | Frame | Role | Worst foot (m) |','|---|---:|---:|---|---:|',...Object.entries(perKey).map(([k,s])=>`| ${k} | ${s.maxHand?.distance.toFixed(4)??'—'} | ${s.maxHand?.frame??'—'} | ${s.maxHand?.role??'—'} | ${s.maxFoot.distance.toFixed(4)} |`),'','See motion-qa.json for exact targets, measured points, source hashes and camera ranges.'];
fs.writeFileSync(path.join(__dirname,`motion-qa${suffix}.md`),lines.join('\n')+'\n');
console.log(JSON.stringify({worstHand,worstFoot,badContacts,totalContacts,badFeet,totalFeet,unsafeCamera:cameraFlags.length,occludedCamera:occlusionFlags.length,determinismFailures,report:'validation/motion-qa.json'},null,2));
