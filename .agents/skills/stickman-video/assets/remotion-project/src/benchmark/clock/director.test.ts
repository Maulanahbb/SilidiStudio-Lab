import {strict as assert} from "node:assert";
import {test} from "node:test";
import {SHOTS, DEFAULT_PROPS, armIK, distance, frameState, poseAt, segmentClear, validateTimeline, worldTour, collisionAt} from "./director";
test("all planned story frames: finite camera, safe static swept path, bounded FOV",()=>{
 for(let i=0;i<SHOTS.length;i++){
  let previous=poseAt(i,0);
  for(let k=1;k<=300;k++){const p=poseAt(i,k/300);assert(p.position.every(Number.isFinite));assert(p.fov>=20&&p.fov<=75);assert(p.focus>.5);assert(segmentClear(previous.position,p.position));assert(distance(previous.position,p.position)<.15);previous=p;}
 }
});
test("true full orbit closes and avoids declared collision volumes",()=>{
 assert(distance(worldTour(0).position,worldTour(1).position)<1e-8);
 let p=worldTour(0);
 for(let k=1;k<=600;k++){const q=worldTour(k/600);assert(!collisionAt(q.position));assert(segmentClear(p.position,q.position));p=q;}
});
test("analytic arm reaches clock minute-hand tip",()=>{
 for(let k=0;k<=60;k++){const a=1.5*Math.PI+k/60*Math.PI/2;
  const dx=.53+.15*Math.sin(a),dy=1.78+.15*Math.cos(a)-1.64,ik=armIK(dx,dy);
  assert(ik.reachable);const a1=ik.shoulder*Math.PI/180,a2=(ik.shoulder+ik.elbow)*Math.PI/180;
  assert(Math.hypot(.36*Math.sin(a1)+.34*Math.sin(a2)-dx,-.36*Math.cos(a1)-.34*Math.cos(a2)-dy)<1e-5);
 }
});
test("frame-quantized sequence is contiguous",()=>{const n=validateTimeline(DEFAULT_PROPS.cues);assert.equal(n,300);for(let f=0;f<n;f++){const s=frameState(f,DEFAULT_PROPS.cues);assert(s.local>=0&&s.local<DEFAULT_PROPS.cues[s.index].frames);}});
