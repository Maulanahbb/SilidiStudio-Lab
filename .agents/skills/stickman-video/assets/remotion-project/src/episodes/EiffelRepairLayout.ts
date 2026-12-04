// Conservative geometry-aware layout. All coordinates in the native 1080x1920 canvas.
// Offline planner uses a stable slot/anchor until it is unsafe. Never route through another
// member's projected envelope; short terminal contact with the target itself is intentional.
import * as THREE from "three";
import {MEMBERS,pose,cameraState,panelPose,jackPose,hoistPose,galleryPose,TOTAL,FPS_FACTOR,FOUNDATION_LAYERS,type V} from "./EiffelRepairModel";
export const PILOT_FRAMES=TOTAL*FPS_FACTOR;
const W=1080,H=1920,C=12,NX=Math.ceil(W/C),NY=Math.ceil(H/C),PAD=5;
type P={x:number;y:number;z:number;visible:boolean};
type XY=[number,number];
type Rect={x:number;y:number;w:number;h:number};
type Anchor={id:string;key:string;p:P;world:V;surface:string};
type Style="ring"|"elbow"|"bracket"|"reticle"|"angle"|"rail"|"datum"|"scale"|"date"|"sequence"|"metric"|"mechanism"|"flow"|"fact";
export type Layout={key:string;style:Style;mode:"line"|"text";main:string;sub:string;rect:Rect;path:XY[];anchor?:XY;anchorWorld?:V;featureKey?:string;surface?:string;alpha:number;lineAlpha:number;target?:string;slot:string;dock:"left"|"right";route?:number};
type Ob={id:string;a:V;b:V;radius:number;w?:number;d?:number;profile?:boolean};
type SceneContext={key:string;main:string;sub:string;style:Style;prefix:string[];fallback:string[]};
// Semantic editorial context: historical facts deliberately have no pointer.
const context=(f:number):SceneContext=>{
 if(f<118)return {key:"foundation",main:"FONDASI BETON",sub:"Di atas kerikil padat",style:"fact",prefix:["foundation-concrete-"],fallback:[]};
 if(f<240)return {key:"assembly",main:"MODUL BESI",sub:"Dirakit bertahap",style:"sequence",prefix:["leg-2-bay-2","leg-2-bay-3","leg-1-bay-2","leg-3-bay-2","leg-1-bay-3","leg-3-bay-3"],fallback:["leg-0-bay-2","leg-0-bay-3"]};
 if(f<336)return {key:"scaffold",main:"PERANCAH KAYU",sub:"Penyangga sementara",style:"bracket",prefix:["support-"],fallback:[]};
 if(f<505)return {key:"jack",main:"DONGKRAK",sub:"Setel posisi kaki",style:"mechanism",prefix:["jack-"],fallback:[]};
 if(f<640)return {key:"join",main:"BALOK PENGIKAT",sub:"Lubang harus bertemu",style:"rail",prefix:["deck1-perimeter"],fallback:["deck1-joist"]};
 if(f<726)return {key:"deck",main:"LANTAI PERTAMA",sub:"Empat kaki menyatu",style:"datum",prefix:["panel-1-"],fallback:["deck1-perimeter","deck1-joist"]};
 if(f<850)return {key:"rise",main:"RANGKA NAIK",sub:"Modul besi",style:"flow",prefix:["leg-2-bay-5","leg-2-bay-6","leg-1-bay-5","leg-1-bay-6"],fallback:["leg-0-bay-5","leg-3-bay-5","leg-0-bay-6","leg-3-bay-6"]};
 if(f<1004)return {key:"hoist",main:"DEREK UAP",sub:"Di rel calon lift",style:"reticle",prefix:["hoist-mast","hoist-base","hoist-boom"],fallback:["hoist-rail","hoist-drum"]};
 if(f<1148)return {key:"deck-two",main:"LANTAI KEDUA",sub:"Balok lalu panel",style:"datum",prefix:["panel-2-"],fallback:["deck2-perimeter","deck2-joist"]};
 if(f<1266)return {key:"prefab",main:"PREFABRIKASI",sub:"Hitung · potong · bor",style:"fact",prefix:[],fallback:[]};
 if(f<1382)return {key:"taper",main:"PROFIL RAMPING",sub:"Menyempit ke atas",style:"angle",prefix:["upper-bay-4","upper-bay-5","upper-bay-6","upper-bay-7"],fallback:[]};
 if(f<1498)return {key:"upper-last",main:"SAMBUNGAN BESI",sub:"Menuju puncak",style:"sequence",prefix:["upper-bay-8","upper-bay-9","upper-bay-10","upper-bay-11"],fallback:[]};
 if(f<1632)return {key:"rivet",main:"PAKU KELING",sub:"Mengerut saat dingin",style:"mechanism",prefix:[],fallback:[]};
 return {key:"finish",main:"18.038",sub:"Bagian besi menyatu",style:"metric",prefix:[],fallback:[]};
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
 anchorByKey=new Map<string,Anchor>();
 idIndex=new Map<string,number>();
 constructor(f:number){
  const s=cameraState(f);
  this.camera=new THREE.PerspectiveCamera(s.fov,W/H,.08,260);
  this.camera.position.set(...s.p);this.camera.lookAt(...s.q);this.camera.updateMatrixWorld(true);this.camera.updateProjectionMatrix();
  this.focal=H/(2*Math.tan(s.fov*Math.PI/360));
  this.owner=new Int32Array(NX*NY);this.owner.fill(-1);
  this.depth=new Float32Array(NX*NY);this.depth.fill(Infinity);
  for(const m of MEMBERS){
   const q=pose(m,f);
   if(!q.visible||q.opacity<.035)continue;
   this.bar({id:m.id,a:[q.a.x,q.a.y,q.a.z],b:[q.b.x,q.b.y,q.b.z],radius:Math.hypot(m.w,m.d)/2+.028,w:m.w,d:m.d,profile:m.w>=.075&&!m.group.startsWith('support-')});
  }
  if(f<118)for(const layer of FOUNDATION_LAYERS)this.box(layer.id,layer.p,layer.s,[layer.p[0],layer.p[1]+layer.s[1]/2,layer.p[2]]);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   this.box("foot-"+sx+"-"+sz,[sx*5,.17,sz*5],[2.68,.34,2.68],[sx*5,.30,sz*5],false);
   for(const edge of [-1,1]){this.feature("foot-"+sx+"-"+sz,"plate-z"+edge,[sx*5,.30,sz*5+edge*1.18],[0,1,0],"footing top plate");this.feature("foot-"+sx+"-"+sz,"plate-x"+edge,[sx*5+edge*1.18,.30,sz*5],[0,1,0],"footing top plate");}
  }
  for(const level of [1,2] as const)for(let i=0;i<4;i++){
   const s=panelPose(f,level,i);
   if(s.opacity>.035)this.box("panel-"+level+"-"+i,s.p,s.s,[s.p[0],s.p[1]+s.s[1]/2,s.p[2]+(s.p[2]>0?s.s[2]/2:-s.s[2]/2)]);
  }
  const g=galleryPose(f);
  if(g.opacity>.035)this.box("gallery-deck",g.p,g.s,[g.p[0]+g.s[0]/2,g.p[1]+g.s[1]/2,g.p[2]]);
  const h=hoistPose(f);
  if(h.alpha>.035){
   for(const z of [-.14,.14]){
    const shift=(q:V):V=>[q[0],q[1],q[2]+z];
    this.bar({id:"hoist-rail-"+z,a:shift(h.railA),b:shift(h.railB),radius:.033});
   }
   this.bar({id:"hoist-mount",a:h.attach,b:h.base,radius:.082});
   this.box("hoist-base",h.base,[.72,.24,.64],[h.x+.36,h.y+.24,h.z]);
   this.box("hoist-drum",[h.x,h.y+.45,h.z],[.35,.40,.40],[h.x+.175,h.y+.45,h.z]);
   this.bar({id:"hoist-mast",a:[h.x,h.y+.24,h.z],b:h.mastTop,radius:.073});
   this.bar({id:"hoist-boom",a:h.mastTop,b:h.tip,radius:.069});
   this.bar({id:"hoist-brace",a:[h.x,h.y+.25,h.z],b:h.tip,radius:.040});
   this.bar({id:"hoist-cable",a:h.tip,b:h.loadTop,radius:.018});
   this.box("hoist-load",h.load,[.25,.96,.28],[h.load[0],h.load[1]+.48,h.load[2]+.14]);
  }
  for(const sx of [-1,1]){const j=jackPose(f,sx);if(j.visible){
   const id="jack-"+sx;this.box(id,[j.x,j.y+.44,j.z],[1.24,.88+j.lift,.86],[j.x,j.y+.605+j.lift,j.z],false);
   this.feature(id,"piston-head",[j.x,j.y+.605+j.lift,j.z],[0,1,0],"jack piston cap");
   this.feature(id,"piston-front",[j.x,j.y+.56+j.lift,j.z+.16],[0,0,1],"jack piston cap");
   this.feature(id,"piston-back",[j.x,j.y+.56+j.lift,j.z-.16],[0,0,-1],"jack piston cap");
  }}
  for(const a of this.anchors)this.anchorByKey.set(a.key,a);
  this.ids.forEach((id,i)=>this.idIndex.set(id,i));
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
 feature(id:string,key:string,v:V,normal:V,surface:string){
  const q=new THREE.Vector3(...v),n=new THREE.Vector3(...normal).normalize();
  // A real front-facing feature on a rendered section, not an empty centre point.
  if(n.dot(this.camera.position.clone().sub(q).normalize())<.055)return;
  const p=this.project(v);if(!p.visible)return;
  this.anchors.push({id,key:id+"@"+key,p,world:v,surface});
 }
 bar(m:Ob){
  const a=this.project(m.a),b=this.project(m.b);if(a.z<=.09||b.z<=.09)return;
  const r=bound(this.focal*m.radius/Math.min(a.z,b.z),2,100)+PAD+C*.71;
  const idx=this.ids.push(m.id)-1,dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy;
  this.raster(Math.min(a.x,b.x)-r,Math.min(a.y,b.y)-r,Math.max(a.x,b.x)+r,Math.max(a.y,b.y)+r,(x,y,ix,iy)=>{
   const t=l2<.001?0:bound(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1);
   if(Math.hypot(x-a.x-dx*t,y-a.y-dy*t)<=r)this.set(ix,iy,idx,a.z+(b.z-a.z)*t);
  });
  const A=new THREE.Vector3(...m.a),B=new THREE.Vector3(...m.b),axis=B.clone().sub(A),len=axis.length(),mid=A.clone().add(B).multiplyScalar(.5),rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  const w=m.w,d=m.d;
  const tuple=(p:THREE.Vector3):V=>[p.x,p.y,p.z];
  if(w!==undefined&&d!==undefined){
   const trim=Math.min(.006,len*.04),L=Math.max(.001,len-2*trim);
   for(const t of [.24,.5,.76]){
    const faces:[number,number,number,number,string][]=[
      [0,.5,0,1,"outer-flange"],[0,-.5,0,-1,"outer-flange"],
      [.5,m.profile?.41:0,1,0,"side-face"],[-.5,m.profile?.41:0,-1,0,"side-face"]
    ];
    for(let i=0;i<faces.length;i++){
     const [x,z,nx,nz,name]=faces[i],p=new THREE.Vector3(x*w,(t-.5)*L,z*d).applyQuaternion(rotation).add(mid),normal=new THREE.Vector3(nx,0,nz).applyQuaternion(rotation);
     this.feature(m.id,t+"-"+i,tuple(p),tuple(normal),m.profile?name:"brace-face");
    }
   }
  }else{
   for(const t of [.22,.5,.78]){
    const center=A.clone().lerp(B,t),view=this.camera.position.clone().sub(center),n=view.addScaledVector(axis,-view.dot(axis)).normalize();
    if(n.lengthSq()<.01)continue;
    this.feature(m.id,"cylinder-"+t,tuple(center.clone().addScaledVector(n,m.radius)),tuple(n),"cylinder surface");
   }
  }
 }
 box(id:string,p:V,s:V,anchor:V,faceFeatures=true){
  const corners:P[]=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push(this.project([p[0]+x*s[0]/2,p[1]+y*s[1]/2,p[2]+z*s[2]/2]));
  if(corners.some(q=>q.z<=.09))return;
  const idx=this.ids.push(id)-1,depth=Math.min(...corners.map(q=>q.z));
  this.raster(Math.min(...corners.map(q=>q.x))-PAD,Math.min(...corners.map(q=>q.y))-PAD,Math.max(...corners.map(q=>q.x))+PAD,Math.max(...corners.map(q=>q.y))+PAD,(_,__,ix,iy)=>this.set(ix,iy,idx,depth));
  if(!faceFeatures)return;
  if(id==="hoist-drum"){
   // Actual cylinder is horizontal: select its end face, not a box corner.
   this.feature(id,"drum-front",anchor,[1,0,0],"drum end face");
   this.feature(id,"drum-back",[p[0]-.175,p[1],p[2]],[-1,0,0],"drum end face");return;
  }
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
   const normal:V=[0,0,0];normal[axis]=sign;
   for(const shift of [-.28,0,.28]){
    const q=[...p] as V,other=(axis+1)%3;q[axis]+=sign*s[axis]/2;q[other]+=shift*s[other];
    this.feature(id,"face-"+axis+"-"+sign+"-"+shift,q,normal,"box surface");
   }
  }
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
  const owner=this.ownerAt(a.p.x,a.p.y),idx=(this.idIndex.get(a.id)??-3);
  // Conservative ownership: never accept a point belonging to another member or empty cell.
  return owner===idx;
 }
 routeClear(path:XY[],target:string,r:Rect){
  const own=(this.idIndex.get(target)??-3);let walked=0,exited=false;
  const limit=target.startsWith("jack-")?145:target.startsWith("foot-")||target.startsWith("panel-")?86:50;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],l=dist(a,b),n=Math.max(1,Math.ceil(l/4));
   for(let k=0;k<=n;k++){
    const t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,owner=this.ownerAt(x,y);
    if(x>r.x+2&&x<r.x+r.w-2&&y>r.y-5&&y<r.y+r.h-13)return false;
    if(owner===-1)exited=true;
    else if(owner!==own||exited||walked+l*t>limit)return false;
   }
   walked+=l;
  }
  return true;
 }
}
type Slot={id:string;rect:Rect};
type Track={slot:Slot;target:string;anchorKey:string;dock:"left"|"right";route:number;count:number;cost:number};
const RANGES=[0,118,240,336,505,640,726,850,1004,1148,1266,1382,1498,1632,1773].map(x=>x*FPS_FACTOR);
const MIN_LINE=30*FPS_FACTOR,FADE=5*FPS_FACTOR;
function slots(c:SceneContext):Slot[]{
 // Compact panels with dedicated insets. Their entire opaque footprint is audited.
 const width=Math.max(272,c.main.length*(c.style==="metric"?43:21)+36,c.sub.length*13.7+36),height=c.style==="metric"?136:146;
 const free=W-115-width-54;
 const xs=[["L",54],["LM",54+free*.25],["C",54+free*.5],["RM",54+free*.75],["R",54+free]] as [string,number][];
 return xs.flatMap(([k,x])=>[212,330,460,590,720,850,980,1110,1240,1370,1500,1570].map(y=>({id:k+"-"+y,rect:{x,y,w:width,h:height}}))).filter(s=>s.rect.x>=48&&s.rect.x+s.rect.w<=W-95&&s.rect.y+s.rect.h<1735);
}
const length=(p:XY[])=>p.slice(1).reduce((n,b,i)=>n+dist(p[i],b),0);
function route(a:XY,r:Rect,dock:"left"|"right",n:number):XY[]{
 const end:XY=[dock==="left"?r.x:r.x+r.w,r.y+r.h-7],stem:XY=[end[0]+(dock==="left"?-24:24),end[1]];
 const elbow:XY=[stem[0],a[1]];
 const midX=a[0]+(stem[0]-a[0])*.57,midY=a[1]+(stem[1]-a[1])*.62;
 // Same topology for the entire track. Last segment docks exactly on label baseline.
 if(n===0)return [a,stem,end];
 if(n===1)return [a,elbow,stem,end];
 if(n===2)return [a,[a[0],midY],[stem[0],midY],stem,end];
 if(n===3)return [a,[midX,a[1]],[midX,stem[1]],stem,end];
 return [a,[a[0]+(stem[0]-a[0])*.42,stem[1]],stem,end];
}
const preferredRoutes=(style:Style):number[]=>style==="ring"?[0,4,1,3,2]:style==="bracket"?[1,3,2,0,4]:style==="datum"||style==="rail"?[3,1,4,0,2]:style==="angle"||style==="flow"?[4,0,3,1,2]:style==="reticle"||style==="mechanism"?[2,1,3,4,0]:[1,4,3,0,2];
function anchorOK(a:Anchor,c:SceneContext){return [...c.prefix,...c.fallback].some(q=>a.id.startsWith(q));}
function candidate(screen:Screen,c:SceneContext,t:Track){
 const a=screen.anchorByKey.get(t.anchorKey);
 if(!a||!anchorOK(a,c)||!screen.visible(a)||!screen.clearRect(t.slot.rect))return null;
 const q:XY=[a.p.x,a.p.y],path=route(q,t.slot.rect,t.dock,t.route);
 const len=length(path);
 if(len<30||len>550||!screen.routeClear(path,a.id,t.slot.rect))return null;
 return {path,anchor:q,target:a.id,anchorWorld:a.world,featureKey:a.key,surface:a.surface};
}
function runs<T>(a:(T|null)[],min:number){
 const out:{start:number;end:number}[]=[];
 for(let i=0;i<a.length;){if(!a[i]){i++;continue;}let j=i+1;while(j<a.length&&a[j])j++;if(j-i>=min)out.push({start:i,end:j});i=j;}
 return out;
}
function choose(c:SceneContext,screens:Screen[]){
 const sl=slots(c).map(s=>({s,valid:screens.map(x=>x.clearRect(s.rect))})).map(v=>({...v,coverage:v.valid.filter(Boolean).length}));
 const maxCov=Math.max(...sl.map(s=>s.coverage));
 // Keep a single safe editorial label slot per beat; rank line coverage within
 // slots that remain clear. Do not trade away legibility just for a pointer.
 const candidates=sl.filter(v=>v.coverage>=maxCov-3&&v.coverage>0).sort((a,b)=>b.coverage-a.coverage).slice(0,22);
 if(!candidates.length)return {slot:null,tracks:[] as {t:Track;frames:ReturnType<typeof candidate>[];runs:{start:number;end:number}[];score:number}[]};
 const proposed=new Map<string,Track>();
 const ordered=preferredRoutes(c.style);
 const add=(s:Slot,a:Anchor,dock:"left"|"right",n:number,cost:number)=>{
  const key=s.id+"|"+a.key+"|"+dock+"|"+n;
  const old=proposed.get(key);
  if(old){old.count++;old.cost+=cost;}else proposed.set(key,{slot:s,target:a.id,anchorKey:a.key,dock,route:n,count:1,cost});
 };
 // Sample only to nominate tracks. Every retained path is revalidated on every frame.
 for(let f=0;f<screens.length;f+=6*FPS_FACTOR){
  const sc=screens[f],anchors=sc.anchors.filter(a=>anchorOK(a,c)&&sc.visible(a));
  for(const {s,valid} of candidates){
   if(!valid[f])continue;
   const r=s.rect;
   const closest=anchors.map(a=>{
    const dock:"left"|"right"=a.p.x<r.x+r.w/2?"left":"right";
    const end:XY=[dock==="left"?r.x:r.x+r.w,r.y+r.h-7];
    return {a,dock,score:dist([a.p.x,a.p.y],end)+(c.prefix.some(q=>a.id.startsWith(q))?0:180)};
   }).sort((a,b)=>a.score-b.score).slice(0,28);
   for(const {a,dock} of closest)for(const n of ordered){
    const path=route([a.p.x,a.p.y],r,dock,n),len=length(path);
    if(len<30||len>550||!sc.routeClear(path,a.id,r))continue;
    add(s,a,dock,n,len+ordered.indexOf(n)*18+(c.prefix.some(q=>a.id.startsWith(q))?0:180));
   }
  }
 }
 const nominated=[...proposed.values()].sort((a,b)=>b.count-a.count||a.cost/a.count-b.cost/b.count).slice(0,50);
 const tracks=nominated.map(t=>{
  const frames=screens.map(s=>candidate(s,c,t)),rr=runs(frames,MIN_LINE),coverage=rr.reduce((n,r)=>n+r.end-r.start,0),longest=Math.max(0,...rr.map(r=>r.end-r.start));
  const score=longest*4+coverage-rr.length*25-t.cost/t.count*.20;
  return {t,frames,runs:rr,score};
 }).filter(t=>t.runs.length>0).sort((a,b)=>b.score-a.score);
 const best=tracks[0];
 return {slot:best?best.t.slot:candidates[0].s,tracks:best?tracks.filter(x=>x.t.slot.id===best.t.slot.id&&x.t.dock===best.t.dock):[]};
}
export function makePlan(){
 const frames:(Layout|null)[]=Array(PILOT_FRAMES).fill(null);
 const spans:{key:string;start:number;end:number;target:string;style:Style;slot:string;route:number}[]=[];
 const segments:{key:string;style:Style;label:number;line:number;length:number}[]=[];
 let maxDockError=0,maxAnchorError=0,unsafe=0,semanticErrors=0,ownerErrors=0,maxProjectionError=0,maxLength=0,routeLengthSum=0;
 for(let k=1;k<RANGES.length;k++){
  const start=RANGES[k-1],end=RANGES[k],c=context(start/FPS_FACTOR),screens=Array.from({length:end-start},(_,i)=>new Screen((start+i)/FPS_FACTOR));
  const {slot,tracks}=choose(c,screens);if(!slot){segments.push({key:c.key,style:c.style,label:0,line:0,length:end-start});continue;}
  // Fixed label placement, with deliberate contextual typography even when a safe
  // leader is unavailable. A leader NEVER teleports or reuses an invalid path.
  const safe=screens.map(sc=>sc.clearRect(slot.rect)?true:null);
  for(const r of runs(safe,8*FPS_FACTOR))for(let f=r.start;f<r.end;f++){
   frames[start+f]={key:c.key,style:c.style,mode:"text",main:c.main,sub:c.sub,rect:slot.rect,path:[],alpha:Math.min(1,(f-r.start+1)/FADE,(r.end-f)/FADE),lineAlpha:0,slot:slot.id,dock:"left"};
  }
  // Prefer one persistent route. Only a long disjoint run may use an alternate
  // same-context anchor; reserve a quiet gap rather than flickering between lines.
  const occupied=Array(end-start).fill(false) as boolean[];
  const chosenDock=tracks[0]?.t.dock??"left";
  for(let i=start;i<end;i++){const p=frames[i];if(p)p.dock=chosenDock;}
  // One stable target and one uninterrupted span per shot; no line jumping between objects.
  for(const track of tracks.slice(0,1)){
   const viable=track.frames.map((q,i)=>q&&frames[start+i]&&!occupied[i]&&!occupied[Math.max(0,i-1)]&&!occupied[Math.min(occupied.length-1,i+1)]?q:null);
   for(const r of runs(viable,MIN_LINE).sort((a,b)=>(b.end-b.start)-(a.end-a.start)).slice(0,1)){
    for(let i=r.start;i<r.end;i++){
     const v=viable[i]!,prior=frames[start+i]!;
     const endPt=v.path[v.path.length-1],dockPt:XY=[track.t.dock==="left"?slot.rect.x:slot.rect.x+slot.rect.w,slot.rect.y+slot.rect.h-7];
     maxDockError=Math.max(maxDockError,dist(endPt,dockPt));maxAnchorError=Math.max(maxAnchorError,dist(v.path[0],v.anchor));
     if(!screens[i].routeClear(v.path,v.target,slot.rect))unsafe++;
     const sc=screens[i],a=sc.anchorByKey.get(v.featureKey);
     if(!a||!anchorOK(a,c))semanticErrors++;
     if(!a||!sc.visible(a))ownerErrors++;
     const projection=sc.project(v.anchorWorld);
     maxProjectionError=Math.max(maxProjectionError,dist([projection.x,projection.y],v.path[0]));
     const l=length(v.path);maxLength=Math.max(maxLength,l);routeLengthSum+=l;
     frames[start+i]={...prior,mode:"line",path:v.path,anchor:v.anchor,anchorWorld:v.anchorWorld,featureKey:v.featureKey,surface:v.surface,target:v.target,dock:track.t.dock,route:track.t.route,lineAlpha:Math.min(1,(i-r.start+1)/FADE,(r.end-i)/FADE)};
     occupied[i]=true;
    }
    spans.push({key:c.key,start:start+r.start,end:start+r.end-1,target:track.t.anchorKey,style:c.style,slot:slot.id,route:track.t.route});
   }
  }
  segments.push({key:c.key,style:c.style,label:frames.slice(start,end).filter(Boolean).length,line:occupied.filter(Boolean).length,length:end-start});
 }
 const hidden=frames.filter(x=>!x).length,anchored=frames.filter(x=>x?.mode==="line").length,text=PILOT_FRAMES-hidden-anchored;
 const minSpan=spans.length?Math.min(...spans.map(r=>r.end-r.start+1)):0;
 const styleCounts:Record<string,number>={};for(const s of segments)styleCounts[s.style]=(styleCounts[s.style]??0)+s.line;
 let maxAnchorStep=0,maxRouteVertexStep=0;
 for(let f=1;f<PILOT_FRAMES;f++){
  const a=frames[f-1],b=frames[f];
  if(a?.anchor&&b?.anchor&&a.key===b.key&&a.target===b.target&&a.route===b.route&&a.slot===b.slot&&a.dock===b.dock){
   maxAnchorStep=Math.max(maxAnchorStep,dist(a.anchor,b.anchor));
   a.path.forEach((q,i)=>{if(b.path[i])maxRouteVertexStep=Math.max(maxRouteVertexStep,dist(q,b.path[i]));});
  }
 }
 if(unsafe||semanticErrors||ownerErrors||maxProjectionError>1e-6||maxAnchorError>1e-6||maxDockError>1e-6||(spans.length>0&&minSpan<MIN_LINE))throw Error("Invalid annotation continuity or unsafe proxy route");
 return {frames,stats:{hidden,anchored,text,minimum_line_run:minSpan,track_spans:spans.length,styles_with_line:Object.values(styleCounts).filter(n=>n>0).length,style_counts:styleCounts,unsafe_proxy_routes:unsafe,semantic_target_errors:semanticErrors,projected_owner_errors:ownerErrors,surface_anchor_frames:anchored,max_surface_projection_error_px:maxProjectionError,max_route_length_px:maxLength,mean_route_length_px:anchored?routeLengthSum/anchored:0,max_anchor_error_px:maxAnchorError,max_dock_error_px:maxDockError,max_anchor_step_px:maxAnchorStep,max_route_vertex_step_px:maxRouteVertexStep,segments,spans}};
}
