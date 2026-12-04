// Deterministic, shared world state for every frame, irrespective of shot or render chunk.
import * as THREE from "three";
export type V=[number,number,number];
export type Member={id:string;group:string;a:V;b:V;w:number;d:number;color:string;start:number;end:number;side:V;leg?:[number,number]};
export const TOTAL=1773;
export const CUTS=[0,118,240,336,505,640,726,850,1004,1148,1266,1382,1498,1632,1773];
export const SCENE_BOUNDS=[0,336,726,1148,1498,1773];
export const LANDING_HOLD=8;
export const SEGMENTS=[[0,335],[336,725],[726,1147],[1148,1497],[1498,1772]];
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
// Authored action windows: no staging or landing across an editorial cut.
const bayStarts=[10,62,128,180,252,736,790,860,907,954];
const bayDur=[40,40,40,40,46,46,46,36,36,36];
for(let bay=0;bay<levels.length-1;bay++){
 const start=bayStarts[bay];
 for(let li=0;li<4;li++){
  const [sx,sz]=SIGNS[li],t=start+li*2,end=t+bayDur[bay],group="leg-"+li+"-bay-"+bay;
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
  const lo=.09+i*.99,hi=lo+.99,t=bayStarts[i]+3,side:V=[0,.35,0],g="support-"+sx+"-"+sz+"-"+i;
  const ring=(j:number,y:number):V=>[cx+SIGNS[j][0]*h,y,cz+SIGNS[j][1]*h];
  for(let j=0;j<4;j++){const k=(j+1)%4;add(g,ring(j,lo),ring(j,hi),.075,t,t+28,side,wood);add(g,ring(j,hi),ring(k,hi),.052,t,t+28,side,wood);add(g,ring(j,lo),ring(k,hi),.037,t,t+28,side,"#8e6d49");}
 }
}
// First platform: perimeter beams, then perpendicular joists on a different elevation.
function deck(y:number,r:number,tag:string){
 const q=(i:number,yy:number):V=>[SIGNS[i][0]*r,yy,SIGNS[i][1]*r];
 const first=tag==="deck1";
 for(let i=0;i<4;i++){const t=(first?515:1014)+i*(first?7:4);add(tag+"-perimeter",q(i,y),q((i+1)%4,y),.15,t,t+(first?32:26),[0,.84,0],steel,.19);}
 for(let i=0;i<5;i++){const z=-r+.30+i*(2*r-.60)/4,t=(first?577:1058)+i*(first?5:4);add(tag+"-joist",[-r+.07,y+.14,z],[r-.07,y+.14,z],.105,t,t+(first?34:28),[0,.65,0],dark,.13);}
}
deck(5.70,3.60,"deck1");
deck(11.50,1.47,"deck2");
// Single curved arch beam in 16 sections per side, no duplicate rails or crossing diagonals.
for(let side=0;side<4;side++){
 const point=(j:number):V=>{const u=j/16,x=lerp(-3.92,3.92,u),y=1.36+4.02*Math.sin(Math.PI*u),z=4.65-1.22*Math.sin(Math.PI*u);return side===0?[x,y,z]:side===1?[-z,y,x]:side===2?[-x,y,-z]:[z,y,-x];};
 for(let j=0;j<16;j++)add("arch-"+side,point(j),point(j+1),.076,650+j*2+side*2,650+j*2+side*2+24,[0,.26,0],light,.10);
}
// Schematic continuation above the second deck. Preserve the V2 lower modules.
const upperY=[11.77,13.0,14.3,15.6,17.0,18.5,20.0,21.5,23.0,24.5,26.0,27.6,29.2];
const upperR=[1.44,1.27,1.15,.99,.89,.78,.66,.56,.47,.40,.34,.285,.235];
const upperStart=(i:number)=>[1158,1276,1392][Math.floor(i/4)]+(i%4)*25;
const upperNode=(k:number,j:number):V=>[SIGNS[j][0]*upperR[k],upperY[k],SIGNS[j][1]*upperR[k]];
for(let k=0;k<upperY.length-1;k++){
 const t=upperStart(k),end=t+22,g="upper-bay-"+k;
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
 add("gallery-rail",at(j,27.75,.445),at(j,28.01,.445),.037,1580+j*2,1600+j*2,[0,.28,0],steel);
 add("gallery-rail",at(j,28.01,.445),at(n,28.01,.445),.034,1600+j,1620+j,[0,.28,0],light);
 add("gallery-bracket",at(j,27.40,.29),at(j,27.64,.445),.042,1508+j*2,1530+j*2,[0,.24,0],dark);
}
// Historic design height (30 world units at illustrative 10 m/unit), without modern antenna.
for(let j=0;j<4;j++){
 const n=(j+1)%4;
 const lo:V=[SIGNS[j][0]*.235,29.2,SIGNS[j][1]*.235],hi:V=[SIGNS[j][0]*.15,29.65,SIGNS[j][1]*.15];
 const next:V=[SIGNS[n][0]*.15,29.65,SIGNS[n][1]*.15];
 add("summit-cap",lo,hi,.050,1510,1544,[0,.45,0],steel,.055);
 add("summit-cap",hi,next,.041,1546,1572,[0,.36,0],light);
 add("summit-spire",hi,[0,30.0,0],.042,1574,1604,[0,.30,0],dark);
}
export const MEMBERS=members;
export function legAngle(frame:number){return .025*(1-ease((frame-374)/104));}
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
 let h=.30;
 for(let i=0;i<5;i++)h=lerp(h,levels[i+1],ease((f-bayStarts[i])/(bayDur[i]+6)));
 h=lerp(h,5.9675,ease((f-652)/53));
 for(let i=5;i<10;i++)h=lerp(h,levels[i+1],ease((f-bayStarts[i])/(bayDur[i]+6)));
 h=lerp(h,11.7675,ease((f-1112)/26));
 for(let i=0;i<upperY.length-1;i++)h=lerp(h,upperY[i+1],ease((f-upperStart(i))/22));
 h=lerp(h,29.65,ease((f-1510)/62));
 h=lerp(h,30,ease((f-1574)/30));
 return h;
}
export function panelSchedule(level:1|2,i:number){
 const start=level===1?652+i*7:1112+i*2,dur=level===1?32:20;
 return {start,dur,end:start+dur};
}
export function panelPose(f:number,level:1|2,i:number){
 const {start,dur}=panelSchedule(level,i),u=clamp((f-start)/dur);
 const r=level===1?3.51:1.38,y=level===1?5.925:11.725,[sx,sz]=SIGNS[i];
 const side=.27*(1-ease(u/.65)),lift=.92*(1-ease((u-.22)/.78));
 return {p:[sx*(r/2+side),y+lift,sz*(r/2+side)] as V,s:[r-.018,.085,r-.018] as V,opacity:ease((f-start+9)/9),settled:u===1};
}
export function galleryPose(f:number){
 return {p:[0,27.69+.48*(1-ease((f-1540)/30)),0] as V,s:[.93,.08,.93] as V,opacity:ease((f-1530)/10),settled:f>=1570};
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
 const alpha=ease((f-726)/18)*(1-ease((f-1120)/20));
 const y=5.76+1.85*ease((f-746)/90)+2.80*ease((f-864)/120)-4.65*ease((f-1016)/102);
 const railA=railAt(5.70),railB=railAt(Math.min(11.48,Math.max(y+.18,activeHeight(f))));
 const attach=railAt(y),x=attach[0]+.52,z=attach[2];
 const base:V=[x,y+.12,z],mastTop:V=[x,y+1.42,z],tip:V=[x+1.62,y+1.32,z];
 const loadY=y-1.28+.40*ease((f-755)/70)+.30*ease((f-870)/84)-.70*ease((f-1020)/96);
 const loadTop:V=[tip[0],loadY+.48,z],load:V=[tip[0],loadY,z];
 return {alpha,y,x,z,railA,railB,attach,base,mastTop,tip,loadTop,load};
}
export function jackPose(f:number,sx:number){
 const slide=10*(1-ease((f-346)/20))+10*ease((f-656)/48);
 const amount=1-legAngle(f)/.025;
 const lift=.10+.24*amount,x=sx*(6.52+slide);
 const pump=.08*Math.sin((f-374)*.20)*ease((f-374)/12)*(1-ease((f-466)/12));
 return {x,y:.27,z:5,lift,pump,visible:true};
}
export type ActionWindow={id:string;start:number;end:number;kind:string};
export function actionWindows():ActionWindow[]{
 const windows:ActionWindow[]=MEMBERS.map(m=>({id:m.id,start:Math.max(0,m.start-10),end:m.end,kind:"rigid-install"}));
 for(const level of [1,2] as const)for(let i=0;i<4;i++){
  const q=panelSchedule(level,i);windows.push({id:"panel-"+level+"-"+i,start:q.start-9,end:q.end,kind:"panel-install"});
 }
 windows.push({id:"gallery-deck",start:1530,end:1570,kind:"panel-install"});
 // Model-side auxiliary movement windows, also covered by the cut gate.
 for(const [id,start,end] of [
  ["jack-approach",346,366],["leg-alignment",374,478],["jack-withdrawal",656,704],
  ["hoist-appear",726,744],["hoist-climb-1",746,836],["hoist-load-1",755,825],
  ["hoist-climb-2",864,984],["hoist-load-2",870,954],["hoist-return",1016,1118],
  ["hoist-load-return",1020,1116],["hoist-remove",1120,1140],["gallery-supports",1498,1536]
 ] as [string,number,number][])windows.push({id,start,end,kind:"auxiliary"});
 for(let i=0;i<5;i++){const t=1150+(4-i)*12;windows.push({id:"scaffold-retire-"+i,start:t,end:t+42,kind:"dismantle"});}
 return windows;
}
type Shot={id:string;family:string;start:number;end:number;p:V[];q:V[];fov:[number,number]};
const shot=(id:string,family:string,i:number,p:V[],q:V[],fov:[number,number]):Shot=>({id,family,start:CUTS[i],end:CUTS[i+1],p,q,fov});
export const SHOTS=[
 shot("opening-foundations","high-angle-establish",0,[[12,23,29],[8,22,32],[4,21,34]],[[0,1.0,0],[0,1.5,0],[0,2,0]],[53,52]),
 shot("leg-modules","lateral-track",1,[[3,9,34],[0,9.5,33],[-4,10,32]],[[0,2.6,0],[0,3.1,0],[0,3.6,0]],[51,51]),
 shot("supported-legs","low-front-rise",2,[[0,2.7,34],[0,3.4,33],[0,4.1,32]],[[0,3.2,0],[0,3.6,0],[0,4.0,0]],[48,48]),
 shot("alignment-complete","macro-to-wide",3,[[13.7,4.8,13],[10.6,5.2,21],[0,7.8,32]],[[6.15,1.4,5],[3.7,2.4,3],[0,3.7,0]],[48,49]),
 shot("join-complete","locked-platform",4,[[0,12,27],[0,12.1,27],[0,12.1,27]],[[0,5.4,0],[0,5.7,0],[0,5.7,0]],[48,48]),
 shot("deck-and-arches","measured-side-reveal",5,[[8,10,30],[2,10,32],[-5,9,31]],[[0,3.6,0],[0,3.7,0],[0,3.8,0]],[50,50]),
 shot("first-rise","vertical-follow",6,[[12,10,28],[11,12,28],[10,14,28]],[[0,6.6,0],[0,7.2,0],[0,8,0]],[48,48]),
 shot("hoist-and-rise","diagonal-truck",7,[[14,12,24],[12,13,25],[10,14.5,26]],[[2.1,8.2,1.4],[1.2,9.4,.9],[0,10.2,0]],[48,49]),
 shot("second-platform","overhead-hold",8,[[0,17,24],[0,17.4,24],[0,17.4,24]],[[0,11.15,0],[0,11.45,0],[0,11.48,0]],[45,45]),
 shot("upper-group-one","diagonal-dolly",9,[[11,15.5,25],[10,18,25],[8.7,20.5,25]],[[0,13,0],[0,15,0],[0,17.2,0]],[48,47]),
 shot("upper-group-two","profile-rise",10,[[26,19,10],[27,22,9],[28,24.5,8]],[[0,18,0],[0,20.2,0],[0,22,0]],[50,49]),
 shot("upper-group-three","ascending-reveal",11,[[10,24,21],[8.5,27,20],[7.5,30.2,19]],[[0,23,0],[0,25,0],[0,27.1,0]],[46,45]),
 shot("summit-finished","precision-dolly",12,[[7.4,31.4,14],[6.1,31.1,13],[5.1,30.7,12]],[[0,28.5,0],[0,28.8,0],[0,29.15,0]],[46,44]),
 shot("complete-tower","final-pullback",13,[[19,22.5,38],[21,19.4,44],[18,17.5,47]],[[0,15,0],[0,14.9,0],[0,14.8,0]],[49,49])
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
