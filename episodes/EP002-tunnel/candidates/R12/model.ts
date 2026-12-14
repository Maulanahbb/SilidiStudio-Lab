import * as THREE from 'three';
export type Props={sceneFrames:number[]};
export type V=[number,number,number];
export const W=1080,H=1920,FPS=60,L=7.2,WIDTH=3.4,HEIGHT=2.65,SEA=7.4;
export const DEFAULT:Props={sceneFrames:[522,422,308,307,283,460,496,529]};
export const titles=['JALAN DI BAWAH LAUT','DIBUAT DI DARAT','PARIT DASAR LAUT','DITARIK KE LOKASI','TURUN DENGAN KONTROL','DUA ELEMEN BERTEMU','TEKANAN AIR MEMBANTU','PUZZLE DI DASAR LAUT'];
export const subtitles=['Metode immersed tube','Elemen beton dengan ujung tertutup','Fondasi disiapkan di dasar galian','Elemen tertutup dibawa melalui permukaan','Pemberat dan kabel pengendali','Segel karet mengelilingi sambungan','Ruang sambungan dikeringkan','Sambungan dilindungi dengan timbunan'];
export const total=(p:Props)=>p.sceneFrames.reduce((a,b)=>a+b,0);
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
export const smoother=(x:number)=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export function state(f:number,p:Props){
 let start=0,i=0;while(i<p.sceneFrames.length-1&&f>=start+p.sceneFrames[i])start+=p.sceneFrames[i++];
 const length=p.sceneFrames[i],local=f-start,split=Math.round(.52*length),shot=local<split?0:1;
 const shotStart=shot?split:0,shotLength=shot?length-split:split,age=local-shotStart,remaining=shotLength-1-age;
 const u=clamp(local/Math.max(1,length-1)),m=ease(u),k=ease(age/Math.max(1,shotLength-1));
 const y=i===3?6.48:i===4?mix(6.48,1.325,ease((u-.08)/.84)):1.325;
 const nx=i===3?mix(-.36,4.22,m):i===4?4.22:i===5?mix(4.22,3.76,m):i===6?mix(3.76,3.69,ease((u-.17)/.68)):3.6;
 return {i,u,m,k,shot,start,age,remaining,shotLength,y,nx,frame:f,fill:i===7?ease((u-.53)/.38):0};
}
export type State=ReturnType<typeof state>;
// Shared deterministic action curves, used by geometry, camera and guidance.
export const mouldOpen=(s:State)=>ease((s.u-.055)/.39);
export const wallX=(s:State)=>mix(5.05,3.37,ease((s.u-.52)/.40));
export const bucketClose=(s:State)=>ease((s.u-.19)/.12);
export const bucketY=(s:State)=>s.u<.22?mix(2.65,.93,ease(s.u/.22)):mix(.93,3.1,ease((s.u-.30)/.21))+2.5*ease((s.u-.53)/.25);
export const soilRemoved=(s:State)=>ease((s.u-.19)/.14);
export const bedFill=(s:State)=>ease((s.u-.68)/.24);
export const detailGap=(s:State)=>mix(.78,.18,ease((s.u-.52)/.42));
export const drain=(s:State)=>1-ease((s.u-.12)/.79);
export const wallRemoval=(s:State)=>ease((s.u-.04)/.42);
// R06: continuous action staging, not visibility toggles at the editorial beat.
export const dockParkX=(s:State)=>-7.4*ease((s.u-.30)/.25);
export const grabX=(s:State)=>-4.8*ease((s.u-.43)/.25);
export const pipeX=(s:State)=>mix(5.6,.85,ease((s.u-.48)/.20));
export const pipeY=(s:State)=>mix(3.8,1.1,ease((s.u-.54)/.14));
export const delivery=(s:State)=>ease((s.u-.68)/.04)*(1-ease((s.u-.95)/.05));
export function keyPath(u:number,points:[number,V][]):V{
 for(let j=1;j<points.length;j++){const [a,p]=points[j-1],[b,q]=points[j];if(u<=b)return lerp(p,q,ease((u-a)/(b-a)));}
 return points[points.length-1][1];
}
// Callout windows intentionally leave the camera free during the handoff.
export function calloutSpan(s:State){
 if(s.i===6)return {active:true,age:s.age,remaining:s.remaining};
 const ranges=s.i===1?[[.045,.33],[.67,.98]]:s.i===2?[[.04,.45],[.69,.98]]:[[.025,.34],[.69,.985]];
 const [lo,hi]=ranges[s.shot],n=DEFAULT.sceneFrames[s.i]-1,j=s.frame-s.start;
 const age=j-Math.ceil(lo*n),remaining=Math.floor(hi*n)-j;
 return {active:age>=0&&remaining>=0,age,remaining};
}
export const continuousScene=(i:number)=>i!==6;
export const dockColumns:V[]=[[-5.1,3,-4.5],[6.7,3,-4.5]];
export const dockBeamBoxes:{c:V;e:V}[]=[
 ...dockColumns.map(c=>({c,e:[.27,3,.27] as V})),
 ...[-5.1,6.7].map(x=>({c:[x,5.7,-2.1] as V,e:[.23,.23,2.65] as V})),
 {c:[.8,5.62,0],e:[6.2,.15,.26]}
];
export function dismantle(s:State,k:number,j:number){
 const r=ease((wallRemoval(s)-j*.10)/.80),travel=ease(r/.55),fold=ease((r-.55)/.45),angle=Math.PI*.5*fold;
 const p:V=[k*(.24+1.65*travel),.31+1.02*Math.cos(angle)+.055*Math.sin(angle),-.94+j*.94];
 return {p,angle:k*angle};
}
function legacyCamera(s:State){
 const u=s.u;
 if(s.i===1){
  const pos=keyPath(u,[[0,[11.5,8.8,13]],[.35,[10.8,7.2,12]],[.60,[10.8,6,9.7]],[1,[10.1,4.5,7.4]]]);
  const target=keyPath(u,[[0,[.4,1.8,1.3]],[.30,[.4,1.65,1.3]],[.60,[3.3,1.75,.4]],[1,[4,1.75,0]]]);
  return {pos,target,fov:39,u};
 }
 if(s.i===2){
  const pos=keyPath(u,[[0,[11.4,10.5,15.4]],[.42,[5.8,5.9,10.2]],[.66,[4.6,4.6,8.1]],[1,[3.9,3.8,6.6]]]);
  const target=lerp([grabX(s)*.2,mix(3.3,bucketY(s)-.3,ease(u/.15)),0],[.65,.5,.15],ease((u-.48)/.22));
  return {pos,target,fov:39,u};
 }

 const {i,k,shot,nx,y}=s;let a:V,b:V,t:V,fov=38;
 // Wide geography -> genuinely different mechanism angles, framing tuned for portrait.
 switch(i){
 case 0:if(!shot){a=[21,13.8,19];b=[18.6,11.8,17];t=[0,3.2,0];fov=40;}else{a=[11,6.8,8.7];b=[9.2,5.4,7.3];t=[2.4,1.1,.65];fov=38;}break;
 case 1:if(!shot){a=[11.5,8.8,13];b=[8.3,7,12.3];t=[0,1.8,1.3];fov=39;}else{a=[12,5.5,8.6];b=[10.1,4.5,7.4];t=[4.0,1.75,0];fov=38;}break;
 case 2:if(!shot){a=[11.4,10.5,15.4];b=[5.4,5.2,8.8];t=[0,mix(3.3,1.8,k),0];fov=39;}else{a=[5.4,5.0,7.1];b=[4.1,3.8,6.2];t=[0,.45,.25];fov=38;}break;
 case 3:if(!shot){a=[nx+15,14.8,21];b=[nx+13,13.1,19];t=[nx+2.3,6.3,0];fov=42;}else{a=[nx+10,10.8,11];b=[nx+8.8,9.8,9.8];t=[nx+4.4,6.95,.1];fov=40;}break;
 case 4:if(!shot){a=[nx+15,15,22];b=[nx+12.8,13.4,19.8];t=[nx-.7,(SEA+y)/2,0];fov=41;}else{a=[nx+9,y+5,14];b=[nx+8,y+4.2,12.8];t=[nx+1.05,y+1.4,0];fov=41;}break;
 case 5:if(!shot){a=[11,7.8,14];b=[9.2,6,12];t=[.15,1.45,0];fov=39;}else{a=[4.6,4.1,7.4];b=[3.2,3.4,6.6];t=[.12,1.35,1.15];fov=36;}break;
 case 6:if(!shot){a=[10.8,7,13];b=[9,5.8,11.4];t=[1.5,1.9,.35];fov=40;}else{a=[3.8,3.8,8.2];b=[1.9,3.4,7.4];t=[.35,1.55,.5];fov=38;}break;
 default:if(!shot){a=[7.4,5.5,11];b=[6.2,4.5,9.8];t=[.3,1.45,.5];fov=39;}else{a=[17.5,12,17.5];b=[23,15,21];t=[0,3.6,0];fov=41;}break;
 }
 return {pos:lerp(a,b,k),target:t,fov,u:s.u};
}
// Seven same-world scenes use continuous paths; the magnified joint cut remains deliberate.
// An actual orbital path, not a cut or a zoom in place.
// C2 acceleration ramps with constant-speed middle, in the original timing window.
// Integral of a cubic speed ramp. Peak derivative 1/(1-ramp) instead of 1.875.
export function orbitEase(x:number):number{
 const t=clamp(x),r=.30;
 if(t<r){const q=t/r;return r*(q*q*q-.5*q*q*q*q)/(1-r);}
 if(t>1-r)return 1-orbitEase(1-t);
 return (t-r*.5)/(1-r);
}
export function dockOrbit(s:State){
 const u=s.u,t=orbitEase((u-.29)/.38),target=lerp([.5,1.85,1.4],[wallX(s)+.12,1.45,0],t);
 const yaw=mix(68,2,orbitEase((u-.23)/.44))*Math.PI/180;
 const r=mix(15.6,10.8,orbitEase((u-.24)/.50)),elevation=mix(5.8,.35,orbitEase((u-.24)/.52));
 const pos:V=[target[0]+r*Math.cos(yaw),target[1]+elevation,target[2]+r*Math.sin(yaw)];
 return {pos,target,fov:mix(41,39,orbitEase((u-.24)/.52)),u};
}
export function cameraFor(s:State){
 if(s.i===1)return dockOrbit(s);
 if(s.i===2||s.i===6)return legacyCamera(s);
 const u=s.u,a=legacyCamera({...s,shot:0,k:ease(u/.52)}),b=legacyCamera({...s,shot:1,k:ease((u-.52)/.48)}),t=ease((u-.34)/.34);
 return {pos:lerp(a.pos,b.pos,t),target:lerp(a.target,b.target,t),fov:mix(a.fov,b.fov,t),u};
}
export function bulkheadFace(s:State){return {c:[wallX(s)+.12,1.45,0] as V,e:[.15,1.12,1.46] as V};}
export function project(v:V,s:State){
 const c=cameraFor(s);const cam=new THREE.PerspectiveCamera(c.fov,W/H,.35,130);
 cam.position.set(...c.pos);cam.lookAt(...c.target);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 const q=new THREE.Vector3(...v).project(cam);return {x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:q.z};
}
