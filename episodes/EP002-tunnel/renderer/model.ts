import * as THREE from 'three';
export type Props={sceneFrames:number[]};
export type V=[number,number,number];
export const W=1080,H=1920,FPS=60,L=7.2,WIDTH=3.4,HEIGHT=2.65,SEA=7.4;
export const DEFAULT:Props={sceneFrames:[420,420,360,360,420,420,480,420]};
export const titles=['JALAN DI BAWAH LAUT','DIBUAT DI DARAT','PARIT DASAR LAUT','DITARIK KE LOKASI','TURUN DENGAN KONTROL','DUA ELEMEN BERTEMU','TEKANAN AIR MEMBANTU','PUZZLE DI DASAR LAUT'];
export const subtitles=['Metode immersed tube','Elemen beton dengan ujung tertutup','Fondasi disiapkan di dasar galian','Elemen tertutup dibawa melalui permukaan','Pemberat dan kabel pengendali','Segel karet mengelilingi sambungan','Ruang sambungan dikeringkan','Sambungan dilindungi dengan timbunan'];
export const total=(p:Props)=>p.sceneFrames.reduce((a,b)=>a+b,0);
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export function state(f:number,p:Props){
 let start=0,i=0;while(i<p.sceneFrames.length-1&&f>=start+p.sceneFrames[i])start+=p.sceneFrames[i++];
 const u=clamp((f-start)/Math.max(1,p.sceneFrames[i]-1)),m=ease(u),shot=u<.52?0:1;
 const y=i===3?6.48:i===4?mix(6.48,1.325,ease((u-.08)/.84)):1.325;
 const nx=i===3?mix(8.8,4.1,m):i===4?4.08:i===5?mix(4.22,3.68,m):i===6?mix(3.68,3.61,ease((u-.17)/.68)):3.6;
 return {i,u,m,shot,start,y,nx,frame:f,fill:i===7?ease((u-.12)/.56):0};
}
export type State=ReturnType<typeof state>;
export function cameraFor(s:State){
 const {i,u,m,nx,y}=s;let a:V,b:V,t:V,fov=37;
 switch(i){
 case 0:a=[21,13,17];b=[18,10,15];t=[0,3.3,0];break;
 case 1:a=[12,8,13];b=[9,6,10];t=[0,1.4,0];break;
 case 2:a=[20,14,16];b=[16,10,13];t=[0,0,0];break;
 case 3:a=[nx+12,12,13];b=[nx+10,10,11];t=[nx,6.3,0];break;
 case 4:a=[nx+17,12,17];b=[nx+13.5,10.6,15.7];t=[nx-.75,3.6,0];fov=40;break;
 case 5:a=[9,6,12];b=[5.7,4.8,9.5];t=[.25,1.65,0];fov=38;break;
 case 6:a=[5.4,4.8,9.1];b=[3.9,3.9,7.7];t=[.32,1.63,0];fov=39;break;
 default:a=[20,11,17];b=[23,13,19];t=[0,2.4,0];break;
 }
 // Two deliberate perspectives per scene; camera paths remain continuous inside each shot.
 const pos=lerp(a,b,m);return {pos,target:t,fov,u};
}
export function project(v:V,s:State){
 const c=cameraFor(s);const cam=new THREE.PerspectiveCamera(c.fov,W/H,.08,130);
 cam.position.set(...c.pos);cam.lookAt(...c.target);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
 const q=new THREE.Vector3(...v).project(cam);return {x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:q.z};
}
