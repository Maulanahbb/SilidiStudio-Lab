// Conservative geometry-aware layout. All coordinates in the native 1080x1920 canvas.
// Offline planner uses a stable slot/anchor until it is unsafe. Never route through another
// member's projected envelope; short terminal contact with the target itself is intentional.
import * as THREE from "three";
import {MEMBERS,pose,cameraState,panelPose,jackPose,type V} from "./EiffelRepairModel";
export const PILOT_FRAMES=726;
const W=1080,H=1920,C=16,NX=Math.ceil(W/C),NY=Math.ceil(H/C),PAD=7;
type P={x:number;y:number;z:number;visible:boolean};
type XY=[number,number];
type Rect={x:number;y:number;w:number;h:number};
type Anchor={id:string;p:P};
export type Layout={key:string;mode:"line"|"ring"|"bracket"|"text";main:string;sub:string;rect:Rect;path:XY[];anchor?:XY;alpha:number;target?:string;slot:string};
type Ob={id:string;a:V;b:V;radius:number};
type SceneContext={key:string;main:string;sub:string;style:"line"|"ring"|"bracket";prefix:string[];fallback:string[]};
const context=(f:number):SceneContext=>{
 if(f<118)return {key:"foundation",main:"4 TUMPUAN",sub:"Fondasi kaki terpisah",style:"ring",prefix:["foot-"],fallback:["leg-"]};
 if(f<240)return {key:"assembly",main:"MODUL RANGKA",sub:"Didekatkan lalu dipasang",style:"line",prefix:["leg-2-bay-2","leg-2-bay-1","leg-2-bay-3"],fallback:["leg-"]};
 if(f<336)return {key:"scaffold",main:"PERANCAH",sub:"Penyangga sementara",style:"bracket",prefix:["support-1-1","support--1-1"],fallback:["support-"]};
 if(f<425)return {key:"jack",main:"DONGKRAK",sub:"Mengoreksi sudut kaki",style:"ring",prefix:["jack-1"],fallback:["leg-2-"]};
 if(f<505)return {key:"align",main:"PENYELARASAN",sub:"Sudut kaki disesuaikan",style:"line",prefix:["leg-2-bay-4","leg-3-bay-4"],fallback:["leg-"]};
 if(f<640)return {key:"join",main:"BALOK PENGIKAT",sub:"Empat kaki disatukan",style:"line",prefix:["deck1-perimeter"],fallback:["deck1-joist"]};
 return {key:"deck",main:"LANTAI PERTAMA",sub:"Panel turun perlahan",style:"bracket",prefix:["panel-"],fallback:["deck1-joist","deck1-perimeter"]};
};
const dist=(a:XY,b:XY)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const bound=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
class Screen{
 camera:THREE.PerspectiveCamera;
 focal:number;
 owner:Int32Array;
 depth:Float32Array;
 ids:string[]=[];
 anchors:Anchor[]=[];
 constructor(f:number){
  const s=cameraState(f);
  this.camera=new THREE.PerspectiveCamera(s.fov,W/H,.08,180);
  this.camera.position.set(...s.p);this.camera.lookAt(...s.q);this.camera.updateMatrixWorld(true);this.camera.updateProjectionMatrix();
  this.focal=H/(2*Math.tan(s.fov*Math.PI/360));
  this.owner=new Int32Array(NX*NY);this.owner.fill(-1);
  this.depth=new Float32Array(NX*NY);this.depth.fill(Infinity);
  for(const m of MEMBERS){
   const q=pose(m,f);
   if(!q.visible||q.opacity<.035)continue;
   this.bar({id:m.id,a:[q.a.x,q.a.y,q.a.z],b:[q.b.x,q.b.y,q.b.z],radius:Math.hypot(m.w,m.d)/2});
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
   this.box("foot-"+sx+"-"+sz,[sx*5,.17,sz*5],[2.68,.34,2.68],[sx*5,.34,sz*5+1.23]);
  }
  for(let i=0;i<4;i++){const s=panelPose(f,1,i);if(s.opacity>.035)this.box("panel-"+i,s.p,s.s,[s.p[0],s.p[1]+s.s[1]/2,s.p[2]+(s.p[2]>0?s.s[2]/2:-s.s[2]/2)]);}
  for(const sx of [-1,1]){const j=jackPose(f,sx);if(j.visible)this.box("jack-"+sx,[j.x,j.y+.44,j.z],[.88,.88+j.lift,.86],[j.x,j.y+.56+j.lift+.045,j.z]);}
 }
 project(v:V):P{
  const p=new THREE.Vector3(...v),depth=-p.clone().applyMatrix4(this.camera.matrixWorldInverse).z,q=p.project(this.camera);
  return {x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:depth,visible:depth>.09&&q.z>-1&&q.z<1&&Math.abs(q.x)<.985&&Math.abs(q.y)<.97};
 }
 set(ix:number,iy:number,id:number,z:number){
  const k=iy*NX+ix;if(z<this.depth[k]){this.owner[k]=id;this.depth[k]=z;}
 }
 raster(x0:number,y0:number,x1:number,y1:number,fn:(x:number,y:number,ix:number,iy:number)=>void){
  if(x1<0||y1<0||x0>W||y0>H)return;
  for(let iy=bound(Math.floor(y0/C),0,NY-1);iy<=bound(Math.floor(y1/C),0,NY-1);iy++)
   for(let ix=bound(Math.floor(x0/C),0,NX-1);ix<=bound(Math.floor(x1/C),0,NX-1);ix++)fn((ix+.5)*C,(iy+.5)*C,ix,iy);
 }
 bar(m:Ob){
  const a=this.project(m.a),b=this.project(m.b);if(a.z<=.09||b.z<=.09)return;
  const r=bound(this.focal*m.radius/Math.min(a.z,b.z),2,100)+PAD+C*.71;
  const idx=this.ids.push(m.id)-1,dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy;
  this.raster(Math.min(a.x,b.x)-r,Math.min(a.y,b.y)-r,Math.max(a.x,b.x)+r,Math.max(a.y,b.y)+r,(x,y,ix,iy)=>{
   const t=l2<.001?0:bound(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1);
   if(Math.hypot(x-a.x-dx*t,y-a.y-dy*t)<=r)this.set(ix,iy,idx,a.z+(b.z-a.z)*t);
  });
  // Midpoint of actual member, not an estimated point in empty space.
  const mid:V=[(m.a[0]+m.b[0])/2,(m.a[1]+m.b[1])/2,(m.a[2]+m.b[2])/2];
  this.anchors.push({id:m.id,p:this.project(mid)});
 }
 box(id:string,p:V,s:V,anchor:V){
  const corners:P[]=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push(this.project([p[0]+x*s[0]/2,p[1]+y*s[1]/2,p[2]+z*s[2]/2]));
  if(corners.some(q=>q.z<=.09))return;
  const idx=this.ids.push(id)-1,depth=Math.min(...corners.map(q=>q.z));
  this.raster(Math.min(...corners.map(q=>q.x))-PAD,Math.min(...corners.map(q=>q.y))-PAD,Math.max(...corners.map(q=>q.x))+PAD,Math.max(...corners.map(q=>q.y))+PAD,(_,__,ix,iy)=>this.set(ix,iy,idx,depth));
  this.anchors.push({id,p:this.project(anchor)});
 }
 ownerAt(x:number,y:number){
  if(x<0||x>=W||y<0||y>=H)return -2;
  return this.owner[Math.floor(y/C)*NX+Math.floor(x/C)];
 }
 clearRect(r:Rect){
  let clear=true;this.raster(r.x-12,r.y-10,r.x+r.w+12,r.y+r.h+10,(_,__,ix,iy)=>{if(this.owner[iy*NX+ix]>=0)clear=false;});return clear;
 }
 visible(a:Anchor){
  if(!a.p.visible)return false;
  const owner=this.ownerAt(a.p.x,a.p.y),idx=this.ids.indexOf(a.id);
  if(owner===idx)return true;
  if(owner<0)return owner===-1;
  const z=this.depth[Math.floor(a.p.y/C)*NX+Math.floor(a.p.x/C)];
  return a.p.z<=z+.075;
 }
 routeClear(path:XY[],target:string){
  const own=this.ids.indexOf(target);let walked=0;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],l=dist(a,b),n=Math.max(1,Math.ceil(l/5));
   for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,owner=this.ownerAt(x,y);
    // Only the first few pixels may touch the selected member.
    if(owner!==-1&&!(owner===own&&walked+l*t<=48))return false;
   }walked+=l;
  }
  return true;
 }
}
function slots(c:SceneContext){
 const width=Math.min(490,Math.max(220,c.main.length*23,c.sub.length*15)),height=82;
 const xs=[{key:"L",x:66},{key:"R",x:W-154-width},{key:"C",x:(W-width)/2-24}];
 return xs.flatMap(a=>[220,360,520,720,920,1120,1320,1500].map(y=>({slot:a.key+"-"+y,rect:{x:a.x,y,w:width,h:height},side:a.key}))).filter(a=>a.rect.x>=52&&a.rect.x+a.rect.w<=W-110);
}
function routeOptions(a:XY,r:Rect):XY[][]{
 const y=r.y+r.h-7;
 const end:XY=[a[0]<r.x+r.w/2?r.x-8:r.x+r.w+8,y];
 // label is outside the scene silhouette, so the path terminates beside the text.
 return [[a,end],[a,[end[0],a[1]],end],[a,[a[0],end[1]],end],[a,[a[0]+(end[0]-a[0])*.55,a[1]],[a[0]+(end[0]-a[0])*.55,end[1]],end]];
}
function planFrame(f:number,previous:Layout|null):Layout|null{
 const c=context(f),screen=new Screen(f),available=slots(c).filter(s=>screen.clearRect(s.rect));
 if(!available.length)return null;
 const primary=screen.anchors.filter(a=>c.prefix.some(s=>a.id.startsWith(s))&&screen.visible(a));
 const fallback=screen.anchors.filter(a=>c.fallback.some(s=>a.id.startsWith(s))&&screen.visible(a));
 const anchors=[...primary,...fallback];
 // Stable shot-local anchor + label slot. If blocked, choose another valid arrangement.
 if(previous?.key===c.key&&previous.target){
  const a=anchors.find(a=>a.id===previous.target),s=available.find(s=>s.slot===previous.slot);
  if(a&&s){const paths=routeOptions([a.p.x,a.p.y],s.rect);const path=paths.find(p=>screen.routeClear(p,a.id));
   if(path)return {...previous,rect:s.rect,path,anchor:[a.p.x,a.p.y],alpha:1};}
 }
 let best:{score:number;layout:Layout}|null=null;
 // Prioritize the exact object class, then choose a visible, short, non-blocking route.
 for(const a of anchors.sort((x,y)=>{
  const preferred=(q:Anchor)=>c.prefix.some(s=>q.id.startsWith(s))?0:1;
  return preferred(x)-preferred(y)||Math.abs(y.p.x-W/2)-Math.abs(x.p.x-W/2);
 }).slice(0,64)){
  const point:XY=[a.p.x,a.p.y];
  for(const s of available){
   for(const path of routeOptions(point,s.rect)){
    const length=path.slice(1).reduce((n,b,i)=>n+dist(path[i],b),0);
    if(length>680||!screen.routeClear(path,a.id))continue;
    const score=length+(path.length-2)*15+(c.prefix.some(k=>a.id.startsWith(k))?0:260)+(s.side==="C"?35:0);
    if(!best||score<best.score)best={score,layout:{key:c.key,mode:c.style,main:c.main,sub:c.sub,rect:s.rect,path,anchor:point,alpha:1,target:a.id,slot:s.slot}};
   }
  }
 }
 if(best)return best.layout;
 // Honest fallback: plain text in unoccupied space, never point at the wrong object.
 const s=available.find(s=>s.slot===previous?.slot)||available[0];
 return {key:c.key,mode:"text",main:c.main,sub:c.sub,rect:s.rect,path:[],alpha:1,slot:s.slot};
}
export function makePlan(){
 const frames:(Layout|null)[]=[];let previous:Layout|null=null;
 for(let f=0;f<PILOT_FRAMES;f++){const p=planFrame(f,previous);frames.push(p);previous=p;}
 // Offline fade of runs with stable identity. No abrupt jumps between label positions.
 const signature=(p:Layout|null)=>p? p.key+"|"+p.mode+"|"+p.slot+"|"+(p.target??""):"";
 for(let i=0;i<frames.length;){
  let end=i+1;while(end<frames.length&&signature(frames[end])===signature(frames[i]))end++;
  const len=end-i;
  for(let f=i;f<end;f++){const p=frames[f];if(!p)continue;
   if(len<12)frames[f]=null;else p.alpha=Math.min(1,(f-i+1)/6,(end-f)/6);
  }i=end;
 }
 const stats=frames.reduce((s,p)=>{if(!p){s.hidden++;return s;}if(p.mode==="text")s.text++;else s.anchored++;return s;},{hidden:0,text:0,anchored:0});
 return {frames,stats};
}
