import * as T from 'three';
import {solve,roundedArm,bentLeg,type MotionActor} from '../acting.ts';
import {auditCollisionFrame} from '../collision.ts';
import {FPS,FRAMES} from '../stage3a/walk.ts';
export {FPS,FRAMES};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0);
const clamp=(u:number)=>Math.min(1,Math.max(0,u));
const ease=(u:number)=>{const q=clamp(u);return q*q*q*(10-15*q+6*q*q)};
const rise=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
export const TURN=.65;
export const STEPS=[[.9,1.65],[2.1,2.85]] as const;
export function targets(f:number){
 const t=Math.min(FRAMES-1,Math.max(0,f))/FPS;
 const yaw=.5*TURN*(rise(t,.7,1.75)+rise(t,1.95,3));
 const active=rise(t,.4,.9)*(1-rise(t,2.85,3.4));
 const load=.04*(rise(t,.4,.9)*(1-rise(t,1.55,1.95))-rise(t,1.65,2.1)*(1-rise(t,2.75,3.3)));
 const root=v(load,0,0).applyAxisAngle(up,yaw),height=.728-.025*active;
 const feet=STEPS.map(([a,b],i)=>{
  const u=clamp((t-a)/(b-a)),heading=TURN*ease(u),clearance=.052*64*(u*(1-u))**3;
  return {target:v((i===0?-1:1)*.112,.025+clearance,0).applyAxisAngle(up,heading),heading,clearance,planted:t<=a||t>=b};
 });
 return {yaw,root,height,feet,active,t};
}
// Two sequential lifted replant steps, not a body-only rotation on fixed shoes.
// While a foot is planted, its world anchor and heading remain constant.
export function applyTurn(scene:T.Scene,a:MotionActor,f:number){
 const q=targets(f);a.root.position.copy(q.root);a.root.rotation.set(0,q.yaw,0);
 a.torso.position.set(0,q.height,0);a.torso.rotation.set(0,0,0);a.head.rotation.set(0,0,0);
 a.root.updateMatrixWorld(true);
 const joints:any[]=[],feet:any[]=[];
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,ft=q.feet[i],socket=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.37,0))),shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.179,.37,0)));
  const wanted=a.root.worldToLocal(a.torso.localToWorld(v(s*.245,-.103,.035)));
  const arm=solve(shoulder,wanted,.255,.265,v(s*.8,-.24,-.25));
  a.arms[i].hand.rotation.set(0,0,s*.05);roundedArm(a.arms[i],socket,shoulder,arm.b,arm.end);
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),leg=solve(hip,a.root.worldToLocal(ft.target.clone()),.355,.355,v(s*.055,0,1));
  bentLeg(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.set(0,ft.heading-q.yaw,0);
  const w=(p:T.Vector3)=>a.root.localToWorld(p.clone()).toArray();
  joints.push({side:i,hip:w(hip),knee:w(leg.b),ankle:w(leg.end),shoulder:w(shoulder),elbow:w(arm.b),wrist:w(arm.end),legResidualM:leg.error,armResidualM:arm.error});
  feet.push({target:ft.target.toArray(),planted:ft.planted,pitch:0,mode:ft.planted?'flat':'swing',contactOffset:v(0,-.021,.025).applyAxisAngle(up,ft.heading).toArray()});
 }
 scene.updateMatrixWorld(true);
 const heading=(o:T.Object3D)=>{const p=o.getWorldQuaternion(new T.Quaternion());return 2*Math.atan2(p.y,p.w)};
 const center=a.root.getWorldPosition(v());
 const row={f,collision:auditCollisionFrame(a,[],0),joints,hipWorld:a.torso.getWorldPosition(v()).toArray(),headWorld:a.head.getWorldPosition(v()).toArray(),footWorld:a.legs.map(l=>l.hand.getWorldPosition(v()).toArray()),feet,rootZ:center.z,rootWorld:center.toArray(),rootYaw:heading(a.root),footYaw:a.legs.map(l=>heading(l.hand))};
 return {row,expression:{shock:0,focus:.18,smile:.09,glance:0,blink:0},center};
}
