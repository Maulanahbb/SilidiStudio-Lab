import * as T from 'three';
import {solve, roundedArm, bentLeg, type MotionActor} from '../acting.ts';
import {auditCollisionFrame} from '../collision.ts';
import {lateralRoot} from './balance.ts';
import {swingClearance} from './swing.ts';
export const FPS=30, FRAMES=144;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const sat=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(x:number)=>{const q=sat(x);return q*q*q*(10-15*q+6*q*q)};
const rise=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const smoothInt=(u:number)=>u**4*(2.5-3*u+u*u);
// Five sequential steps with deliberate double-support intervals, no root position
// derived from the swing foot. The last foot closes to the other foot.
export const events=[{a:.75,b:1.16,side:0,z:.21},{a:1.29,b:1.71,side:1,z:.50},{a:1.84,b:2.26,side:0,z:.79},{a:2.39,b:2.81,side:1,z:1.08},{a:2.94,b:3.35,side:0,z:1.08}];
const TRAVEL=1.08, OFFSET=-TRAVEL/2, GROUND=.004, FOOT_Y=.025, LEG=.355, STANCE=.112;
// Integrated quintic speed: C2 starts/stops, constant mid-journey speed.
const START=.60, ACCEL=.65, CRUISE=1.56, DECEL=.75;
const VMAX=TRAVEL/(ACCEL/2+CRUISE+DECEL/2);
function trajectory(t:number){const s=t-START;if(s<=0)return 0;if(s<ACCEL)return VMAX*ACCEL*smoothInt(s/ACCEL);if(s<ACCEL+CRUISE)return VMAX*(ACCEL/2+s-ACCEL);if(s<ACCEL+CRUISE+DECEL){const u=(s-ACCEL-CRUISE)/DECEL;return VMAX*(ACCEL/2+CRUISE+DECEL*(u-smoothInt(u)))}return TRAVEL;}
// Exact support of the existing ellipsoid shoe. Pitch is about the local ankle;
// support position is derived from the same shoe dimensions as makeActingRig.
// Integrate dz/dtheta=-r_y to make the stance roll material-contact velocity zero
// in the sagittal plane. This is a kinematic roll, not a full dynamics simulation.
const TOE=.25, HEEL=-.22, ROLL=.12, SETTLE=.13;
function support(p:number){
 const c=Math.cos(p),s=Math.sin(p),r=Math.hypot(.016*c,.058*s);
 const y=-.005*c-.025*s-r;
 const z=-.005*s+.025*c+(.058**2-.016**2)*s*c/r;
 return {y,z};
}
function rollZ(p:number){
 const n=12,h=p/n;let sum=0;for(let j=0;j<=n;j++)sum+=(j===0||j===n?1:j%2?4:2)*(-support(j*h).y);return sum*h/3;
}
function foot(t:number,i:number){
 const own=events.filter(e=>e.side===i);let z=0,pitch=0,swing=0,mode='flat',clearance=0;
 for(const e of own){
  if(t<e.a-ROLL)break;
  if(t<e.a){pitch=TOE*rise(t,e.a-ROLL,e.a);mode='toe';break;}
  if(t<e.b){const u=sat((t-e.a)/(e.b-e.a)),q=ease(u);pitch=TOE+(HEEL-TOE)*q;
   // Ankle trajectory joins the stance-roll endpoints, not a moving foot midpoint.
   z+=(e.z-z)*q+(1-q)*rollZ(TOE)+q*rollZ(HEEL)-rollZ(pitch);
   clearance=swingClearance(u);mode='swing';swing=u;break;}
  z=e.z;
  if(t<e.b+SETTLE){pitch=HEEL*(1-rise(t,e.b,e.b+SETTLE));mode='heel';break;}
 }
 const contact=support(pitch),y=GROUND-contact.y+clearance;
 return {target:v(i===0?-STANCE:STANCE,y,z+OFFSET+rollZ(pitch)),pitch,planted:mode!=='swing',swing,mode,contact};
}
// R14: reduce sustained knee flexion during stance. The optional drop is
// used only by the same-rig preflight regression control; the native default is .020 m.
export function applyWalk(scene:T.Scene,a:MotionActor,f:number,walkingDrop=.020){
 const t=Math.min(FRAMES-1,Math.max(0,f))/FPS,feet=[foot(t,0),foot(t,1)],z=trajectory(t)+OFFSET;
 // Motion-aware lateral weight transfer: load the supporting foot before lift,
 // then return continuously toward neutral through double support.
 const active=rise(t,.37,1.03)*(1-rise(t,3.01,3.79));
 const phase=2*Math.PI*(t-.955)/1.10;
 // R5: load the actual support side before swing. Quintic keyframes through
 // measured stance midpoints, continuous through neutral double-support.
 const load=.065,keys=[{t:.12,x:0},...events.map(e=>({t:(e.a+e.b)/2,x:e.side===0?load:-load})),{t:3.88,x:0}];
 let lateral=0;
 for(let k=1;k<keys.length;k++){const a=keys[k-1],b=keys[k];if(t>=a.t&&t<=b.t){lateral=a.x+(b.x-a.x)*rise(t,a.t,b.t);break;}}
 const cycle=lateral/load;
 // The pelvis is a continuous authored trajectory, not the nonsmooth minimum
 // of two independently moving IK reach envelopes. Both anchors are tested.
 // R7: retain the R6 pelvis socket trajectory exactly, but rotate the
 // shoulder girdle in opposition rather than turning the whole body as one block.
 const hipYaw=.075*Math.sin(phase)*active,yaw=-hipYaw,roll=-.040*cycle,lean=.036*active;
 const hipRotation=new T.Quaternion().setFromEuler(new T.Euler(lean,hipYaw,roll));
 // R8: only lateral translation changes; retain R7 roll/yaw and foot timing.
 a.root.position.set(lateralRoot(t),0,z);a.root.rotation.set(0,0,0);
 const gaitBob=.007*active*(.5-.5*Math.cos(2*phase));
 a.torso.rotation.set(lean,yaw,roll);a.torso.position.set(0,.728-walkingDrop*active-gaitBob,0);a.head.rotation.set(-lean*.7,-yaw*.60,-roll*.65);
 a.root.updateMatrixWorld(true);
 const joints:any[]=[];
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,socket=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.37,0))),shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.179,.37,0)));
  // Opposition to leg travel, small stagger instead of mirrored pulse gestures.
  // Drive reciprocal swing by actual sagittal foot separation instead of the
  // lateral-loading oscillator (which was nearly 90 degrees out of phase).
  // Ankle paths are C2 at step transitions; bound the response smoothly.
  const separation=feet[0].target.z-feet[1].target.z;
  const lag=s*.15*Math.tanh(separation/.27)*active;
  const wrist=a.root.worldToLocal(a.torso.localToWorld(v(s*.245,-.103+.018*active,.035+lag)));
  const arm=solve(shoulder,wrist,.255,.265,v(s*.8,-.24,-.25).applyQuaternion(a.torso.quaternion));
  a.arms[i].hand.rotation.set(-.18*active+s*.07*Math.sin(phase)*active,0,s*.05);
  roundedArm(a.arms[i],socket,shoulder,arm.b,arm.end);
  const hip=v(s*.088,0,0).applyQuaternion(hipRotation).add(a.torso.position),target=a.root.worldToLocal(feet[i].target.clone());
  const leg=solve(hip,target,LEG,LEG,v(s*.055,0,1));bentLeg(a.legs[i],hip,leg.b,leg.end);
  a.legs[i].hand.rotation.set(feet[i].pitch,0,0);
  const w=(x:T.Vector3)=>a.root.localToWorld(x.clone()).toArray();
  joints.push({side:i,hip:w(hip),knee:w(leg.b),ankle:w(leg.end),shoulder:w(shoulder),elbow:w(arm.b),wrist:w(arm.end),legResidualM:leg.error,armResidualM:arm.error});
 }
 scene.updateMatrixWorld(true);
 const row={f,collision:auditCollisionFrame(a,[],0),joints,hipWorld:a.torso.getWorldPosition(v()).toArray(),headWorld:a.head.getWorldPosition(v()).toArray(),footWorld:a.legs.map(l=>l.hand.getWorldPosition(v()).toArray()),feet:feet.map(x=>({target:x.target.toArray(),planted:x.planted,pitch:x.pitch,mode:x.mode,contactOffset:[0,x.contact.y,x.contact.z]})),rootZ:z};
 return {row,expression:{shock:0,focus:.18,smile:.09,glance:0,blink:Math.max(0,1-Math.abs(t-3.85)/.075)},center:a.root.getWorldPosition(v())};
}
