import * as THREE from "three";
export type V=[number,number,number];
export type Director="C"|"D";
export type PoolProps={variant:Director;sceneFrames:number[];title:string};
export const FPS=60;
export const DEFAULT_POOL:PoolProps={variant:"C",sceneFrames:[600,540,540,540,510,660],title:"Bagaimana Kolam Renang Dibangun dari Tanah Kosong?"};
export const clamp=(u:number)=>Math.max(0,Math.min(1,u));
export const ease=(u:number)=>{const t=clamp(u);return t*t*t*(10+t*(-15+6*t));};
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
export const total=(p:PoolProps)=>p.sceneFrames.reduce((a,b)=>a+b,0);
export function cuts(p:PoolProps){let n=0;const a=[0];for(const v of p.sceneFrames){a.push(n+Math.floor(v/2));n+=v;a.push(n);}return a;}
export function state(f:number,p:PoolProps){
 const ranges=cuts(p),frame=Math.max(0,Math.min(total(p)-1,f));
 const shot=Math.max(0,ranges.findIndex((v,i)=>i<ranges.length-1&&frame>=v&&frame<ranges[i+1]));
 const scene=Math.floor(shot/2),part=shot%2,start=ranges[shot],end=ranges[shot+1],len=end-start;
 const local=frame-start,u=local/Math.max(1,len-1),motion=ease((local-5)/Math.max(1,len-5-22));
 const progress=(n:number,k:number)=>scene<n?0:scene>n?1:part<k?0:part>k?1:motion;
 return {frame,shot,scene,part,start,end,len,local,u,motion,progress,sceneU:(frame-ranges[scene*2])/p.sceneFrames[scene]};
}
export const excavationCells=60;
export const floorBars: {a:V;b:V}[]=[
 ...Array.from({length:19},(_,i)=>({a:[-2.96,-1.57,4.9-i*9.8/18] as V,b:[2.96,-1.57,4.9-i*9.8/18] as V})),
 ...Array.from({length:13},(_,i)=>({a:[-2.96+i*5.92/12,-1.61,-4.9] as V,b:[-2.96+i*5.92/12,-1.61,4.9] as V}))
];
export const wallBars: {a:V;b:V}[]=[
 ...[-1,1].flatMap(s=>Array.from({length:23},(_,i)=>({a:[s*3.14,-1.60,4.96-i*9.92/22] as V,b:[s*3.14,.015,4.96-i*9.92/22] as V}))),
 ...[-1,1].flatMap(s=>Array.from({length:13},(_,i)=>({a:[-3.1+i*6.2/12,-1.60,s*5.14] as V,b:[-3.1+i*6.2/12,.015,s*5.14] as V}))),
 ...[-1,1].flatMap(s=>Array.from({length:4},(_,i)=>({a:[s*3.19,-1.32+i*.41,-5.13] as V,b:[s*3.19,-1.32+i*.41,5.13] as V}))),
 ...[-1,1].flatMap(s=>Array.from({length:4},(_,i)=>({a:[-3.18,-1.36+i*.41,s*5.19] as V,b:[3.18,-1.36+i*.41,s*5.19] as V})))
];
export const suction:V[]=[[2.98,-.18,3.0],[3.47,-.18,3.0],[3.47,-.98,3.0],[4.36,-.98,3.0],[4.36,-.98,2.15],[5.43,-.98,2.15],[5.43,.34,2.15],[5.55,.34,2.15]];
export const pumpToFilter:V[]=[[5.55,.70,2.15],[5.55,.93,2.15],[5.55,.93,.36],[5.55,.72,.36]];
export const returns:V[]=[[5.55,.46,-.17],[5.55,-.83,-.17],[4.42,-.83,-.17],[4.42,-.83,-2.6],[3.48,-.83,-2.6],[3.48,-.49,-2.6],[2.98,-.49,-2.6]];
export const stagger=(p:number,i:number,n:number)=>ease((p*(n+2)-i)/2.4);
export function pipeSample(path:V[],u:number):V{
 const lengths=path.slice(1).map((b,i)=>new THREE.Vector3(...b).distanceTo(new THREE.Vector3(...path[i])));
 let d=clamp(u)*lengths.reduce((a,b)=>a+b,0);
 for(let i=0;i<lengths.length;i++){if(d<=lengths[i]||i===lengths.length-1){const v=new THREE.Vector3(...path[i]).lerp(new THREE.Vector3(...path[i+1]),clamp(d/Math.max(.0001,lengths[i])));return [v.x,v.y,v.z];}d-=lengths[i];}return path[path.length-1];
}
type Recipe={az0:number;az1:number;el0:number;el1:number;fov:number;focus:V;half:V;dolly:number;family:string};
const recipe=(az0:number,az1:number,el0:number,el1:number,fov:number,focus:V,half:V,dolly:number,family:string):Recipe=>({az0,az1,el0,el1,fov,focus,half,dolly,family});
const commonHalf:V=[3.66,1.18,5.68];
const C:Recipe[]=[
 recipe(-37,-22,45,35,42,[-.9,-.05,0],[5.6,1.65,6.25],.05,"wide-site-survey"),
 recipe(-62,-41,37,48,40,[-.7,-.35,-1.4],[5.4,1.45,4.65],-.06,"excavation-track"),
 recipe(49,34,43,29,43,[1.5,-.4,1.5],[4.3,1.15,4.4],.06,"plumbing-side-dolly"),
 recipe(77,61,31,41,40,[2.1,-.3,-.5],[3.8,1.2,4.2],-.04,"equipment-close"),
 recipe(-18,12,64,52,43,[0,-.8,0],commonHalf,.03,"steel-overhead"),
 recipe(40,25,22,35,42,[0,-.65,0],commonHalf,.07,"steel-low-reveal"),
 recipe(-31,-15,46,58,42,[0,-.85,0],commonHalf,.03,"shell-floor-track"),
 recipe(29,48,36,28,43,[0,-.55,0],commonHalf,-.045,"shell-wrap"),
 recipe(-32,-14,50,42,42,[0,-.5,0],[3.85,1.2,5.8],.05,"finish-lateral"),
 recipe(39,23,35,25,39,[0,-.45,0],[4.05,1.2,5.85],-.045,"coping-reveal"),
 recipe(-29,-12,47,35,42,[0,-.3,0],[4.1,1.1,5.85],.04,"water-fill"),
 recipe(31,13,24,34,43,[0,-.15,0],[4.5,1.0,6.0],.17,"hero-pullback")
];
const D:Recipe[]=[
 recipe(-25,-18,55,48,44,[-.8,-.2,0],[5.5,1.45,6.3],.04,"site-clarity"),
 recipe(-34,-24,52,46,44,[-.8,-.45,-.7],[5.3,1.45,5.5],.02,"hole-inspection"),
 recipe(54,43,39,43,44,[1.1,-.45,0],[4.95,1.55,5.9],.04,"hidden-trench"),
 recipe(69,56,32,39,42,[2.0,-.40,.1],[4.1,1.45,4.6],.03,"pump-filter-system"),
 recipe(-16,-5,65,58,45,[0,-.8,0],commonHalf,.02,"rebar-plan"),
 recipe(38,27,31,40,43,[0,-.65,0],commonHalf,.03,"wall-reinforcement"),
 recipe(-26,-18,56,51,45,[0,-.8,0],commonHalf,.025,"continuous-floor"),
 recipe(34,22,46,37,43,[0,-.55,0],commonHalf,.035,"wall-shell"),
 recipe(-22,-12,53,44,44,[0,-.45,0],[3.9,1.25,5.8],.025,"finish-surface"),
 recipe(26,18,44,37,44,[0,-.3,0],[4.1,1.1,5.85],.03,"coping-and-deck"),
 recipe(-21,-10,53,44,44,[0,-.3,0],[4.1,1.1,5.85],.025,"fill-observation"),
 recipe(55,43,38,43,45,[1.0,-.35,0],[5.25,1.45,6.1],.06,"circulation-cutaway")
];
function direction(az:number,el:number){const a=az*Math.PI/180,e=el*Math.PI/180;return new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));}
function points(r:Recipe){const a:THREE.Vector3[]=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])a.push(new THREE.Vector3(r.focus[0]+x*r.half[0],r.focus[1]+y*r.half[1],r.focus[2]+z*r.half[2]));return a;}
function fitted(r:Recipe){
 const center=new THREE.Vector3(...r.focus),v=points(r),tan=Math.tan(r.fov*Math.PI/360);let d=1;
 for(let j=0;j<=24;j++){const u=j/24,dir=direction(lerp(r.az0,r.az1,u),lerp(r.el0,r.el1,u)),right=new THREE.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right).normalize();for(const q of v){const n=q.clone().sub(center),z=n.dot(dir);d=Math.max(d,z+Math.abs(n.dot(right))/(tan*(1080/1920)*.88),z+Math.abs(n.dot(up))/(tan*.63),z+1.0);}}
 return d*1.025+.25;
}
const recipes={C,D};
const dist={C:C.map(fitted),D:D.map(fitted)};
export function cameraAt(frame:number,p:PoolProps){
 const s=state(frame,p),r=recipes[p.variant][s.shot],u=ease(s.u),d=dist[p.variant][s.shot]*(1+Math.abs(r.dolly)*(r.dolly>=0?u:1-u)),target=new THREE.Vector3(...r.focus),pos=target.clone().addScaledVector(direction(lerp(r.az0,r.az1,u),lerp(r.el0,r.el1,u)),d);
 return {p:[pos.x,pos.y,pos.z] as V,q:r.focus,fov:r.fov,recipe:r,shot:s.shot};
}
export function cameraAudit(frame:number,p:PoolProps){
 const s=cameraAt(frame,p),cam=new THREE.PerspectiveCamera(s.fov,1080/1920,.05,130);cam.position.set(...s.p);cam.lookAt(...s.q);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 return points(s.recipe).map(q=>{const n=q.project(cam);return {x:(n.x+1)*540,y:(1-n.y)*960,z:n.z};});
}
