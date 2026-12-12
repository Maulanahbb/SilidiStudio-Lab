import * as T from 'three';
import {solve,roundedArm,bentLeg,type MotionActor} from '../acting.ts';
import {auditCollisionFrame} from '../collision.ts';
import {FPS,FRAMES} from '../stage3a/walk.ts';
export {FPS,FRAMES};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const ease=(t:number)=>{const q=Math.min(1,Math.max(0,t));return q*q*q*(10-15*q+6*q*q)};
// B2: isolated hip hinge; same C2 timing and neutral anchors as B1, but shallow knee flexion and larger forward trunk rotation.
export const timing={descentStart:.6,descentEnd:1.7,ascentStart:2.4,ascentEnd:3.65};
export const bendAmount=(t:number)=>ease((t-timing.descentStart)/(timing.descentEnd-timing.descentStart))*(1-ease((t-timing.ascentStart)/(timing.ascentEnd-timing.ascentStart)));
export function applyBend(scene:T.Scene,a:MotionActor,f:number){
 const t=Math.min(FRAMES-1,Math.max(0,f))/FPS,b=bendAmount(t),pitch=.70*b;
 // Same neutral stance and shoe geometry as R14. Move hips back/down as knees
 // flex; forward trunk counterbalances the large original stylized head.
 a.root.position.set(0,0,0);a.root.rotation.set(0,0,0);
 a.torso.position.set(0,.728-.075*b,-.21*b);a.torso.rotation.set(pitch,0,0);
 a.head.rotation.set(.28*b-pitch,0,0);
 a.root.updateMatrixWorld(true);
 const joints:any[]=[],feet:any[]=[];
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,socket=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.37,0))),shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.179,.37,0)));
  // Subtle reach as the torso descends, no independent gesture/preset.
  const wanted=a.root.worldToLocal(a.torso.localToWorld(v(s*(.245+.045*b),-.103+.045*b,.035+.12*b)));
  const arm=solve(shoulder,wanted,.255,.265,v(s*.8,-.24,-.25).applyQuaternion(a.torso.quaternion));
  a.arms[i].hand.rotation.set(-.10*b,0,s*.05);
  roundedArm(a.arms[i],socket,shoulder,arm.b,arm.end);
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),anchor=v(s*.112,.025,0);
  const leg=solve(hip,a.root.worldToLocal(anchor.clone()),.355,.355,v(s*.055,0,1));
  bentLeg(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.set(0,0,0);
  const w=(p:T.Vector3)=>a.root.localToWorld(p.clone()).toArray();
  joints.push({side:i,hip:w(hip),knee:w(leg.b),ankle:w(leg.end),shoulder:w(shoulder),elbow:w(arm.b),wrist:w(arm.end),legResidualM:leg.error,armResidualM:arm.error});
  feet.push({target:anchor.toArray(),planted:true,pitch:0,mode:'flat',contactOffset:[0,-.021,.025]});
 }
 scene.updateMatrixWorld(true);
 const row={f,collision:auditCollisionFrame(a,[],0),joints,hipWorld:a.torso.getWorldPosition(v()).toArray(),headWorld:a.head.getWorldPosition(v()).toArray(),footWorld:a.legs.map(l=>l.hand.getWorldPosition(v()).toArray()),feet,rootZ:0};
 return {row,expression:{shock:0,focus:.18+.25*b,smile:.09*(1-b),glance:0,blink:Math.max(0,1-Math.abs(t-3.85)/.075)},center:a.root.getWorldPosition(v())};
}
