// Isolated cinematic pilot. Pure deterministic math; no mutable frame state.
export type Vec = [number, number, number];
export type Box3 = {name: string; min: Vec; max: Vec};
export type CameraPose = {position: Vec; target: Vec; fov: number; focus: number; roll: number; shot: string};
export type Shot = {id: string; controls: [Vec,Vec,Vec,Vec]; targets: [Vec,Vec]; fovs: [number,number]; caption: string};
export const FPS = 30;
export const CUES = [
  {id:"reach", text:"Every day, he secretly moved the clock forward.",frames:68},
  {id:"dial", text:"Then he left as soon as it struck five.",frames:64},
  {id:"observer",text:"But his supervisor had another clock.",frames:52},
  {id:"receipt",text:"The scanner recorded the real time.",frames:54},
  {id:"reaction",text:"Every receipt documented his trick.",frames:62},
] as const;
export const SHOTS: Shot[] = [
 {id:"reach", controls:[[.95,1.65,3.35],[.68,1.63,3.0],[.40,1.64,2.68],[.17,1.65,2.5]],targets:[[-.34,1.28,.15],[-.34,1.47,.15]],fovs:[45,42],caption:"Reach / object contact"},
 {id:"dial", controls:[[.47,1.97,1.70],[.3,1.94,1.63],[.14,1.85,1.55],[-.10,1.83,1.48]],targets:[[0,1.78,.21],[0,1.78,.21]],fovs:[28,23],caption:"Macro evidence"},
 {id:"observer", controls:[[-.3,2.48,4.55],[-.14,2.34,4.3],[.24,2.05,3.95],[.55,1.92,3.7]],targets:[[1.04,1.23,.20],[1.37,1.28,.30]],fovs:[49,45],caption:"Elevated reveal"},
 {id:"receipt", controls:[[2.78,2.12,2.3],[2.72,2.00,2.1],[2.61,1.87,1.82],[2.48,1.68,1.62]],targets:[[2.55,1.18,.26],[2.55,1.18,.26]],fovs:[35,28],caption:"Scanner and receipt"},
 {id:"reaction", controls:[[.60,1.72,3.50],[.30,1.68,3.25],[-.30,1.63,2.9],[-.65,1.65,2.55]],targets:[[.28,1.25,.25],[-.54,1.47,.15]],fovs:[49,43],caption:"Reaction / reverse arc"},
];
// Declared static collision proxy volumes; dynamic character occlusion requires visual review.
export const COLLIDERS: Box3[] = [
 {name:"floor",min:[-8,-1,-8],max:[8,0,8]},
 {name:"back wall",min:[-7,0,-7.2],max:[7,5.2,-6.8]},
 {name:"west wall",min:[-7.2,0,-7],max:[-6.8,5.2,7]},
 {name:"east wall",min:[6.8,0,-7],max:[7.2,5.2,7]},
 {name:"front wall",min:[-7,0,6.8],max:[7,5.2,7.2]},
 {name:"packing table",min:[1.8,.15,-.57],max:[3.3,1.02,.57]},
 {name:"clock support",min:[-.12,0,-.20],max:[.12,1.78,.03]},
];
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const mix=(a:Vec,b:Vec,t:number):Vec=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const distance=(a:Vec,b:Vec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export function bezier(p:[Vec,Vec,Vec,Vec],t:number):Vec{
 const a=mix(p[0],p[1],t),b=mix(p[1],p[2],t),c=mix(p[2],p[3],t);
 return mix(mix(a,b,t),mix(b,c,t),t);
}
export function collisionAt(p:Vec, radius=.14):string|null{
 for(const b of COLLIDERS) if(p.every((v,i)=>v>=b.min[i]-radius && v<=b.max[i]+radius))return b.name;
 return null;
}
export function segmentClear(a:Vec,b:Vec,radius=.14):boolean{
 const n=Math.max(1,Math.ceil(distance(a,b)/.04));
 for(let i=0;i<=n;i++)if(collisionAt(mix(a,b,i/n),radius))return false;
 return true;
}
export function poseAt(shot:number,t:number):CameraPose{
 const s=SHOTS[shot];if(!s)throw Error("Unknown shot");
 const u=ease(t),position=bezier(s.controls,u),target=mix(s.targets[0],s.targets[1],u);
 const hit=collisionAt(position);if(hit)throw Error(s.id+" camera intersects "+hit);
 return {position,target,fov:lerp(s.fovs[0],s.fovs[1],u),focus:distance(position,target),roll:0,shot:s.id};
}
export function worldTour(t:number):CameraPose{
 const a=clamp(t)*Math.PI*2,position:Vec=[5.6*Math.sin(a),3.05+.32*Math.sin(2*a),5.6*Math.cos(a)],target:Vec=[.4,1.2,0];
 const hit=collisionAt(position);if(hit)throw Error("Tour intersects "+hit);
 return {position,target,fov:52,focus:distance(position,target),roll:0,shot:"continuous-360"};
}
// Two-bone planar reach solver compatible with repository Stickman3D (+X forward).
export function armIK(dx:number,dy:number,l1=.36,l2=.34){
 const d0=Math.hypot(dx,dy), d=Math.max(Math.abs(l1-l2)+.00001,Math.min(l1+l2-.00001,d0));
 const elbow=-Math.acos(Math.max(-1,Math.min(1,(d*d-l1*l1-l2*l2)/(2*l1*l2))));
 const shoulder=Math.atan2(dx,-dy)-Math.atan2(l2*Math.sin(elbow),l1+l2*Math.cos(elbow));
 return {shoulder:shoulder*180/Math.PI,elbow:elbow*180/Math.PI,reachable:Math.abs(d-d0)<.0001};
}
export type Cue={id:string;text:string;frames:number;alignment?:"estimated"|"asr";captions?:{from:number;to:number;text:string}[]};
export type PilotProps={cues:Cue[];audioPath:string;mode:"story"|"tour";audioStatus:string};
export const DEFAULT_PROPS:PilotProps={cues:CUES.map(c=>({...c,alignment:"estimated"})),audioPath:"",mode:"story",audioStatus:"silent-preview"};
export function frameState(frame:number,cues:Cue[]){
 let start=0;
 for(let i=0;i<cues.length;i++){const n=cues[i].frames;if(frame<start+n||i===cues.length-1)return{index:i,start,local:Math.max(0,frame-start),progress:clamp((frame-start)/Math.max(1,n-1))};start+=n;}
 throw Error("Empty timeline");
}
export function validateTimeline(cues:Cue[]){
 if(cues.length!==SHOTS.length||cues.some((c,i)=>c.id!==SHOTS[i].id||!Number.isInteger(c.frames)||c.frames<2||!c.text.trim()))throw Error("Invalid cue order or duration");
 return cues.reduce((s,c)=>s+c.frames,0);
}
