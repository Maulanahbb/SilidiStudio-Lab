/**
 * Offline, deterministic callout authoring from actual Blender GLB mesh surfaces.
 * Fixed world/local point per shot; ray tests on every output frame.
 * Analytic primitives mirror the stage and are explicitly proxy geometry.
 * Label/route clearance is sampled, not a pixel-perfect rendered occlusion mask.
 */
import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {computeBoundsTree,acceleratedRaycast} from "three-mesh-bvh";
import {readFileSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {mechanics,cameraAt,cuts,total,H,HEIGHT,ease} from "../src/episodes/CraneModel.ts";
globalThis.self??=globalThis;
globalThis.ProgressEvent??=class ProgressEvent extends Event{constructor(t,o={}){super(t);Object.assign(this,o);}};
THREE.BufferGeometry.prototype.computeBoundsTree=computeBoundsTree;
THREE.Mesh.prototype.raycast=acceleratedRaycast;
const props=JSON.parse(readFileSync(process.argv[2],"utf8")),dir=resolve(process.argv[3]),out=resolve(process.argv[4]);
if(props.variant!=="C")throw Error("only approved C detail pilot");
const cache=JSON.parse(readFileSync(resolve(dir,"settle.json"),"utf8")).offsets,N=total(props),ranges=cuts(props);
const loader=new GLTFLoader(),root=new THREE.Group(),critical=[],background=[],groups={},primitive={};
async function glb(name){const b=readFileSync(resolve(dir,name+".glb"));return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"")).scene;}
const [mast,cage,head]=await Promise.all(["mast","cage","head"].map(glb));
function register(mesh,id,array){mesh.userData.owner=id;mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();if(!mesh.geometry.boundsTree)mesh.geometry.computeBoundsTree();array.push(mesh);}
function instance(asset,id){const g=asset.clone(true);root.add(g);g.traverse(m=>{if(m.isMesh)register(m,id,critical);});groups[id]=g;return g;}
for(let i=0;i<5;i++)instance(mast,"mast"+i).position.set(0,.15+i*HEIGHT,0);
instance(mast,"load");instance(cage,"cage");instance(head,"head");
const mat=new THREE.MeshBasicMaterial({side:THREE.FrontSide}),boxgeo=new THREE.BoxGeometry(1,1,1),cylgeo=new THREE.CylinderGeometry(1,1,1,20),beamgeo=new THREE.CylinderGeometry(1,1,1,8),torusgeo=new THREE.TorusGeometry(.09,.027,8,20,Math.PI*1.55);
function part(id,geo=boxgeo,array=critical){const m=new THREE.Mesh(geo,mat);root.add(m);register(m,id,array);primitive[id]=m;return m;}
function set(id,p,s){const m=primitive[id];m.position.set(...p);m.scale.set(...s);m.visible=true;}
function box(id,p,s,array=critical){part(id,boxgeo,array);set(id,p,s);}
function beam(id,a,b,r){const m=primitive[id],v=new THREE.Vector3(...a),z=new THREE.Vector3(...b),d=z.clone().sub(v),l=Math.max(.001,d.length());m.position.copy(v.add(z).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.scale.set(r,l,r);m.visible=true;}
box("support",[-1.15,H-2.95,0],[.50,.22,1.62]);
part("hydraulic-body",cylgeo);set("hydraulic-body",[-1.14,H-2.95+.53,0],[.175,1.06,.175]);
part("hydraulic-rod",cylgeo);part("rod-cap");
for(const sign of [-1,1]){part("rail"+sign);part("rail-stop"+sign);part("shoe"+sign);part("sling"+sign,beamgeo);for(const x of [-1,1])part("lock"+x+":"+sign);}
part("trolley");part("cable",beamgeo);part("hook");part("hook-ring",torusgeo);primitive["hook-ring"].rotation.y=Math.PI/2;
// Occluders: the actual large building/floor proxy volumes and foundations.
// Background is included in target visibility, not counted as protected machinery for label placement.
box("ground",[0,-.17,0],[80,.32,80],background);box("base",[0,.075,0],[4.4,.15,4.4],background);
for(let i=0;i<5;i++){
 box("floor"+i,[-9,.10+2.35*i,-9.5],[8,.20,7.5],background);
 for(const x of [-3.6,0,3.6])for(const z of [-3.3,3.3])box("column"+i+":"+x+":"+z,[-9+x,1.22+2.35*i,-9.5+z],[.29,2.25,.29],background);
}
for(let i=0;i<18;i++){const t=i*2.39996,r=26+(i%4)*6,h=4+(i*7%13);box("city"+i,[Math.cos(t)*r,h/2,Math.sin(t)*r],[3.6+(i%3)*1.5,h,4.2],background);}
const cam=new THREE.PerspectiveCamera(40,1080/1920,.08,180),ray=new THREE.Raycaster();ray.firstHitOnly=true;
let live=[],all=[],s,frame=-1;
function update(f){if(f===frame)return;frame=f;s=mechanics(f,props,cache);const a=cameraAt(f,props);cam.position.set(...a.p);cam.fov=a.fov;cam.lookAt(...a.q);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 groups.load.position.set(s.loadX,s.loadY,0);groups.cage.position.set(0,s.head,0);groups.head.position.set(0,s.head,0);
 const bottom=H-2.95,top=s.head-.31,railY=s.head-HEIGHT-.05,rx=3.25+2.7*s.railRetract;
 set("hydraulic-rod",[-1.14,(bottom+.98+top)/2,0],[.078,Math.max(.001,top-(bottom+.98)),.078]);
 set("rod-cap",[-1.14,top,0],[.29,.22,.34]);
 for(const sign of [-1,1]){
  set("rail"+sign,[(rx-.85)/2,railY,sign*.97],[rx+.85,.10,.13]);set("rail-stop"+sign,[rx-.19,railY-.14,sign*.97],[.22,.27,.21]);
  set("shoe"+sign,[s.loadX,s.loadY-.025,sign*.86],[.45,.05,.23]);primitive["shoe"+sign].visible=s.scene>=1&&(s.scene>1||s.progress(1,0)===1)&&(s.slide<1||s.settle<1);
  beam("sling"+sign,[3.25,s.hookY-.16,0],[3.25,s.loadY+HEIGHT,sign*.65],.016);primitive["sling"+sign].visible=s.parked<.001&&s.slide===0;
  for(const x of [-1,1]){set("lock"+x+":"+sign,[x*.72,H+.035,sign*.72],[.295,.085,.295]);primitive["lock"+x+":"+sign].visible=s.secured>.001;}
 }
 set("trolley",[3.25,s.head+1.12,0],[.43,.27,.91]);beam("cable",[3.25,s.head+1.02,0],[3.25,s.hookY+.06,0],.022);
 set("hook",[3.25,s.hookY,0],[.27,.20,.21]);set("hook-ring",[3.25,s.hookY-.13,0],[1,1,1]);
 root.updateMatrixWorld(true);live=critical.filter(m=>m.visible);all=[...live,...background];
}
const project=v=>{const q=v.clone().project(cam);return [(q.x+1)*540,(1-q.y)*960,q.z];};
function hit(x,y,withBG=false){ray.setFromCamera(new THREE.Vector2(x/540-1,1-y/960),cam);return ray.intersectObjects(withBG?all:live,false)[0];}

import {connectedMotion} from "../src/episodes/CraneConnectedMotion.ts";
// Locked Macro V1/kinetic anchor cache. Only the callout overlay may change.
const source=resolve(process.argv[5]);
const old=JSON.parse(readFileSync(resolve(source,"detail-callouts.json"),"utf8")).frames;
const previous=JSON.parse(readFileSync(resolve(source,"detail-callout-audit.json"),"utf8"));
if(N!==3380||old.length!==N||old.filter(Boolean).length!==2526||previous.anchoredShots!==10||previous.connectedShots!==10)throw Error("Locked input mismatch");
const owners=new Map(previous.shots.map(q=>[q.shot,q.owner]));
// Editorial text is tied to the locked C narration and actual target owner.
// No new dimensions, load ratings, or operational instructions.
const copy={
 1:["MODUL BAJA","Menambah tinggi menara","STRUKTUR"],
 2:["SEGMEN BARU","Diangkat ke puncak","PENGANGKATAN"],
 3:["TROLI PENGANGKAT","Mengatur posisi kait","MEKANISME"],
 4:["SILINDER HIDROLIK","Mendorong bagian atas","GAYA DORONG"],
 5:["RANGKA PEMANJAT","Menuntun gerak naik","PENOPANG"],
 6:["REL PEMASUKAN","Menuntun modul ke celah","JALUR MODUL"],
 7:["MODUL BERGESER","Mengisi ruang baru","PERGERAKAN"],
 8:["BIDANG SAMBUNGAN","Segmen baru bertemu lama","KONTAK"],
 9:["SAMBUNGAN MENARA","Meneruskan beban ke bawah","JALUR BEBAN"],
 10:["MENARA BERTAMBAH","Satu modul lebih tinggi","HASIL"]
};

// Vary the reference card composition rather than force a header-only layout.
// Maul explicitly permits modest overlap; anchor protection is still mandatory.
// Choose a stable card direction, size, and route for the entire shot.
const round=v=>Math.round(v*100)/100,pt=p=>p.map(round),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const bounds={left:58,right:954,top:270,bottom:1492};
const preferred={1:["R","B","L","T"],2:["L","T","R","B"],3:["L","T","B","R"],4:["R","L","T","B"],5:["T","L","R","B"],6:["B","R","L","T"],7:["L","T","R","B"],8:["R","T","B","L"],9:["T","R","L","B"],10:["B","L","T","R"]};
const widths={1:342,2:366,3:370,4:390,5:376,6:366,7:346,8:394,9:410,10:366};
function makeBar(a,q,mid){
 const z=q.mode==="tracked"?a:mid,w=q.w,h=q.h,g=q.gap;
 let x,y;
 if(q.edge==="L"||q.edge==="R"){
  x=q.edge==="L"?z[0]+g:z[0]-g-w;y=z[1]-h/2+q.offset;
 }else{
  x=z[0]-w/2+q.offset;y=q.edge==="T"?z[1]+g:z[1]-g-h;
 }
 x=round(clamp(x,bounds.left,bounds.right-w));y=round(clamp(y,bounds.top,bounds.bottom-h));
 // The dock stays on the actual edge, away from rounded corners.
 const dock=q.edge==="L"?[x,round(y+h/2)]:q.edge==="R"?[x+w,round(y+h/2)]:q.edge==="T"?[round(x+w*.5),y]:[round(x+w*.5),y+h];
 return {x,y,w,h,dock:pt(dock),edge:q.edge,placement:"local"};
}
function safeBar(a,b,approach=30){
 const [x,y]=a;
 const dx=Math.max(b.x-x,0,x-b.x-b.w),dy=Math.max(b.y-y,0,y-b.y-b.h);
 if(Math.hypot(dx,dy)<32)return false;
 if(b.edge==="L"&&x>b.x-approach||b.edge==="R"&&x<b.x+b.w+approach||b.edge==="T"&&y>b.y-approach||b.edge==="B"&&y<b.y+b.h+approach)return false;
 return b.x>=bounds.left&&b.x+b.w<=bounds.right+.01&&b.y>=bounds.top&&b.y+b.h<=bounds.bottom+.01;
}
function route(a,b,style){
 const d=b.dock;
 if(!safeBar(a,b))return null;
 if(style===0)return [a,d];
 const horizontal=b.edge==="L"||b.edge==="R",sign=b.edge==="L"||b.edge==="T"?-1:1;
 const e=horizontal?[d[0]+sign*24,d[1]]:[d[0],d[1]+sign*24];
 if(distance(a,e)<6)return [a,d];
 return [a,pt(e),d];
}
function measure(r,b,owner,step){
 let line=0,other=0,target=0,all=0,own=0,count=0;
 for(let j=1;j<r.length;j++){
  const a=r[j-1],z=r[j],l=distance(a,z),n=Math.max(1,Math.ceil(l/step));line+=l;
  for(let k=0;k<n;k++){
   const t=(k+.5)/n,x=a[0]+(z[0]-a[0])*t,y=a[1]+(z[1]-a[1])*t;
   if(x>b.x+.01&&x<b.x+b.w-.01&&y>b.y+.01&&y<b.y+b.h-.01)return null;
   const h=hit(x,y);
   if(h){if(h.object.userData.owner===owner)target+=l/n;else other+=l/n;}
  }
 }
 if(line<30||line>360)return null;
 // Sample box area. Prefer empty space, but partial overlap is not a rejection.
 for(let i=0;i<11;i++)for(let j=0;j<5;j++){
  const h=hit(b.x+b.w*(i+.5)/11,b.y+b.h*(j+.5)/5);count++;
  if(h){all++;if(h.object.userData.owner===owner)own++;}
 }
 return {line,other,target,occupancy:all/count,own:own/count,score:line+other*1.4+target*.2+all/count*92+own/count*220+(r.length-2)*12};
}
function evalFrame(f,q,mid,owner,step=12){
 const a=old[f].anchor,b=q.reference?old[f].bar:makeBar(a,q,mid);
 // Exact shot-02 reference has minimum horizontal separation 22.62px
 // but actual point-to-card distance remains safe (diagonal leader).
 // Reuse only the approved cached bar/route; keep 30px for every new layout.
 if(!safeBar(a,b,q.reference?20:30))return null;
 const r=q.reference?old[f].route:route(a,b,q.style);
 if(!r||r.length<2||r.length>4||distance(r[0],a)>.02||distance(r.at(-1),b.dock)>.02)return null;
 const m=measure(r,b,owner,step);
 return m?{f,b,r,...m}:null;
}
const frames=Array(N).fill(null),audit=[],edges={L:0,R:0,T:0,B:0};
let mismatch=0,detached=0,connected=0,readable=0,totalLength=0,totalOther=0,totalOcc=0,overlapFrames=0,barOverlapFrames=0,maxLeader=0,maxBarStep=0,maxRouteStep=0;
for(let shot=1;shot<=10;shot++){
 const ids=old.map((p,f)=>p?.shot===shot?f:-1).filter(f=>f>=0),owner=owners.get(shot);
 if(!ids.length||!owner||!copy[shot])throw Error("Missing shot "+shot);
 const mid=old[ids[Math.floor(ids.length/2)]].anchor,order=preferred[shot];
 const sample=[0,.12,.26,.40,.55,.70,.85,1].map(t=>ids[Math.floor((ids.length-1)*t)]);
 const choices=[];
 // Shot 02 is the exact callout Maul selected in the screenshot.
 if(shot===2)choices.push({reference:true,edge:old[ids[0]].bar.edge,mode:"fixed",score:0});
 else{
  for(const edge of order)for(const mode of ["fixed","tracked"])for(const gap of [48,82,120])for(const offset of [-115,-55,0,55,115])for(const style of [0,1]){
   const q={edge,mode,gap,offset,style,w:widths[shot],h:98,reference:false};
   let score=0,ok=true;
   for(const f of sample){
    update(f);const v=evalFrame(f,q,mid,owner,17);if(!v){ok=false;break;}score+=v.score;
   }
   if(ok)choices.push({...q,score:score/sample.length+order.indexOf(edge)*25+edges[edge]*20+(mode==="tracked"?18:0)});
  }
  choices.sort((a,b)=>a.score-b.score);
 }
 // Compare across directions, then check the best candidate on every frame.
 const top=shot===2?choices:order.flatMap(edge=>choices.filter(q=>q.edge===edge).slice(0,5));
 let best=null;
 for(const q of top){
  const records=[];let sum=0,ok=true;
  for(const f of ids){
   update(f);const v=evalFrame(f,q,mid,owner,9);
   if(!v){ok=false;break;}records.push(v);sum+=v.score;
  }
  if(!ok)continue;
  const score=sum/ids.length+(shot===2?0:order.indexOf(q.edge)*25+edges[q.edge]*20+(q.mode==="tracked"?18:0));
  if(!best||score<best.score)best={q,records,score};
 }
 if(!best)throw Error("No stable local connected card in shot "+shot+"; candidates="+choices.length+"; reference="+(shot===2));
 edges[best.q.edge]++;
 let length=0,other=0,occ=0,own=0,blocked=0,barBlocked=0,full=0,maxLength=0,prev=null;
 for(const v of best.records){
  const {f,b,r}=v,p=old[f];update(f);
  const h=hit(p.anchor[0],p.anchor[1],true);
  if(!h||h.object.userData.owner!==owner)mismatch++;
  const [title,sub,tag]=copy[shot],result={shot,anchor:p.anchor,route:r.map(pt),bar:b,title,sub,tag,kind:p.kind,alpha:p.alpha,draw:p.draw,age:p.age,remaining:p.remaining};
  const m=connectedMotion(result);
  if((m.bar>0||m.title>0||m.sub>0)&&m.line!==1)detached++;
  if(m.title===1&&m.sub===1&&m.opacity>.95){full++;readable++;}
  if(v.other>.01){blocked++;overlapFrames++;}
  if(v.occupancy>0){barBlocked++;barOverlapFrames++;}
  if(prev&&prev.f===f-1){
   maxBarStep=Math.max(maxBarStep,distance([prev.b.x,prev.b.y],[b.x,b.y]));
   if(prev.r.length===r.length)for(let j=0;j<r.length;j++)maxRouteStep=Math.max(maxRouteStep,distance(prev.r[j],r[j]));
  }
  prev=v;length+=v.line;other+=v.other;occ+=v.occupancy;own+=v.own;
  maxLength=Math.max(maxLength,v.line);maxLeader=Math.max(maxLeader,v.line);
  if(shot===2&&JSON.stringify(result)!==JSON.stringify(p)){
   // Compare substantive fields, ignoring property insertion order.
   for(const key of ["anchor","route","bar","title","sub","tag","kind","alpha","draw","age","remaining"]){if(JSON.stringify(result[key])!==JSON.stringify(p[key]))throw Error("Reference changed "+f+" "+key);}
  }
  frames[f]=result;connected++;
 }
 if(full<60)throw Error("Insufficient readable dwell in shot "+shot);
 totalLength+=length;totalOther+=other;totalOcc+=occ;
 audit.push({shot,owner,title:copy[shot][0],edge:best.q.edge,mode:best.q.mode,referencePreserved:!!best.q.reference,connectedFrames:ids.length,fullyReadableFrames:full,meanLeaderPixels:round(length/ids.length),maxLeaderPixels:round(maxLength),meanOtherTracePixels:round(other/ids.length),otherGeometryHairlineFrames:blocked,barOverlapFrames:barBlocked,meanBarMachineOverlap:round(occ/ids.length),meanBarTargetOverlap:round(own/ids.length),representativeBar:best.records[Math.floor(best.records.length/2)].b});
 console.log("VARIED SHOT",JSON.stringify(audit.at(-1)));
}
const previousMeanOther=previous.shots.reduce((n,q)=>n+q.meanOtherGeometryTracePixels*q.connectedFrames,0)/2526;
const report={frames:N,anchoredShots:audit.length,connectedShots:audit.length,connectedFrames:connected,anchorMismatch:mismatch,detachedTextFrames:detached,fullyReadableFrames:readable,localLabelShots:audit.length,localLabelFrames:connected,headerLabelShots:0,edgeDistribution:edges,distinctDockEdges:Object.values(edges).filter(n=>n>0).length,referenceShot2Preserved:audit[1]?.referencePreserved,meanLeaderPixels:round(totalLength/connected),maxLeaderLengthPixels:round(maxLeader),previousMaxLeaderLengthPixels:previous.maxLeaderLengthPixels,meanOtherGeometryTracePixels:round(totalOther/connected),previousMeanOtherGeometryTracePixels:round(previousMeanOther),otherGeometryHairlineFrames:overlapFrames,barOverlapFrames,meanBarMachineOverlap:round(totalOcc/connected),maxBarStepPixels:round(maxBarStep),maxRouteStepPixels:round(maxRouteStep),shots:audit,policy:"All bars local, varied by composition, including top/bottom/side docking. Exact screenshot-reference shot 02 kept. Intentional limited overlay allowed; avoid covering anchor, title region, bottom diagrams and unrelated structure where possible. Stable placement family per shot; no more than two bends; continuous leader ends at bar.",limitations:"Sampled projected machine ray/occupancy proxies, not pixel-perfect occlusion. Partial coverage is permitted by Maul; human visual review required."};
writeFileSync(resolve(out,"detail-callouts.json"),JSON.stringify({frames}));
writeFileSync(resolve(out,"detail-callout-audit.json"),JSON.stringify(report,null,2));
if(mismatch||detached||connected!==2526||audit.length!==10||!report.referenceShot2Preserved||report.distinctDockEdges<3||maxLeader>360.01||maxBarStep>2.1)throw Error("VARIED QA gate "+JSON.stringify(report));
console.log("VARIED QA",JSON.stringify(report));
