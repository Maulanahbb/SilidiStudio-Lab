// Deterministic, shared world state for every frame, irrespective of shot or render chunk.
import * as THREE from "three";
export type V=[number,number,number];
export type Member={id:string;group:string;a:V;b:V;w:number;d:number;color:string;start:number;end:number;side:V;leg?:[number,number]};
export const TOTAL=1059;
export const CUTS=[0,118,240,336,425,640,726,885,1059];
export const SEGMENTS=[[0,335],[336,725],[726,1058]];
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const vv=(p:V)=>new THREE.Vector3(...p);
const tuple=(p:THREE.Vector3):V=>[p.x,p.y,p.z];
const SIGNS:[number,number][]=[[-1,-1],[1,-1],[1,1],[-1,1]];
const levels=[.30,1.36,2.43,3.50,4.60,5.68,6.82,7.98,9.15,10.32,11.48];
const centers=[5,4.67,4.31,3.86,3.40,2.94,2.56,2.18,1.80,1.41,1.04];
const halves=[1.18,1.09,.99,.90,.79,.70,.64,.59,.54,.51,.46];
const steel="#89664c",dark="#684d3b",light="#ad8a63",wood="#b89567";
const members:Member[]=[];
function add(group:string,a:V,b:V,w:number,start:number,end:number,side:V,color=steel,d=w,leg?:[number,number]){
 if(vv(a).distanceTo(vv(b))<.04)throw new Error("Zero-length member "+group);
 members.push({id:group+"-"+members.length,group,a,b,w,d,color,start,end,side,leg});
}
function node(sx:number,sz:number,k:number,j:number):V{const [x,z]=SIGNS[j];return [sx*centers[k]+x*halves[k],levels[k],sz*centers[k]+z*halves[k]];}
for(let bay=0;bay<levels.length-1;bay++){
 const start=bay<5?bay*62:726+(bay-5)*55;
 for(let li=0;li<4;li++){
  const [sx,sz]=SIGNS[li],t=start+li*2,end=t+(bay<5?52:47),group="leg-"+li+"-bay-"+bay;
  const side:V=[sx*.55,.93,sz*.55];
  for(let j=0;j<4;j++){
   const k=(j+1)%4,A=node(sx,sz,bay,j),B=node(sx,sz,bay+1,j),C=node(sx,sz,bay+1,k),D=node(sx,sz,bay,k);
   add(group,A,B,.095,t,end,side,steel,.115,[sx,sz]);
   add(group,B,C,.062,t,end,side,light,.062,[sx,sz]);
   // Single alternating diagonal on each face; no co-planar X crossing.
   add(group,(bay+j)%2===0?A:D,(bay+j)%2===0?C:B,.044,t,end,side,dark,.044,[sx,sz]);
   if(bay===0)add(group,A,D,.062,t,end,side,steel,.062,[sx,sz]);
  }
 }
}
// Independent scaffold towers stay clear of the swept volume of the iron legs.
// The support frame is an illustrative temporary structure; retained through the pilot.
for(const [sx,sz] of SIGNS){
 const cx=sx*1.35,cz=sz*1.35,h=.43;
 for(let i=0;i<5;i++){
  const lo=.09+i*.99,hi=lo+.99,t=24+i*35,side:V=[0,.35,0],g="support-"+sx+"-"+sz+"-"+i;
  const ring=(j:number,y:number):V=>[cx+SIGNS[j][0]*h,y,cz+SIGNS[j][1]*h];
  for(let j=0;j<4;j++){const k=(j+1)%4;add(g,ring(j,lo),ring(j,hi),.075,t,t+28,side,wood);add(g,ring(j,hi),ring(k,hi),.052,t,t+28,side,wood);add(g,ring(j,lo),ring(k,hi),.037,t,t+28,side,"#8e6d49");}
 }
}
// First platform: perimeter beams, then perpendicular joists on a different elevation.
function deck(y:number,r:number,start:number,span:number,tag:string){
 const q=(i:number,yy:number):V=>[SIGNS[i][0]*r,yy,SIGNS[i][1]*r];
 for(let i=0;i<4;i++)add(tag+"-perimeter",q(i,y),q((i+1)%4,y),.15,start+i*7,start+i*7+38,[0,.84,0],steel,.19);
 for(let i=0;i<5;i++){const z=-r+.30+i*(2*r-.60)/4;add(tag+"-joist",[-r+.07,y+.14,z],[r-.07,y+.14,z],.105,start+span*.62+i*4,start+span*.62+i*4+32,[0,.65,0],dark,.13);}
}
deck(5.70,3.60,505,105,"deck1");
deck(11.50,1.47,1010,45,"deck2");
// Single curved arch beam in 16 sections per side, no duplicate rails or crossing diagonals.
for(let side=0;side<4;side++){
 const point=(j:number):V=>{const u=j/16,x=lerp(-3.92,3.92,u),y=1.36+4.02*Math.sin(Math.PI*u),z=4.65-1.22*Math.sin(Math.PI*u);return side===0?[x,y,z]:side===1?[-z,y,x]:side===2?[-x,y,-z]:[z,y,-x];};
 for(let j=0;j<16;j++)add("arch-"+side,point(j),point(j+1),.076,603+j*3+side*2,603+j*3+side*2+18,[0,.26,0],light,.10);
}
export const MEMBERS=members;
export function legAngle(frame:number){return .025*(1-ease((frame-365)/125));}
export function pose(m:Member,frame:number){
 const u=clamp((frame-m.start)/Math.max(1,m.end-m.start));
 // C2 approach/align/settle: lateral alignment finishes before the vertical landing.
 // Staged rigid module fades in while stationary, then accelerates/decelerates without overshoot.
 const xz=1-ease(u/.67),y=1-ease((u-.24)/.76);
 const opacity=ease((frame-m.start+10)/10);
 const a=vv(m.a),b=vv(m.b);
 if(m.leg){
  const [sx,sz]=m.leg,axis=new THREE.Vector3(sz,0,-sx).normalize(),pivot=new THREE.Vector3(sx*5,.30,sz*5);
  const q=new THREE.Quaternion().setFromAxisAngle(axis,legAngle(frame));
  a.sub(pivot).applyQuaternion(q).add(pivot);b.sub(pivot).applyQuaternion(q).add(pivot);
 }
 const delta=new THREE.Vector3(m.side[0]*xz,m.side[1]*y,m.side[2]*xz);
 a.add(delta);b.add(delta);
 return {a,b,opacity,visible:opacity>.00001,settled:frame>=m.end};
}
export function activeHeight(f:number){
 const ends=levels.slice(1).map((h,i)=>({h,start:i<5?i*62:726+(i-5)*55,end:(i<5?i*62:726+(i-5)*55)+58}));
 let h=.30;for(const x of ends)h=lerp(h,x.h,ease((f-x.start)/Math.max(1,x.end-x.start)));
 return h;
}
export function panelPose(f:number,level:1|2,i:number){
 const start=(level===1?630:1048)+i*(level===1?12:1.2);
 const dur=level===1?43:7;
 const u=clamp((f-start)/dur);
 const r=level===1?3.51:1.38,y=level===1?5.925:11.725,[sx,sz]=SIGNS[i];
 const side=.27*(1-ease(u/.65)),lift=.92*(1-ease((u-.22)/.78));
 return {p:[sx*(r/2+side),y+lift,sz*(r/2+side)] as V,s:[r-.018,.085,r-.018] as V,opacity:ease((f-start+9)/9),settled:u===1};
}
export function jackPose(f:number,sx:number){
 const amount=ease((f-336)/70),slide=(1-ease((f-297)/35))*.8+ease((f-644)/45)*1.5;
 const lift=.10+.24*(1-legAngle(f)/.025)*amount,x=sx*(6.52+slide);
 return {x,y:.27,z:5,lift,visible:f>=297&&f<690};
}
type Shot={id:string;family:string;start:number;end:number;p:V[];q:V[];fov:[number,number]};
const shot=(id:string,family:string,i:number,p:V[],q:V[],fov:[number,number]):Shot=>({id,family,start:CUTS[i],end:CUTS[i+1],p,q,fov});
export const SHOTS=[
 shot("site-plan","top-down",0,[[10,18,19],[5,18,15],[1,17,14]],[[0,1.0,0],[0,1.5,0],[0,2,0]],[53,50]),
 shot("follow-bay","truck",1,[[13,3.8,13],[11.7,4.9,11.8],[10.8,6.1,11.3]],[[4.2,2.4,4.2],[3.8,3.3,3.8],[3.4,4.1,3.4]],[46,45]),
 shot("four-legs","tilt",2,[[0,1.0,22],[0,1.3,21.5],[0,1.4,21]],[[0,2.1,0],[0,3.2,0],[0,4.0,0]],[48,47]),
 shot("jack-detail","macro-dolly",3,[[9.7,1.7,8.4],[9.0,1.5,8.0],[8.5,1.3,7.65]],[[6.52,.78,5],[6.52,.85,5],[6.52,.9,5]],[39,36]),
 shot("join-hold","locked-reconstruction",4,[[0,8.4,23],[0,8.5,23],[0,8.5,23]],[[0,3.9,0],[0,4.1,0],[0,4.2,0]],[47,47]),
 shot("deck-edge","lateral-track",5,[[-10,7.6,16],[-6,7.6,16],[-2,7.6,16]],[[0,5.6,0],[0,5.8,0],[0,5.8,0]],[44,44]),
 shot("climb","vertical-crane",6,[[12,5.3,18],[12,8,18],[11.7,11.2,18]],[[0,5.6,0],[0,7.8,0],[0,9.6,0]],[48,46]),
 shot("second-reveal","pullback",7,[[13,10.8,22],[16,14.6,28],[19,17.5,34]],[[0,6.5,0],[0,6.5,0],[0,6.5,0]],[45,45])
];
const curves=SHOTS.map(s=>({p:new THREE.CatmullRomCurve3(s.p.map(vv),false,"centripetal"),q:new THREE.CatmullRomCurve3(s.q.map(vv),false,"centripetal")}));
export function cameraState(f:number){
 const i=SHOTS.findIndex(s=>f<s.end),n=i<0?SHOTS.length-1:i,s=SHOTS[n],u=ease((f-s.start)/Math.max(1,s.end-s.start-1));
 return {shot:s,index:n,p:tuple(curves[n].p.getPoint(u)),q:tuple(curves[n].q.getPoint(u)),fov:lerp(s.fov[0],s.fov[1],u),u};
}
export function project(f:number,p:V,w=1080,h=1920){
 const s=cameraState(f),c=new THREE.PerspectiveCamera(s.fov,w/h,.08,180);
 c.position.set(...s.p);c.lookAt(...s.q);c.updateMatrixWorld(true);c.updateProjectionMatrix();
 const q=vv(p).project(c);
 return {x:(q.x+1)*w/2,y:(1-q.y)*h/2,visible:q.z>-1&&q.z<1&&Math.abs(q.x)<.96&&Math.abs(q.y)<.95};
}
export function movingAnchor(f:number):V{
 const m=MEMBERS.find(m=>m.group.startsWith("leg-2-")&&f>=m.start&&f<m.end);
 if(m){const a=pose(m,f);return tuple(a.a.clone().add(a.b).multiplyScalar(.5));}
 return [3.6,Math.max(1.2,Math.min(5.4,activeHeight(f)-.35)),3.6];
}
