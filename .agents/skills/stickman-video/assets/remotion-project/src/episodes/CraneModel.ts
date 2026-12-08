import * as THREE from "three";
export type V=[number,number,number];
export type Director="C"|"D";
export type CraneProps={variant:Director;sceneFrames:number[];title:string;look?:"base"|"pbr"|"ao"};
export const FPS=60,HEIGHT=2.4,H=12.15,CLEARANCE=.08;
export const DEFAULT_CRANE:CraneProps={variant:"C",sceneFrames:[560,560,560,560,560,560],title:"Bagaimana Crane Bisa Membangun Dirinya Sendiri Semakin Tinggi?",look:"ao"};
export const clamp=(u:number)=>Math.max(0,Math.min(1,u));
export const ease=(u:number)=>{const t=clamp(u);return t*t*t*(10+t*(-15+6*t));};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const total=(p:CraneProps)=>p.sceneFrames.reduce((a,b)=>a+b,0);
export function cuts(p:CraneProps){let n=0;const a=[0];for(const v of p.sceneFrames){a.push(n+Math.floor(v/2));n+=v;a.push(n);}return a;}
export function state(f:number,p:CraneProps){
 const r=cuts(p),frame=Math.max(0,Math.min(total(p)-1,f)),shot=Math.max(0,r.findIndex((v,i)=>i<r.length-1&&frame>=v&&frame<r[i+1])),scene=Math.floor(shot/2),part=shot%2,start=r[shot],end=r[shot+1],len=end-start,local=frame-start,u=local/Math.max(1,len-1),motion=ease((local-5)/Math.max(1,len-27));
 const progress=(n:number,k:number)=>scene<n?0:scene>n?1:part<k?0:part>k?1:motion;
 return {frame,shot,scene,part,start,end,len,local,u,motion,progress,sceneU:(frame-r[scene*2])/p.sceneFrames[scene]};
}
export function mechanics(f:number,p:CraneProps,cache:number[]){
 const s=state(f,p),q=s.progress,climb=q(2,1),slide=q(3,1),settle=q(4,0);
 let dy=CLEARANCE;
 if(settle>0){const t=settle*(cache.length-1),i=Math.floor(t);dy=mix(cache[i],cache[Math.min(i+1,cache.length-1)],t-i);}
 const raised=(HEIGHT+CLEARANCE)*climb-(CLEARANCE-dy);
 const head=H+raised;
 const loadX=mix(3.25,0,slide),stageY=H-HEIGHT,loadY=q(1,0)<1?mix(.15,stageY,q(1,0)):stageY+raised;
 const hookY=q(1,0)<1?loadY+HEIGHT+.16:mix(stageY+HEIGHT+.16,H+1.06,q(1,1))+raised;
 const parked=q(1,1);
 return {...s,head,loadX,loadY,hookY,parked,slide,settle,climb,secured:q(4,1),loadPlaced:slide===1&&settle===1,railRetract:q(4,1)};
}
type Recipe={a:number;b:number;e:number;ee:number;fov:number;focus:V;half:V;dolly:number};
const R=(a:number,b:number,e:number,ee:number,fov:number,focus:V,half:V,dolly:number):Recipe=>({a,b,e,ee,fov,focus,half,dolly});
// Detail director: purposeful wide -> tracked component -> mechanical macro -> reveal.
const C=[
 R(60,48,22,30,44,[2.6,7.4,0],[8.3,8.0,1.8],-.055),
 R(55,43,18,25,39,[.54,9.98,.50],[1.15,1.40,1.10],-.07),
 R(63,49,16,25,42,[3.25,1.35,0],[1.45,1.65,1.12],-.035),
 R(67,50,12,22,39,[3.25,11.74,0],[1.30,1.65,1.12],-.055),
 R(-83,-67,9,17,37,[-1.14,10.16,0],[.67,1.24,.68],-.065),
 R(48,70,18,31,43,[1.25,12.1,0],[3.45,3.9,1.75],.055),
 R(69,52,18,27,39,[2.45,12.60,.78],[1.83,1.42,1.10],-.055),
 R(58,73,19,26,40,[3.25,13.36,0],[1.66,1.74,1.25],-.04),
 R(84,75,13,21,36,[.72,12.19,.72],[.69,.70,.66],-.07),
 R(73,83,25,33,38,[.72,12.20,.72],[.83,.84,.72],.045),
 R(47,61,20,28,42,[.2,11.74,0],[1.85,3.65,1.35],.07),
 R(72,52,29,35,44,[2.6,8.6,0],[8.3,8.8,1.8],.16)
];
const D=[
 R(49,43,26,30,44,[2.6,7.4,0],[8.3,8.0,1.8],.025),
 R(48,42,20,27,43,[0,8.4,0],[2.6,5.4,1.75],.035),
 R(53,43,25,32,44,[1.8,6.0,0],[2.6,6.4,1.7],.03),
 R(58,51,22,28,42,[1.6,11.0,0],[3.05,2.9,1.8],.025),
 R(-35,-28,21,28,40,[-.45,10.6,0],[1.75,2.85,1.65],.02),
 R(58,49,25,31,43,[1.2,12.1,0],[3.35,3.9,1.8],.025),
 R(64,54,25,31,42,[1.5,13.0,0],[3.15,2.9,1.8],.03),
 R(50,40,28,33,42,[1.25,13.05,0],[3.2,2.8,1.8],.025),
 R(46,38,31,35,41,[.2,12.1,0],[1.9,2.4,1.6],.02),
 R(45,36,31,36,42,[0,13.15,0],[1.75,2.7,1.65],.035),
 R(37,48,28,35,44,[0,11.2,0],[2.5,5.2,1.8],.04),
 R(63,52,32,37,45,[2.6,8.6,0],[8.3,8.8,1.8],.08)
];
const dirs={C,D};
function unit(a:number,e:number){const aa=a*Math.PI/180,ee=e*Math.PI/180;return new THREE.Vector3(Math.sin(aa)*Math.cos(ee),Math.sin(ee),Math.cos(aa)*Math.cos(ee));}
function pts(r:Recipe){const a:THREE.Vector3[]=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])a.push(new THREE.Vector3(r.focus[0]+x*r.half[0],r.focus[1]+y*r.half[1],r.focus[2]+z*r.half[2]));return a;}
function fit(r:Recipe){
 const target=new THREE.Vector3(...r.focus),v=pts(r),tan=Math.tan(r.fov*Math.PI/360);let d=1;
 for(let j=0;j<=32;j++){const u=j/32,n=unit(mix(r.a,r.b,u),mix(r.e,r.ee,u)),right=new THREE.Vector3(0,1,0).cross(n).normalize(),up=n.clone().cross(right).normalize();
  for(const p of v){const q=p.clone().sub(target),z=q.dot(n);d=Math.max(d,z+Math.abs(q.dot(right))/(tan*(1080/1920)*.77),z+Math.abs(q.dot(up))/(tan*.57),z+1);}
 }return d*1.035+.35;
}
const distances={C:C.map(fit),D:D.map(fit)};
export function cameraAt(f:number,p:CraneProps){
 const s=state(f,p),r=dirs[p.variant][s.shot],u=ease(s.u),d=distances[p.variant][s.shot]*(1+Math.abs(r.dolly)*(r.dolly>=0?u:1-u)),focus=[...r.focus] as V;
 // Camera targets follow the same measured action curves; no history or incremental state.
 if(p.variant==="C"&&s.shot===2)focus[1]=mix(.15,H-HEIGHT,s.progress(1,0))+1.20;
 if(p.variant==="C"&&s.shot===3)focus[1]=11.74+.55*s.progress(1,1);
 if(p.variant==="C"&&s.shot===7)focus[0]=mix(3.25,0,s.progress(3,1));
 const target=new THREE.Vector3(...focus),pos=target.clone().addScaledVector(unit(mix(r.a,r.b,u),mix(r.e,r.ee,u)),d);
 return {p:[pos.x,pos.y,pos.z] as V,q:focus,fov:r.fov,recipe:{...r,focus},shot:s.shot};
}
export function cameraAudit(f:number,p:CraneProps){
 const s=cameraAt(f,p),cam=new THREE.PerspectiveCamera(s.fov,1080/1920,.08,180);cam.position.set(...s.p);cam.lookAt(...s.q);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 return pts(s.recipe).map(v=>{const n=v.project(cam);return {x:(n.x+1)*540,y:(1-n.y)*960,z:n.z};});
}
