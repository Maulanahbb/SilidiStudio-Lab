import * as T from "three";
import {makeActingRig,solve,roundedArm,bentLeg,type MotionActor} from "../acting.ts";
import {auditCollisionFrame} from "../collision.ts";
type V=T.Vector3;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
const E=(t:number)=>{let q=clamp(t);return q*q*q*(q*(q*6-15)+10)};
const ramp=(t:number,a:number,b:number)=>E((t-a)/(b-a));
const pulse=(t:number,a=.12,b=.40,c=.58,d=.88)=>ramp(t,a,b)*(1-ramp(t,c,d));
export type BendReference={hinge:number[];squat:number[];source:string[]};
export type MotionSpec={id:string;title:string;family:"bend"|"gait"|"gesture"|"reaction"|"posture";pitch?:number;drop?:number;back?:number;stance?:number;reach?:number;lean?:number;steps?:number;stride?:number;lift?:number;direction?:number;energy?:number;head?:number;variant?:string;reference?: "hinge"|"squat"};
// These are executable authored action presets, not merely catalog labels. Every
// one is screened on the exact approved-candidate rig before Director use.
export const motions:MotionSpec[]=[
{id:"inspect_counter",title:"Inspect at counter height",family:"bend",pitch:.32,drop:.035,back:.075,reach:.08,reference:"hinge"},
{id:"hip_hinge",title:"Bend from hips",family:"bend",pitch:.70,drop:.12,back:.19,reach:.14,reference:"hinge"},
{id:"deep_hip_hinge",title:"Deep bend and recover",family:"bend",pitch:1.0,drop:.20,back:.23,reach:.21,reference:"hinge"},
{id:"inspect_low",title:"Inspect a low object",family:"bend",pitch:.86,drop:.22,back:.21,reach:.18,head:.14,reference:"hinge"},
{id:"squat_half",title:"Half squat",family:"bend",pitch:.20,drop:.18,back:.13,reach:.10,stance:.145,reference:"squat"},
{id:"squat_deep",title:"Deep squat and rise",family:"bend",pitch:.39,drop:.34,back:.15,reach:.19,stance:.165,reference:"squat"},
{id:"crouch_search",title:"Crouch and look around",family:"bend",pitch:.40,drop:.26,back:.15,reach:.10,stance:.165,head:.36,reference:"squat"},
{id:"duck_under",title:"Duck under an obstacle",family:"bend",pitch:.44,drop:.29,back:.14,reach:.06,reference:"squat"},
{id:"bow_acknowledge",title:"Polite bow",family:"bend",pitch:.47,drop:.05,back:.11,reach:0,reference:"hinge"},
{id:"bend_side_check",title:"Lean down toward one side",family:"bend",pitch:.52,drop:.13,back:.11,lean:.15,reach:.13,head:.22,reference:"hinge"},
{id:"walk_neutral",title:"Relaxed walk",family:"gait",steps:4,stride:.30,lift:.09,energy:1,direction:1},
{id:"walk_hurried",title:"Hurried steps",family:"gait",steps:4,stride:.36,lift:.10,energy:1.3,direction:1,pitch:.12},
{id:"walk_cautious",title:"Cautious steps",family:"gait",steps:3,stride:.23,lift:.07,energy:.65,direction:1,pitch:.08},
{id:"walk_tired",title:"Tired walk",family:"gait",steps:3,stride:.22,lift:.045,energy:.35,direction:1,pitch:.20,head:.10},
{id:"walk_confident",title:"Confident walk",family:"gait",steps:4,stride:.33,lift:.095,energy:1.15,direction:1,pitch:-.045},
{id:"step_back",title:"Step back",family:"gait",steps:2,stride:.23,lift:.07,energy:.55,direction:-1,pitch:-.07},
{id:"step_approach",title:"Step toward a target",family:"gait",steps:2,stride:.26,lift:.08,energy:.6,direction:1},
{id:"walk_stop",title:"Approach and stop",family:"gait",steps:3,stride:.29,lift:.08,energy:.9,direction:1},
{id:"listen_shift",title:"Listen and shift weight",family:"posture",lean:.15,head:.30,variant:"listen"},
{id:"look_left_right",title:"Scan left and right",family:"posture",head:.65,variant:"scan"},
{id:"curious_lean",title:"Curious lean forward",family:"posture",pitch:.20,drop:.05,head:.18,lean:.07},
{id:"tired_slouch",title:"Tired slouch",family:"posture",pitch:.29,drop:.08,head:.14,variant:"tired"},
{id:"proud_stance",title:"Proud stance",family:"posture",pitch:-.075,head:-.04,variant:"proud"},
{id:"gesture_wave",title:"Small wave",family:"gesture",variant:"wave",energy:.8},
{id:"gesture_explain",title:"Explain with open hands",family:"gesture",variant:"explain",energy:.8},
{id:"gesture_shrug",title:"Shrug in confusion",family:"gesture",variant:"shrug",energy:.8},
{id:"gesture_indicate",title:"Indicate a direction",family:"gesture",variant:"indicate",energy:.8},
{id:"reaction_surprise",title:"Surprised recoil",family:"reaction",variant:"surprise",energy:1},
{id:"reaction_doubt",title:"Doubt and hesitation",family:"reaction",variant:"doubt",energy:.55},
{id:"reaction_relief",title:"Relax in relief",family:"reaction",variant:"relief",energy:.6},
{id:"reaction_delight",title:"Excited reaction",family:"reaction",variant:"delight",energy:.8},
{id:"reaction_fear",title:"Fearful recoil",family:"reaction",variant:"fear",energy:1}
];
export const FRAMES=60;
export function getMotion(id:string){const m=motions.find(m=>m.id===id);if(!m)throw Error("Unknown Director motion "+id);return m}
function sampleRef(ref:BendReference,name:"hinge"|"squat",u:number){const a=ref[name],q=clamp(u)*(a.length-1),i=Math.floor(q);return a[i]*(1-(q-i))+a[Math.min(i+1,a.length-1)]*(q-i)}
function footTrack(spec:MotionSpec,u:number){
 const n=spec.steps??0,dir=spec.direction??1,stride=spec.stride??.3,stance=spec.stance??.13;
 const feet=[v(-stance,.025,0),v(stance,.025,0)],support=[true,true];let swing=0,shift=0;
 if(!n)return {feet,support,swing,shift};
 const progress=clamp((u-.08)/.82)*n;
 for(let k=0;k<n;k++){
  const side=k%2,p=clamp(progress-k);
  if(p<=0)break;
  // Last step closes the stance, all previous steps advance the swing foot.
  const dest=dir*stride*(k===n-1?k:k+1),start=feet[side].z;
  feet[side].z=start+(dest-start)*E(p);feet[side].y=.025+(spec.lift??.08)*Math.sin(Math.PI*p)**2;
  if(p<1){support[side]=p<=.00001||p>=.99999;swing=(side===0?-1:1)*Math.sin(Math.PI*p);shift=-(side===0?-1:1)*.068*Math.sin(Math.PI*p);break}
 }
 return {feet,support,swing,shift};
}
export function applyFullBody(scene:T.Scene,a:MotionActor,spec:MotionSpec,f:number,ref:BendReference){
 const u=clamp(f/(FRAMES-1)),env=pulse(u),type=spec.family;
 let b=type==="bend"?(spec.reference?sampleRef(ref,spec.reference,u):env):env;
 // Smooth onset / recovery around a captured envelope. Use captured timing,
 // but never force the human joint rotations onto the cartoon proportions.
 if(type==="bend")b*=ramp(u,0,.07)*(1-ramp(u,.93,1));
 const g=footTrack(spec,u),mid=g.feet[0].clone().add(g.feet[1]).multiplyScalar(.5);
 let pitch=(spec.pitch??0)*b,drop=(spec.drop??0)*b,back=(spec.back??0)*b,roll=(spec.lean??0)*b;
 let headYaw=(spec.head??0)*b,headPitch=0,shock=0,smile=0,focus=.45;
 if(type==="gait"){
  pitch=(spec.pitch??.035)*ramp(u,0,.15)*(1-ramp(u,.85,1));drop=.025+.025*Math.abs(g.swing);
  roll=.075*g.swing;headYaw=.08*g.swing;headPitch=spec.head??0;
 }
 if(type==="bend"){headPitch=Math.min(.70,pitch*.74+.12*b);headYaw=(spec.head??0)*b;focus=.85;}
 if(type==="posture"){
  if(spec.variant==="scan")headYaw=(spec.head??.5)*Math.sin(Math.PI*2*u)*ramp(u,0,.12)*(1-ramp(u,.88,1));
  headPitch=spec.variant==="tired"?.28*b:(spec.variant==="proud"?-.13*b:.04*b);
 }
 if(type==="gesture"){headYaw=.13*b;roll=-.055*b;smile=spec.variant==="shrug"?0:.3*b;}
 if(type==="reaction"){
  shock=(spec.variant==="surprise"||spec.variant==="fear")?pulse(u,.18,.32,.53,.90):0;
  smile=(spec.variant==="relief"||spec.variant==="delight")?env:0;
  pitch=-.09*shock+.10*(spec.variant==="doubt"?env:0);drop=.035*shock;roll=.09*shock;
  headPitch=-.15*shock+.13*(spec.variant==="doubt"?env:0);headYaw=spec.variant==="doubt"?.35*env:.08*shock;
 }
 // Pelvis translates backwards when the torso leans forwards. It lowers
 // with knee flexion; both soles stay registered in world space.
 a.root.position.set(mid.x,0,mid.z);a.root.rotation.set(0,0,0);
 const hipX=g.shift+(spec.lean??0)*b*.20;
 a.torso.position.set(hipX,.66-drop,-back);
 a.torso.rotation.set(pitch,0,roll);
 // World head gaze pitch is independent of chest pitch; neck counter-rotates
 // rather than folding rigidly with the waist or staring at the camera.
 a.head.rotation.set(headPitch-pitch,headYaw,-.60*roll);
 a.root.updateMatrixWorld(true);
 const joints:any[]=[],feet:any[]=[];
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,socket=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.37,0))),shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.179,.37,0)));
  let wristLocal=v(s*.27,-.03,.075);
  if(type==="bend"){wristLocal.set(s*(.27+.05*b),-.03-.10*b,.075+(spec.reach??0)*b)}
  if(type==="gait"){let swing=s*g.swing;wristLocal.set(s*.25,-.025+.035*Math.abs(swing),.07-.17*swing*(spec.energy??1))}
  if(type==="gesture"){
   const k=spec.variant;
   if(k==="wave"&&i===1)wristLocal.set(.28+.17*env,.02+.37*env,.075+.08*env+Math.sin(u*6*Math.PI)*.035*env);
   else if(k==="explain"||k==="shrug")wristLocal.set(s*(.27+.11*env),-.03+.22*env,.075+.15*env);
   else if(k==="indicate"&&i===1)wristLocal.set(.27+.20*env,-.03+.29*env,.075+.09*env);
  }
  if(type==="reaction"){wristLocal.set(s*(.27+.12*shock+.08*smile),-.03+.23*shock+.17*smile,.075+.11*shock)}
  const wanted=a.root.worldToLocal(a.torso.localToWorld(wristLocal));
  // In character space the elbows stay outside the torso. Pole follows the
  // torso, avoiding a fixed world-vector singularity during a deep hinge.
  const pole=v(s*.82,-.14,.65).applyQuaternion(a.torso.quaternion);
  const arm=solve(shoulder,wanted,.255,.265,pole);
  a.arms[i].hand.rotation.set(.10*env,0,s*.06);
  roundedArm(a.arms[i],socket,shoulder,arm.b,arm.end);
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),anchor=g.feet[i],target=a.root.worldToLocal(anchor.clone());
  const leg=solve(hip,target,.355,.355,v(s*.08,0,1));
  bentLeg(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.set(0,s*.06,0);
  const world=(p:V)=>a.root.localToWorld(p.clone()).toArray();
  joints.push({side:i,shoulder:world(shoulder),elbow:world(arm.b),wrist:world(arm.end),hip:world(hip),knee:world(leg.b),ankle:world(leg.end),legResidualM:leg.error,armResidualM:arm.error});
  feet.push({target:anchor.toArray(),planted:g.support[i]});
 }
 scene.updateMatrixWorld(true);
 const collision=auditCollisionFrame(a,[],0),head=a.head.getWorldPosition(v());
 const row={id:spec.id,f,collision,joints,feet,footWorld:a.legs.map(l=>l.hand.getWorldPosition(v()).toArray()),headWorld:head.toArray(),headGroundClearanceM:head.y-.309*1.047,hipWorld:a.torso.getWorldPosition(v()).toArray(),torsoPitch:pitch,worldHeadPitch:headPitch};
 return {row,expression:{shock,focus,smile,glance:headYaw,blink:Math.max(0,1-Math.abs(u-.82)/.045)},center:a.root.getWorldPosition(v()),lean:b};
}
