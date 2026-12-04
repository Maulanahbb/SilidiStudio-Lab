import React,{useMemo,useRef,useLayoutEffect} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {Box,Beam} from "./MonasWorld";
import {EiffelDetailWorld} from "./EiffelDetailWorld";
import {MEMBERS,pose,cameraState,panelPose,jackPose,hoistPose,galleryPose,FPS_FACTOR,FOUNDATION_LAYERS,type V} from "./EiffelRepairModel";
import type {EpisodeStageProps} from "./types";
const SIGNS:[number,number][]=[[-1,-1],[1,-1],[1,1],[-1,1]];
const Camera:React.FC<{f:number}>=({f})=>{
 const {camera}=useThree();const s=cameraState(f);
 useLayoutEffect(()=>{camera.position.set(...s.p);camera.lookAt(...s.q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=s.fov;camera.near=.08;camera.far=260;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);},[camera,s]);
 return null;
};
// Reusable true geometric sections (not a sharpen filter): I-section webs/flanges,
// chamfered rectangular braces, and matching incoming/settled material.
function sectionGeometry(profile:boolean){
 const outline=profile?[[-.5,-.5],[.5,-.5],[.5,-.32],[.15,-.32],[.15,.32],[.5,.32],[.5,.5],[-.5,.5],[-.5,.32],[-.15,.32],[-.15,-.32],[-.5,-.32]]:[[-.43,-.5],[.43,-.5],[.5,-.43],[.5,.43],[.43,.5],[-.43,.5],[-.5,.43],[-.5,-.43]];
 const shape=new THREE.Shape();outline.forEach(([x,y],i)=>i===0?shape.moveTo(x,y):shape.lineTo(x,y));shape.closePath();
 const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1,curveSegments:1});
 g.rotateX(-Math.PI/2);g.translate(0,-.5,0);g.computeBoundingSphere();return g;
}
const profileFor=(m:typeof MEMBERS[number])=>m.w>=.075&&!m.group.startsWith("support-");
const PROFILE=MEMBERS.filter(profileFor),BRACES=MEMBERS.filter(m=>!profileFor(m));
const ironRivets=PROFILE.length*4;
const Structure:React.FC<{f:number}>=({f})=>{
 const prof=useRef<THREE.InstancedMesh>(null),brace=useRef<THREE.InstancedMesh>(null),rivets=useRef<THREE.InstancedMesh>(null);
 const profile=useMemo(()=>sectionGeometry(true),[]),solid=useMemo(()=>sectionGeometry(false),[]);
 const head=useMemo(()=>new THREE.SphereGeometry(1,8,6),[]);
 const states=useMemo(()=>MEMBERS.map(m=>{
  const s=pose(m,f),d=s.b.clone().sub(s.a),len=d.length(),trim=Math.min(.006,len*.04);
  return {m,s,mid:s.a.clone().add(s.b).multiplyScalar(.5),rotation:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),len:Math.max(.001,len-2*trim)};
 }),[f]);
 const byId=useMemo(()=>new Map(states.map(s=>[s.m.id,s])),[states]);
 useLayoutEffect(()=>{
  const o=new THREE.Object3D();
  const hide=()=>{o.position.set(0,-80,0);o.quaternion.identity();o.scale.setScalar(.0001);};
  for(const [mesh,list] of [[prof.current,PROFILE],[brace.current,BRACES]] as [THREE.InstancedMesh|null,typeof MEMBERS][]){
   if(!mesh)continue;
   list.forEach((m,i)=>{
    const v=byId.get(m.id)!;
    if(v.s.visible&&v.s.opacity>=.99999){o.position.copy(v.mid);o.quaternion.copy(v.rotation);o.scale.set(m.w,v.len,m.d);}else hide();
    o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new THREE.Color(m.color));
   });
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  const r=rivets.current;if(!r)return;
  let i=0;
  for(const m of PROFILE){
   const v=byId.get(m.id)!;
   for(const ysign of [-1,1])for(const zsign of [-1,1]){
    if(v.s.opacity>.00001){
     const y=ysign*Math.max(0,v.len/2-Math.min(.085,v.len*.22));
     const q=new THREE.Vector3(0,y,zsign*m.d*.49).applyQuaternion(v.rotation).add(v.mid);
     const radius=Math.min(.025,m.w*.23)*v.s.opacity;
     o.position.copy(q);o.quaternion.copy(v.rotation);o.scale.set(radius,radius,radius*.56);
    }else hide();
    o.updateMatrix();r.setMatrixAt(i++,o.matrix);
   }
  }
  r.instanceMatrix.needsUpdate=true;
 },[byId]);
 return <group>
  <instancedMesh ref={prof} args={[profile,undefined,PROFILE.length]} frustumCulled={false}><meshStandardMaterial roughness={.59} metalness={.24} color="#fff"/></instancedMesh>
  <instancedMesh ref={brace} args={[solid,undefined,BRACES.length]} frustumCulled={false}><meshStandardMaterial roughness={.72} metalness={.12} color="#fff"/></instancedMesh>
  <instancedMesh ref={rivets} args={[head,undefined,ironRivets]} frustumCulled={false}><meshStandardMaterial color="#4f4036" roughness={.49} metalness={.30}/></instancedMesh>
  {states.filter(v=>v.s.opacity>.00001&&v.s.opacity<.99999).map(v=><mesh key={v.m.id} geometry={profileFor(v.m)?profile:solid} position={v.mid} quaternion={v.rotation} scale={[v.m.w,v.len,v.m.d]}><meshStandardMaterial color={v.m.color} roughness={profileFor(v.m)?.59:.72} metalness={profileFor(v.m)?.24:.12} transparent opacity={v.s.opacity} depthWrite={false}/></mesh>)}
 </group>;
};
const HiddenFoundations:React.FC=()=> <group>
 {FOUNDATION_LAYERS.map(layer=><Box key={layer.id} p={layer.p} s={layer.s} c={layer.color} rough={layer.material==="gravel"?1:.86} shadow={false}/>)}
 {SIGNS.flatMap(([sx,sz],k)=>Array.from({length:36},(_,i)=>{
  const a=i%6,b=Math.floor(i/6),x=sx*5+(a-2.5)*.46,z=sz*5+(b-2.5)*.46;
  return <mesh key={"aggregate-"+k+"-"+i} position={[x,-.855,z]} rotation={[0,(i*2.399)%6.283,.18]}><dodecahedronGeometry args={[.074+(i%3)*.015,0]}/><meshStandardMaterial color={i%3===0?"#a59a85":"#706e64"} roughness={1}/></mesh>;
 }))}
 </group>;
const Footings:React.FC=()=> <group>
 {SIGNS.map(([sx,sz])=><group key={sx+"_"+sz}>
  <Box p={[sx*5,.065,sz*5]} s={[2.68,.13,2.68]} c="#877e71"/>
  <Box p={[sx*5,.18,sz*5]} s={[2.42,.10,2.42]} c="#cdc0aa"/>
  <Box p={[sx*5,.265,sz*5]} s={[2.38,.07,2.38]} c="#615d56" metal={.14}/>
  {SIGNS.map(([x,z])=><mesh key={x+"_"+z} position={[sx*5+x*1.08,.315,sz*5+z*1.08]}><cylinderGeometry args={[.065,.065,.05,8]}/><meshStandardMaterial color="#504c46" roughness={.75}/></mesh>)}
 </group>)}
 </group>;
const Panels:React.FC<{f:number;level:1|2}>=({f,level})=>{
 return <group>{SIGNS.map((_,i)=>{const s=panelPose(f,level,i);return <mesh key={i} visible={s.opacity>.00001} position={s.p}><boxGeometry args={s.s}/><meshStandardMaterial color={level===1?"#b69b79":"#b2a189"} roughness={.9} transparent={s.opacity<.99999} opacity={s.opacity} depthWrite={s.opacity>=.99999}/></mesh>;})}</group>;
};
const Jack:React.FC<{f:number;sx:number}>=({f,sx})=>{
 const {x,y,z,lift,pump,visible}=jackPose(f,sx);
 return <group visible={visible} position={[x,y,z]}>
  <Box p={[0,.065,0]} s={[.48,.13,.54]} c="#796c59"/>
  <mesh position={[0,.28,0]}><cylinderGeometry args={[.17,.20,.35,16]}/><meshStandardMaterial color="#7b654e" metalness={.24} roughness={.6}/></mesh>
  <mesh position={[0,.45+lift/2,0]}><cylinderGeometry args={[.077,.077,.16+lift,16]}/><meshStandardMaterial color="#b5b5a4" metalness={.38} roughness={.5}/></mesh>
  <Box p={[0,.56+lift,0]} s={[.27,.09,.32]} c="#63574a"/>
  <Beam a={[0,.22,.17]} b={[sx*.38,.17,.40]} r={.024} c="#5a544a"/>
  <Box p={[sx*.43,.12,.42]} s={[.28,.23,.31]} c="#91724d"/>
  <Beam a={[sx*.43,.23,.42]} b={[sx*.65,.65-pump,.42]} r={.028} c="#6d5741"/>
 </group>;
};
const GalleryDeck:React.FC<{f:number}>=({f})=>{
 const s=galleryPose(f);
 return <mesh visible={s.opacity>.00001} position={s.p}><boxGeometry args={s.s}/><meshStandardMaterial color="#ae9474" roughness={.83} opacity={s.opacity} transparent={s.opacity<.99999} depthWrite={s.opacity>=.99999}/></mesh>;
};
const HoistBar:React.FC<{a:V;b:V;r:number;color:string;alpha:number}>=({a,b,r,color,alpha})=>{
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),len=d.length();
 if(len<.002)return null;
 const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 return <mesh position={A.add(B).multiplyScalar(.5)} quaternion={q}><cylinderGeometry args={[r,r,len,8]}/><meshStandardMaterial color={color} roughness={.82} metalness={.12} opacity={alpha} transparent={alpha<.99999} depthWrite={alpha>=.99999}/></mesh>;
};
const MountedHoist:React.FC<{f:number}>=({f})=>{
 const s=hoistPose(f),a=s.alpha;
 if(a<=.00001)return null;
 const shift=(q:V,d:number):V=>[q[0],q[1],q[2]+d];
 const mat={roughness:.82,metalness:.12,opacity:a,transparent:a<.99999,depthWrite:a>=.99999};
 return <group>
  {[-.14,.14].map((z,i)=><HoistBar key={i} a={shift(s.railA,z)} b={shift(s.railB,z)} r={.033} color="#6d6659" alpha={a}/>)}
  <HoistBar a={s.attach} b={s.base} r={.082} color="#665947" alpha={a}/>
  <mesh position={s.base}><boxGeometry args={[.72,.24,.64]}/><meshStandardMaterial {...mat} color="#806447"/></mesh>
  <mesh position={[s.x,s.y+.45,s.z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.20,.20,.35,14]}/><meshStandardMaterial {...mat} color="#5b5850"/></mesh>
  <HoistBar a={[s.x,s.y+.24,s.z]} b={s.mastTop} r={.073} color="#916d47" alpha={a}/>
  <HoistBar a={s.mastTop} b={s.tip} r={.069} color="#9c754c" alpha={a}/>
  <HoistBar a={[s.x,s.y+.25,s.z]} b={s.tip} r={.040} color="#705c46" alpha={a}/>
  <HoistBar a={s.tip} b={s.loadTop} r={.018} color="#4a4740" alpha={a}/>
  <mesh position={s.load}><boxGeometry args={[.25,.96,.28]}/><meshStandardMaterial {...mat} color="#906d4d"/></mesh>
 </group>;
};
export const EiffelRepairStage:React.FC<EpisodeStageProps>=({globalFrame})=>{
 const f=globalFrame/FPS_FACTOR,key:V=[0,0,0];
 return <>
 <Camera f={f}/>
 <EiffelDetailWorld cutaway={f<118}/>
 <group position={key}>{f<118&&<HiddenFoundations/>}<Footings/><Structure f={f}/><Panels f={f} level={1}/><Panels f={f} level={2}/><GalleryDeck f={f}/><MountedHoist f={f}/><Jack f={f} sx={1}/><Jack f={f} sx={-1}/></group>
 {/* No dynamic EffectComposer, temporal blur, changing shadows, or moving background layers. */}
 </>;
};
