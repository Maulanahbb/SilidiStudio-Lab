import * as T from 'three';
import {solve,roundedArm,bentLeg,type MotionActor} from '../acting.ts';
import {auditCollisionFrame} from '../collision.ts';
import {FPS,FRAMES} from '../stage3a/walk.ts';
export {FPS,FRAMES};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const ease=(t:number)=>{const q=Math.min(1,Math.max(0,t));return q*q*q*(10-15*q+6*q*q)};
// Symmetric jump with 0.4 s ballistic root flight, compression and recovery.
// Grounded takeoff/landing hip velocity is matched analytically at the join.
// The root is an authored proxy, not a validated physical center of mass.
export const TAKEOFF=48,LANDING=60;
export function jumpTargets(f:number){
 const flight=f>48&&f<60,dt=(f-48)/FPS,duration=12/FPS,g=9.81,load=.72;
 const y=flight?g*dt*(duration-dt)/2:0,tuck=flight?.040*Math.sin(Math.PI*dt/duration)**2:0;
 const k=(g*duration/2)*(6/FPS)/(.26*load);
 const release=(x:number)=>(3-k)*x*x+(k-2)*x*x*x;
 let b=0;
 if(f<42)b=load*ease((f-18)/24);
 else if(f<=48)b=load*(1-release((f-42)/6));
 else if(f>=60&&f<=66)b=load*(1-release((66-f)/6));
 else if(f>66)b=load*(1-ease((f-66)/33));
 return {y,b,tuck,flight};
}
export function applyJump(scene:T.Scene,a:MotionActor,f:number){
 const {y,b,tuck,flight}=jumpTargets(f),pitch=.34*b;
 // Same neutral stance and shoe geometry as R14. Move hips back/down as knees
 // flex; forward trunk counterbalances the large original stylized head.
 a.root.position.set(0,y,0);a.root.rotation.set(0,0,0);
 a.torso.position.set(0,.728-.26*b,-.14*b);a.torso.rotation.set(pitch,0,0);
 a.head.rotation.set(.10*b-pitch,0,0);
 a.root.updateMatrixWorld(true);
 const joints:any[]=[],feet:any[]=[];
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,socket=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.37,0))),shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.179,.37,0)));
  // Subtle reach as the torso descends, no independent gesture/preset.
  const wanted=a.root.worldToLocal(a.torso.localToWorld(v(s*(.245+.045*b),-.103+.045*b,.035+.12*b+tuck*2)));
  const arm=solve(shoulder,wanted,.255,.265,v(s*.8,-.24,-.25).applyQuaternion(a.torso.quaternion));
  a.arms[i].hand.rotation.set(-.10*b,0,s*.05);
  roundedArm(a.arms[i],socket,shoulder,arm.b,arm.end);
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),anchor=v(s*.112,.025+y+tuck,0);
  const leg=solve(hip,a.root.worldToLocal(anchor.clone()),.355,.355,v(s*.055,0,1));
  bentLeg(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.set(0,0,0);
  const w=(p:T.Vector3)=>a.root.localToWorld(p.clone()).toArray();
  joints.push({side:i,hip:w(hip),knee:w(leg.b),ankle:w(leg.end),shoulder:w(shoulder),elbow:w(arm.b),wrist:w(arm.end),legResidualM:leg.error,armResidualM:arm.error});
  feet.push({target:anchor.toArray(),planted:!flight,pitch:0,mode:flight?'air':'flat',contactOffset:[0,-.021,.025]});
 }
 scene.updateMatrixWorld(true);
 const row={f,collision:auditCollisionFrame(a,[],0),joints,hipWorld:a.torso.getWorldPosition(v()).toArray(),headWorld:a.head.getWorldPosition(v()).toArray(),footWorld:a.legs.map(l=>l.hand.getWorldPosition(v()).toArray()),feet,rootZ:0,rootWorld:a.root.getWorldPosition(v()).toArray(),flight};
 return {row,expression:{shock:0,focus:.18+.25*b,smile:.09*(1-b),glance:0,blink:0},center:a.root.getWorldPosition(v())};
}
