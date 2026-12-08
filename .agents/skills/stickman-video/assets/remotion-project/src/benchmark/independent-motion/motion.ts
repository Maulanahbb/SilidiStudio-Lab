import * as T from "three";
export const FPS=30;
export type Shot={key:string;start:number;end:number;line:string;speech_start:number;speech_end:number};
export type Timeline={fps:number;duration:number;shots:Shot[];captions:[number,number,string][];voice:string};
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
const yawQ=(a:number)=>new T.Quaternion().setFromAxisAngle(V(0,1,0),a);
const wp=(o:T.Object3D)=>o.getWorldPosition(V());
const wq=(o:T.Object3D)=>o.getWorldQuaternion(new T.Quaternion());
function setWorldQ(o:T.Object3D,q:T.Quaternion){o.quaternion.copy(o.parent?wq(o.parent).invert().multiply(q):q);o.updateWorldMatrix(false,true);}
function setWorldP(o:T.Object3D,p:T.Vector3){o.position.copy(o.parent?o.parent.worldToLocal(p.clone()):p);o.updateWorldMatrix(false,true);}
function aim(o:T.Bone,child:T.Bone,target:T.Vector3){
 const a=wp(o),from=wp(child).sub(a).normalize(),to=target.clone().sub(a).normalize();
 if(from.lengthSq()<.5||to.lengthSq()<.5)throw Error("Degenerate bone direction");
 setWorldQ(o,new T.Quaternion().setFromUnitVectors(from,to).multiply(wq(o)));
}
export function solve(a:T.Vector3,target:T.Vector3,l1:number,l2:number,pole:T.Vector3){
 const d=target.clone().sub(a),dist=d.length();if(dist<1e-7)d.set(0,-1,0);else d.divideScalar(dist);
 const len=Math.max(Math.abs(l1-l2)+.0001,Math.min(l1+l2-.0001,dist));
 const n=pole.clone().addScaledVector(d,-pole.dot(d));if(n.lengthSq()<1e-6)n.copy(V(0,1,0).addScaledVector(d,-d.y));if(n.lengthSq()<1e-6)n.copy(V(1,0,0).addScaledVector(d,-d.x));n.normalize();
 const along=(l1*l1-l2*l2+len*len)/(2*len);
 return {joint:a.clone().addScaledVector(d,along).addScaledVector(n,Math.sqrt(Math.max(0,l1*l1-along*along))),end:a.clone().addScaledVector(d,len),clampError:Math.abs(dist-len)};
}
type Side="L"|"R";
type Chain={a:T.Bone;b:T.Bone;c:T.Bone;l1:number;l2:number};
type Saved={bone:T.Bone;p:T.Vector3;q:T.Quaternion;s:T.Vector3};
export type Actor={group:T.Group;root:T.Bone;pelvis:T.Bone;spine:T.Bone;head:T.Bone;rest:Saved[];arms:Record<Side,Chain>;legs:Record<Side,Chain>;sockets:Record<Side,T.Vector3>;faces:T.Mesh[];skinCount:number};
export function createActor(scene:T.Group):Actor{
 const group=new T.Group();group.add(scene);group.updateMatrixWorld(true);
 const bones:T.Bone[]=[],faces:T.Mesh[]=[],meshes:T.SkinnedMesh[]=[];
 scene.traverse(o=>{if((o as T.Bone).isBone)bones.push(o as T.Bone);if((o as T.SkinnedMesh).isSkinnedMesh)meshes.push(o as T.SkinnedMesh);if((o as T.Mesh).morphTargetDictionary)faces.push(o as T.Mesh);if((o as T.Mesh).isMesh){const m=o as T.Mesh;m.frustumCulled=false;m.castShadow=!m.name.includes("Head_Contour");m.receiveShadow=!m.name.includes("Head_Contour");}});
 function b(name:string){const o=bones.find(o=>norm(o.name)===norm(name));if(!o)throw Error("Missing bone "+name+" "+bones.map(x=>x.name));return o;}
 function chain(a:string,mid:string,c:string,side:Side):Chain{const A=b(a+"."+side),B=b(mid+"."+side),C=b(c+"."+side);return {a:A,b:B,c:C,l1:wp(A).distanceTo(wp(B)),l2:wp(B).distanceTo(wp(C))};}
 const arms={L:chain("upper_arm","forearm","hand","L"),R:chain("upper_arm","forearm","hand","R")},legs={L:chain("thigh","shin","foot","L"),R:chain("thigh","shin","foot","R")};
 const sockets={} as Record<Side,T.Vector3>;
 for(const side of ["L","R"] as const){
  const mesh=meshes.find(o=>norm(o.name).startsWith(norm("Mitten_"+side)));
  if(!mesh)throw Error("Missing actual mitten mesh "+side);
  mesh.skeleton.update();const n=mesh.geometry.attributes.position.count,p=V();
  for(let i=0;i<n;i++)p.add(mesh.localToWorld(mesh.getVertexPosition(i,V())));
  p.multiplyScalar(1/n);sockets[side]=arms[side].c.worldToLocal(p);
 }
 if(bones.length<16||faces.length<5||meshes.length<20)throw Error("Incomplete master rig");
 return {group,root:b("root"),pelvis:b("pelvis"),spine:b("spine"),head:b("head"),rest:bones.map(bone=>({bone,p:bone.position.clone(),q:bone.quaternion.clone(),s:bone.scale.clone()})),arms,legs,sockets,faces,skinCount:meshes.length};
}
function reset(a:Actor,p:T.Vector3,yaw:number){a.group.position.copy(p);a.group.quaternion.copy(yawQ(yaw));for(const r of a.rest){r.bone.position.copy(r.p);r.bone.quaternion.copy(r.q);r.bone.scale.copy(r.s);}a.group.updateMatrixWorld(true);}
function solveChain(c:Chain,target:T.Vector3,pole:T.Vector3){
 const q=solve(wp(c.a),target,c.l1,c.l2,pole);aim(c.a,c.b,q.joint);aim(c.b,c.c,q.end);return q.clampError;
}
type Pose={p:T.Vector3;yaw:number;crouch:number;lean:number;gaze:number;headPitch?:number;feet?:Record<Side,T.Vector3>;hands?:Partial<Record<Side,{p:T.Vector3;weight:number}>>;face:Record<string,number>;swing:number;reaction:number};
export function poseActor(a:Actor,p:Pose){
 reset(a,p.p,p.yaw);
 const rot=yawQ(p.yaw),forward=V(0,0,1).applyQuaternion(rot),right=V(1,0,0).applyQuaternion(rot);
 const feet={L:wp(a.legs.L.c),R:wp(a.legs.R.c)},footQ={L:wq(a.legs.L.c),R:wq(a.legs.R.c)},headQ=wq(a.head);
 setWorldP(a.pelvis,wp(a.pelvis).add(V(0,-p.crouch,0)));
 const tilt=new T.Quaternion().setFromAxisAngle(right,p.lean);
 setWorldQ(a.spine,tilt.multiply(wq(a.spine)));
 setWorldQ(a.head,yawQ(p.gaze).multiply(new T.Quaternion().setFromAxisAngle(right,p.headPitch??0)).multiply(headQ));
 const errors:Record<string,number>={};
 for(const s of ["L","R"] as const){
  const sign=s==="L"?-1:1,c=a.legs[s],f=p.feet?.[s]??feet[s];
  errors["foot"+s]=solveChain(c,f,forward.clone().addScaledVector(right,sign*.09));setWorldQ(c.c,footQ[s]);
  const arm=a.arms[s],handQ=wq(arm.c),palm=wp(arm.c).add(a.sockets[s].clone().applyQuaternion(handQ));
  const rest=palm.clone().addScaledVector(forward,sign*p.swing+.04*p.reaction).add(V(sign*.07*p.reaction,.15*p.reaction,0));
  const h=p.hands?.[s],target=h?rest.clone().lerp(h.p,h.weight):rest;
  const wrist=target.clone().sub(a.sockets[s].clone().applyQuaternion(handQ));
  solveChain(arm,wrist,right.clone().multiplyScalar(sign*.8).addScaledVector(forward,-.5).add(V(0,-.35,0)));
  setWorldQ(arm.c,handQ);
  const actual=arm.c.localToWorld(a.sockets[s].clone());
  if(h&&h.weight>.98)errors["contact"+s]=actual.distanceTo(h.p);
 }
 for(const m of a.faces){const d=m.morphTargetDictionary!,v=m.morphTargetInfluences!;for(const [key,i] of Object.entries(d))v[i]=p.face[key]??0;}
 a.group.updateMatrixWorld(true);return errors;
}
export function beat(t:Timeline,frame:number){const sec=frame/FPS,i=Math.max(0,t.shots.findIndex(s=>sec<s.end-1e-8));const index=sec>=t.duration? t.shots.length-1:i;const s=t.shots[index];return {index,s,u:clamp((sec-s.start)/(s.end-s.start)),sec};}
const clerkStart=V(-2.15,.016,-.23),clerkEnd=V(-.13,.016,.12),bossStart=V(1.39,.016,-.60),bossEnd=V(.75,.016,.43);
function clerkPath(u:number){return clerkStart.clone().lerp(clerkEnd,ease(clamp((u-.045)/.59)));}
function bossPath(u:number){const q=ease(u);return bossStart.clone().lerp(bossEnd,q);}
function stepFeet(path:(u:number)=>T.Vector3,u:number,yaw:number,cycles:number){
 const out={} as Record<Side,T.Vector3>;
 for(const s of ["L","R"] as const){
  const sign=s==="L"?-1:1,phase=u*cycles+(s==="L"?0:.5),k=Math.floor(phase),a=phase-k;
  const p0=path(clamp((k-(s==="L"?0:.5)+.30)/cycles)),p1=path(clamp((k+1-(s==="L"?0:.5)+.30)/cycles));
  const lift=a>.55?.14*Math.sin(Math.PI*(a-.55)/.45):0;
  const moving=a<=.55?p0:p0.lerp(p1,ease((a-.55)/.45));
  moving.add(V(sign*.102,.075+lift,.03).applyQuaternion(yawQ(yaw)));
  const fade=ease(u/.12)*(1-ease((u-.81)/.19)),idle=path(u).add(V(sign*.102,.075,0).applyQuaternion(yawQ(yaw)));
  out[s]=idle.lerp(moving,fade);
 }return out;
}
export type Label={group:T.Group;start:T.Vector3;dest:T.Vector3};
export function makeLabels(world:T.Object3D):Label[]{
 const labels=["D104","D207"].map(id=>{
  const nodes:T.Object3D[]=[];world.traverse(o=>{if(norm(o.name)===norm("parcel_"+id+"__destination_label")||norm(o.name)===norm("parcel_"+id+"__destination_text"))nodes.push(o);});
  if(nodes.length!==2)throw Error("Missing detachable label geometry "+id+" "+nodes.map(n=>n.name));
  const base=nodes.find(n=>norm(n.name).endsWith("destinationlabel"))!,p=wp(base);
  const group=new T.Group();world.add(group);group.position.copy(world.worldToLocal(p.clone()));group.updateMatrixWorld(true);nodes.forEach(n=>group.attach(n));return {group,start:p,dest:p.clone()};
 });labels[0].dest.copy(labels[1].start);labels[1].dest.copy(labels[0].start);return labels;
}
export function choreography(t:Timeline,frame:number,clerk:Actor,boss:Actor,labels:Label[]){
 const {index:i,u,sec}=beat(t,frame),blink=Math.max(0,1-Math.abs((sec%2.1)-1.05)/.065);
 const arrival=i===0?u:1,step=clamp(arrival/.68),clerkPos=clerkPath(arrival);
 const yaw=i===0?mix(1.30,0,ease((u-.50)/.32)):0;
 const reach=i===1?ease((u-.04)/.30):i===2?1-ease((u-.78)/.16):0;
 const squat=i===1?ease(u/.24):i===2?1-ease((u-.91)/.09):0;
 const reaction=i===4?ease(u/.095)*(1-ease((u-.66)/.34)):0;
 let swap=i<2?0:i===2?ease((u-.08)/.64):1;
 const pickup=i===2?Math.sin(Math.PI*swap):0;
 for(let j=0;j<2;j++){
  const l=labels[j],p=l.start.clone().lerp(l.dest,swap);p.y+=(j===0?.175:.065)*pickup;p.z+=(j===0?.095:-.085)*pickup;
  setWorldP(l.group,p);
 }
 const hands={} as Pose["hands"] & object;
 for(const [j,side] of ["L","R"].entries()){hands[side as Side]={p:wp(labels[j].group).add(V(0,.036,0)),weight:reach};}
 const a=poseActor(clerk,{p:clerkPos,yaw,crouch:.255*squat+.035*(i===0?Math.sin(4*Math.PI*step)**2:0),lean:.48*squat+.19*(i===0?1-ease((u-.50)/.35):0)-.16*reaction,gaze:i===0?-.56*(1-ease((u-.53)/.28)):i===4?.48:i===2?-.19*Math.sin(2*Math.PI*swap):0,headPitch:.25*squat-.10*reaction,feet:i===0?stepFeet(clerkPath,arrival,yaw,5):undefined,hands,face:{Blink:blink*(1-reaction),Concern:.48*squat+.65*reaction,Widen:.96*reaction,Open:.90*reaction,LookRight:i>=3?.60:0,Uneasy:.55*squat,Frown:.32*reaction,Smile:i===2?.72*ease((u-.66)/.25):0,Raised:i===0?.45:0},swing:i===0?.23*Math.sin(10*Math.PI*step):0,reaction});
 const bp=i<2?bossStart.clone():i===2?bossPath(ease(u/.85)):bossEnd.clone();
 const bossYaw=i<2?-1.1:i===2?mix(-1.1,-1.02,ease((u-.6)/.4)):-1.02;
 const inspect=i===3?ease(u/.19)*(1-ease((u-.76)/.24)):0;
 const proof=V(.11,.5002,.8309);
 const b=poseActor(boss,{p:bp,yaw:bossYaw,crouch:.31*inspect,lean:.63*inspect,gaze:i===4?-.27:0,headPitch:.34*inspect,feet:i===2?stepFeet(bossPath,ease(u/.85),bossYaw,4):undefined,hands:{L:{p:proof.clone().add(V(0,.045,.025)),weight:inspect}},face:{Blink:blink*.7,Squint:.75*inspect,Concern:.25*inspect,Raised:.65*(i===4?1:0),Smile:.40*(i===4?1:0),LookLeft:.4},swing:i===2?.12*Math.sin(8*Math.PI*u):0,reaction:0});
 return {index:i,key:t.shots[i].key,u,swap,contacts:{...Object.fromEntries(Object.entries(a).filter(([k])=>k.startsWith("contact")).map(([k,v])=>["clerk_"+k,v])),...Object.fromEntries(Object.entries(b).filter(([k])=>k.startsWith("contact")).map(([k,v])=>["boss_"+k,v]))},footClampMax:Math.max(a.footL,a.footR,b.footL,b.footR),clerkPos:clerkPos.toArray(),bossPos:bp.toArray()};
}
export function cameraFor(i:number,u:number,clerk:T.Vector3){
 const k=ease(u);let p:T.Vector3,q:T.Vector3,fov:number;
 if(i===0){p=clerk.clone().add(V(mix(1.55,.80,k),1.48,mix(3.1,2.7,k)));q=clerk.clone().add(V(.10,1.0,.10));fov=47;}
 else if(i===1){p=V(-2.35,1.39,2.10).lerp(V(-1.95,1.27,2.00),k);q=V(-.14,1.02,.30);fov=45;}
 else if(i===2){p=V(.12,2.03,2.18).lerp(V(.10,1.72,1.93),k);q=V(-.09,.78,.55);fov=37;}
 else if(i===3){if(u<.50){p=V(-.85,1.43,2.8).lerp(V(-.68,1.33,2.56),ease(u/.50));q=V(.38,.96,.60);fov=44;}else if(u<.80){p=V(.46,.79,1.75);q=V(.11,.50,.831);fov=30;}else{p=V(-.73,1.38,2.43);q=V(.42,1.14,.54);fov=40;}}
 else {p=V(-.64,1.46,2.70).lerp(V(-.42,1.46,2.22),k);q=V(-.13,1.33,.10);fov=40;}
 return {p,q,fov};
}
