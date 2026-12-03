// Deterministic, shared world state for every frame, irrespective of shot or render chunk.
import * as THREE from "three";
export type V=[number,number,number];
export type Member={id:string;group:string;a:V;b:V;w:number;d:number;color:string;start:number;end:number;side:V;leg?:[number,number]};
export const TOTAL=1773;
export const CUTS=[0,118,240,336,425,640,726,825,915,1004,1148,1248,1377,1498,1570,1660,1773];
export const SEGMENTS=[[0,335],[336,725],[726,1058],[1059,1376],[1377,1772]];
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
deck(11.50,1.47,1000,55,"deck2");
// Single curved arch beam in 16 sections per side, no duplicate rails or crossing diagonals.
for(let side=0;side<4;side++){
 const point=(j:number):V=>{const u=j/16,x=lerp(-3.92,3.92,u),y=1.36+4.02*Math.sin(Math.PI*u),z=4.65-1.22*Math.sin(Math.PI*u);return side===0?[x,y,z]:side===1?[-z,y,x]:side===2?[-x,y,-z]:[z,y,-x];};
 for(let j=0;j<16;j++)add("arch-"+side,point(j),point(j+1),.076,603+j*3+side*2,603+j*3+side*2+18,[0,.26,0],light,.10);
}
// Schematic continuation above the second deck. Preserve the V2 lower modules.
const upperY=[11.77,13.0,14.3,15.6,17.0,18.5,20.0,21.5,23.0,24.5,26.0,27.6,29.2];
const upperR=[1.44,1.27,1.15,.99,.89,.78,.66,.56,.47,.40,.34,.285,.235];
const upperStart=(i:number)=>1148+i*29;
const upperNode=(k:number,j:number):V=>[SIGNS[j][0]*upperR[k],upperY[k],SIGNS[j][1]*upperR[k]];
for(let k=0;k<upperY.length-1;k++){
 const t=upperStart(k),end=t+28,g="upper-bay-"+k;
 for(let j=0;j<4;j++){
  const n=(j+1)%4,A=upperNode(k,j),B=upperNode(k+1,j),C=upperNode(k+1,n),D=upperNode(k,n);
  const side:V=[0,.54,0];
  add(g,A,B,Math.max(.050,.091-k*.0035),t,end,side,steel,.083);
  add(g,B,C,Math.max(.036,.060-k*.002),t,end,side,light,.055);
  add(g,(k+j)%2===0?A:D,(k+j)%2===0?C:B,Math.max(.032,.045-k*.001),t,end,side,dark);
  if(k===0)add(g,A,D,.065,t,end,side,steel);
 }
}
// Upper gallery perimeter and guard rail: distinct elevations, intended joints only.
for(let j=0;j<4;j++){
 const n=(j+1)%4;
 const at=(i:number,y:number,r:number):V=>[SIGNS[i][0]*r,y,SIGNS[i][1]*r];
 add("gallery-rail",at(j,27.75,.445),at(j,28.01,.445),.037,1510+j*2,1538+j*2,[0,.28,0],steel);
 add("gallery-rail",at(j,28.01,.445),at(n,28.01,.445),.034,1518+j*2,1546+j*2,[0,.28,0],light);
 add("gallery-bracket",at(j,27.40,.29),at(j,27.64,.445),.042,1469+j*2,1497+j*2,[0,.24,0],dark);
}
// Historic design height (30 world units at illustrative 10 m/unit), without modern antenna.
for(let j=0;j<4;j++){
 const n=(j+1)%4;
 const lo:V=[SIGNS[j][0]*.235,29.2,SIGNS[j][1]*.235],hi:V=[SIGNS[j][0]*.15,29.65,SIGNS[j][1]*.15];
 const next:V=[SIGNS[n][0]*.15,29.65,SIGNS[n][1]*.15];
 add("summit-cap",lo,hi,.050,1498,1532,[0,.45,0],steel,.055);
 add("summit-cap",hi,next,.041,1506,1538,[0,.36,0],light);
 add("summit-spire",hi,[0,30.0,0],.042,1538,1568,[0,.30,0],dark);
}
export const MEMBERS=members;
export function legAngle(frame:number){return .025*(1-ease((frame-365)/125));}
export function pose(m:Member,frame:number){
 const u=clamp((frame-m.start)/Math.max(1,m.end-m.start));
 // C2 approach/align/settle: lateral alignment finishes before the vertical landing.
 // Staged rigid module fades in while stationary, then accelerates/decelerates without overshoot.
 const xz=1-ease(u/.67),y=1-ease((u-.24)/.76);
 let opacity=ease((frame-m.start+10)/10);
 const a=vv(m.a),b=vv(m.b);
 if(m.leg){
  const [sx,sz]=m.leg,axis=new THREE.Vector3(sz,0,-sx).normalize(),pivot=new THREE.Vector3(sx*5,.30,sz*5);
  const q=new THREE.Quaternion().setFromAxisAngle(axis,legAngle(frame));
  a.sub(pivot).applyQuaternion(q).add(pivot);b.sub(pivot).applyQuaternion(q).add(pivot);
 }
 const delta=new THREE.Vector3(m.side[0]*xz,m.side[1]*y,m.side[2]*xz);
 a.add(delta);b.add(delta);
 // Deliberate illustrative dismantling of temporary timber after permanent deck support.
 // Fade upper bays first; don't reset the permanent assembly or change member lengths.
 if(m.group.startsWith("support-")){
  const bay=Number(m.group.slice(m.group.lastIndexOf("-")+1));
  const retire=1150+(4-bay)*12;
  opacity*=1-ease((frame-retire)/42);
 }
 return {a,b,opacity,visible:opacity>.00001,settled:frame>=m.end};
}
export function activeHeight(f:number){
 const ends=levels.slice(1).map((h,i)=>({h,start:i<5?i*62:726+(i-5)*55,end:(i<5?i*62:726+(i-5)*55)+58}));
 let h=.30;for(const x of ends)h=lerp(h,x.h,ease((f-x.start)/Math.max(1,x.end-x.start)));
 h=lerp(h,11.77,ease((f-1090)/53));
 for(let k=0;k<upperY.length-1;k++)h=lerp(h,upperY[k+1],ease((f-upperStart(k))/28));
 h=lerp(h,29.65,ease((f-1498)/40));
 h=lerp(h,30,ease((f-1538)/30));
 return h;
}
export function panelPose(f:number,level:1|2,i:number){
 const start=(level===1?630:1090)+i*(level===1?12:7);
 const dur=level===1?43:32;
 const u=clamp((f-start)/dur);
 const r=level===1?3.51:1.38,y=level===1?5.925:11.725,[sx,sz]=SIGNS[i];
 const side=.27*(1-ease(u/.65)),lift=.92*(1-ease((u-.22)/.78));
 return {p:[sx*(r/2+side),y+lift,sz*(r/2+side)] as V,s:[r-.018,.085,r-.018] as V,opacity:ease((f-start+9)/9),settled:u===1};
}
export function galleryPose(f:number){
 return {p:[0,27.69+.48*(1-ease((f-1480)/35)),0] as V,s:[.93,.08,.93] as V,opacity:ease((f-1470)/10),settled:f>=1515};
}
function railAt(y:number):V{
 let i=1;while(i<levels.length-1&&y>levels[i])i++;
 const u=clamp((y-levels[i-1])/(levels[i]-levels[i-1]));
 const c=lerp(centers[i-1],centers[i],u),r=lerp(halves[i-1],halves[i],u);
 return [c+r+.19,y,c];
}
// Illustrative mounted steam hoist following the outer guide of the front leg.
// Geometry, labels and animation use the same coordinates.
export function hoistPose(f:number){
 const alpha=ease((f-726)/18)*(1-ease((f-1110)/35));
 const y=5.76+4.66*ease((f-745)/248)*(1-ease((f-1007)/105));
 const railA=railAt(5.70),railB=railAt(Math.min(11.48,Math.max(y+.18,activeHeight(f))));
 const attach=railAt(y),x=attach[0]+.52,z=attach[2];
 const base:V=[x,y+.12,z],mastTop:V=[x,y+1.42,z],tip:V=[x+1.62,y+1.32,z];
 const loadY=y-1.28+.70*ease((f-825)/90)-.30*ease((f-920)/85);
 const loadTop:V=[tip[0],loadY+.48,z],load:V=[tip[0],loadY,z];
 return {alpha,y,x,z,railA,railB,attach,base,mastTop,tip,loadTop,load};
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
 shot("jack-detail","contextual-macro",3,[[13.7,4.8,13],[13.3,4.3,12.6],[12.9,4.0,12.2]],[[6.1,1.40,5.0],[6.1,1.30,5.0],[6.12,1.22,5.0]],[48,46]),
 shot("join-hold","locked-reconstruction",4,[[0,8.4,23],[0,8.5,23],[0,8.5,23]],[[0,3.9,0],[0,4.1,0],[0,4.2,0]],[47,47]),
 shot("deck-edge","lateral-track",5,[[-10,7.6,16],[-6,7.6,16],[-2,7.6,16]],[[0,5.6,0],[0,5.8,0],[0,5.8,0]],[44,44]),
 shot("climb","vertical-crane",6,[[12,5.3,18],[12,7.6,18],[11.7,9.2,18]],[[0,5.7,0],[0,6.7,0],[0,8,0]],[48,46]),
 shot("steam-hoist","follow-action",7,[[12.7,9.3,11.8],[12.5,10.8,11.4],[12.1,12.0,10.9]],[[4.2,7.4,2.4],[3.9,8.1,2.3],[3.7,9.0,2.1]],[48,47]),
 shot("steel-bays","side-truck",8,[[-14,9.5,20],[-12.5,11.3,19],[-10.6,12.6,18]],[[0,8.5,0],[0,9.5,0],[0,10.6,0]],[48,46]),
 shot("second-deck","assembly-hold",9,[[0,16.8,21],[0,16.9,21],[0,16.9,21]],[[0,11.35,0],[0,11.45,0],[0,11.5,0]],[45,45]),
 shot("upper-frame","diagonal-dolly",10,[[11,14.5,22],[10,17,21],[8.7,20.4,20]],[[0,13,0],[0,15,0],[0,18,0]],[47,46]),
 shot("taper","profile-rise",11,[[24,16,8],[25,20,8],[27,23,8]],[[0,13,0],[0,15,0],[0,18.4,0]],[52,51]),
 shot("summit-construction","ascending-reveal",12,[[10,23,18],[8,27,16],[7,30.3,15]],[[0,21,0],[0,24.4,0],[0,27.8,0]],[47,45]),
 shot("cap-detail","precision-dolly",13,[[6,31.3,11],[5.2,31.0,10.4],[4.6,30.7,10]],[[0,28.6,0],[0,29.0,0],[0,29.35,0]],[44,42]),
 shot("tower-scale","long-pullback",14,[[15,22.5,35],[17,20.4,40],[19,19.0,45]],[[0,16.0,0],[0,15.3,0],[0,14.7,0]],[48,49]),
 shot("final-hero","wide-finale",15,[[24,19,43],[21,18,46],[18,17.5,47]],[[0,14.7,0],[0,14.6,0],[0,14.5,0]],[49,49])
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
