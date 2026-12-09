import * as T from "three";
import {Actor,V,v,lerp,smooth} from "./core";
import type {EpisodeWorld,Parcel} from "./scene";

export type CameraContext={key:string;u:number;world:EpisodeWorld;courier:Actor;supervisor:Actor};
export type CameraDirection={position:V;target:V;fov:number};
const UP=v(0,1,0),ASPECT=9/16;
function headPoints(a:Actor){const p:V[]=[];for(const x of [-.31,0,.31])for(const y of [-.33,0,.33])for(const z of [-.30,0,.30])p.push(a.head.localToWorld(v(x,y,z)));return p;}
function actorPoints(a:Actor,full=false){const p=headPoints(a);for(const arm of a.arms)p.push(arm.hand.getWorldPosition(v()));if(full)for(const leg of a.legs){const foot=leg.hand.getWorldPosition(v());p.push(foot.clone().add(v(-.04,-.025,-.06)),foot.clone().add(v(.04,.025,.09)));}return p;}
function parcelPoints(p:Parcel){const points:V[]=[];for(const x of [-.24,.24])for(const y of [-.015,.29])for(const z of [-.205,.205])points.push(p.group.localToWorld(v(x,y,z)));return points;}
function middle(a:Actor,b:Actor,y=1.03){const p=a.root.position.clone().add(b.root.position).multiplyScalar(.5);p.y=y;return p;}
function fitFov(position:V,target:V,base:number,points:V[],margin=.12){
 const forward=target.clone().sub(position).normalize(),right=forward.clone().cross(UP).normalize(),up=right.clone().cross(forward).normalize();
 let tangent=Math.tan(base*Math.PI/360);
 for(const point of points){const delta=point.clone().sub(position),depth=delta.dot(forward);if(depth<=.07)continue;const h=Math.abs(delta.dot(right))/(ASPECT*depth*(1-margin)),vertical=Math.abs(delta.dot(up))/(depth*(1-margin));tangent=Math.max(tangent,h,vertical);}
 return Math.min(72,Math.max(base,Math.atan(tangent)*360/Math.PI));
}

/** Shot-specific authored viewpoints; fitting uses this frame's posed geometry, never prior frames. */
export function directCamera(c:CameraContext,fallback:CameraDirection):CameraDirection{
 const {key,u,world:w,courier:a,supervisor:b}=c,[A,B]=w.parcels;
 let position=fallback.position.clone(),target=fallback.target.clone(),fov=fallback.fov,points:V[]=[];
 const actorA=(full=false)=>actorPoints(a,full),actorB=(full=false)=>actorPoints(b,full),both=(full=false)=>[...actorA(full),...actorB(full)],parcels=()=>[...parcelPoints(A),...parcelPoints(B)];
 switch(key){
  case "shortcut":
   position=v(.8,1.80,4.05);target=v(-.03,1.02,.05);fov=42;points=[...actorA(true),...parcels()];break;
  case "destinations":
   position=v(lerp(-.24,.24,smooth(u)),2.45,2.9);target=v(0,.94,.30);fov=47;points=parcels();break;
  case "unchecked":
   position=v(.10,1.68,3.25);target=v(-.25,1.16,.02);fov=39;points=[...actorA(),...parcelPoints(A)];break;
  case "load_follow": {
   const az=lerp(-.70,2.20,smooth(u));position=a.root.position.clone().add(v(3.45*Math.sin(az),1.82,3.45*Math.cos(az)));position.z=Math.min(2.30,position.z);
   target=a.root.position.clone().add(v(0,.98,.10));fov=48;points=[...actorA(true),...parcelPoints(A)];break;
  }
  case "stop":
   // Reverse reaction angle: courier face and supervisor's raised hand carry the stop.
   position=v(-6.2,1.95,-1.0);target=middle(a,b,1.06);fov=49;points=both(true);break;
  case "backwards":
   // Side view keeps the open cargo visible. The following clock beat pays the reaction.
   position=v(-.10,1.95,.35);target=middle(a,b,1.06);target.z+=.26;fov=49;points=[...both(true),...parcelPoints(A)];break;
  case "closing_time":
   if(u<=.65){position=a.root.position.clone().add(v(1.7,1.80,-3.15));target=a.root.position.clone().add(v(0,1.0,0));fov=44;points=[...actorA(true),...parcelPoints(A)];}
   // The last third is an intentional clock insert, not a lost actor.
   break;
  case "turn_box":
   position=v(.65,1.75,3.60);target=v(-.22,1.06,.08);fov=42;points=[...actorA(),...parcelPoints(A)];break;
  case "false_relief":
   position=v(-.40,1.65,3.45);target=a.head.getWorldPosition(v()).lerp(v(-.31,.98,.10),.28);fov=37;points=actorA();break;
  case "stamp_reveal": {
   // Keep the reaction readable, then cut inside the supervisor's silhouette to the physical ID.
   if(u<.60){position=v(-.25,1.70,lerp(3.15,2.95,smooth(u/.60)));target=a.head.getWorldPosition(v()).lerp(A.group.position.clone().add(v(0,.13,0)),.25);fov=38;points=[...actorA(),...parcelPoints(A)];}
   else{position=v(-.95,1.12,.50);target=A.numbers[1].getWorldPosition(v());fov=43;points=[];for(const x of [-.12,.12])for(const y of [-.075,.075])points.push(A.numbers[1].localToWorld(v(x,y,0)));}
   break;
  }
  case "second_stamp":
   if(u<.55){position=v(-1.40,1.32,2.45);target=v(-.08,1.13,.12);fov=45;points=[...actorA(),...parcelPoints(A)];}
   else{target=A.numbers[2].getWorldPosition(v());position=target.clone().add(v(-1.30,-.36,.22));fov=35;points=parcelPoints(A);}
   break;
  case "hands_full":
   position=v(.82,1.74,3.85);target=v(.03,1.05,.13);fov=43;points=[...actorA(),...parcels()];break;
  case "parcel_slide":
   position=v(1.15,1.50,3.85);target=v(.28,1.03,.16);fov=44;points=[...actorA(),...parcels()];break;
  case "double_catch":
   position=v(lerp(.55,.15,smooth(u)),1.78,4.85);target=middle(a,b,1.03);fov=46;points=[...both(true),...parcels()];break;
  case "caught_pause":
   position=v(.25,1.70,4.95);target=middle(a,b,1.06);fov=44;points=[...both(true),...parcels()];break;
  case "admit_return":
   if(u<.72){const az=lerp(.38,-.42,smooth(u/.72));position=a.root.position.clone().add(v(3.65*Math.sin(az),1.8,3.65*Math.cos(az)));target=middle(a,b,1.06);fov=48;points=[...both(true),...parcels()];}
   else{position=v(-.65,1.85,-7.72);target=middle(a,b,1.03);fov=49;points=[...both(true),...parcels()];}
   break;
  case "book_match":
   if(u<.54){position=v(-.90,1.90,-7.90);target=middle(a,b,1.08);fov=52;points=[...both(),...parcels()];}
   else{position=v(-1.30,1.80,-5.70);target=v(1.16,1.20,-6.63);fov=46;points=[...parcels(),w.ledger.localToWorld(v(-.36,.27,0)),w.ledger.localToWorld(v(.36,-.27,0))];}
   break;
  case "secure_labels":
   // Left desk angle clears the working head; active label and knot have open sight lines.
   position=v(-1.30,1.80,-5.70);target=v(1.16,1.10,-6.43);fov=46;points=parcels();for(const arm of a.arms)points.push(arm.hand.getWorldPosition(v()));break;
  case "check_then_load":
   if(u<.35){position=v(-1.30,1.80,-5.70);target=v(1.16,1.10,-6.43);fov=46;points=parcels();}
   else{position=v(-.10,2.00,.10);target=middle(a,b,1.05);target.z+=.20;fov=52;points=[...both(true),...parcels()];}
   break;
  case "keys":
   // Reverse angle prioritizes the courier's relieved face and the shared key ring.
   position=v(-3.40,1.85,-1.60);target=middle(a,b,1.10);fov=45;points=[...actorA(),...actorB(),w.keys.getWorldPosition(v())];break;
  case "payoff":
   position=v(-6.30,2.70,.60);target=middle(a,b,1.04);target.z+=.35;fov=51;points=both(true);break;
 }
 if(points.length)fov=fitFov(position,target,fov,points);
 return {position,target,fov};
}
