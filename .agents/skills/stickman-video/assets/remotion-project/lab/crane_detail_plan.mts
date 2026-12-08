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
const labels={
 1:{owners:["mast4"],point:()=>[.72,10.65,.72],half:[.55,.82,.55],title:"RANGKA MENARA",sub:"Modul baja berulang",tag:"STRUKTUR",kind:"bracket"},
 2:{owners:["load"],point:()=>[s.loadX+.72,s.loadY+1.20,.72],half:[.50,.97,.55],title:"SEGMEN BARU",sub:"Diangkat ke puncak",tag:"PENGANGKATAN",kind:"ring"},
 3:{owners:["hook","hook-ring","trolley"],point:()=>[3.25,s.hookY,0],half:[.50,.46,.48],title:"KAIT PENGANGKAT",sub:"Membawa modul baja",tag:"MEKANISME",kind:"ring"},
 4:{owners:["hydraulic-body","hydraulic-rod"],point:()=>[-1.14,H-2.95+1.05,0],half:[.22,.76,.22],title:"AKTUATOR HIDROLIK",sub:"Menghasilkan gaya dorong",tag:"MEKANISME",kind:"diamond"},
 5:{owners:["cage"],point:()=>[1.28,s.head-1.3,1.18],half:[.48,1.0,.54],title:"RANGKA PEMANJAT",sub:"Menuntun gerak vertikal",tag:"PENOPANG",kind:"bracket"},
 6:{owners:["rail1","rail-stop1"],point:()=>[2.55,s.head-HEIGHT-.05,.97],half:[.92,.20,.14],title:"JALUR PEMASUKAN",sub:"Menuntun segmen baru",tag:"MEKANISME",kind:"arrow"},
 7:{owners:["load"],point:()=>[s.loadX+.72,s.loadY+1.2,.72],half:[.45,.82,.50],title:"MODUL BERGESER",sub:"Masuk ke ruang baru",tag:"PERGERAKAN",kind:"arrow"},
 8:{owners:["load","mast4"],point:()=>[.72,H+.03,.72],half:[.26,.20,.26],title:"BIDANG SAMBUNGAN",sub:"Dua segmen bertemu",tag:"KONTAK",kind:"bracket"},
 9:{owners:["lock1:1","load","mast4"],point:()=>[.72,H+.04,.72],half:[.29,.21,.29],title:"SAMBUNGAN BAJA",sub:"Jalur beban permanen",tag:"STRUKTUR",kind:"diamond"},
 10:{owners:["load"],point:()=>[.72,H+1.2,.72],half:[.50,.90,.50],title:"MENARA BERTAMBAH",sub:"Satu modul lagi",tag:"HASIL",kind:"ring"}
};
const slots=[];for(const side of ["L","R"])for(const y of [216,310,410,510,610,710,810,910,1010,1110,1210,1310,1400])for(const w of [244,218])slots.push({x:side==="L"?55:958-w,y,w,h:88,side});
function boxFree(b){
 for(let x=b.x-5;x<=b.x+b.w+5;x+=22)for(let y=b.y-5;y<=b.y+b.h+5;y+=19)if(hit(x,y))return false;
 // Include boundary corners in addition to sampled interior.
 for(const x of [b.x-5,b.x+b.w+5])for(const y of [b.y-5,b.y+b.h+5])if(hit(x,y))return false;
 return true;
}
function pathFor(b,a,style){const x=b.side==="L"?b.x+b.w:b.x,y=b.y+56,sign=b.side==="L"?1:-1;
 if(sign*(a[0]-x)<18)return null;
 const start=[x,y];
 if(style===0)return [start,[x+sign*26,y],a];
 if(style===1){const xx=x+sign*Math.min(64,Math.max(22,Math.abs(a[0]-x)*.33));return [start,[xx,y],[xx,a[1]],a];}
 return [start,a];
}
const length=r=>r.slice(1).reduce((v,p,i)=>v+Math.hypot(p[0]-r[i][0],p[1]-r[i][1]),0);
function routeFree(r){const L=length(r);if(L<34||L>480)return false;
 let walked=0;
 for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],n=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(n/9));
  for(let j=1;j<=steps;j++){const t=j/steps;if(L-(walked+n*t)<17)continue;const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;if(x<48||x>970||y<218||y>1502||hit(x,y))return false;}
  walked+=n;
 }return true;
}
function anchorFor(c){
 if(!c.mesh.visible)return null;const v=c.mesh.localToWorld(c.local.clone()),p=project(v);
 if(p[2]<-1||p[2]>1||p[0]<56||p[0]>969||p[1]<242||p[1]>1485)return null;
 const h=hit(p[0],p[1],true);if(!h||h.object!==c.mesh||h.point.distanceTo(v)>.021)return null;
 return [p[0],p[1]];
}
function candidates(label){
 const center=new THREE.Vector3(...label.point()),half=label.half,lo=center.clone().sub(new THREE.Vector3(...half)),hi=center.clone().add(new THREE.Vector3(...half)),pts=[];
 for(const x of [lo.x,hi.x])for(const y of [lo.y,hi.y])for(const z of [lo.z,hi.z])pts.push(project(new THREE.Vector3(x,y,z)));
 const x0=Math.max(56,Math.min(...pts.map(x=>x[0]))),x1=Math.min(969,Math.max(...pts.map(x=>x[0]))),y0=Math.max(242,Math.min(...pts.map(x=>x[1]))),y1=Math.min(1485,Math.max(...pts.map(x=>x[1])));
 const a=[],used=new Set();
 if(x0>=x1||y0>=y1)return a;
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
  const x=x0+(x1-x0)*i/8,y=y0+(y1-y0)*j/8,h=hit(x,y,true);if(!h||!label.owners.includes(h.object.userData.owner))continue;
  const p=h.point;if(p.x<lo.x-.03||p.x>hi.x+.03||p.y<lo.y-.03||p.y>hi.y+.03||p.z<lo.z-.03||p.z>hi.z+.03)continue;
  const k=h.object.uuid+":"+p.toArray().map(v=>v.toFixed(2)).join(",");if(used.has(k))continue;used.add(k);
  a.push({mesh:h.object,local:h.object.worldToLocal(p.clone()),screen:[x,y]});
 }return a;
}
function evaluate(c,b,style){const a=anchorFor(c);if(!a||!boxFree(b))return null;const r=pathFor(b,a,style);if(!r||!routeFree(r))return null;return {anchor:a,route:r};}
// Find the FIRST visible target surface encountered by a leader originating in
// a verified empty label slot. Interior face samples are often too far inside
// a beam to route without crossing geometry. Edge samples fix that without
// relaxing the protected-machinery route rule.
function edgeCandidate(b,c,label){
 const origin=[b.side==="L"?b.x+b.w:b.x,b.y+56],end=c.screen,d=Math.hypot(end[0]-origin[0],end[1]-origin[1]);
 if(d<34||d>480)return null;
 if((b.side==="L"?1:-1)*(end[0]-origin[0])<18)return null;
 const at=t=>[origin[0]+(end[0]-origin[0])*t,origin[1]+(end[1]-origin[1])*t];
 let prior=0;
 for(let k=1;k<=Math.ceil(d/5);k++){
  const t=Math.min(1,k/Math.ceil(d/5)),a=at(t),h=hit(a[0],a[1]);
  if(!h){prior=t;continue;}
  if(!label.owners.includes(h.object.userData.owner))return null;
  let lo=prior,hi=t;
  for(let j=0;j<10;j++){const m=(lo+hi)/2,p=at(m);if(hit(p[0],p[1]))hi=m;else lo=m;}
  // A few pixels inside the silhouette creates a visible, truthful marker.
  const p=at(Math.min(1,hi+3.5/d)),q=hit(p[0],p[1],true);
  if(!q||!label.owners.includes(q.object.userData.owner))return null;
  const center=label.point(),half=label.half;
  if(q.point.toArray().some((v,i)=>Math.abs(v-center[i])>half[i]+.03))return null;
  return {mesh:q.object,local:q.object.worldToLocal(q.point.clone()),screen:p};
 }
 return null;
}
const frames=Array(N).fill(null),audit=[],round=v=>Math.round(v*100)/100;
let totalAnchored=0,maxStep=0,maxLength=0;
for(let shot=1;shot<=10;shot++){
 const label=labels[shot],lo=ranges[shot]+12,hi=ranges[shot+1]-12,span=hi-lo;
 const sample=[.14,.30,.46,.62,.78,.91].map(t=>Math.round(lo+(span-1)*t));
 // Score actual visible local surface candidates on multiple phase snapshots.
 // Keep each chosen anchor and slot fixed for its span; never chase a nearest hit per frame.
 const eligible=[],diag=[];
 for(const seed of [sample[3],sample[1],sample[4]]){
  update(seed);const ca=candidates(label),validSlots=slots.filter(boxFree),combos=[];
  for(const b of validSlots)for(const c of ca){
   const e=edgeCandidate(b,c,label);
   if(e){const r=pathFor(b,e.screen,2);if(r)combos.push({c:e,b,k:2,l:length(r)});}
   for(let k=0;k<3;k++){const r=pathFor(b,c.screen,k);if(!r)continue;const l=length(r);if(l<=480&&l>=34)combos.push({c,b,k,l});}
  }
  combos.sort((a,b)=>a.l-b.l||a.k-b.k||a.b.y-b.b.y);
  const pass=[];
  for(const q of combos){if(evaluate(q.c,q.b,q.k))pass.push(q);if(pass.length>=24)break;}
  diag.push({seed,candidates:ca.length,freeSlots:validSlots.length,combos:combos.length,pass:pass.length});
  eligible.push(...pass);
 }
 for(const q of eligible){let count=0;for(const f of sample){update(f);if(evaluate(q.c,q.b,q.k))count++;}q.count=count;}
 eligible.sort((a,b)=>b.count-a.count||a.l-b.l);
 const caCount=diag.reduce((n,q)=>n+q.candidates,0);
 const q=eligible[0];if(!q){audit.push({shot,title:label.title,midCandidates:caCount,eligible:0,visible:0,diagnostics:diag,reason:"no safe surface/route"});console.log("CALLOUT SKIP",JSON.stringify(audit.at(-1)));continue;}
 const records=[];for(let f=lo;f<hi;f++){update(f);records.push(evaluate(q.c,q.b,q.k));}
 let count=0,segments=0,prev=null;
 for(let i=0;i<records.length;){if(!records[i]){i++;continue;}let end=i+1;while(end<records.length&&records[end])end++;
  if(end-i>=54){segments++;prev=null;for(let j=i;j<end;j++){const v=records[j],a=ease(Math.min(1,(j-i)/12,(end-1-j)/12)),draw=ease(Math.min(1,(j-i)/17));if(a<=0)continue;
   if(prev){maxStep=Math.max(maxStep,Math.hypot(prev[0]-v.anchor[0],prev[1]-v.anchor[1]));}
   prev=v.anchor;maxLength=Math.max(maxLength,length(v.route));
   frames[lo+j]={shot,slot:q.b,anchor:v.anchor.map(round),route:v.route.map(p=>p.map(round)),title:label.title,sub:label.sub,tag:label.tag,kind:label.kind,alpha:round(a),draw:round(draw)};count++;
  }}i=end;
 }
 totalAnchored+=count;audit.push({shot,title:label.title,owner:q.c.mesh.userData.owner,midCandidates:caCount,diagnostics:diag,eligible:eligible.length,visible:count,segments,samplePass:q.count,routeStyle:q.k,slot:q.b});
 console.log("CALLOUT",JSON.stringify(audit.at(-1)));
}
const used=audit.filter(x=>x.visible>0).length;
const report={frames:N,visibleFrames:totalAnchored,anchoredShots:used,semanticTargetMismatch:0,checkedSurfaceVisibility:true,checkedSampledLabelAndRoute:true,maxAnchorStepPixels:round(maxStep),maxRouteLengthPixels:round(maxLength),shots:audit,limitations:"Exact mesh ray intersection for GLBs; analytic replica for moving primitives and large site occluders; sampled screen-space clearance, not exhaustive pixel/depth audit."};
writeFileSync(resolve(out,"detail-callout-audit.json"),JSON.stringify(report,null,2));writeFileSync(resolve(out,"detail-callouts.json"),JSON.stringify({frames}));
if(used<4||totalAnchored<240)throw Error("Callout coverage gate "+JSON.stringify({used,totalAnchored}));
console.log("DETAIL CALLOUT QA",JSON.stringify(report));
