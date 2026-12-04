import * as THREE from "three";
import {MEMBERS,TOTAL,CUTS,SEGMENTS,SHOTS,pose,cameraState,project,activeHeight} from "../src/episodes/EiffelRepairModel";
import {writeFileSync} from "node:fs";
const seen=new Set<string>(),ids=new Set<string>();
const key=(v:number[])=>v.map(x=>x.toFixed(5)).join(",");
for(const m of MEMBERS){const k=[key(m.a),key(m.b)].sort().join("|");if(seen.has(k))throw Error("Duplicate bar: "+m.id);seen.add(k);if(ids.has(m.id))throw Error("Duplicate ID");ids.add(m.id);if(m.start<0||m.end<=m.start)throw Error("Invalid interval");}
let previous=0,priorH=0,minCamera=Infinity,maxLengthError=0;
const samples:number[]=[];
for(let f=0;f<TOTAL;f+=.5){
 const done=MEMBERS.filter(m=>f>=m.end).length,h=activeHeight(f);if(done<previous||h<priorH-1e-9)throw Error("Assembly rollback "+f);previous=done;priorH=h;
 if(f%2.5!==0&&f!==TOTAL-.5)continue;
 const c=cameraState(f),p=new THREE.Vector3(...c.p);
 if(p.y<.55)throw Error("Camera below safe plane "+f);
 for(const m of MEMBERS){const s=pose(m,f);if(!s.visible)continue;const len=s.a.distanceTo(s.b),expected=new THREE.Vector3(...m.a).distanceTo(new THREE.Vector3(...m.b));maxLengthError=Math.max(maxLengthError,Math.abs(len-expected));const line=new THREE.Line3(s.a,s.b);const dist=line.closestPointToPoint(p,true,new THREE.Vector3()).distanceTo(p)-Math.hypot(m.w,m.d)/2;minCamera=Math.min(minCamera,dist);if(dist<.22)throw Error("Camera-member corridor "+f+" "+m.id);}
 const q=project(f,c.q);if(!Number.isFinite(q.x)||!Number.isFinite(q.y))throw Error("Invalid projection");samples.push(f);
}
if(maxLengthError>1e-6)throw Error("Rigid member length changed");
if(previous!==MEMBERS.length||Math.abs(priorH-30)>1e-8)throw Error("Incomplete final tower");
if(SEGMENTS.reduce((n,[a,b])=>n+b-a+1,0)!==TOTAL)throw Error("Checkpoint gap");
const r={members:MEMBERS.length,unique_undirected_edges:seen.size,frames:TOTAL*2,timebase_fps:30,output_fps:60,cuts:CUTS,segments:SEGMENTS,shot_families:SHOTS.map(s=>s.family),settled_count:previous,monotonic_height:true,monotonic_installed_members:true,rigid_length_max_error:maxLengthError,camera_clearance_sample_count:samples.length,min_camera_member_clearance:minCamera,note:"Checks exact duplicates, rigid length and sampled camera corridor, not comprehensive swept-solid collision; intended contacts allowed, human review required."};
writeFileSync("output/geometry-audit.json",JSON.stringify(r,null,2));console.log(JSON.stringify(r));
