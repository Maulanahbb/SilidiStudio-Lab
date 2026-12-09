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
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export function state(f:number,p:Props){
 let start=0,i=0;while(i<p.sceneFrames.length-1&&f>=start+p.sceneFrames[i])start+=p.sceneFrames[i++];
 const length=p.sceneFrames[i],local=f-start,split=Math.round(.52*length),shot=local<split?0:1;
 const shotStart=shot?split:0,shotLength=shot?length-split:split,age=local-shotStart,remaining=shotLength-1-age;
 const u=clamp(local/Math.max(1,length-1)),m=ease(u),k=ease(age/Math.max(1,shotLength-1));
 const y=i===3?6.48:i===4?mix(6.48,1.325,ease((u-.08)/.84)):1.325;
 const nx=i===3?mix(8.8,4.1,m):i===4?4.08:i===5?mix(4.22,3.76,m):i===6?mix(3.76,3.69,ease((u-.17)/.68)):3.6;
 return {i,u,m,k,shot,start,age,remaining,shotLength,y,nx,frame:f,fill:i===7?ease((u-.12)/.56):0};
}
export type State=ReturnType<typeof state>;
export function cameraFor(s:State){
 const {i,k,shot,nx,y}=s;let a:V,b:V,t:V,fov=38;
 // Wide geography -> genuinely different mechanism angles, framing tuned for portrait.
 switch(i){
 case 0:if(!shot){a=[25,18,23];b=[22,15,21];t=[0,2.9,0];fov=40;}else{a=[11,6.8,8.7];b=[9.2,5.4,7.3];t=[2.4,1.1,.65];fov=38;}break;
 case 1:if(!shot){a=[15,10,15];b=[13,8,13];t=[0,1.6,0];fov=39;}else{a=[10,4.8,5.8];b=[8.8,3.7,5.2];t=[3.2,1.45,.1];fov=36;}break;
 case 2:if(!shot){a=[17,14,19];b=[15.5,12,17.5];t=[0,3.1,0];fov=42;}else{a=[7,6,8.2];b=[5.9,4.8,7.1];t=[0,.15,.35];fov=40;}break;
 case 3:if(!shot){a=[nx+15,14.8,21];b=[nx+13,13.1,19];t=[nx+2.3,6.3,0];fov=42;}else{a=[nx+10,10.8,11];b=[nx+8.8,9.8,9.8];t=[nx+4.4,6.95,.1];fov=40;}break;
 case 4:if(!shot){a=[nx+15,15,22];b=[nx+12.8,13.4,19.8];t=[nx-.7,(SEA+y)/2,0];fov=41;}else{a=[nx+9,y+5,14];b=[nx+8,y+4.2,12.8];t=[nx+1.05,y+1.4,0];fov=41;}break;
 case 5:if(!shot){a=[11,7.8,14];b=[9.2,6,12];t=[.15,1.45,0];fov=39;}else{a=[4.6,4.1,7.4];b=[3.2,3.4,6.6];t=[.12,1.35,1.15];fov=36;}break;
 case 6:if(!shot){a=[12,7.5,13];b=[10,6.1,11.3];t=[2.1,1.7,.35];fov=40;}else{a=[2.8,3.5,6.2];b=[1.8,2.9,5.6];t=[.1,1.35,1.28];fov=36;}break;
 default:if(!shot){a=[12,7.8,13];b=[10.5,6.3,11.5];t=[0,1.5,0];fov=39;}else{a=[22,15,21];b=[26,19,25];t=[0,2.7,0];fov=41;}break;
 }
 return {pos:lerp(a,b,k),target:t,fov,u:s.u};
}
export function project(v:V,s:State){
 const c=cameraFor(s);const cam=new THREE.PerspectiveCamera(c.fov,W/H,.08,130);
 cam.position.set(...c.pos);cam.lookAt(...c.target);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 const q=new THREE.Vector3(...v).project(cam);return {x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:q.z};
}
