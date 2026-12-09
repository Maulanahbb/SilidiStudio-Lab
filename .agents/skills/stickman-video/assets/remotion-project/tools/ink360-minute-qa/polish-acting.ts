import * as T from "three";
import {v,clamp,smooth,lerp,solve,bend,Actor,FaceState,updateFace,V} from "./core";
import {EpisodeWorld,Parcel} from "./scene";
import {directCamera} from "./camera";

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

export function frameState(rt:Runtime,f:number,timeline:Timeline){
 const shot=timeline.shots.find(s=>f>=s.startFrame&&f<s.endFrame)??timeline.shots[timeline.shots.length-1],u=clamp((f-shot.startFrame)/Math.max(1,shot.durationFrames-1)),t=f/30;
 const {world:w}=rt,[A,B]=w.parcels;const key=shot.key;
 const cHome=v(-.29,0,-.19),sHome=v(-.90,0,.03),vanStance=v(-3.32,0,2.28),vanStop=v(-3.93,0,1.90);
 const Ahome=A.home.clone(),Bhome=B.home.clone(),Acargo=w.landmarks.cargo[0].clone(),Bcargo=w.landmarks.cargo[1].clone();
 const c:Pose={position:cHome.clone(),yaw:0,look:v(-.1,.95,.3),face:{focus:.7,smile:.1},lean:.50};
 const s:Pose={position:sHome.clone(),yaw:.72,look:v(-.2,1.3,-.2),face:{focus:.55,smile:0},lean:0};
 let camera=v(1.45,1.65,3.65),target=v(-.2,1.03,.10),fov=39;
 carry(A,Ahome,0);carry(B,Bhome,0);w.door.rotation.y=0;w.cargoDoor.rotation.y=PI;
 // Label identity is explicit and deterministic at every frame, including random seeks.
 const correct=["secure_labels","check_then_load","keys","payoff"].includes(key);
 
 for(let i=0;i<2;i++){
  const p=w.parcels[i],m=p.label.material as T.MeshBasicMaterial;
  if(!m.userData.originalMap)m.userData.originalMap=m.map;
 }
 const maps=w.parcels.map(p=>(p.label.material as T.MeshBasicMaterial).userData.originalMap);
 for(let i=0;i<2;i++){const m=w.parcels[i].label.material as T.MeshBasicMaterial,desired=maps[correct?i:1-i];if(m.map!==desired){m.map=desired;m.needsUpdate=true;}w.parcels[i].fastener.visible=correct&&(key!=="secure_labels"||u>(i===0?.75:.35));}
 const keysHold=v(-.84,.72,-.09);w.keys.position.copy(keysHold);w.keys.rotation.set(.2,0,-.12);
 const handLift=(p:Parcel,hand=1)=>{const h=contact(p,v(hand===0?-.12:.10,.19,.189),hand===0?-1:1,"label-touch");return h};
 const dest=(p:Pose,wlk:Walk)=>{p.walk=wlk;p.position=path(wlk);p.yaw=lookAt(wlk.from,wlk.to);p.look=p.position.clone().add(wlk.to.clone().sub(wlk.from).normalize().multiplyScalar(1.2)).add(v(0,1.15,0));p.lean=.07;};
 switch(key){
  case "shortcut": {
   const h=handLift(A);const resting=c.position.clone().add(v(.22,.72,.04));h.point=mix(resting,h.point,E(u,.05,.52));c.hands=[null,h];c.look=u<.72?h.point:v(-3.2,1.2,3.3);c.face={focus:.45,smile:.5,glance:.3};c.headRoll=-.06;
   camera=v(.95,1.55,2.65);target=v(-.22,1.10,.05);fov=36;
   s.position.set(-1.0,0,-3.5);s.yaw=0;s.look=v(0,1,.3);break;
  }
  case "destinations": {
   c.walk=walk(v(-.29,0,-.19),v(.29,0,-.19),E(u,.38,.62));c.position=path(c.walk);c.lean=.55;c.hands=u<.5?[handLift(A,0),null]:[null,handLift(B,1)];c.look=mix(v(-.31,.94,.3),v(.31,.94,.3),E(u,.3,.7));c.face={focus:.45,smile:.32};
   camera=v(lerp(-.55,.56,E(u)),1.30,1.72);target=v(0,.91,.28);fov=35;s.position.set(-1,0,-3.5);break;
  }
  case "unchecked": {
   c.hands=[null,handLift(A)];c.look=mix(v(-.31,.9,.3),v(-3.2,1.2,3.4),E(u,.1,.55));c.face={focus:.25,smile:.62};
   camera=v(.75,1.45,1.75);target=v(-.28,1.18,.02);fov=36;s.position.set(-1,0,-3.5);break;
  }
  case "load_follow": {
   const move=E(u,.13,.78),via=v(-.95,0,-.19),wlk=routedWalk(cHome,via,vanStance,move);dest(c,wlk);const heading=angle(-PI/2,lookAt(via,vanStance),E(move,.11,.24));c.yaw=angle(0,heading,E(u,.055,.13));c.lean=.07+.45*(1-E(u,.08,.14));c.face={focus:.45,smile:.45};
   const holding=v(0,.85,.39).applyAxisAngle(Y,c.yaw).add(c.position),lift=E(u,0,.13),place=E(u,.78,.96);
   carry(A,mix(mix(Ahome,holding,lift),Acargo,place),angle(c.yaw,0,place));if(u>.78){c.yaw=angle(c.yaw,0,E(u,.78,.90));c.lean=.50*E(u,.78,.90);}c.hands=grips(A,c);if(u>.96)c.hands=[null,null];c.look=u>.74?Acargo.clone().add(v(0,.2,0)):c.look;
   const az=lerp(.65,-1.18,E(u));camera=c.position.clone().add(v(2.7*Math.sin(az),1.7,2.7*Math.cos(az)));camera.z=Math.min(2.34,camera.z);target=c.position.clone().add(v(0,1.0,.15));fov=43;
   dest(s,walk(v(-1,0,-3.5),v(-3.9,0,.85),E(u)));s.look=c.position.clone().add(v(0,1.35,0));break;
  }
  case "stop": {
   const step=E(u,0,.68);dest(c,walk(vanStance,vanStop,step));c.yaw=angle(c.yaw,-PI/2,E(u,.5,.8));c.look=v(-3.9,1.45,.85);c.lean=.12*(1-E(u,.55,.9));c.face={shock:.48*E(u,.2,.55),smile:.35*(1-E(u,.2,.55)),focus:.4};carry(A,Acargo,0);
   s.position.set(-3.9,0,.85);s.yaw=0;s.look=c.position.clone().add(v(0,1.45,0));s.hands=[null,touch(v(-3.68,1.48,1.16),"stop-palm")];
   camera=v(-5.7,1.55,.95);target=v(-3.78,1.12,1.35);fov=41;break;
  }
  case "backwards": {
   dest(c,walk(vanStop,vanStance,E(u,0,.55)));c.yaw=angle(-PI/2,0,E(u,0,.5));c.lean=.5;c.look=Acargo.clone().add(v(0,.13,0));c.face={focus:.7,worry:.5,smile:0};carry(A,mix(Acargo,vanStance.clone().add(v(0,.85,.39)),E(u,.68,1)),0);c.hands=reaching(A,c,E(u,.32,.62));
   s.position.set(-3.9,0,.85);s.yaw=.18;s.look=Acargo.clone();s.hands=[null,touch(v(-3.59,1.1,1.28),"indicate-parcel")];
   camera=v(-4.9,1.65,.45);target=v(-3.45,1.05,2.2);fov=40;break;
  }
  case "closing_time": {
   const ret=E(u,.16,.80),via=v(-.95,0,-.19);dest(c,routedWalk(vanStance,via,cHome,ret));const heading=angle(lookAt(vanStance,via),PI/2,E(ret,.76,.91));c.yaw=angle(0,heading,E(u,0,.16));c.yaw=angle(c.yaw,0,E(u,.8,1));c.lean=.07+.43*E(u,.8,1);const held=v(0,.85,.39).applyAxisAngle(Y,c.yaw).add(c.position);carry(A,mix(held,Ahome,E(u,.8,1)),c.yaw);c.hands=grips(A,c);c.face={worry:.8,focus:.65};c.look=u>.58?w.landmarks.clock.clone():c.look;
   dest(s,walk(v(-3.9,0,.85),sHome,E(u)));s.look=c.position.clone().add(v(0,1.4,0));
   camera=c.position.clone().add(v(1.8,1.75,-1.4));target=c.position.clone().add(v(0,1.08,0));fov=42;
   if(u>.65){camera=v(1.25,2.30,-2.65);target=w.landmarks.clock.clone();fov=31;}break;
  }
  case "turn_box": {
   const turn=E(u,.12,.88),lift=Math.sin(PI*turn)*.12;carry(A,Ahome.clone().add(v(0,lift,-.22*turn)),PI/2*turn);c.hands=grips(A,c);c.look=A.group.position.clone().add(v(0,.17,0));c.face={focus:.9,worry:.30,smile:.12};c.lean=.50;
   camera=v(.95,1.5,2.5);target=v(-.2,1.03,.23);fov=35;break;
  }
  case "false_relief": {
   carry(A,Ahome.clone().add(v(0,0,-.22)),PI/2);c.face={focus:.2,smile:.82*E(u,0,.4)};c.lean=-.06*E(u);c.look=s.position.clone().add(v(0,1.42,0));c.headRoll=.06;s.face={focus:.6,anger:.3};
   camera=v(.8,1.52,2.38);target=v(-.3,1.23,-.14);fov=34;break;
  }
  case "stamp_reveal": {
   c.lean=.08+.08*E(u,.3,.65);
   carry(A,Ahome.clone().add(v(0,0,-.22)),PI/2);s.lean=.22;s.hands=[null,touch(v(-.515,.90,-.08),"show-stamp")];s.look=v(-.5,.9,.08);
   c.face={focus:.55,smile:.6*(1-E(u,.2,.55)),worry:.7*E(u,.25,.65)};c.look=mix(s.position.clone().add(v(0,1.3,0)),v(-.51,.90,.3),E(u,.25,.65));c.headRoll=-.08*E(u);
   const az=lerp(.12,-1.22,E(u));camera=v(-.2+2.5*Math.sin(az),1.62, .3+2.5*Math.cos(az));target=v(-.26,1.08,.18);fov=43;break;
  }
  case "second_stamp": {
   const til=E(u,.1,.8);carry(A,mix(Ahome.clone().add(v(0,0,-.22)),v(-.10,1.00,.16),til),PI/2,1.0*til);c.position.set(-.05,0,-.19);c.lean=.27;
   c.hands=[contact(A,v(0,.13,-.189),-1,"hide-back-stamp"),contact(A,v(.05,-.006,0),1,"hide-bottom-stamp")];c.look=A.group.position.clone();c.face={shock:.48*til,worry:.9,focus:.6};
   camera=v(-1.50,.88,1.52);target=v(-.10,1.02,.16);fov=34;break;
  }
  case "hands_full": {
   c.position.set(-.05,0,-.19);c.lean=.24;c.twist=.18*E(u);carry(A,v(-.10,1.00,.16),PI/2,1.0);c.hands=[contact(A,v(0,.13,-.189),-1,"hide-back-stamp"),contact(A,v(.05,-.006,0),1,"hide-bottom-stamp")];c.face={shock:.48,worry:.9,focus:.6};c.look=Bhome.clone();
   c.elbowPoles=[v(-.85,-.32,-.26),mix(v(.85,-.32,-.26),v(.16,-.12,.15),E(u,.30,.56))];
   carry(B,v(lerp(.31,.55,E(u,.46,1)),.77,lerp(.30,.40,E(u,.46,1))),-.05*E(u,.46,1));
   camera=v(1.5,1.6,2.65);target=v(0,1.02,.16);fov=39;break;
  }
  case "parcel_slide": {
   c.position.set(-.05,0,-.19);c.lean=.24;carry(A,v(-.10,1.00,.16),PI/2,1.0);c.hands=[contact(A,v(0,.13,-.189),-1,"hide-back-stamp"),contact(A,v(.05,-.006,0),1,"hide-bottom-stamp")];
   carry(B,v(lerp(.55,.84,E(u)),.77-.25*E(u,.25,1)**2,lerp(.40,.45,E(u))),-.05,.25*E(u,.3,1));c.look=B.group.position.clone();c.face={shock:lerp(.50,1,E(u,.15,.5)),worry:1};s.face={shock:.65*E(u,.5,1),focus:.7};s.look=B.group.position.clone();
   camera=v(1.52,1.15,2.13);target=mix(v(.05,1.0,.2),v(.5,.75,.3),E(u));fov=37;break;
  }
  case "double_catch": {
   const lunge=E(u,0,.20),recover=E(u,.27,1);c.position=mix(v(-.05,0,-.19),v(.66,0,-.20),lunge);c.position.x-=.08*recover;c.yaw=-.08;c.hip=.66-.19*lunge*(1-recover);c.lean=.24+.42*lunge*(1-recover);c.face={shock:1-.48*recover,worry:.8};
   s.position=mix(sHome,v(-.74,0,-.24),E(u,0,.55));s.yaw=.20;s.lean=.18;s.hip=.64;s.face={shock:.65-.3*recover,focus:.8};
   const aStart=v(-.10,1.00,.16),aEnd=v(-.62,.86,.23),aTransit=E(u,.1,.44);carry(A,mix(aStart,aEnd,aTransit).add(v(0,.07*Math.sin(PI*aTransit),0)),angle(PI/2,.2,aTransit),1-aTransit);
   carry(B,mix(v(.84,.52,.45),v(.42,.84,.22),recover),angle(-.05,-.08,recover),.25*(1-recover));
   c.hands=u<.10?[contact(A,v(0,.13,-.189),-1,"release-A"),contact(A,v(.05,-.006,0),1,"release-A")]:reaching(B,c,E(u,.10,.20));
   s.hands=reaching(A,s,E(u,.20,.44));c.look=B.group.position.clone();s.look=A.group.position.clone();
   camera=v(lerp(.8,.1,E(u)),1.70,4.65);target=v(-.02,1.05,.06);fov=46;break;
  }
  case "caught_pause": {
   c.position.set(.58,0,-.20);c.yaw=-.08;c.lean=.12;c.face={worry:.75,smile:.07,focus:.25};carry(B,v(.42,.84,.22),-.08);c.hands=grips(B,c);
   s.position.set(-.74,0,-.24);s.yaw=.20;s.lean=.18;s.hip=.64;s.face={focus:.7,anger:.15};carry(A,v(-.62,.86,.23),.2);s.hands=grips(A,s);
   c.look=s.position.clone().add(v(0,1.45,0));s.look=c.position.clone().add(v(0,1.45,0));camera=v(.6,1.7,4.8);target=v(-.12,1.08,0);fov=44;break;
  }
  case "admit_return": {
   const travel=E(u,.13,1);dest(c,walk(v(.58,0,-.20),v(0,0,-4.82),travel));c.face={worry:.55*(1-travel),focus:.75,smile:.12};bodyCarry(B,c);
   dest(s,walk(v(-.74,0,-.24),v(0,0,-3.72),E(u,.23,1)));s.yaw=angle(.20,s.yaw,E(u,.08,.23));s.face={focus:.6,smile:.1};bodyCarry(A,s);
   if(u<.13){c.walk=undefined;c.yaw=angle(-.08,PI,E(u,0,.13));c.look=s.position.clone().add(v(0,1.4,0));bodyCarry(B,c);}
   if(u<.23)s.walk=undefined;w.door.rotation.y=1.5*E(u,.38,.56);
   camera=u<.72?c.position.clone().add(v(1.2,1.7,3.6)):v(-.65,1.70,-7.75);target=c.position.clone().add(v(0,1.1,0));fov=48;break;
  }
  case "book_match": {
   w.door.rotation.y=1.5;const tr=E(u,0,.45);dest(c,walk(v(0,0,-4.82),v(.78,0,-6.00),tr));const sv=E(u,0,.45);if(sv<.28)dest(s,walk(v(0,0,-3.72),v(0,0,-4.72),sv/.28));else dest(s,walk(v(0,0,-4.72),v(1.49,0,-6),E(sv,.28,1)));c.yaw=angle(c.yaw,PI,E(u,.3,.55));s.yaw=angle(s.yaw,PI,E(u,.3,.55));c.lean=.07+.11*E(u,.38,.55);s.lean=c.lean;c.hip=s.hip=.70;c.face={focus:.95,smile:.08};s.face={focus:.85,smile:.1};
   bodyCarry(B,c);bodyCarry(A,s);const drop=E(u,.45,.58),turn=E(u,.58,.65);carry(B,mix(B.group.position,v(.88,.935,-6.48),drop),angle(c.yaw,0,turn));carry(A,mix(A.group.position,v(1.43,.935,-6.48),drop),angle(s.yaw,0,turn));c.hands=grips(B,c);s.hands=grips(A,s);if(u>.54){const x=lerp(.223,.04,E(u,.565,.58)),y=lerp(.13,.267,E(u,.54,.565));c.hands=[contact(B,v(-x,y,0),-1,"table-turn"),contact(B,v(x,y,0),1,"table-turn")];s.hands=[contact(A,v(-x,y,0),-1,"table-turn"),contact(A,v(x,y,0),1,"table-turn")];}c.look=w.ledger.position.clone();s.look=w.ledger.position.clone();
   if(u>.65){c.hands=[null,touch(v(.88,1.19,-6.35),"check-record")];s.hands=[null,null];dest(s,walk(v(1.49,0,-6),v(1.55,0,-5.15),E(u,.68,1)));s.look=w.ledger.position.clone();}
   camera=u<.5?v(1.05,1.80,-8.05):v(1.12,1.95,-5.05);target=u<.5?v(1.0,1.10,-6):v(1.18,1.23,-6.76);fov=u<.5?50:43;break;
  }
  case "secure_labels": {
   w.door.rotation.y=1.5;carry(B,v(.88,.935,-6.48),0);carry(A,v(1.43,.935,-6.48),0);c.position.set(.84,0,-6.0);c.yaw=PI;c.lean=.18;c.hip=.70;c.face={focus:.95,smile:.25};c.look=u<.5?B.group.position.clone():A.group.position.clone();
   s.position.set(1.55,0,-5.15);s.yaw=PI;s.face={focus:.6,smile:.28};s.look=A.group.position.clone();
   const sel=u<.5?B:A;c.walk=walk(v(.84,0,-6),v(1.36,0,-6),E(u,.40,.62));c.position=path(c.walk);c.hands=[contact(sel,v(.09,.272,0),1,"tie-label"),contact(sel,v(-.09,.272,0),-1,"tie-label")];
   if(u>.40&&u<.62)c.hands=[1,-1].map(side=>({point:mix(B.group.localToWorld(v(side*.09,.272,0)),A.group.localToWorld(v(side*.09,.272,0)),E(u,.40,.62)),kind:"tie-reposition"}));
   camera=v(.30,2.55,-5.0);target=v(1.16,1.08,-6.40);fov=48;break;
  }
  case "check_then_load": {
   w.door.rotation.y=1.5;c.face={focus:.85,smile:.25};s.face={focus:.7,smile:.25};
   if(u<.35){
    dest(c,walk(v(1.36,0,-6),v(.88,0,-6),E(u,0,.15)));dest(s,walk(v(1.55,0,-5.15),v(1.43,0,-6),E(u,0,.15)));c.yaw=s.yaw=PI;c.lean=s.lean=.18;c.hip=s.hip=.70;
    const lift=E(u,.17,.32);carry(B,mix(v(.88,.935,-6.48),c.position.clone().add(v(0,.85,-.39)),lift),0);carry(A,mix(v(1.43,.935,-6.48),s.position.clone().add(v(0,.85,-.39)),lift),0);c.hands=reaching(B,c,E(u,.10,.17));s.hands=reaching(A,s,E(u,.10,.17));c.look=B.group.position.clone();s.look=A.group.position.clone();
    camera=v(.45,2.15,-5.05);target=v(1.15,1.08,-6.4);fov=46;
   }else{
    // Motivated travel ellipsis: office check cuts to the final two metres by the van.
    const cp=u<.82?mix(v(-2.78,0,.30),v(-2.78,0,1.65),E(u,.35,.65)):mix(v(-2.78,0,1.65),v(-2.78,0,2.28),E(u,.82,.92));
    dest(c,walk(v(-2.78,0,.30),v(-2.78,0,2.28),(cp.z-.30)/1.98));c.yaw=0;c.lean=.08+.44*E(u,.84,.94);bodyCarry(B,c);carry(B,mix(B.group.position,Bcargo,E(u,.90,1)),0);c.hands=grips(B,c);c.look=B.group.position.clone();
    if(u<.86){dest(s,walk(v(-3.32,0,0),v(-3.32,0,2.28),E(u,.35,.72)));s.yaw=0;s.lean=.08+.44*E(u,.69,.77);bodyCarry(A,s);carry(A,mix(A.group.position,Acargo,E(u,.74,.86)),0);s.hands=grips(A,s);}
    else{
     carry(A,Acargo,0);dest(s,walk(v(-3.32,0,2.28),v(-3.60,0,1.70),E(u,.86,1)));s.hands=[null,null];
     // Bounded polish: retain the original retreat and exact final pose, but leave the
     // loading pose continuously across the last 15 native frames of this shot.
     const lastLoadingU=(Math.ceil(.86*(shot.durationFrames-1))-1)/(shot.durationFrames-1);
     const transition=clamp((u-lastLoadingU)/(1-lastLoadingU)),turn=smooth(transition),retreatYaw=s.yaw;
     if(transition<1){
      const retreatFeet=walkingFeet(s.walk!,retreatYaw),loadingFeet=walkingFeet(walk(v(-3.32,0,0),v(-3.32,0,2.28),1),0);
      s.yaw=angle(0,retreatYaw,turn);s.lean=lerp(.52,.07,turn);
      s.feet=loadingFeet.map((start,i)=>{
       const step=clamp((transition-(i===0?0:.15))/.85),ease=smooth(step);
       return mix(start,retreatFeet[i],ease).add(v(0,.075*Math.sin(PI*step),0));
      });
      const release=smooth(clamp(transition/.55));
      if(release<1){
       const grasp=grips(A,{...s,yaw:0}),walkPhase=s.walk!.from.distanceTo(s.walk!.to)*s.walk!.u/.57*PI*2;
       s.hands=grasp.map((h,i)=>{
        const side=i===0?-1:1,held=h.point.clone().sub((h.gripLocal??v()).clone().applyQuaternion(h.rotation!));
        const resting=v(side*.230,.69+.022*Math.cos(walkPhase+i*PI),.04+side*.16*Math.sin(walkPhase)).applyAxisAngle(Y,s.yaw).add(s.position);
        return {point:mix(held,resting,release),rotation:h.rotation!.clone().slerp(q(s.yaw,0,side*.08),release),kind:"release-loaded-parcel"};
       });
      }
     }
    }
    s.look=A.group.position.clone();camera=v(-.25,1.85,.05);target=v(-3.05,1.02,1.9);fov=48;
   }break;
  }
  case "keys": {
   carry(A,Acargo,0);carry(B,Bcargo,0);w.door.rotation.y=1.5;c.position.set(-2.78,0,2.10);c.yaw=-1.1;c.lean=0;c.face={focus:.25,smile:.7};s.position.set(-3.60,0,1.70);s.yaw=1.0;s.face={focus:.25,smile:.5};c.look=s.position.clone().add(v(0,1.4,0));s.look=c.position.clone().add(v(0,1.4,0));
   const keyPosition=mix(v(-3.38,.91,1.95),v(-3.15,.95,1.97),E(u,.1,.65));w.keys.position.copy(keyPosition);w.keys.rotation.set(.25,0,-.12+.12*Math.sin(u*PI));
   s.hands=[null,touch(keyPosition.clone(),"give-keys")];c.hands=[touch(keyPosition.clone(),"receive-keys"),null];if(u>.7)s.hands=[null,null];camera=v(-4.9,1.56,.36);target=v(-3.22,1.15,1.95);fov=44;break;
  }
  case "payoff": {
   carry(A,Acargo,0);carry(B,Bcargo,0);w.door.rotation.y=1.5;w.cargoDoor.rotation.y=PI*(1-E(u,.22,.45));
   if(u<.22)dest(c,walk(v(-2.78,0,2.10),v(-2,0,1.5),E(u,0,.22)));else dest(c,walk(v(-2,0,1.5),v(-4.1,0,1.95),E(u,.48,1)));c.face={focus:.3,smile:.65};c.look=u<.45?Acargo.clone():v(-5,1.25,2.1);c.lean=0;
   dest(s,walk(v(-3.60,0,1.70),v(-4.03,0,.90),E(u,0,.22)));s.yaw=.25;s.face={focus:.3,smile:.55};s.look=c.position.clone().add(v(0,1.4,0));
   w.keys.position.copy(v(-.18,.70,.08).applyAxisAngle(Y,c.yaw).add(c.position));w.keys.rotation.set(0,c.yaw,.15*Math.sin(t*5));c.hands=[touch(w.keys.position.clone(),"hold-keys"),null];
   camera=v(lerp(-.45,-.85,E(u)),lerp(1.85,2.10,E(u)),lerp(.1,-.5,E(u)));target=v(-3.25,1.10,2.42);fov=49;break;
  }
 }
 // Supervisor owns the same physical key ring before the handoff; no duplicate prop.
 if(!["keys","payoff"].includes(key)){w.keys.position.copy(v(-.22,.70,.07).applyAxisAngle(Y,s.yaw).add(s.position));w.keys.rotation.y=s.yaw;}
 const cQA=poseActor(rt.courier,c,t),sQA=poseActor(rt.supervisor,s,t);
 const directed=directCamera({key,u,world:w,courier:rt.courier,supervisor:rt.supervisor},{position:camera,target,fov});camera=directed.position;target=directed.target;fov=directed.fov;
 rt.camera.position.copy(camera);rt.camera.fov=fov;rt.camera.lookAt(target);rt.camera.updateProjectionMatrix();rt.camera.updateMatrixWorld(true);rt.scene.updateMatrixWorld(true);
 const qa={frame:f,key,u,camera:camera.toArray(),target:target.toArray(),courier:c.position.toArray(),supervisor:s.position.toArray(),parcels:w.parcels.map(p=>({id:p.id,position:p.group.position.toArray(),quaternion:p.group.quaternion.toArray(),secure:p.fastener.visible})),actors:[cQA,sQA]};
 return qa;
}
