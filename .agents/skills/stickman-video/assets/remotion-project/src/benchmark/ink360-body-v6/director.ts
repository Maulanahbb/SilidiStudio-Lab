import * as T from "three";
import {v,clamp,smooth,lerp,solve,bend,Actor,FaceState,updateFace,V} from "./core";
import {EpisodeWorld,Parcel} from "../ink360-minute/scene";
import {setDetailFrame,Detail} from "./details";

export type Shot={key:string;startFrame:number;endFrame:number;durationFrames:number;line:string};
export type Timeline={shots:Shot[];captions:[number,number,string][];frames:number;fps:number};
type Contact={point:V;rotation?:T.Quaternion;gripLocal?:V;kind:string};
type Walk={from:V;to:V;u:number};
type Pose={position:V;yaw:number;hip?:number;lean?:number;roll?:number;twist?:number;headRoll?:number;look:V;face:Partial<FaceState>;hands?:(Contact|null)[];feet?:V[];walk?:Walk;elbowPoles?:V[]};
export type Runtime={scene:T.Scene;camera:T.PerspectiveCamera;courier:Actor;supervisor:Actor;world:EpisodeWorld};
const Y=v(0,1,0),PI=Math.PI;
const E=(u:number,a=0,b=1)=>smooth((u-a)/(b-a));
const mix=(a:V,b:V,t:number)=>a.clone().lerp(b,clamp(t));
const q=(yaw=0,pitch=0,roll=0)=>new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,roll)));
const angle=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const lookAt=(a:V,b:V)=>Math.atan2(b.x-a.x,b.z-a.z);
function walk(from:V,to:V,u:number):Walk{return {from,to,u:clamp(u)}}
function routedWalk(from:V,via:V,to:V,u:number):Walk{const split=from.distanceTo(via)/(from.distanceTo(via)+via.distanceTo(to));return u<split?walk(from,via,u/split):walk(via,to,(u-split)/(1-split));}
function path(w:Walk,u=w.u){return mix(w.from,w.to,u)}
function walkingFeet(w:Walk,yaw:number){
 const distance=w.from.distanceTo(w.to),travel=distance*w.u,stride=.57,stance=.60;
 const side=v(Math.cos(yaw),0,-Math.sin(yaw)),forward=w.to.clone().sub(w.from).normalize();
 return [-1,1].map((s,i)=>{
  const offset=i*.5,cycle=travel/stride+offset,n=Math.floor(cycle),phase=cycle-n;
  const plant=(n-offset)*stride+stride*.24;
  let d=plant,lift=0;
  if(phase>stance){const h=(phase-stance)/(1-stance);d=lerp(plant,plant+stride,smooth(h));lift=.10*Math.sin(PI*h);}
  d=Math.max(-.08,Math.min(distance+.08,d));
  return w.from.clone().addScaledVector(forward,d).addScaledVector(side,s*.105).add(v(0,.025+lift,0));
 });
}
function defaultFeet(p:Pose){return [-1,1].map(s=>v(s*.11,.025,.018+s*.018).applyAxisAngle(Y,p.yaw).add(p.position))}
function carry(p:Parcel,position:V,yaw:number,pitch=0,roll=0){p.group.position.copy(position);p.group.quaternion.copy(q(yaw,pitch,roll));p.group.updateMatrixWorld(true)}
function contact(p:Parcel,local:V,s:number,kind="parcel-grip"):Contact{return {point:p.group.localToWorld(local.clone()),rotation:p.group.getWorldQuaternion(new T.Quaternion()),gripLocal:v(-s*.034,0,0),kind}}
function grips(p:Parcel,state?:Pose):[Contact,Contact]{const axis=v(1,0,0).applyQuaternion(p.group.quaternion),side=state&&axis.dot(v(Math.cos(state.yaw),0,-Math.sin(state.yaw)))<0?-1:1;return [contact(p,v(-side*.223,.13,0),-side),contact(p,v(side*.223,.13,0),side)]}
function reaching(p:Parcel,state:Pose,u:number):[Contact,Contact]{const pair=grips(p,state);if(u>=1)return pair;return pair.map((h,i)=>({...h,point:mix(v((i?1:-1)*.22,.72,.04).applyAxisAngle(Y,state.yaw).add(state.position),h.point,u),kind:"reach-anticipation"})) as [Contact,Contact]}
function touch(point:V,kind="gesture"):Contact{return {point,kind}}
function bodyCarry(p:Parcel,state:Pose,height=.83,forward=.39){
 carry(p,v(0,height,forward).applyAxisAngle(Y,state.yaw).add(state.position),state.yaw);state.hands=grips(p,state);
}

const POLE_STATES=32;
type ArmOption={pole:number;b:V;end:V;error:number;offset:V;worldElbow:V;cost:number};
type ArmPlan=Map<string,ArmOption[]>;
const planCache=new WeakMap<DRuntime,ArmPlan>();
const softMin=(a:number,b:number,k=.035)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.min(a,b)-h*h*k/4};
function bodyPose(a:Actor,p:Pose,t:number){
 const feet=p.feet??(p.walk?walkingFeet(p.walk,p.yaw):defaultFeet(p));
 a.root.position.copy(p.position);a.root.rotation.set(0,p.yaw,0);
 a.torso.rotation.set(p.lean??0,p.twist??0,p.roll??0);
 const moving=!!p.walk,phase=moving?p.walk!.from.distanceTo(p.walk!.to)*p.walk!.u/.57*PI*2:0;
 let height=(p.hip??.66)+(moving?.018*Math.cos(phase*2):.003*Math.sin(t*4.2));
 // Preserve authored foot targets. A stance with a wide stride lowers the pelvis
 // to stay within the actual two-link reach; it does not stretch the legs.
 for(let i=0;i<2;i++){
  const local=v((i===0?-1:1)*.088,0,0).applyEuler(a.torso.rotation),world=local.clone().applyAxisAngle(Y,p.yaw).add(p.position),horizontal=Math.hypot(world.x-feet[i].x,world.z-feet[i].z);
  const ceiling=feet[i].y-world.y+Math.sqrt(Math.max(.04,.699**2-horizontal**2));
  height=softMin(height,ceiling);
 }
 a.torso.position.set(0,height,0);a.root.updateMatrixWorld(true);
 return {feet,phase,moving,height};
}
function armTarget(a:Actor,p:Pose,i:number,moving:boolean,phase:number){
 const side=i===0?-1:1,h=p.hands?.[i];
 const rotation=h?.rotation?a.root.getWorldQuaternion(new T.Quaternion()).invert().multiply(h.rotation):new T.Quaternion().setFromEuler(new T.Euler(0,0,side*.08));
 const shoulder=a.root.worldToLocal(a.torso.localToWorld(v(side*.15,.39,0)));
 let want=v(side*(.218+(moving?.012:0)),.69+(moving?.022*Math.cos(phase+i*PI):0),.04+(moving?side*.16*Math.sin(phase):0));
 if(h)want=a.root.worldToLocal(h.point.clone()).sub((h.gripLocal??v()).clone().applyQuaternion(rotation));
 return {side,h,rotation,shoulder,want};
}
function armChoices(a:Actor,p:Pose,i:number,moving:boolean,phase:number,obstacles:Obstacle[]):ArmOption[]{
 const {side,rotation,shoulder,want}=armTarget(a,p,i,moving,phase);
 const axis=want.clone().sub(shoulder).normalize(),preferred=v(side*.85,-.32,-.46);
 let basis=preferred.clone().addScaledVector(axis,-preferred.dot(axis));
 if(basis.lengthSq()<.0001){basis=v(0,0,-1).addScaledVector(axis,axis.z);if(basis.lengthSq()<.0001)basis=v(0,1,0).addScaledVector(axis,-axis.y)}
 basis.normalize();const other=axis.clone().cross(basis).normalize();
 return Array.from({length:POLE_STATES},(_,k)=>{
  const theta=2*PI*k/POLE_STATES,po=basis.clone().multiplyScalar(Math.cos(theta)).addScaledVector(other,Math.sin(theta)),arm=solve(shoulder,want,.28,.29,po);
  const points=curvePoints(shoulder,arm.b,arm.end).map(x=>a.root.localToWorld(x));
  const hit=checkSpheres(points,.016,obstacles);
  const palm=arm.end.clone(),thumb=v(.030,-.011,.008).applyQuaternion(rotation).add(palm);
  const handHit=[...checkSpheres([a.root.localToWorld(palm)],.047,obstacles),...checkSpheres([a.root.localToWorld(thumb)],.027,obstacles)];
  // Discourage forearm crossings through the torso. Shoulder is deliberately excluded.
  const torsoHits=points.slice(7).map(x=>a.torso.worldToLocal(x.clone())).filter(x=>x.y>.015&&x.y<.43).map(x=>Math.max(0,1-Math.hypot(x.x/.165,x.z/.115)));
  const torsoCost=torsoHits.reduce((n,h)=>n+h*h,0); const elbowTorso=a.torso.worldToLocal(a.root.localToWorld(arm.b.clone())); const cross=Math.max(0,.045-side*elbowTorso.x); const neck=Math.max(0,elbowTorso.y-.43); const silhouetteCost=12*cross*cross+10*neck*neck;
  const center=shoulder.clone().lerp(arm.end,.5),offset=arm.b.clone().sub(center).applyAxisAngle(Y,p.yaw);
  return {pole:k,b:arm.b,end:arm.end,error:arm.error,offset,worldElbow:a.root.localToWorld(arm.b.clone()),cost:1800*[...hit,...handHit].reduce((n,h)=>n+h.depth*h.depth,0)+2.2*torsoCost+silhouetteCost+.013*(1-Math.cos(theta))};
 });
}
function solveTrack(frames:ArmOption[][]):ArmOption[]{
 let cost=frames[0].map(x=>x.cost);const back:number[][]=[Array(POLE_STATES).fill(-1)];
 for(let f=1;f<frames.length;f++){
  const prev=frames[f-1],curr=frames[f],row:number[]=[],next:number[]=[];
  for(let j=0;j<curr.length;j++){
   let best=Infinity,bestK=0;
   for(let k=0;k<prev.length;k++){
    const delta=curr[j].offset.distanceTo(prev[k].offset),worldDelta=curr[j].worldElbow.distanceTo(prev[k].worldElbow);
    const transition=65*delta*delta+8*worldDelta*worldDelta+460*Math.max(0,delta-.045)**2;
    const value=cost[k]+transition+curr[j].cost;
    if(value<best){best=value;bestK=k;}
   }row.push(bestK);next.push(best);
  }back.push(row);cost=next;
 }
 let j=cost.indexOf(Math.min(...cost));const chosen:ArmOption[]=[];
 for(let f=frames.length-1;f>=0;f--){chosen[f]=frames[f][j];j=back[f][j];}
 return chosen;
}
function obstaclesFor(rt:DRuntime){
 const [A,B]=rt.world.parcels;
 const table:Obstacle={id:"cart-tabletop",lo:v(-.675,.67,-.065),hi:v(.675,.77,.665)},aBox=boxObstacle(A),bBox=boxObstacle(B);
 const obstacles=[aBox,bBox,table];
 for(const x of [-.56,.56])for(const z of [.01,.59])obstacles.push({id:"cart-leg",lo:v(x-.025,.035,z-.025),hi:v(x+.025,.665,z+.025)});
 return {table,aBox,bBox,obstacles};
}

// Independent temporal knee solve. The actual shoe silhouette (three conservative
// sphere samples) and limb path are evaluated against cart geometry and wheels.
function legChoices(a:Actor,p:Pose,i:number,feet:V[],obstacles:Obstacle[],frame:number):ArmOption[]{
 const side=i===0?-1:1,hip=a.root.worldToLocal(a.torso.localToWorld(v(side*.088,0,0))),target=a.root.worldToLocal(feet[i].clone());
 const axis=target.clone().sub(hip).normalize();
 const dodge=a.role==="courier"?S(frame,61,67)*(1-S(frame,80,86)):0;
 const pref=v(lerp(side*.32,.92,dodge),0,lerp(1,-.28,dodge));
 let basis=pref.clone().addScaledVector(axis,-pref.dot(axis));if(basis.lengthSq()<1e-5)basis=v(0,0,1).addScaledVector(axis,-axis.z);basis.normalize();
 const other=axis.clone().cross(basis).normalize();
 const shoeRot=q(p.yaw+side*.06);
 return Array.from({length:POLE_STATES},(_,k)=>{
  const theta=2*PI*k/POLE_STATES,po=basis.clone().multiplyScalar(Math.cos(theta)).addScaledVector(other,Math.sin(theta));
  const leg=solve(hip,target,.355,.355,po),world=a.root.localToWorld(leg.b.clone()),points=curvePoints(hip,leg.b,leg.end).map(x=>a.root.localToWorld(x));
  const hit=checkSpheres(points,.014,obstacles);
  const center=a.root.localToWorld(leg.end.clone());
  for(const dz of [-.012,.025,.062])hit.push(...checkSpheres([center.clone().add(v(0,-.005,dz).applyQuaternion(shoeRot))],.022,obstacles));
  const bend=leg.b.clone().sub(hip.clone().lerp(leg.end,.5)).applyAxisAngle(Y,p.yaw);
  // Penalize backward knees except during the explicitly directed side-step.
  const forwardPenalty=Math.max(0,-leg.b.clone().sub(hip).dot(v(0,0,1))-.012)*(1-dodge);
  return {pole:k,b:leg.b,end:leg.end,error:leg.error,offset:bend,worldElbow:world,cost:4500*hit.reduce((n,h)=>n+h.depth*h.depth,0)+.09*(1-Math.cos(theta))+2*forwardPenalty*forwardPenalty};
 });
}
function wheelObstacles():Obstacle[]{
 const out:Obstacle[]=[];
 for(const x of [-.56,.56])for(const z of [.01,.59])out.push({id:"cart-wheel",lo:v(x-.075,.015,z-.0275),hi:v(x+.075,.165,z+.0275)});
 return out;
}

export function buildMotionPlan(rt:DRuntime){
 if(planCache.has(rt))return;
 const inputs=new Map<string,ArmOption[][]>();
 for(let f=0;f<COUNT;f++){
  const {c,s}=actionState(rt,f),{obstacles}=obstaclesFor(rt);
  for(const [a,p] of [[rt.courier,c],[rt.supervisor,s]] as [Actor,Pose][]){
   const b=bodyPose(a,p,f/30);
   for(let i=0;i<2;i++){
    const key=a.role+":"+i;if(!inputs.has(key))inputs.set(key,[]);
    inputs.get(key)!.push(armChoices(a,p,i,b.moving,b.phase,obstacles));
    const legKey=a.role+":leg:"+i;if(!inputs.has(legKey))inputs.set(legKey,[]);
    inputs.get(legKey)!.push(legChoices(a,p,i,b.feet,[...obstacles,...wheelObstacles()],f));
   }
  }
 }
 const plan:ArmPlan=new Map();for(const [key,frames] of inputs)plan.set(key,solveTrack(frames));
 planCache.set(rt,plan);
 console.log("INK360_V4_PLAN",JSON.stringify({frames:COUNT,poleStates:POLE_STATES,tracks:[...plan].map(([key,frames])=>({key,maxBendOffsetDelta:Math.max(...frames.slice(1).map((x,i)=>x.offset.distanceTo(frames[i].offset))),maxWorldElbowDelta:Math.max(...frames.slice(1).map((x,i)=>x.worldElbow.distanceTo(frames[i].worldElbow)))}))}));
}
function poseActor(a:Actor,p:Pose,t:number,obstacles:Obstacle[],frame:number,plan:ArmPlan){
 const {feet,phase,moving,height}=bodyPose(a,p,t);
 const relative=a.torso.worldToLocal(p.look.clone()).sub(a.head.position),headYaw=Math.atan2(relative.x,relative.z),headPitch=-Math.atan2(relative.y,Math.hypot(relative.x,relative.z));
 a.head.rotation.set(Math.max(-.48,Math.min(.40,headPitch)),Math.max(-.90,Math.min(.90,headYaw)),p.headRoll??0);a.root.updateMatrixWorld(true);
 const blink=Math.max(0,1-Math.abs((t+(a.role==="supervisor"?.67:0))%3.71-2.84)/.085);
 updateFace(a,{shock:0,focus:0,smile:0,...p.face,glance:p.face.glance??Math.max(-1,Math.min(1,headYaw*.7)),gazeY:p.face.gazeY??Math.max(-1,Math.min(1,-headPitch*1.8)),blink:Math.max(p.face.blink??0,blink)});
 const qa={role:a.role,contacts:[] as any[],feet:[] as any[],elbows:[] as number[][],penetrations:[] as any[],limbs:[] as any[],legTracks:[] as any[],pelvisHeight:height};
 for(let i=0;i<2;i++){
  const {side,h,rotation,shoulder}=armTarget(a,p,i,moving,phase),hand=a.arms[i].hand,chosen=plan.get(a.role+":"+i)![frame];
  hand.quaternion.copy(rotation);
  const points=curvePoints(shoulder,chosen.b,chosen.end).map(x=>a.root.localToWorld(x));
  bend(a.arms[i],shoulder,chosen.b,chosen.end);
  qa.limbs.push({hand:i,pole:chosen.pole,bendOffset:chosen.offset.toArray(),points:points.map(x=>x.toArray())});
  qa.penetrations.push(...checkSpheres(points,.016,obstacles).map(x=>({...x,part:"arm-"+i})));
  a.root.updateMatrixWorld(true);
  for(const [local,r] of [[v(),.047],[v(.030,-.011,.008),.027]] as [V,number][]){qa.penetrations.push(...checkSpheres([hand.localToWorld(local)],r,obstacles).map(x=>({...x,part:"hand-"+i})))}
  qa.elbows.push(a.root.localToWorld(chosen.b.clone()).toArray());
  if(h){const actual=hand.localToWorld((h.gripLocal??v()).clone());qa.contacts.push({hand:i,kind:h.kind,target:h.point.toArray(),actual:actual.toArray(),distance:actual.distanceTo(h.point),reachError:chosen.error});}
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(side*.088,0,0))),leg=plan.get(a.role+":leg:"+i)![frame];
  const legPoints=curvePoints(hip,leg.b,leg.end).map(x=>a.root.localToWorld(x)),legObstacles=[...obstacles,...wheelObstacles()];
  bend(a.legs[i],hip,leg.b,leg.end);qa.penetrations.push(...checkSpheres(legPoints,.014,legObstacles).map(x=>({...x,part:"leg-"+i})));qa.legTracks.push({foot:i,pole:leg.pole,bendOffset:leg.offset.toArray(),points:legPoints.map(x=>x.toArray())});
  a.legs[i].hand.rotation.set(0,side*.06,0);a.root.updateMatrixWorld(true);
  const actual=a.legs[i].hand.getWorldPosition(v());qa.feet.push({anchor:feet[i].toArray(),actual:actual.toArray(),reachError:leg.error,distance:actual.distanceTo(feet[i]),planted:feet[i].y<=.026});
  for(const dz of [-.012,.025,.062])qa.penetrations.push(...checkSpheres([a.legs[i].hand.localToWorld(v(0,-.005,dz))],.022,legObstacles).map(x=>({...x,part:"shoe-"+i})));
 }
 return qa;
}
export const START=1018,COUNT=157;
export function clipTimeline(full:Timeline):Timeline{
 return {...full,frames:COUNT,shots:full.shots.filter(s=>s.startFrame>=START&&s.endFrame<=START+COUNT).map(s=>({...s,startFrame:s.startFrame-START,endFrame:s.endFrame-START})),captions:full.captions.filter(c=>c[0]>=START/30&&c[1]<=(START+COUNT)/30).map(c=>[c[0]-START/30,c[1]-START/30,c[2]] as [number,number,string])}
}
type DRuntime=Runtime&{detail:Detail};
type Obstacle={id:string,lo:V,hi:V};
const S=(f:number,a:number,b:number)=>smooth((f-a)/(b-a));
const L=(f:number,a:number,b:number)=>clamp((f-a)/(b-a));
const foot=(a:V,b:V,f:number,lo:number,hi:number,h=.12)=>{const u=L(f,lo,hi);return mix(a,b,smooth(u)).add(v(0,h*Math.sin(PI*u),0))};
function curvePoints(a:V,b:V,c:V){return new T.CatmullRomCurve3([a,a.clone().lerp(b,.58),b,b.clone().lerp(c,.6),c],false,"centripetal").getPoints(24)}
function distanceBox(p:V,o:Obstacle){const mid=o.lo.clone().add(o.hi).multiplyScalar(.5),h=o.hi.clone().sub(o.lo).multiplyScalar(.5),q=p.clone().sub(mid);q.set(Math.abs(q.x)-h.x,Math.abs(q.y)-h.y,Math.abs(q.z)-h.z);return v(Math.max(0,q.x),Math.max(0,q.y),Math.max(0,q.z)).length()+Math.min(0,Math.max(q.x,q.y,q.z))}
function checkSpheres(points:V[],radius:number,obstacles:Obstacle[]){const out:{object:string,depth:number}[]=[];for(const o of obstacles){const depth=Math.max(...points.map(p=>radius-distanceBox(p,o)));if(depth>.006)out.push({object:o.id,depth})}return out}
function boxObstacle(p:Parcel):Obstacle{const c=p.group.position;return {id:p.id,lo:c.clone().add(v(-.22,0,-.18)),hi:c.clone().add(v(.22,.26,.18))}}
function overlap(a:Obstacle,b:Obstacle){return Math.max(0,Math.min(a.hi.x,b.hi.x)-Math.max(a.lo.x,b.lo.x))*Math.max(0,Math.min(a.hi.y,b.hi.y)-Math.max(a.lo.y,b.lo.y))*Math.max(0,Math.min(a.hi.z,b.hi.z)-Math.max(a.lo.z,b.lo.z))}
function grip(p:Parcel,side:number,kind:string,zOffset=0):Contact{
 // Real surface contact: palm offset points toward the box, while the thumb faces away.
 const rot=q(side<0?PI:0);return {point:p.group.position.clone().add(v(side*.22,.13,zOffset)),rotation:rot,gripLocal:v(-.052,0,0),kind};
}
function gripCenter(p:Parcel,side:number,zOffset=0){return p.group.position.clone().add(v(side*.272,.13,zOffset))}
function rest(p:Pose,i:number){return p.position.clone().add(v(i===0?-.24:.24,.84,-.015).applyAxisAngle(Y,p.yaw))}

function neutral(pose:Pose,i:number,offset=v()):Contact{
 const side=i===0?-1:1;
 return {point:rest(pose,i).add(offset),rotation:q(pose.yaw,0,side*.08),kind:"neutral"};
}
function topPush(p:Parcel,side:number,pose:Pose,i:number,u:number,kind:string):Contact{
 const surface=p.group.position.clone().add(v(side*.115,.262,-.085));
 const rot=q(pose.yaw),local=v(0,-.047,0),center=surface.clone().sub(local.clone().applyQuaternion(rot));
 const r=rest(pose,i),behind=v(center.x,center.y+.075,p.group.position.z-.255),hover=center.clone().add(v(0,.075,0));
 const target=u<.35?mix(r,behind,smooth(u/.35)):u<.72?mix(behind,hover,smooth((u-.35)/.37)):mix(hover,center,smooth((u-.72)/.28));
 const rotation=neutral(pose,i).rotation!.slerp(rot,smooth(u));
 return {point:target.clone().add(local.clone().applyQuaternion(rotation)),rotation,gripLocal:local,kind:u>=.999?kind:kind+"-approach"};
}
function reachLane(p:Parcel,side:number,pose:Pose,i:number,u:number,kind:string):Contact{
 const center=gripCenter(p,side),r=rest(pose,i),behind=center.clone().add(v(0,.035,-.24));
 const finalRotation=q(side<0?PI:0),local=v(-.052,0,0);
 const target=u<.52?mix(r,behind,smooth(u/.52)):mix(behind,center,smooth((u-.52)/.48));
 const rotation=neutral(pose,i).rotation!.slerp(finalRotation,smooth(u));
 return {point:target.clone().add(local.clone().applyQuaternion(rotation)),rotation,gripLocal:local,kind:u>=.999?kind:kind+"-approach"};
}
function cameraAt(rt:DRuntime,f:number){
 const [A,B]=rt.world.parcels,c=rt.courier,s=rt.supervisor;
 const ch=c.head.getWorldPosition(v()),sh=s.head.getWorldPosition(v()),a=A.group.position.clone().add(v(0,.13,0)),b=B.group.position.clone().add(v(0,.13,0));
 let p:V,t:V,fov:number,shot:string,required:V[];
 if(f<6){shot="clear_two_shot";p=v(-.46,2.10,4.60);t=v(-.42,1.03,.06);fov=49;required=[ch,sh,b]} else if(f<24){shot="palm_push_insert";p=v(lerp(.44,.65,S(f,6,23)),2.35,lerp(2.39,2.17,S(f,6,23)));t=b.clone().add(v(-.09,.12,0));fov=43;required=[b]}
 else if(f<43){shot="quick_reaction";p=ch.clone().add(v(lerp(.42,.18,S(f,24,42)),.12,lerp(1.80,1.57,S(f,24,42))));t=ch.clone().add(v(0,-.09,0));fov=40;required=[ch]}
 else if(f<64){shot="two_palms_high_angle";p=v(.10,2.85,3.05);t=v(.05,1.0,.20);fov=50;required=[a,b]}
 else if(f<89){shot="fast_lunge_track";p=c.root.position.clone().add(v(lerp(.72,.10,S(f,64,88)),lerp(1.68,1.98,S(f,64,80)),lerp(3.65,3.05,S(f,64,80))));t=ch.clone().lerp(b,.56);t.y-=.19*(1-S(f,68,80));fov=lerp(49,45,S(f,64,80));required=[ch,b]}
 else if(f<113){shot="supervisor_reverse_catch";p=s.root.position.clone().add(v(lerp(-.45,-.10,S(f,89,104)),lerp(1.75,1.93,S(f,89,104)),lerp(3.35,3.10,S(f,89,104))));t=sh.clone().lerp(a,.55);fov=44;required=[sh,a]}
 else {shot="two_actor_recovery";const az=lerp(.02,.23,S(f,113,156)),r=lerp(5.70,5.95,S(f,113,156));p=v(r*Math.sin(az),lerp(2.10,2.43,S(f,113,156)),r*Math.cos(az));t=v(0,1.05,.12);fov=53;required=[ch,sh,a,b]}
 rt.camera.position.copy(p);rt.camera.fov=fov;rt.camera.lookAt(t);rt.camera.updateProjectionMatrix();rt.camera.updateMatrixWorld(true);
 return {shot,target:t,required:required.map(x=>x.clone().project(rt.camera).toArray())}
}
function actionState(rt:DRuntime,f:number){
 const w=rt.world,[A,B]=w.parcels;
 // Two independent, frame-authored events. Fast impulses followed by anticipation/settle,
 // not globally accelerated footage. Preserve source mix impacts at 6,82,104.
 const bx=.31+.22*S(f,6,17)+.065*S(f,17,25)+.105*S(f,56,64)+.34*L(f,64,75)+.04*L(f,75,82);
 const by=.77-.5*9.81*(Math.max(0,Math.min(7,f-75))/30)**2;
 const bp=v(lerp(bx,1.08,S(f,82,98)),lerp(by,.83,S(f,82,100)),.23);
 const ax=-.31-.22*S(f,55,66)-.49*L(f,66,97)-.05*L(f,97,104);
 const ay=.77-.5*9.81*(Math.max(0,Math.min(7,f-97))/30)**2;
 const ap=v(lerp(ax,-1.09,S(f,104,123)),lerp(ay,.83,S(f,104,124)),.34);
 carry(A,ap,0);carry(B,bp,0);
 const cHome=v(.03,0,-.25),cEnd=v(1.08,0,-.19),sHome=v(-1.20,0,-.26),sEnd=v(-1.09,0,-.14);
 const jump=S(f,65,81),dodge=S(f,63,69)*(1-S(f,76,82)),catchC=S(f,70,82)*(1-S(f,86,101)),catchS=S(f,94,104)*(1-S(f,108,125));
 const c:Pose={position:mix(cHome,cEnd,jump).add(v(0,0,-.075*dodge)),yaw:lerp(0,.10,S(f,82,111))+.22*dodge,hip:.66-.16*catchC-.07*S(f,62,69)*(1-S(f,72,79)),lean:.26+.09*S(f,51,64)-.16*S(f,64,78)+.23*catchC,look:v(),face:{},headRoll:-.08*S(f,20,25)+.08*S(f,60,66)-.05*S(f,73,82),roll:-.11*dodge,twist:.13*dodge};
 const s:Pose={position:mix(sHome,sEnd,S(f,90,102)),yaw:lerp(.48,.05,S(f,91,103)),hip:.66-.13*catchS,lean:.14+.28*catchS,look:v(),face:{},headRoll:.08*S(f,92,99)};
 c.feet=[foot(v(-.09,.025,-.29),v(.94,.025,-.30),f,70,81,.13).add(v(0,0,-.10*Math.sin(PI*L(f,70,81)))),foot(v(.15,.025,-.23),v(1.20,.025,-.20),f,65,75,.15).add(v(0,0,-.10*Math.sin(PI*L(f,65,75))))];
 s.feet=[foot(v(-1.31,.025,-.28),v(-1.21,.025,-.17),f,89,97),foot(v(-1.08,.025,-.25),v(-.97,.025,-.11),f,96,103)];
 c.look=B.group.position.clone().add(v(0,.18,0));c.look=mix(c.look,s.position.clone().add(v(0,1.43,0)),S(f,116,122));c.look=mix(c.look,B.group.position.clone().add(v(0,.19,0)),.60*S(f,138,143)*(1-S(f,149,156)));
 s.look=mix(c.position.clone().add(v(0,1.43,0)),A.group.position.clone().add(v(0,.15,0)),S(f,73,84));s.look=mix(s.look,c.position.clone().add(v(0,1.43,0)),S(f,125,136));
 c.face={focus:.58,worry:.58*S(f,19,26)*(1-S(f,96,112)),shock:.96*S(f,21,25)*(1-S(f,29,36))+.84*S(f,58,63)*(1-S(f,84,94)),smile:.43*S(f,119,126),anger:.21*S(f,37,42)*(1-S(f,50,55)),glance:.55*S(f,18,24)*(1-S(f,36,45))};
 s.face={focus:.6,shock:.88*S(f,86,90)*(1-S(f,106,115)),worry:.35*S(f,79,88)*(1-S(f,108,124)),smile:.34*S(f,128,136),anger:.28*S(f,115,121)*(1-S(f,127,133))};

 // Contact-first tracks: rest -> outside lift -> above face -> palm contact -> reverse.
 // Keep the idle and active wrist targets/rotations continuous across phase boundaries.
 c.hands=[neutral(c,0),neutral(c,1)];s.hands=[neutral(s,0),neutral(s,1)];
 if(f<=17)c.hands[1]=topPush(B,-1,c,1,L(f,0,6),"push-42");
 else if(f<26)c.hands[1]=topPush(B,-1,c,1,1-L(f,17,26),"release-42");
 else if(f<43)c.hands[1]=neutral(c,1,v(.070,.16,.025).multiplyScalar(Math.sin(PI*L(f,26,37))));
 else if(f<65){
  c.hands[0]=topPush(A,1,c,0,L(f,48,55)*(1-L(f,62,68)),"push-17");
  c.hands[1]=topPush(B,-1,c,1,L(f,43,54),"second-push-42");
 }else if(f<71){
  c.hands[0]=topPush(A,1,c,0,1-L(f,62,68),"release-17");
  c.hands[1]=topPush(B,-1,c,1,1-L(f,64,71),"withdraw-42");
 }else c.hands=[reachLane(B,-1,c,0,L(f,71,82),"catch-42"),reachLane(B,1,c,1,L(f,71,82),"catch-42")];
 if(f>=88)s.hands=[reachLane(A,-1,s,0,L(f,88,104),"catch-17"),reachLane(A,1,s,1,L(f,88,104),"catch-17")];

 return {c,s}
}

const palmRay=new T.Raycaster();
function handReadability(rt:DRuntime,f:number,actor:Actor,pose:Pose){
 const other=actor===rt.courier?rt.supervisor:rt.courier;
 const right=v(1,0,0).applyQuaternion(rt.camera.quaternion),up=v(0,1,0).applyQuaternion(rt.camera.quaternion);
 const palms=[];
 for(let i=0;i<2;i++){
  const h=actor.arms[i].hand,center=h.getWorldPosition(v());
  const kind=pose.hands?.[i]?.kind??"neutral";
  const required=actor===rt.courier?((f>=6&&f<24&&i===1)||(f>=49&&f<64)||(f>=77&&f<89)||f>=119):((f>=98&&f<113)||f>=119);
  const samples=[center,center.clone().addScaledVector(right,.021),center.clone().addScaledVector(right,-.021),center.clone().addScaledVector(up,.026),center.clone().addScaledVector(up,-.026)];
  const blockers=[actor.torso,actor.arms[1-i].mesh,actor.arms[1-i].hand,actor.arms[i].mesh,other.root,rt.world.cart,...rt.world.parcels.map(p=>p.group)];
  let shown=0;const reasons:string[]=[];
  for(const point of samples){
   const ndc=point.clone().project(rt.camera);
   if(Math.abs(ndc.x)>.97||Math.abs(ndc.y)>.97||ndc.z< -1||ndc.z>1){reasons.push("crop");continue;}
   const distance=point.distanceTo(rt.camera.position);
   palmRay.set(rt.camera.position,point.clone().sub(rt.camera.position).normalize());palmRay.near=.05;palmRay.far=Math.max(.051,distance-.028);
   const hit=palmRay.intersectObjects(blockers,true).find(h=>h.object.visible&&h.distance<distance-.028);
   if(hit){let ob:T.Object3D|null=hit.object,label="actor-or-limb";while(ob){if(ob===rt.world.cart){label="cart";break}if(ob.name.startsWith("parcel-")){label=ob.name;break}if(ob===actor.torso){label="own-torso-head";break}if(ob===other.root){label="other-actor";break}ob=ob.parent}reasons.push(label);}else shown++;
  }
  palms.push({role:actor.role,hand:i,kind,required,visibility:shown/samples.length,occluders:[...new Set(reasons)],center:center.toArray()});
 }
 return palms;
}

export function frameState(rt:DRuntime,f:number,timeline:Timeline){
 buildMotionPlan(rt);
 const w=rt.world,[A,B]=w.parcels,t=f/30;
 w.door.rotation.y=0;w.cargoDoor.rotation.y=PI;
 for(const p of [A,B]){const m=p.label.material as T.MeshBasicMaterial;if(!m.userData.originalMap)m.userData.originalMap=m.map;p.fastener.visible=false;}
 const maps=w.parcels.map(p=>(p.label.material as T.MeshBasicMaterial).userData.originalMap);
 for(let i=0;i<2;i++){const m=w.parcels[i].label.material as T.MeshBasicMaterial;if(m.map!==maps[1-i]){m.map=maps[1-i];m.needsUpdate=true}}
 const {c,s}=actionState(rt,f);
 const {table,aBox,bBox,obstacles}=obstaclesFor(rt),plan=planCache.get(rt)!;
 const cQA=poseActor(rt.courier,c,t,obstacles,f,plan),sQA=poseActor(rt.supervisor,s,t,obstacles,f,plan);
 w.keys.position.copy(v(-.22,.70,.07).applyAxisAngle(Y,s.yaw).add(s.position));w.keys.rotation.y=s.yaw;
 setDetailFrame(rt.detail,f);rt.scene.updateMatrixWorld(true);const cam=cameraAt(rt,f);
 const handVisibility=[...handReadability(rt,f,rt.courier,c),...handReadability(rt,f,rt.supervisor,s)];
 const headDistance=rt.courier.head.getWorldPosition(v()).distanceTo(rt.supervisor.head.getWorldPosition(v()));
 const handHand=[];for(const a of [rt.courier,rt.supervisor]){const hh=a.arms[0].hand.getWorldPosition(v()).distanceTo(a.arms[1].hand.getWorldPosition(v()));if(hh<.08)handHand.push({role:a.role,distance:hh})}
 const boxes={parcelParcelOverlapM3:overlap(aBox,bBox),cartOverlapM3:overlap(aBox,table)+overlap(bBox,table)};
 return {frame:f,sourceFrame:START+f,key:cam.shot,actors:[cQA,sQA],camera:rt.camera.position.toArray(),target:cam.target.toArray(),courier:c.position.toArray(),supervisor:s.position.toArray(),parcels:[A,B].map(p=>({id:p.id,position:p.group.position.toArray()})),collision:{...boxes,headDistance,handHand,required:cam.required,handVisibility}};
}
