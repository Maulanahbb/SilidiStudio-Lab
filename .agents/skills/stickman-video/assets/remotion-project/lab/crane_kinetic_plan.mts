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

// Kinetic finish: preserve the exact already-approved projected surface anchors.
// Prefer a readable local title when its label rectangle is in negative space.
// A thin leader may trace the named target surface, but never another machine.
// If no local title fits, keep the title in the reserved header rail.
const approved=resolve(process.argv[5]),old=JSON.parse(readFileSync(resolve(approved,"detail-callouts.json"),"utf8")).frames,oldAudit=JSON.parse(readFileSync(resolve(approved,"detail-callout-audit.json"),"utf8"));
if(N!==3380||old.length!==N||oldAudit.anchoredShots!==10||old.filter(Boolean).length!==2526)throw Error("approved tracking cache mismatch");
const owners=new Map(oldAudit.shots.map(q=>[q.shot,q.owner]));
const round=v=>Math.round(v*100)/100,pt=p=>p.map(round);
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const areaSafe=(slot)=>{
 for(let x=slot.x-5;x<=slot.x+slot.w+5;x+=19)for(let y=slot.y-5;y<=slot.y+slot.h+5;y+=16)if(hit(x,y))return false;
 for(const x of [slot.x-5,slot.x+slot.w+5])for(const y of [slot.y-5,slot.y+slot.h+5])if(hit(x,y))return false;
 return true;
};
const pathLength=r=>r.slice(1).reduce((v,p,i)=>v+len(r[i],p),0);
function routeOK(r,owner){
 for(let j=1;j<r.length;j++){
  const a=r[j-1],b=r[j],n=Math.max(1,Math.ceil(len(a,b)/5));
  for(let i=0;i<=n;i++){
   const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
   if(x<48||x>964||y<254||y>1494)return false;
   const h=hit(x,y);
   if(h&&h.object.userData.owner!==owner)return false;
  }
 }return true;
}
function ringFree(b){
 for(const rad of [0,8,17])for(let j=0;j<(rad===0?1:12);j++){
  const t=j*Math.PI/6;if(hit(b[0]+Math.cos(t)*rad,b[1]+Math.sin(t)*rad))return false;
 }return true;
}
function evalRoute(p,q,owner){
 const a=p.anchor;
 if(q.slot){
  const z=q.slot,edge=z.side==="L"?z.x+z.w:z.x,sign=z.side==="L"?1:-1,y=z.y+48;
  if(sign*(a[0]-edge)<32||!areaSafe(z))return null;
  const r=[a,[edge+sign*23,y],[edge,y]],length=pathLength(r);
  if(length<40||length>460||!routeOK(r,owner))return null;
  return {route:r,badge:null,slot:z};
 }
 const d=directions[q.dir],b=[a[0]+d[0]*q.reach,a[1]+d[1]*q.reach];
 if(b[0]<70||b[0]>950||b[1]<276||b[1]>1475)return null;
 const badge=ringFree(b)?b:null,end=badge?[b[0]-d[0]*17,b[1]-d[1]*17]:b,r=[a,end];
 if(len(a,end)<19||!routeOK(r,owner))return null;
 // Only the leader, not an opaque badge, may cross the named target.
 return {route:r,badge,slot:null};
}
function validSpans(records,min=60){
 const out=[];
 for(let i=0;i<records.length;){if(!records[i]){i++;continue;}let j=i+1;while(j<records.length&&records[j])j++;if(j-i>=min)out.push([i,j]);i=j;}
 return out;
}
const slots=[];
for(const side of ["L","R"])for(const y of [278,382,486,590,694,798,902,1006,1110,1214,1318,1400]){
 const w=280;slots.push({x:side==="L"?58:960-w,y,w,h:84,side});
}
const frames=old.map(p=>p?{...p,route:[],badge:null,slot:null,leaderAlpha:0,age:0,remaining:0}:null),audit=[];
let leaderFrames=0,localFrames=0,anchorMismatch=0,maxLine=0,animatedFrames=0;
for(let shot=1;shot<=10;shot++){
 const owner=owners.get(shot),ids=old.map((p,i)=>p?.shot===shot?i:-1).filter(i=>i>=0);
 if(!owner||!ids.length)throw Error("missing approved shot "+shot);
 // Verify visible ownership again at every approved frame, including moving parts.
 for(const f of ids){update(f);const a=old[f].anchor,h=hit(a[0],a[1],true);if(!h||h.object.userData.owner!==owner)anchorMismatch++;}
 // Never replace a surface anchor with a nearby or guessed point.
 const sample=[.08,.22,.37,.52,.68,.82,.94].map(t=>ids[Math.floor((ids.length-1)*t)]);
 const choices=[...slots.map(slot=>({slot,dir:-1,reach:0,count:0,avg:0})),...directions.flatMap((d,dir)=>[112,80,56,36].map(reach=>({slot:null,dir,reach,count:0,avg:0})))];
 for(const f of sample){
  update(f);for(const q of choices){const r=evalRoute(old[f],q,owner);if(r){q.count++;q.avg+=pathLength(r.route);}}
 }
 const ranked=(a,b)=>b.count-a.count||b.reach-a.reach||a.avg/Math.max(1,a.count)-b.avg/Math.max(1,b.count);
 const top=[...choices.filter(q=>q.slot&&q.count>=3).sort(ranked).slice(0,5),...choices.filter(q=>!q.slot&&q.count>=3).sort(ranked).slice(0,10)];
 let best=null;
 const lo=ids[0],hi=ids.at(-1)+1;
 for(const q of top){
  const records=[];
  for(let f=lo;f<hi;f++){update(f);records.push(old[f]?.shot===shot?evalRoute(old[f],q,owner):null);}
  // Badge appearance must not blink: prefer a single consistent mode per shot.
  if(!q.slot&&records.filter(x=>x?.badge).length<records.filter(Boolean).length*.96){
   for(const v of records)if(v?.badge){const a=v.route[0],d=directions[q.dir];v.route=[a,[a[0]+d[0]*q.reach,a[1]+d[1]*q.reach]];v.badge=null;}
   // The former badge region is verified empty; the extended line traverses it.
  }
  const spans=validSpans(records),coverage=spans.reduce((n,[i,j])=>n+j-i-2,0);
  if(!coverage)continue;
  // Coverage first, local text second. Prefer sufficiently long lines to tiny ticks.
  const score=coverage+(q.slot?Math.min(85,coverage*.34):Math.min(28,q.reach*.22));
  if(!best||score>best.score)best={q,records,spans,coverage,score};
 }
 let nLead=0,nLocal=0;
 // Entry is measured from the original visible span. Exit is independent of render order.
 for(let i=0;i<ids.length;){let j=i+1;while(j<ids.length&&ids[j]===ids[j-1]+1)j++;
  for(let k=i;k<j;k++){
   const p=frames[ids[k]];p.age=k-i;p.remaining=j-1-k;
   if(p.age<46||p.remaining<18)animatedFrames++;
   if(shot===3){p.title="TROLI PENGANGKAT";p.sub="Menuntun posisi kait";} // actual approved anchor is trolley
  }i=j;
 }
 if(best){
  for(const [a,b] of best.spans)for(let j=a;j<b;j++){
   const p=frames[lo+j],v=best.records[j],alpha=round(ease(Math.min(1,(j-a)/14,(b-1-j)/14)));
   if(!p||alpha<=0)continue;
   p.route=v.route.map(pt);p.badge=v.badge?pt(v.badge):null;p.slot=v.slot;p.leaderAlpha=alpha;
   p.leaderAge=j-a;p.leaderRemaining=b-1-j;
   nLead++;if(v.slot)nLocal++;maxLine=Math.max(maxLine,pathLength(v.route));
  }
 }
 leaderFrames+=nLead;localFrames+=nLocal;
 audit.push({shot,owner,anchorFrames:ids.length,leaderFrames:nLead,localLabelFrames:nLocal,mode:best?(best.q.slot?"local_label":"tracked_leader"):"kinetic_marker",routeLength:best?.q.reach??0});
 console.log("KINETIC SHOT",JSON.stringify(audit.at(-1)));
}
const leaderShots=audit.filter(x=>x.leaderFrames>=60).length;
const report={frames:N,originalAnchorsPreserved:true,anchorFrames:frames.filter(Boolean).length,anchorMismatch,anchoredShots:10,leaderFrames,leaderShots,localLabelFrames:localFrames,localLabelShots:audit.filter(x=>x.localLabelFrames>=60).length,animatedEntryExitFrames:animatedFrames,maxLeaderLength:round(maxLine),shots:audit,policy:"Local text only in sampled empty machinery space. Thin leaders may trace named target surface or background; not other machinery. Target marker intentionally overlays the target. No camera/model/audio modifications.",limitations:"Sampled mesh ray checks, analytic replicas, not full raster occlusion or human review."};
writeFileSync(resolve(out,"detail-callouts.json"),JSON.stringify({frames}));
writeFileSync(resolve(out,"detail-callout-audit.json"),JSON.stringify(report,null,2));
if(anchorMismatch||leaderShots<6||leaderFrames<1000)throw Error("KINETIC QA gate "+JSON.stringify(report));
console.log("KINETIC QA",JSON.stringify(report));
