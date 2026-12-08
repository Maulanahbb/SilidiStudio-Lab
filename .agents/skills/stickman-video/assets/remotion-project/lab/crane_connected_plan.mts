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
if(N!==3380||old.length!==N||old.filter(Boolean).length!==2526||previous.anchoredShots!==10)throw Error("Locked input mismatch");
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
const round=v=>Math.round(v*100)/100,pt=p=>p.map(round);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inside=(x,y,b)=>x>b.x+.02&&x<b.x+b.w-.02&&y>b.y+.02&&y<b.y+b.h-.02;
const candidates=[];
for(const edge of ["L","R"])for(const y of [278,392,506,620,734,848,962,1076,1190,1304,1400]){
 const w=366,h=98,x=edge==="R"?58:954-w;
 candidates.push({x,y,w,h,edge,placement:"local",dock:[edge==="R"?x+w:x,y+49]});
}
// Header is a reserved graphics rail above the locked camera's critical focus
// envelope. It is not claimed to be empty of all background crane geometry.
// It guarantees room for a real text bar when no safe local slot exists.
for(const x of [58,235,430])for(const ratio of [.20,.50,.80]){
 const w=510,h=98,y=146;
 candidates.push({x,y,w,h,edge:"B",placement:"header",dock:[round(x+w*ratio),y+h]});
}
function occupancy(b){
 let protectedHits=0,n=0;
 for(let x=b.x-3;x<=b.x+b.w+3;x+=23)for(let y=b.y-3;y<=b.y+b.h+3;y+=17){n++;if(hit(x,y))protectedHits++;}
 for(const x of [b.x-3,b.x+b.w+3])for(const y of [b.y-3,b.y+b.h+3]){n++;if(hit(x,y))protectedHits++;}
 return protectedHits/n;
}
// Each route is a single continuous polyline from actual anchor to actual dock.
// Use stable route family and fixed bar placement throughout a shot.
function makeRoute(a,b,style){
 const [x,y]=a,[dx,dy]=b.dock;
 let r;
 if(b.edge==="B"){
  if(y<=dy+1)return null;
  const sy=y-dy,sx=x-dx;
  if(style===0)r=[a,b.dock];
  else if(style===1)r=[a,[x,dy+Math.min(60,sy*.35)],[dx,dy+Math.min(60,sy*.35)],b.dock];
  else if(style===2){const h=Math.min(Math.abs(sx),sy*.78);r=[a,[x-Math.sign(sx)*h,y-h],[dx,dy+Math.max(0,sy-h)*.35],b.dock];}
  else if(style===3)r=[a,[dx,y],[dx,dy]];
  else {const rail=style===4?62:950;r=[a,[rail,y],[rail,dy+24],[dx,dy+24],b.dock];}
 }else{
  const sign=b.edge==="R"?1:-1;
  if(sign*(x-dx)<22)return null;
  if(style===0)r=[a,b.dock];
  else if(style===1)r=[a,[dx+sign*24,dy],b.dock];
  else if(style===2)r=[a,[dx+sign*24,y],[dx+sign*24,dy],b.dock];
  else return null;
 }
 r=r.filter((q,i)=>i===0||distance(q,r[i-1])>.01);
 if(r.length<2)return null;
 if(r.some(q=>q[0]<48||q[0]>970||q[1]<146||q[1]>1505))return null;
 return r;
}
function routeCost(r,b,owner,step=13){
 let L=0,other=0,target=0,count=0;
 for(let k=1;k<r.length;k++){
  const a=r[k-1],z=r[k],l=distance(a,z),n=Math.max(1,Math.ceil(l/step));L+=l;
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,x=a[0]+(z[0]-a[0])*t,y=a[1]+(z[1]-a[1])*t;
   if(inside(x,y,b))return null;
   // Continuous hairline is an editorial overlay, not a solid obstruction.
   // Prefer background and the named target. Penalize other machine crossings.
   const h=hit(x,y);count++;
   if(h){if(h.object.userData.owner===owner)target+=l/n;else other+=l/n;}
  }
 }
 if(!count||L<3)return null;
 return {length:L,other,target,cost:L+other*13+target*1.15+(r.length-2)*14};
}
function routeOnFrame(f,b,style,owner,step=13){
 const a=old[f].anchor,r=makeRoute(a,b,style);
 if(!r)return null;
 const m=routeCost(r,b,owner,step);
 return m?{route:r,...m}:null;
}
const frames=Array(N).fill(null),audit=[];
let mismatches=0,connected=0,local=0,readable=0,detached=0,maxOther=0,overlapFrames=0,headerOver=0,maxLeader=0,maxRouteStep=0;
for(let shot=1;shot<=10;shot++){
 const owner=owners.get(shot),ids=old.map((p,f)=>p?.shot===shot?f:-1).filter(f=>f>=0);
 if(!owner||!copy[shot]||!ids.length)throw Error("Missing shot "+shot);
 const sample=[0,.1,.24,.39,.52,.68,.82,.94,1].map(t=>ids[Math.floor((ids.length-1)*t)]);
 const choices=[];
 for(const b of candidates){
  let clear=true,occ=0;
  for(const f of sample){update(f);const q=occupancy(b);occ+=q;if(b.placement==="local"&&q>0){clear=false;break;}}
  if(!clear)continue;
  for(let style=0;style<(b.edge==="B"?6:3);style++){
   let score=0,ok=true;
   for(const f of sample){update(f);const q=routeOnFrame(f,b,style,owner);if(!q){ok=false;break;}score+=q.cost;}
   if(ok)choices.push({b,style,score:score/sample.length+occ/sample.length*1000+(b.placement==="header"?90:0)});
  }
 }
 choices.sort((a,b)=>a.score-b.score);
 const top=[...choices.filter(q=>q.b.placement==="local").slice(0,5),...choices.filter(q=>q.b.placement==="header").slice(0,7)];
 // Check every frame, not merely the sample. A local bar must remain clear for
 // the entire existing visible span. Header fallback keeps focus geometry clear.
 let best=null;
 for(const q of top){
  const records=[];let ok=true,score=0,occ=0;
  for(const f of ids){
   update(f);const o=occupancy(q.b);if(q.b.placement==="local"&&o>0){ok=false;break;}
   const r=routeOnFrame(f,q.b,q.style,owner,9);
   if(!r){ok=false;break;}
   records.push({f,r,occ:o});score+=r.cost;occ+=o;
  }
  if(!ok)continue;
  score=score/ids.length+occ/ids.length*1000+(q.b.placement==="header"?90:0);
  if(!best||score<best.score)best={q,records,score};
 }
 if(!best)throw Error("No connected bar for shot "+shot);
 const b=best.q.b;
 let otherFrames=0,otherLength=0,shotMax=0,shotHeaderOverlap=0,settled=0,prevRoute=null,prevFrame=-2;
 const content=copy[shot];
 for(const rec of best.records){
  const f=rec.f,p=old[f];update(f);
  const h=hit(p.anchor[0],p.anchor[1],true);if(!h||h.object.userData.owner!==owner)mismatches++;
  const route=rec.r.route.map(pt),dock=pt(b.dock),bar={...b,dock};
  if(distance(route[0],p.anchor)>.02||distance(route.at(-1),dock)>.02)throw Error("Disconnected route "+f);
  if(p.anchor[0]>=b.x&&p.anchor[0]<=b.x+b.w&&p.anchor[1]>=b.y&&p.anchor[1]<=b.y+b.h)throw Error("Bar hides target "+f);
  if(b.placement==="local"&&rec.occ>0)throw Error("Local bar overlaps machinery "+f);
  if(b.placement==="header"&&b.y+b.h>295)throw Error("Header enters focus envelope");
  const result={shot,anchor:p.anchor,route,bar,title:content[0],sub:content[1],tag:content[2],kind:p.kind,alpha:p.alpha,draw:p.draw,age:p.age,remaining:p.remaining};
  const m=connectedMotion(result);
  if((m.bar>0||m.title>0||m.sub>0)&&m.line!==1)detached++;
  if(m.title===1&&m.sub===1&&m.opacity>.95){readable++;settled++;}
  if(rec.r.other>.01){overlapFrames++;otherFrames++;otherLength+=rec.r.other;}
  if(rec.occ>0&&b.placement==="header"){headerOver++;shotHeaderOverlap++;}
  maxOther=Math.max(maxOther,rec.r.other);shotMax=Math.max(shotMax,rec.r.other);maxLeader=Math.max(maxLeader,rec.r.length);
  if(prevRoute&&f===prevFrame+1&&prevRoute.length===route.length)for(let k=0;k<route.length;k++)maxRouteStep=Math.max(maxRouteStep,distance(prevRoute[k],route[k]));
  prevRoute=route;prevFrame=f;
  frames[f]=result;connected++;if(b.placement==="local")local++;
 }
 if(settled<60)throw Error("Text dwell shorter than one second in shot "+shot);
 audit.push({shot,owner,title:content[0],sub:content[1],placement:b.placement,bar:b,style:best.q.style,connectedFrames:ids.length,fullyReadableFrames:settled,otherGeometryHairlineFrames:otherFrames,meanOtherGeometryTracePixels:round(otherLength/ids.length),maxOtherGeometryTracePixels:round(shotMax),headerBackgroundMachineryFrames:shotHeaderOverlap});
 console.log("CONNECTED SHOT",JSON.stringify(audit.at(-1)));
}
const report={frames:N,anchoredShots:audit.length,anchorFrames:old.filter(Boolean).length,connectedFrames:connected,connectedShots:audit.length,anchorMismatch:mismatches,detachedTextFrames:detached,fullyReadableFrames:readable,localLabelFrames:local,localLabelShots:audit.filter(q=>q.placement==="local").length,headerLabelFrames:connected-local,headerLabelShots:audit.filter(q=>q.placement==="header").length,otherGeometryHairlineFrames:overlapFrames,maxOtherGeometryTracePixels:round(maxOther),headerBackgroundMachineryFrames:headerOver,maxLeaderLengthPixels:round(maxLeader),maxSameTopologyRouteStepPixels:round(maxRouteStep),shots:audit,policy:"One continuous visible leader joins each verified object anchor to one text bar. Fixed bar/route family per shot. Local text sampled clear every frame; reserved header bar stays above critical focus envelope. Thin lines may cross other geometry when unavoidable, minimized and reported; no claim of pixel-perfect no-overlap.",limitations:"Mesh ray sampling with analytic site proxies; not exhaustive raster occlusion or human playback."};
writeFileSync(resolve(out,"detail-callouts.json"),JSON.stringify({frames}));
writeFileSync(resolve(out,"detail-callout-audit.json"),JSON.stringify(report,null,2));
if(mismatches||detached||connected!==2526||audit.length!==10||frames.filter(Boolean).length!==2526)throw Error("Connected callout gate failed "+JSON.stringify(report));
console.log("CONNECTED QA",JSON.stringify(report));
