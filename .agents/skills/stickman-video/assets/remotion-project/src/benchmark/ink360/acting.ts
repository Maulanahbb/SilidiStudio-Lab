import * as T from "three";
import {auditCollisionFrame,type SolidCollider} from "./collision.ts";

type V=T.Vector3;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
const ease=(a:number)=>{const q=clamp(a);return q*q*q*(q*(q*6-15)+10)};
const phase=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
export type Limb={mesh:T.Mesh;radius:number;hand:T.Group};
export type MotionActor={root:T.Group;torso:T.Group;head:T.Group;arms:Limb[];legs:Limb[]};
export type MotionCart={label:T.Mesh;base:V;colliders:SolidCollider[]};
export type Profile={id:string;shoulderOut:number;poleX:number;poleY:number;approachX:number;poleTrack?:number[][]};
export const profiles:Profile[]=[
 {id:"A-rounded",shoulderOut:.176,poleX:.45,poleY:.12,approachX:.42},
 {id:"B-outward",shoulderOut:.178,poleX:.42,poleY:.12,approachX:.42},
 {id:"C-low-elbow",shoulderOut:.174,poleX:.50,poleY:.08,approachX:.405},
 {id:"D-front-clearance",shoulderOut:.178,poleX:.36,poleY:.14,approachX:.42},
 {id:"E-neutral",shoulderOut:.176,poleX:.40,poleY:.10,approachX:.43},
 {id:"F-wide",shoulderOut:.180,poleX:.44,poleY:.08,approachX:.42}
];
function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
}
function box(p:T.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material){return mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z)}
function sphere(p:T.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material){const o=mesh(p,new T.SphereGeometry(1,40,24),m,x,y,z);o.scale.set(a,b,c);return o}
function limb(p:T.Object3D,radius:number,hand:boolean,ink:T.Material):Limb{
 const m=mesh(p,new T.BufferGeometry(),ink);m.frustumCulled=false;
 const group=new T.Group();p.add(group);
 if(hand){sphere(group,0,0,0,.039,.047,.031,ink);sphere(group,.030,-.011,.008,.023,.027,.021,ink)}
 else sphere(group,0,-.005,.025,.022,.016,.058,ink);
 return {mesh:m,radius,hand:group};
}
// Same actual limb meshes in CPU preflight and WebGL output. No separate simplified proxy rig.
export function makeActingRig(scene:T.Scene,ink:T.Material):MotionActor{
 const root=new T.Group(),torso=new T.Group(),head=new T.Group();
 scene.add(root);root.add(torso);torso.add(head);head.position.set(0,.805,.012);
 return {root,torso,head,arms:[limb(root,.016,true,ink),limb(root,.016,true,ink)],legs:[limb(root,.0125,false,ink),limb(root,.0125,false,ink)]};
}
export const CART_X=.79;
export function makeCartRig(scene:T.Scene,m:{oak:T.Material;steel:T.Material;card:T.Material;tape:T.Material;rubber:T.Material;paper:T.Material}):MotionCart{
 const x=CART_X,z=.06,colliders:SolidCollider[]=[];
 const reg=(name:string,o:T.Mesh,thickness=0)=>{colliders.push({name,object:o,thickness});return o};
 reg("cart.top",box(scene,x,.69,z,.94,.095,.63,m.oak));
 for(const dx of [-.39,.39])for(const dz of [-.245,.245]){
  reg("cart.leg."+dx+"."+dz,box(scene,x+dx,.34,z+dz,.055,.60,.055,m.steel));
  const wheel=mesh(scene,new T.CylinderGeometry(.075,.075,.06,18),m.rubber,x+dx,.09,z+dz);wheel.rotation.x=Math.PI/2;reg("cart.wheel."+dx+"."+dz,wheel);
 }
 reg("parcel.body",box(scene,x,.85,z,.48,.24,.39,m.card));reg("parcel.tape",box(scene,x,.973,z,.07,.006,.39,m.tape));
 const label=mesh(scene,new T.PlaneGeometry(.26,.15),m.paper,x+.005,.982,z+.02);label.rotation.x=-Math.PI/2;
 reg("parcel.paper",label,.0015);
 return {label,base:v(x+.005,.982,z+.02),colliders};
}
export function solve(a:V,target:V,L:number,M:number,pole:V){
 const delta=target.clone().sub(a),d=delta.length(),n=delta.normalize();
 const r=Math.min(L+M-.001,Math.max(Math.abs(L-M)+.001,d));
 const end=a.clone().addScaledVector(n,r),side=pole.clone().addScaledVector(n,-pole.dot(n));
 if(side.lengthSq()<1e-8)throw Error("IK pole singularity");
 side.normalize();
 const along=(L*L-M*M+r*r)/(2*r);
 return {b:a.clone().addScaledVector(n,along).addScaledVector(side,Math.sqrt(Math.max(0,L*L-along*along))),end,error:Math.abs(d-r)};
}
function setTube(l:Limb,curve:T.Curve<V>,end:V,segments:number){
 const geom=new T.TubeGeometry(curve,segments,l.radius,10,false);
 l.mesh.geometry.dispose();l.mesh.geometry=geom;l.hand.position.copy(end);
}
// Explicit C1 fillet at the elbow: no Catmull-Rom kink, overshoot, or floppy
// "broken" elbow. The small shoulder root blends into the actual garment.
export function roundedArm(l:Limb,socket:V,a:V,b:V,c:V){
 const u=a.clone().sub(b).normalize(),w=c.clone().sub(b).normalize();
 const trim=Math.min(.075,a.distanceTo(b)*.30,c.distanceTo(b)*.30);
 const p=b.clone().addScaledVector(u,trim),q=b.clone().addScaledVector(w,trim);
 const path=new T.CurvePath<V>();
 path.add(new T.CubicBezierCurve3(socket,a,p.clone().addScaledVector(u,.065),p));
 path.add(new T.QuadraticBezierCurve3(p,b,q));path.add(new T.LineCurve3(q,c));
 setTube(l,path,c,24);
}
export function bentLeg(l:Limb,a:V,b:V,c:V){
 const path=new T.CatmullRomCurve3([a,a.clone().lerp(b,.58),b,b.clone().lerp(c,.6),c],false,"centripetal");
 setTube(l,path,c,18);
}
export function applyActing(scene:T.Scene,a:MotionActor,cart:MotionCart,profile:Profile,f:number,overridePole?:V){
 const t=f/30;
 const anticipation=phase(t,0,.14)*(1-phase(t,.14,.34));
 const reach=phase(t,.08,.66)*(1-phase(t,1.12,1.64));
 const shock=phase(t,1.16,1.34)*(1-phase(t,1.67,2.22));
 const glance=phase(t,2.08,2.43)*(1-phase(t,2.75,3.25));
 const smile=phase(t,3.0,3.5),focus=(1-shock)*(1-.85*smile);
 const base=v(-.02,0,.015),yaw=.28+.12*reach-.08*shock+.045*glance;
 a.root.position.copy(base).add(v(.026*reach-.030*shock,0,-.018*shock));a.root.rotation.y=yaw;
 // Shoulder girdle and weight shift precede the hand. Head looks down to the
 // actual task, recoils, then scans down the street independently.
 a.torso.position.set(.012*reach,.68-.055*reach-.018*anticipation+.013*shock+.002*Math.sin(t*5),0);
 a.torso.rotation.set(.16*reach-.065*shock,.09*glance,-.18*reach+.10*shock-.025*smile);
 a.head.rotation.set(.16*reach+.045*anticipation-.09*shock,.18*reach+.46*glance-.06*focus,.12*reach-.11*shock+.04*smile);
 a.root.updateMatrixWorld(true);
 const blink=Math.max(0,1-Math.abs(t-2.28)/.078)+Math.max(0,1-Math.abs(t-3.53)/.074);
 const contactActive=t>=.66&&t<=1.16;
 const lift=t<=1.16?.075*phase(t,.66,.94):Math.max(0,.075-4.905*(t-1.16)*(t-1.16));
 cart.label.position.copy(cart.base).add(v(0,lift,0));cart.label.rotation.set(-Math.PI/2,0,0);cart.label.updateMatrixWorld(true);
 const gripLocal=v(0,-.047,0),grabLocal=v(-.105,.018,0);
 const propGrip=cart.label.localToWorld(grabLocal.clone()),releaseGrip=cart.base.clone().add(v(-.105,.075,-.018));
 const onProp=propGrip.clone().sub(gripLocal),released=releaseGrip.clone().sub(gripLocal);
 const clearance=v(.27,.89,.23),approach=v(profile.approachX,1.075,.145);
 const rest=v(.25,.60-.018*anticipation+.055*shock,.12+.07*shock);
 let wanted:V;
 if(t<=.34)wanted=rest.clone().lerp(a.root.worldToLocal(clearance.clone()),phase(t,.08,.34));
 else if(t<=.50)wanted=a.root.worldToLocal(clearance.clone().lerp(approach,phase(t,.34,.50)));
 else if(t<=.66)wanted=a.root.worldToLocal(approach.clone().lerp(onProp,phase(t,.50,.66)));
 else if(t<=1.16)wanted=a.root.worldToLocal(onProp);
 else if(t<=1.36)wanted=a.root.worldToLocal(released.lerp(approach,phase(t,1.16,1.36)));
 else if(t<=1.58)wanted=a.root.worldToLocal(approach.clone().lerp(clearance,phase(t,1.36,1.58)));
 else wanted=a.root.worldToLocal(clearance.clone()).lerp(rest,phase(t,1.58,1.95));
 const footAnchors:V[]=[],joints:{shoulder:V;elbow:V;wrist:V}[]=[];
 let rightResidual=0;
 for(let i=0;i<2;i++){
  const s=i===0?-1:1;
  const socket=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.37+.008*shock,0)));
  const shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*(profile.shoulderOut+.006*reach),.37+.008*shock,0)));
  // Counter-arm opens slightly on surprise; never pinned to the waist or chest.
  const handTarget=i===1?wanted:v(-.225-.05*shock,.60+.065*anticipation+.10*shock,.095+.07*shock);
  a.arms[i].hand.rotation.set(0,0,i===1?0:s*.06);
  const tracked=profile.poleTrack?.[f];
  const pole=i===1?(overridePole??(tracked?new T.Vector3().fromArray(tracked):v(profile.poleX,profile.poleY,1))):v(-.78,-.52,.43);
  const sol=solve(shoulder,handTarget,.255,.265,pole);
  roundedArm(a.arms[i],socket,shoulder,sol.b,sol.end);
  joints.push({shoulder,elbow:sol.b,wrist:sol.end});
  if(i===1)rightResidual=sol.error;
  const anchor=v(s*.112,.025,.035+s*.025).applyAxisAngle(v(0,1,0),.28).add(base);
  footAnchors.push(anchor);
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),foot=a.root.worldToLocal(anchor.clone());
  const leg=solve(hip,foot,.355,.355,v(s*.12,0,1));
  bentLeg(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.y=s*.08;
 }
 scene.updateMatrixWorld(true);
 const armPose=joints.map((j,i)=>({side:i,shoulder:a.root.localToWorld(j.shoulder.clone()).toArray(),elbow:a.root.localToWorld(j.elbow.clone()).toArray(),wrist:a.arms[i].hand.getWorldPosition(v()).toArray()}));
 const gripWorld=a.arms[1].hand.localToWorld(gripLocal.clone()),collision=auditCollisionFrame(a,cart.colliders);
 const row={f,contactActive,gripWorld:gripWorld.toArray(),propGripWorld:propGrip.toArray(),palmReachError:rightResidual,footWorld:a.legs.map(l=>l.hand.getWorldPosition(v()).toArray()),footAnchorWorld:footAnchors.map(x=>x.toArray()),collision,armPose,profile:profile.id};
 return {row,expression:{shock,focus,smile,glance:.70*reach+.52*glance,blink},reach,shock,glance};
}
