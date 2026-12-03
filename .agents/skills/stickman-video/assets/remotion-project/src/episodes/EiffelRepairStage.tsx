import React,{useMemo,useRef,useLayoutEffect} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {Box,Beam,paintTexture} from "./MonasWorld";
import {MEMBERS,pose,cameraState,panelPose,jackPose,hoistPose,galleryPose,type V} from "./EiffelRepairModel";
import type {EpisodeStageProps} from "./types";
const SIGNS:[number,number][]=[[-1,-1],[1,-1],[1,1],[-1,1]];
const Camera:React.FC<{f:number}>=({f})=>{
 const {camera}=useThree();const s=cameraState(f);
 useLayoutEffect(()=>{camera.position.set(...s.p);camera.lookAt(...s.q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=s.fov;camera.near=.08;camera.far=180;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);},[camera,s]);
 return null;
};
const Structure:React.FC<{f:number}>=({f})=>{
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const m=ref.current;if(!m)return;const o=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
 for(let i=0;i<MEMBERS.length;i++){const item=MEMBERS[i],s=pose(item,f),d=s.b.clone().sub(s.a),len=d.length(),trim=Math.min(.014,len*.07);
  if(s.visible&&s.opacity>=.99999){o.position.copy(s.a.clone().add(s.b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(up,d.normalize());o.scale.set(item.w,Math.max(.001,len-2*trim),item.d);}
  else {o.position.set(0,-80,0);o.quaternion.identity();o.scale.set(.001,.001,.001);}
  o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(item.color));
 }
 m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
 },[f]);
 const incoming=MEMBERS.flatMap(m=>{
  const opacity=pose(m,f).opacity;
  if(opacity<=.00001||opacity>=.99999)return [];
  const s=pose(m,f),d=s.b.clone().sub(s.a),len=d.length(),trim=Math.min(.014,len*.07),mid=s.a.clone().add(s.b).multiplyScalar(.5);
  const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  return [{m,opacity,mid,rotation,len:Math.max(.001,len-2*trim)}];
 });
 return <group>
  <instancedMesh ref={ref} args={[undefined,undefined,MEMBERS.length]} frustumCulled={false}><boxGeometry args={[1,1,1]}/><meshStandardMaterial roughness={.84} metalness={.09} color="#fff"/></instancedMesh>
  {incoming.map(({m,opacity,mid,rotation,len})=><mesh key={m.id} position={mid} quaternion={rotation} scale={[m.w,len,m.d]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color={m.color} roughness={.84} metalness={.09} transparent opacity={opacity} depthWrite={false}/></mesh>)}
 </group>;
};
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
 const {x,y,z,lift,visible}=jackPose(f,sx);
 return <group visible={visible} position={[x,y,z]}>
  <Box p={[0,.065,0]} s={[.48,.13,.54]} c="#796c59"/>
  <mesh position={[0,.28,0]}><cylinderGeometry args={[.17,.20,.35,16]}/><meshStandardMaterial color="#7b654e" metalness={.24} roughness={.6}/></mesh>
  <mesh position={[0,.45+lift/2,0]}><cylinderGeometry args={[.077,.077,.16+lift,16]}/><meshStandardMaterial color="#b5b5a4" metalness={.38} roughness={.5}/></mesh>
  <Box p={[0,.56+lift,0]} s={[.27,.09,.32]} c="#63574a"/>
  <Beam a={[0,.22,.17]} b={[sx*.38,.17,.40]} r={.024} c="#5a544a"/>
  <Box p={[sx*.43,.12,.42]} s={[.28,.23,.31]} c="#91724d"/>
  <Beam a={[sx*.43,.23,.42]} b={[sx*.65,.65-.08*Math.sin(f*.2),.42]} r={.028} c="#6d5741"/>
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
const Background:React.FC=()=>{
 const soil=useMemo(()=>paintTexture("soil"),[]);
 return <>
  <color attach="background" args={["#c7dce1"]}/>
  <fog attach="fog" args={["#d4dfdc",60,150]}/>
  <hemisphereLight args={["#eaf5ff","#a99479",1.8]}/>
  <directionalLight position={[-21,33,19]} color="#ffe6c6" intensity={2.6}/>
  <directionalLight position={[20,15,-16]} color="#bfd9e2" intensity={.65}/>
  <Box p={[0,-.21,0]} s={[150,.40,150]} c="#aaa38d" shadow={false}/>
  <Box p={[0,.012,0]} s={[28,.045,37]} c="#a18b6d" map={soil} shadow={false}/>
  <Box p={[0,-.015,-29]} s={[120,.06,12]} c="#779da5" rough={.9} shadow={false}/>
  <Box p={[0,.055,-22.9]} s={[120,.08,.46]} c="#d5c3a4" shadow={false}/>
  {[-1,1].map(s=><React.Fragment key={s}>
   <Box p={[s*18,.012,0]} s={[7.6,.055,42]} c="#9ba77a" shadow={false}/>
   {Array.from({length:8},(_,i)=><group key={i} position={[s*15.6,0,-17+i*4.9]}><Box p={[0,.53,0]} s={[.12,1.06,.12]} c="#776b52" shadow={false}/><mesh position={[0,1.49,0]} scale={[.67,.91,.66]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color={i%2?"#78915e":"#6f8757"} roughness={1}/></mesh></group>)}
  </React.Fragment>)}
  {Array.from({length:19},(_,i)=>{const x=(i-9)*5.8,h=2.6+(i%5)*.45;return <group key={i} position={[x,0,-39]}>
   <Box p={[0,h/2,0]} s={[5.3,h,4.4]} c={i%2?"#d3c2ac":"#c5b9a7"} shadow={false}/>
   <Box p={[0,h+.21,0]} s={[5.5,.42,4.55]} c="#778482" shadow={false}/>
   {Array.from({length:3},(_,r)=>Array.from({length:4},(_,c)=><Box key={r+"-"+c} p={[(c-1.5)*1.15,.50+r*(h-.7)/3,2.22]} s={[.43,.54,.018]} c="#7c9092" shadow={false}/>))}
  </group>})}
  {[-1,1].map(s=><group key={s} position={[s*9.7,0,-4.4]}>{Array.from({length:5},(_,i)=><Box key={i} p={[(i%2)*.38,.11+Math.floor(i/2)*.18,(i%2)*.37]} s={[.27,.16,1.80]} c="#806650" shadow={false}/>)}<Box p={[0,.11,2.1]} s={[1.3,.20,.74]} c="#8a795e" shadow={false}/></group>)}
 </>;
};
export const EiffelRepairStage:React.FC<EpisodeStageProps>=({globalFrame:f})=>{
 const key:V=[0,0,0];
 return <>
 <Camera f={f}/>
 <Background/>
 <group position={key}><Footings/><Structure f={f}/><Panels f={f} level={1}/><Panels f={f} level={2}/><GalleryDeck f={f}/><MountedHoist f={f}/><Jack f={f} sx={1}/><Jack f={f} sx={-1}/></group>
 {/* No dynamic EffectComposer, temporal blur, changing shadows, or moving background layers. */}
 </>;
};
