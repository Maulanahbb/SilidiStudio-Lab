import * as T from "three";
/** Deliberate hybrid art direction: graphic actors and textured lit scenery.
 * Keeps original skinning/morph attributes and one-sided outline geometry.
 */
export function actorArt(root:T.Object3D){
 const map=new T.DataTexture(new Uint8Array([125,202,255]),3,1,T.RedFormat);map.minFilter=T.NearestFilter;map.magFilter=T.NearestFilter;map.generateMipmaps=false;map.needsUpdate=true;
 const cache=new Map<T.Material,T.Material>();
 const material=(m:T.Material)=>{
  const known=cache.get(m);if(known)return known;
  const old=m as T.MeshStandardMaterial;
  const name=m.name.toLowerCase();let n:T.Material;
  if(/warm ivory face|deep ink|contour|^hair$|hair engraved|dark rubber/.test(name)){
   const color=name.includes("face")?"#fffdf8":name==="hair"?(old.color?.clone()??new T.Color("#49342c")):name.includes("strand")?"#664a40":"#241c21";
   n=new T.MeshBasicMaterial({color,side:m.side,toneMapped:false});
  }else{
   n=new T.MeshToonMaterial({color:old.color?.clone()??new T.Color("#b3a49b"),gradientMap:map,side:m.side});
  }
  n.name=m.name;cache.set(m,n);return n;
 };
 root.traverse(o=>{if((o as T.Mesh).isMesh){const m=o as T.Mesh;m.material=Array.isArray(m.material)?m.material.map(material):material(m.material);if(/Head_Contour/.test(m.name)){m.castShadow=false;m.receiveShadow=false;}}});
}
export function worldArt(root:T.Object3D){
 const visited=new Set<T.Material>();
 root.traverse(o=>{
  if(!(o as T.Mesh).isMesh)return;const mesh=o as T.Mesh;
  for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(visited.has(m))continue;visited.add(m);
   if(!(m as T.MeshStandardMaterial).isMeshStandardMaterial)continue;
   if(!/Brick |Floor tile|Mortar|Oak|Painted plaster|Cream trim|Oiled oak|Edge grain|Street asphalt/i.test(m.name))continue;
   const wood=/Oak|Edge grain/i.test(m.name),scale=wood?35:72,amp=wood?.16:.12;
   m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vArtLocal;").replace("#include <begin_vertex>","#include <begin_vertex>\nvArtLocal=position;");
    shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vArtLocal;\nfloat artHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}");
    shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nfloat grain=artHash(floor(vArtLocal*vec3("+scale.toFixed(1)+","+ (wood?210:scale).toFixed(1)+","+scale.toFixed(1)+"))); diffuseColor.rgb *= 1.0 + (grain-0.5)*"+amp.toFixed(3)+";");
   };
   m.customProgramCacheKey=()=> "independent-g21-grain-"+wood;m.needsUpdate=true;
  }
 });
}
