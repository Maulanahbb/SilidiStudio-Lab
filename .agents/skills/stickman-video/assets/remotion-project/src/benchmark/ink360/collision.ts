import * as T from "three";

// Collision geometry is taken from the actual posed/rendered meshes, not grip-anchor
// distance alone. AABB sections are conservative: no overlap implies no intersection.
export type SolidCollider={name:string;object:T.Mesh;thickness?:number};
type Limb={mesh:T.Mesh;hand:T.Group};
type Actor={arms:Limb[];legs:Limb[];head:T.Group;torso:T.Group};
type Part={name:string;mesh:T.Mesh;bounds:T.Box3[];attached:boolean};
const eps=.0005; // 0.5 mm numeric tolerance; no exemption for penetrating contacts.
const ground=new T.Box3(new T.Vector3(-100,-20,-100),new T.Vector3(100,.004,100));
const point=new T.Vector3();
function tubeBounds(mesh:T.Mesh){
 const geom=mesh.geometry as T.TubeGeometry,attr=geom.attributes.position,radial=geom.parameters.radialSegments,sections=geom.parameters.tubularSegments;
 const boxes:T.Box3[]=[];
 for(let i=0;i<sections;i++){
  const b=new T.Box3().makeEmpty();
  for(let j=i*(radial+1);j<(i+2)*(radial+1);j++){
   point.fromBufferAttribute(attr,j).applyMatrix4(mesh.matrixWorld);b.expandByPoint(point);
  }boxes.push(b);
 }
 return boxes;
}
function gap(a:T.Box3,b:T.Box3){
 return Math.max(a.min.x-b.max.x,b.min.x-a.max.x,a.min.y-b.max.y,b.min.y-a.max.y,a.min.z-b.max.z,b.min.z-a.max.z);
}
// The head and its outlined hull form a known ellipsoid. Testing closest points of
// actual posed triangles against the normalized ellipsoid catches intersections
// between vertices as well as inside vertices.
function headClearance(mesh:T.Mesh,headInverse:T.Matrix4){
 const tr=new T.Matrix4().multiplyMatrices(headInverse,mesh.matrixWorld);
 const attr=mesh.geometry.attributes.position,idx=mesh.geometry.index;
 const radii=new T.Vector3(.292*1.047,.309*1.047,.288*1.047);
 const verts:T.Vector3[]=[];
 for(let i=0;i<attr.count;i++)verts.push(new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(tr).divide(radii));
 const tri=new T.Triangle(),nearest=new T.Vector3(),zero=new T.Vector3();
 let min=Infinity;
 for(let j=0;j<(idx?.count??attr.count);j+=3){
  tri.set(verts[idx?idx.getX(j):j],verts[idx?idx.getX(j+1):j+1],verts[idx?idx.getX(j+2):j+2]);
  tri.closestPointToPoint(zero,nearest);min=Math.min(min,nearest.length()-1);
 }
 return min*Math.min(radii.x,radii.y,radii.z);
}
// Body hull follows the authored loft rings. The first three tube ring intervals
// are the intentional shoulder/hip seam; all other vertices are checked.
const rings=[[0,.112,.089],[.02,.156,.116],[.13,.177,.125],[.32,.169,.118],[.40,.161,.105],[.48,.094,.069],[.51,.060,.053]];
function torsoClearance(part:Part,inverse:T.Matrix4){
 const m=part.mesh,attr=m.geometry.attributes.position,tr=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld);
 const start=part.attached?3*((m.geometry as T.TubeGeometry).parameters.radialSegments+1):0;
 let min=1;
 for(let i=start;i<attr.count;i++){
  point.fromBufferAttribute(attr,i).applyMatrix4(tr);
  if(point.y<0||point.y>.51)continue;
  for(let j=0;j<rings.length-1;j++)if(point.y>=rings[j][0]&&point.y<=rings[j+1][0]){
   const l=rings[j],r=rings[j+1],t=(point.y-l[0])/(r[0]-l[0]),rx=l[1]+(r[1]-l[1])*t,rz=l[2]+(r[2]-l[2])*t;
   min=Math.min(min,(Math.sqrt((point.x/rx)**2+(point.z/rz)**2)-1)*Math.min(rx,rz));break;
  }
 }return min;
}
export function auditCollisionFrame(actor:Actor,registered:SolidCollider[],expectedCount=12){
 if(registered.length!==expectedCount||new Set(registered.map(c=>c.name)).size!==expectedCount)throw Error("Incomplete/duplicate interaction collider registration");
 const solids=registered.map(c=>{const bounds=new T.Box3().setFromObject(c.object,true);if(c.thickness)bounds.min.y-=c.thickness;return {name:c.name,bounds}});
 solids.push({name:"sidewalk",bounds:ground});
 const parts:Part[]=[];
 for(const [kind,limbs] of [["arm",actor.arms],["leg",actor.legs]] as const){
  limbs.forEach((l,i)=>{
   const name=kind+"."+i;
   parts.push({name:name+".tube",mesh:l.mesh,bounds:tubeBounds(l.mesh),attached:true});
   l.hand.children.forEach((m,j)=>{if(m instanceof T.Mesh)parts.push({name:name+".end."+j,mesh:m,bounds:[new T.Box3().setFromObject(m,true)],attached:false})});
  });
 }
 if(parts.length!==10)throw Error("Incomplete actor collision parts");
 let min=Infinity,maxPenetration=0,checked=0,worstPair="",hits:{pair:string;depthM:number}[]=[];
 function record(pair:string,clearance:number){
  if(!Number.isFinite(clearance))throw Error("Invalid collision clearance "+pair);
  checked++;
  if(clearance<min){min=clearance;worstPair=pair}
  const depth=Math.max(0,-clearance);maxPenetration=Math.max(depth,maxPenetration);
  if(depth>eps)hits.push({pair,depthM:depth});
 }
 const hi=actor.head.matrixWorld.clone().invert(),ti=actor.torso.matrixWorld.clone().invert();
 for(const part of parts){
  for(const solid of solids)record(part.name+" / "+solid.name,Math.min(...part.bounds.map(b=>gap(b,solid.bounds))));
  record(part.name+" / head",headClearance(part.mesh,hi));
  record(part.name+" / torso",torsoClearance(part,ti));
 }
 // Compare nonadjacent limb volumes. Within a limb the elbow/wrist and palm/thumb
 // assembly are intentional connected geometry; they are not collision pairs.
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
  const a=parts[i],b=parts[j];if(a.name.split(".").slice(0,2).join(".")===b.name.split(".").slice(0,2).join("."))continue;
  let d=Infinity;for(const x of a.bounds)for(const y of b.bounds)d=Math.min(d,gap(x,y));
  // Adjacent hips/shoulder seam checks are handled against the torso above.
  record(a.name+" / "+b.name,d);
 }
 return {schema:1,colliders:solids.map(s=>s.name),parts:parts.map(p=>p.name),checkedPairs:checked,minClearanceM:min,maxPenetrationM:maxPenetration,worstPair,hits,toleranceM:eps};
}
