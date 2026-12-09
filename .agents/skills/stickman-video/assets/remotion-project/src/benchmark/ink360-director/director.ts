import * as T from "three";
import {v,clamp,smooth,lerp,solve,bend,Actor,FaceState,updateFace,V} from "../ink360-minute/core";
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
function poseActor(a:Actor,p:Pose,t:number){
 a.root.position.copy(p.position);a.root.rotation.set(0,p.yaw,0);
 const moving=!!p.walk,phase=moving?p.walk!.from.distanceTo(p.walk!.to)*p.walk!.u/.57*PI*2:0;
 a.torso.position.set(0,(p.hip??.66)+(moving?.018*Math.cos(phase*2):.003*Math.sin(t*4.2)),0);
 a.torso.rotation.set(p.lean??0,p.twist??0,p.roll??0);a.head.rotation.set(0,0,p.headRoll??0);a.root.updateMatrixWorld(true);
 const relative=a.torso.worldToLocal(p.look.clone()).sub(a.head.position),headYaw=Math.atan2(relative.x,relative.z),headPitch=-Math.atan2(relative.y,Math.hypot(relative.x,relative.z));
 a.head.rotation.set(Math.max(-.48,Math.min(.40,headPitch)),Math.max(-.90,Math.min(.90,headYaw)),p.headRoll??0);a.root.updateMatrixWorld(true);
 const blink=Math.max(0,1-Math.abs((t+(a.role==="supervisor"?.67:0))%3.71-2.84)/.085);
 updateFace(a,{shock:0,focus:0,smile:0,...p.face,glance:p.face.glance??Math.max(-1,Math.min(1,headYaw*.7)),gazeY:p.face.gazeY??Math.max(-1,Math.min(1,-headPitch*1.8)),blink:Math.max(p.face.blink??0,blink)});
 const feet=p.feet??(p.walk?walkingFeet(p.walk,p.yaw):defaultFeet(p));
 const qa={role:a.role,contacts:[] as any[],feet:[] as any[],elbows:[] as number[][]};
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,hand=a.arms[i].hand,h=p.hands?.[i];
  if(h?.rotation)hand.quaternion.copy(a.root.getWorldQuaternion(new T.Quaternion()).invert().multiply(h.rotation));else hand.rotation.set(0,0,s*.08);
  const shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.15,.39,0)));
  let want=v(s*(.218+(moving?.012:0)),.69+(moving?.022*Math.cos(phase+i*PI):0),.04+(moving?s*.16*Math.sin(phase):0));
  if(h)want=a.root.worldToLocal(h.point.clone()).sub((h.gripLocal??v()).clone().applyQuaternion(hand.quaternion));
  const arm=solve(shoulder,want,.28,.29,p.elbowPoles?.[i]??v(s*.85,-.32,-.26));bend(a.arms[i],shoulder,arm.b,arm.end);qa.elbows.push(a.root.localToWorld(arm.b.clone()).toArray());
  if(h){a.root.updateMatrixWorld(true);const actual=hand.localToWorld((h.gripLocal??v()).clone());qa.contacts.push({hand:i,kind:h.kind,target:h.point.toArray(),actual:actual.toArray(),distance:actual.distanceTo(h.point),reachError:arm.error});}
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),target=a.root.worldToLocal(feet[i].clone());
  const leg=solve(hip,target,.355,.355,v(s*.11,0,1));bend(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.set(0,s*.06,0);a.root.updateMatrixWorld(true);
  const actual=a.legs[i].hand.getWorldPosition(v());qa.feet.push({anchor:feet[i].toArray(),actual:actual.toArray(),reachError:leg.error,distance:actual.distanceTo(feet[i])});
 }
 return qa;
}


export const START=766,COUNT=409;
export function clipTimeline(full:Timeline):Timeline{
 return {...full,frames:COUNT,shots:full.shots.filter(s=>s.startFrame>=START&&s.endFrame<=START+COUNT).map(s=>({...s,startFrame:s.startFrame-START,endFrame:s.endFrame-START})),captions:full.captions.filter(c=>c[0]>=START/30&&c[1]<=(START+COUNT)/30).map(c=>[c[0]-START/30,c[1]-START/30,c[2]] as [number,number,string])}
}
type DRuntime=Runtime&{detail:Detail};
const S=(f:number,a:number,b:number)=>smooth((f-a)/(b-a));
const step=(a:V,b:V,f:number,lo:number,hi:number,lift=.11)=>{const u=clamp((f-lo)/(hi-lo));return mix(a,b,smooth(u)).add(v(0,lift*Math.sin(PI*u),0))};
function aim(a:V,b:V){return Math.atan2(b.x-a.x,b.z-a.z)}
function surf(o:T.Object3D,local=v()){return o.localToWorld(local.clone())}
function normal(o:T.Object3D){return v(0,0,1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion())).normalize()}
function reach(rest:V,goal:V,u:number,kind:string):Contact{return {point:mix(rest,goal,u),kind}}
function rest(p:Pose,i:number){return v(i===0?-.22:.22,.73,.045).applyAxisAngle(Y,p.yaw).add(p.position)}
function cameraAt(rt:DRuntime,f:number){
 const [A,B]=rt.world.parcels,a=rt.courier,b=rt.supervisor;
 const ah=a.head.getWorldPosition(v()),bh=b.head.getWorldPosition(v()),ap=A.group.position.clone().add(v(0,.12,0)),bp=B.group.position.clone().add(v(0,.12,0));
 const mid=ah.clone().lerp(bh,.5);mid.y=1.03;
 let p:V,t:V,fov:number,shot:string,focus:T.Object3D|null=null,priority:string[]=[];
 const track=(base:V,offset:V)=>base.clone().add(offset);
 const insert=(o:T.Object3D,dist:number,side:number,up:number)=>{const target=surf(o),n=normal(o);const tangent=v(0,1,0).cross(n).normalize();return {p:target.clone().addScaledVector(n,dist).addScaledVector(tangent,side).add(v(0,up,0)),t:target}};
 if(f<35){
  shot="suspicion_two_shot";p=v(lerp(-.48,-.30,S(f,0,34)),1.82,4.22);t=mid.clone().add(v(.14,0,.10));fov=46;priority=["courier","supervisor"];
 }else if(f<86){
  shot="rear_stamp_insert";focus=A.numbers[1];const c=insert(focus,.29,lerp(.20,.24,S(f,35,85)),.12);p=c.p;t=c.t;fov=58;
 }else if(f<118){
  shot="confidence_breaks";p=track(ah,v(lerp(.72,.52,S(f,86,117)),.12,1.76));t=ah.clone().lerp(ap,.24);fov=43;priority=["courier"];
 }else if(f<151){
  shot="side_lift";p=v(lerp(1.62,1.30,S(f,118,150)),1.53,2.80);t=ah.clone().lerp(ap,.55);fov=43;priority=["courier"];
 }else if(f<186){
  shot="underside_insert";focus=A.numbers[2];const c=insert(focus,.36,.20,.19);p=c.p;t=c.t;fov=55;
 }else if(f<220){
  shot="hands_trapped";p=v(.90,1.52,2.72);t=ah.clone().lerp(ap,.44);fov=43;priority=["courier"];
 }else if(f<252){
  shot="elbow_and_glance";p=v(lerp(1.32,1.60,S(f,220,251)),1.44,2.87);t=ap.clone().lerp(bp,.43).add(v(0,.22,0));fov=47;priority=["courier"];
 }else if(f<316){
  shot="sliding_track";p=track(bp,v(lerp(.75,.35,S(f,252,315)),.42,1.46));t=bp.clone().add(v(-.18,.02,0));fov=48;focus=B.group;
 }else if(f<348){
  shot="lunge_tracking";const u=S(f,316,347);p=track(a.root.position,v(lerp(1.12,.32,u),1.65,3.05));t=ah.clone().lerp(bp,.56);fov=48;priority=["courier"];
 }else if(f<376){
  shot="supervisor_catch_reverse";p=track(b.root.position,v(lerp(-.65,-.25,S(f,348,375)),1.48,2.75));t=bh.clone().lerp(ap,.50);fov=44;priority=["supervisor"];
 }else{
  shot="recovery_two_shot";p=v(lerp(.18,-.22,S(f,376,408)),1.92,4.65);t=mid.clone().add(v(.08,0,.08));fov=53;priority=["courier","supervisor"];
 }
 rt.camera.position.copy(p);rt.camera.fov=fov;rt.camera.lookAt(t);rt.camera.updateProjectionMatrix();rt.camera.updateMatrixWorld(true);
 return {shot,focus,priority,target:t};
}
const ray=new T.Raycaster();
function visible(rt:DRuntime,point:V,objects:T.Object3D[]){
 const p=point.clone().project(rt.camera),dist=point.distanceTo(rt.camera.position);
 if(Math.abs(p.x)>.96||Math.abs(p.y)>.96||p.z< -1||p.z>1)return false;
 if(dist<.055)return false;
 ray.set(rt.camera.position,point.clone().sub(rt.camera.position).normalize());ray.near=.04;ray.far=Math.max(.041,dist-.024);
 return ray.intersectObjects(objects,true).length===0;
}
function staging(rt:DRuntime,cam:ReturnType<typeof cameraAt>){
 const [A,B]=rt.world.parcels,heads=[rt.courier,rt.supervisor];
 const screen=heads.map(a=>{const pts=[];for(const x of [-.30,.30])for(const y of [-.32,.32])for(const z of [-.30,.30])pts.push(a.head.localToWorld(v(x,y,z)).project(rt.camera));return {x0:Math.min(...pts.map(p=>p.x)),x1:Math.max(...pts.map(p=>p.x)),y0:Math.min(...pts.map(p=>p.y)),y1:Math.max(...pts.map(p=>p.y))}});
 const [p,q]=screen,overlap=Math.max(0,Math.min(p.x1,q.x1)-Math.max(p.x0,q.x0))*Math.max(0,Math.min(p.y1,q.y1)-Math.max(p.y0,q.y0));
 const denom=Math.min((p.x1-p.x0)*(p.y1-p.y0),(q.x1-q.x0)*(q.y1-q.y0));
 const faces=heads.filter(a=>cam.priority.includes(a.role)).map(a=>{const pos=a.head.getWorldPosition(v()),facing=v(0,0,1).applyQuaternion(a.head.getWorldQuaternion(new T.Quaternion())).dot(rt.camera.position.clone().sub(pos).normalize()),other=heads.find(o=>o!==a)!;const samples=[v(0,0,.289),v(-.13,.07,.255),v(.13,.07,.255),v(0,-.12,.255)].map(p=>a.head.localToWorld(p));return {role:a.role,facing,visible:samples.filter(p=>visible(rt,p,[other.root,A.group,B.group,rt.world.cart])).length/4}});
 let evidence:null|number=null;
 if(cam.focus){const points=cam.focus===B.group?[v(0,.13,.18),v(-.15,.13,.18),v(.15,.13,.18)].map(p=>surf(B.group,p)):[v(),v(-.065,.025,0),v(.065,.025,0),v(-.065,-.025,0),v(.065,-.025,0)].map(p=>surf(cam.focus!,p));
 evidence=points.filter(p=>visible(rt,p,[...heads.map(a=>a.root),rt.world.cart, ...(cam.focus===B.group?[A.group]:[B.group])])).length/points.length}
 return {headBoxOverlap:denom>0?overlap/denom:0,dual:cam.priority.length===2,faces,evidence,shot:cam.shot};
}
/** Independent continuous world/acting tracks. Cuts do not set or reset actor or parcel state. */
export function frameState(rt:DRuntime,f:number,timeline:Timeline){
 const w=rt.world,[A,B]=w.parcels,t=f/30;
 w.door.rotation.y=0;w.cargoDoor.rotation.y=PI;
 for(let i=0;i<2;i++){const m=w.parcels[i].label.material as T.MeshBasicMaterial;if(!m.userData.originalMap)m.userData.originalMap=m.map;w.parcels[i].fastener.visible=false;}
 const maps=w.parcels.map(p=>(p.label.material as T.MeshBasicMaterial).userData.originalMap);
 for(let i=0;i<2;i++){const m=w.parcels[i].label.material as T.MeshBasicMaterial;if(m.map!==maps[1-i]){m.map=maps[1-i];m.needsUpdate=true}}
 const cStart=v(-.11,0,-.36),cEnd=v(.70,0,-.23),sStart=v(-1.06,0,.17),sEnd=v(-1.06,0,-.17);
 const cMove=S(f,283,334),sMove=S(f,311,357),lunge=S(f,280,331)*(1-S(f,334,380)),lift=S(f,123,169),lower=S(f,267,303);
 const c:Pose={position:mix(cStart,cEnd,cMove),yaw:lerp(-.20,.18,cMove),hip:.66-.15*lunge,lean:.23+.25*lunge-.13*lift*(1-lower),twist:-.11*S(f,80,104)+.21*S(f,210,253)-.10*cMove,headRoll:-.07*S(f,75,100)+.13*S(f,196,236)-.06*cMove,look:v(),face:{}};
 const s:Pose={position:mix(sStart,sEnd,sMove),yaw:lerp(1.43,.27,sMove),hip:.66-.10*S(f,316,356)*(1-S(f,356,391)),lean:.13+.10*S(f,34,78)+.23*S(f,312,356)-.36*S(f,356,395),look:v(),face:{}};
 c.feet=[step(v(-.22,.025,-.39),v(.40,.025,-.29),f,298,334),step(v(0,.025,-.34),v(.81,.025,-.21),f,279,308)];
 s.feet=[step(v(-1.06,.025,.27),v(-1.18,.025,-.19),f,311,339),step(v(-1.06,.025,.06),v(-.95,.025,-.10),f,337,357)];
 const aStart=v(-.31,.77,.18),aLift=v(-.14,1.02,.06),aSet=v(-.46,.77,.17),aEdge=v(-.70,.73,.22),aCatch=v(-.94,.54,.30),aHeld=v(-.97,.82,.22);
 let aPos=mix(mix(aStart,aLift,lift),aSet,lower),aYaw=lerp(PI/2,0,lower),aPitch=1.35*lift*(1-lower),aRoll=0;
 if(f>=306){aPos=mix(aSet,aEdge,S(f,306,329));aPos=mix(aPos,aCatch,S(f,329,356));aPos=mix(aPos,aHeld,S(f,356,394));aRoll=.28*S(f,316,356)*(1-S(f,356,392));}
 carry(A,aPos,aYaw,aPitch,aRoll);
 const bump=S(f,219,258),slide=S(f,258,308),fall=S(f,308,334),save=S(f,334,380);
 let bPos=v(.31+.08*bump+.29*slide+.15*fall,.77-.25*fall,.30+.10*fall);
 bPos=mix(bPos,v(.70,.83,.23),save);carry(B,bPos,-.07*bump+.14*save,.23*fall*(1-save),-.21*fall*(1-save));
 const rear=surf(A.numbers[1]),bottom=surf(A.numbers[2]),rearPad=rear.clone().addScaledVector(normal(A.numbers[1]),.028),bottomPad=bottom.clone().addScaledVector(normal(A.numbers[2]),.028);
 const Alook=A.group.position.clone().add(v(0,.16,0)),Blook=B.group.position.clone().add(v(0,.13,0)),sLook=s.position.clone().add(v(0,1.44,0)),cLook=c.position.clone().add(v(0,1.44,0));
 c.look=mix(sLook,rear,S(f,28,72));c.look=mix(c.look,bottom,S(f,139,173));c.look=mix(c.look,Blook,S(f,207,260));c.look=mix(c.look,sLook,S(f,378,408));
 c.face={smile:.78*(1-S(f,52,95))+.23*S(f,379,409),focus:.30+.55*S(f,75,120)-.35*S(f,211,268),worry:.82*S(f,77,124)*(1-.75*S(f,361,409)),shock:.56*S(f,158,183)*(1-S(f,189,213))+.94*S(f,260,298)*(1-S(f,334,389)),glance:.50*S(f,209,235)*(1-S(f,253,275))};
 s.look=mix(cLook,rear,S(f,0,39));s.look=mix(s.look,cLook,S(f,86,115));s.look=mix(s.look,Alook,S(f,298,336));s.look=mix(s.look,cLook,S(f,376,405));
 s.face={focus:.60+.20*S(f,25,66),anger:.38*S(f,22,67)*(1-S(f,298,329)),shock:.68*S(f,316,339)*(1-S(f,356,398)),smile:.18*S(f,378,408)};
 const cL=rest(c,0),cR=rest(c,1),sR=rest(s,1);
 // Point first, then react and cover; second hand supports before it covers the underside.
 if(f<106){s.hands=[null,reach(sR,rearPad.clone().add(v(0,-.055,.09)),S(f,34,78)*(1-S(f,82,106)),"show-stamp-edge")]}
 if(f>=91&&f<313){
  const left=mix(rearPad,grips(A,c)[0].point,lower);
  const support=surf(A.group,v(.223,.10,0)),right=mix(support,bottomPad,S(f,177,202));
  c.hands=[reach(cL,left,S(f,91,117)*(1-S(f,303,313)),"cover-rear"),reach(cR,mix(right,grips(A,c)[1].point,lower),S(f,115,139)*(1-S(f,289,305)),"support-and-cover")];
  c.elbowPoles=[v(-.82,-.30,-.20),mix(v(.85,-.32,-.26),v(.89,-.20,.25),S(f,209,233))];
 }
 if(f>=306&&f<=408){
  const pair=grips(B,c);const u=S(f,306,334);const oldLeft=reach(cL,mix(rearPad,grips(A,c)[0].point,lower),S(f,91,117)*(1-S(f,303,313)),"release-A").point;const from=[oldLeft,cR];c.hands=u>=1?pair:pair.map((h,i)=>({...h,point:mix(from[i],h.point,u),kind:"catch-approach"}));
 }
 if(f>=326){s.hands=reaching(A,s,S(f,326,356));}
 w.keys.position.copy(v(-.22,.70,.07).applyAxisAngle(Y,s.yaw).add(s.position));w.keys.rotation.y=s.yaw;
 const cQA=poseActor(rt.courier,c,t),sQA=poseActor(rt.supervisor,s,t);
 setDetailFrame(rt.detail,f);
 rt.scene.updateMatrixWorld(true);
 const cam=cameraAt(rt,f);rt.scene.updateMatrixWorld(true);
 const q=staging(rt,cam);
 return {frame:f,sourceFrame:START+f,key:cam.shot,actors:[cQA,sQA],camera:rt.camera.position.toArray(),target:cam.target.toArray(),courier:c.position.toArray(),supervisor:s.position.toArray(),parcels:[A,B].map(p=>({id:p.id,position:p.group.position.toArray()})),staging:q};
}
