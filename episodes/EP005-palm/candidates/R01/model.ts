import * as THREE from 'three';
export type V=[number,number,number];
export type Props={shotFrames:number[];events:Record<string,number>};
export const PAD=3;
export const DEFAULT:Props={shotFrames:Array(12).fill(270),events:{}};
export const total=(p:Props)=>p.shotFrames.reduce((a,b)=>a+b,0);
export const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function state(f:number,p:Props){let i=0,n=Math.max(0,Math.min(total(p)-1,f));while(i<11&&n>=p.shotFrames[i]){n-=p.shotFrames[i];i++}const dur=p.shotFrames[i],e=p.events[String(i)]??Math.round(dur*.30);return {i,n,dur,u:n/Math.max(1,dur-1),t:f/60,action:ease((n-e)/Math.max(12,dur-e-18))}}
export type State=ReturnType<typeof state>;
type Shot={a:V;b:V;target:V;fov:number;label:string;sub:string;side:'L'|'R'|'B'};
export const SHOTS:Shot[]=[
{a:[-12,84,18],b:[9,80,16],target:[0,0,-1],fov:47,label:'PALM JUMEIRAH',sub:'Pulau buatan Dubai',side:'B'},
{a:[-7,5.8,11],b:[-3,7,12],target:[.5,.2,0],fov:48,label:'REKLAMASI',sub:'Pasir dari dasar laut',side:'L'},
{a:[8,3,13],b:[5,3.4,12],target:[1,-2,0],fov:44,label:'PIPA ISAP',sub:'Pasir + air masuk kapal',side:'R'},
{a:[-5,9,10],b:[5,8,10],target:[0,.5,0],fov:47,label:'HOPPER',sub:'Ruang penampung pasir',side:'L'},
{a:[-8,7,16],b:[-4,6,15],target:[1.5,.4,0],fov:45,label:'RAINBOWING',sub:'Semprotan pasir dan air',side:'R'},
{a:[9,5,14],b:[6,7,15],target:[0,-.4,0],fov:44,label:'TIMBUNAN',sub:'Daratan muncul di atas air',side:'B'},
{a:[-12,80,20],b:[-2,74,14],target:[0,0,-1],fov:48,label:'DGPS',sub:'Posisi mengikuti desain',side:'L'},
{a:[-7,5,15],b:[4,6,14],target:[0,-.3,0],fov:45,label:'PEMECAH OMBAK',sub:'Batu disusun berlapis',side:'R'},
{a:[12,84,17],b:[-7,82,15],target:[0,0,-1],fov:47,label:'DUA CELAH',sub:'Jalur pertukaran air laut',side:'B'},
{a:[-8,5,14],b:[-3,6,13],target:[0,-.9,0],fov:44,label:'VIBRO-COMPACTION',sub:'Getaran memadatkan pasir',side:'R'},
{a:[8,4,14],b:[4,5,13],target:[0,-.5,0],fov:44,label:'PASIR LEBIH PADAT',sub:'Permukaan diratakan',side:'L'},
{a:[-10,84,17],b:[12,86,21],target:[0,0,-1],fov:46,label:'PALM JUMEIRAH',sub:'Laut menjadi daratan',side:'B'}
];
export function cameraFor(s:State){const k=SHOTS[s.i],u=ease(s.u),pos=k.a.map((v,j)=>mix(v,k.b[j],u)) as V;const cam=new THREE.PerspectiveCamera(k.fov,1080/1920,.12,240);cam.position.set(...pos);cam.lookAt(...k.target);cam.updateMatrixWorld(true);return {cam,pos,target:k.target,fov:k.fov}}
export function anchor(s:State):V{switch(s.i){case 0:return [0,.6,-3];case 1:return [2.4,.9,0];case 2:return [1.5,-2.7,0];case 3:return [0,.5,0];case 4:return [2.1,2.1,0];case 5:return [0,mix(-1.5,.65,s.action),0];case 6:return [6,.7,-4];case 7:return [0,1.05,0];case 8:return [13.5,.7,-10];case 9:return [0,mix(1.4,-1.4,s.action),0];case 10:return [0,-1,0];default:return [0,.7,-4]}}
export function projection(s:State){const {cam}=cameraFor(s),v=new THREE.Vector3(...anchor(s)).project(cam);return {x:(v.x+1)*540,y:(1-v.y)*960,z:v.z}}
