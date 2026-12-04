import * as THREE from "three";
import {MEMBERS,pose,panelPose,galleryPose,cameraState,CUTS,TOTAL,DIRECTOR,NATIVE_FPS,FPS_FACTOR,SHOTS} from "../src/episodes/EiffelRepairModel";
import {writeFileSync} from "node:fs";
let step=0,landing=0,camStep=0,angular=0,rigid=0;
const cameras=new Set(CUTS);
for(const m of MEMBERS){
 const expected=new THREE.Vector3(...m.a).distanceTo(new THREE.Vector3(...m.b));
 for(let f=Math.max(0,m.start-10)+.5;f<=m.end+.5;f+=.5){
  const p=pose(m,f),q=pose(m,f-.5);
  const d=Math.max(p.a.distanceTo(q.a),p.b.distanceTo(q.b));step=Math.max(step,d);
  rigid=Math.max(rigid,Math.abs(p.a.distanceTo(p.b)-expected));
  if(f===m.end&&!(m.leg&&f>=374&&f<=478))landing=Math.max(landing,d);
 }
}
for(let f=.5;f<TOTAL;f+=.5){
 if(cameras.has(f))continue;
 const a=cameraState(f-.5),b=cameraState(f);
 const p=new THREE.Vector3(...a.p),q=new THREE.Vector3(...b.p);
 camStep=Math.max(camStep,p.distanceTo(q));
 angular=Math.max(angular,new THREE.Vector3(...a.q).sub(p).normalize().angleTo(new THREE.Vector3(...b.q).sub(q).normalize())*180/Math.PI);
}
if(rigid>1e-6||landing>.006||angular>1.5)throw Error("Native subframe motion check failed");
const report={director:DIRECTOR,native_fps:NATIVE_FPS,frames:TOTAL*FPS_FACTOR,max_member_step_world_units:step,max_landing_step_world_units:landing,max_rigid_error:rigid,max_camera_step_world_units:camStep,max_camera_angle_step_degrees:angular,director_grammar:DIRECTOR==="A"?"A+C":DIRECTOR==="B"?"C original":"advanced",max_shot_azimuth_sweep:Math.max(...SHOTS.map(s=>Math.abs(s.az1-s.az0))),settled_panels:[1,2].every(l=>[0,1,2,3].every(i=>panelPose(TOTAL-1,l as 1|2,i).settled))&&galleryPose(TOTAL-1).settled,note:"Actual half-frame sampling at 60 FPS; no interpolation or duplicate-frame conversion. Numerical kinematics and camera rotation, not proof of visual smoothness or comprehensive collision clearance."};
writeFileSync("output/native-motion-audit.json",JSON.stringify(report,null,2));console.log("Native motion",JSON.stringify(report));
