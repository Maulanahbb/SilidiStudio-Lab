import React,{useMemo,useLayoutEffect} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {EffectComposer,N8AO} from "@react-three/postprocessing";
import {Box,Beam} from "./MonasWorld";
import {cameraAt,mechanics,H,HEIGHT,type CraneProps,type V} from "./CraneModel";
import type {DetailFrame} from "./CraneDetailTypes";
export type CraneAssets={mast:THREE.Group;cage:THREE.Group;head:THREE.Group;diff:THREE.Texture;normal:THREE.Texture;rough:THREE.Texture;hdr:THREE.Texture;settle:number[];callouts:(DetailFrame|null)[]};
const Camera:React.FC<{f:number;p:CraneProps}>=({f,p})=>{const {camera}=useThree(),c=cameraAt(f,p);useLayoutEffect(()=>{camera.position.set(...c.p);camera.lookAt(...c.q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=c.fov;camera.near=.08;camera.far=180;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);},[camera,c]);return null;};
const Model:React.FC<{asset:THREE.Group;p:V}>=({asset,p})=>{const o=useMemo(()=>asset.clone(true),[asset]);return <primitive object={o} position={p}/>;};
const Cyl:React.FC<{p:V;r:number;h:number;c:string;metal?:number;rotation?:V}>=({p,r,h,c,metal=.35,rotation=[0,0,0]})=><mesh position={p} rotation={rotation} castShadow receiveShadow><cylinderGeometry args={[r,r,h,20]}/><meshStandardMaterial color={c} metalness={metal} roughness={.43}/></mesh>;
const Site:React.FC<{a:CraneAssets;look:string}>=({a,look})=>{
 const {scene}=useThree();
 const maps=look==="base"?{}:{map:a.diff,normalMap:a.normal,roughnessMap:a.rough,normalScale:new THREE.Vector2(.35,.35)};
 useLayoutEffect(()=>{const old=scene.environment;scene.environment=look==="base"?null:a.hdr;return()=>{scene.environment=old;};},[scene,a,look]);
 return <>
  <color attach="background" args={["#b8cbd5"]}/><fog attach="fog" args={["#b8cbd5",52,150]}/>
  <hemisphereLight args={["#ecf5ff","#777367",look==="base"?1.45:.92]}/>
  <directionalLight position={[-16,31,19]} intensity={look==="base"?2.5:2.2} color="#fff0d7" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-19} shadow-camera-right={19} shadow-camera-top={24} shadow-camera-bottom={-14} shadow-camera-near={.1} shadow-camera-far={90} shadow-bias={-.0004} shadow-normalBias={.025}/>
  <directionalLight position={[14,19,-16]} intensity={.65} color="#b8d9f3"/>
  <mesh position={[0,-.17,0]} receiveShadow><boxGeometry args={[80,.32,80]}/><meshStandardMaterial color="#b4ab99" roughness={.98}/></mesh>
  <mesh position={[0,.075,0]} receiveShadow castShadow><boxGeometry args={[4.4,.15,4.4]}/><meshStandardMaterial color="#c0bdb1" roughness={.9} {...maps}/></mesh>
  {[-1,1].flatMap(x=>[-1,1].map(z=><Box key={x+"-"+z} p={[x*.72,.145,z*.72]} s={[.39,.09,.39]} c="#4a5050" metal={.45}/>))}
  {/* A half-built tower behind the crane; deliberately outside the crane corridor. */}
  <group position={[-9,0,-9.5]}>
   {Array.from({length:5},(_,i)=><React.Fragment key={i}>
    <mesh position={[0,.10+2.35*i,0]} receiveShadow><boxGeometry args={[8,.20,7.5]}/><meshStandardMaterial color="#a6aaa5" roughness={.86} {...maps}/></mesh>
    {[-3.6,0,3.6].flatMap(x=>[-3.3,3.3].map(z=><mesh key={x+"-"+z} position={[x,1.22+2.35*i,z]} castShadow receiveShadow><boxGeometry args={[.29,2.25,.29]}/><meshStandardMaterial color="#b9b9ae" roughness={.9} {...maps}/></mesh>))}
    {[-1,1].map(z=><group key={z}>{Array.from({length:6},(_,k)=><Box key={k} p={[-3.75+k*1.5,1.1+2.35*i,z*3.63]} s={[.045,1.95,.07]} c="#6e7778" shadow={false}/>)}<Box p={[0,1.95+2.35*i,z*3.63]} s={[7.6,.06,.07]} c="#7e8b8a" shadow={false}/></group>)}
   </React.Fragment>)}
  </group>
  {Array.from({length:18},(_,i)=>{const t=i*2.39996,r=26+(i%4)*6,h=4+(i*7%13);return <Box key={i} p={[Math.cos(t)*r,h/2,Math.sin(t)*r]} s={[3.6+(i%3)*1.5,h,4.2]} c={["#b7c4c6","#bfc6bd","#aebbc1"][i%3]} shadow={false}/>;})}
  {Array.from({length:7},(_,i)=><Box key={i} p={[5.6,.17,-4+i*.55]} s={[2.2,.34,.43]} c={i%2?"#7b7970":"#a7a293"} shadow={false}/>)}
  <Box p={[6.7,.43,4.1]} s={[3.7,.86,1.8]} c="#6c8586" shadow={false}/>
  <Box p={[6.7,.90,4.1]} s={[3.8,.075,1.9]} c="#d1d7d2" shadow={false}/>
 </>;
};
export const CraneStage:React.FC<{frame:number;props:CraneProps;assets:CraneAssets}>=({frame,props,assets:a})=>{
 const s=mechanics(frame,props,a.settle),look=props.look??"ao",railY=s.head-HEIGHT-.05,rx=3.25+2.7*s.railRetract;
 const rodBottom=H-2.95,rodTop=s.head-.31;
 return <>
  <Camera f={frame} p={props}/><Site a={a} look={look}/>
  {Array.from({length:5},(_,i)=><Model key={i} asset={a.mast} p={[0,.15+i*HEIGHT,0]}/>)}
  <Model asset={a.mast} p={[s.loadX,s.loadY,0]}/>
  <Model asset={a.cage} p={[0,s.head,0]}/><Model asset={a.head} p={[0,s.head,0]}/>
  {/* Guide supports and schematic hydraulic actuator outside the mast envelope. */}
  <Box p={[-1.15,H-2.95,0]} s={[.50,.22,1.62]} c="#507c63" metal={.35}/>
  <Cyl p={[-1.14,rodBottom+.53,0]} r={.175} h={1.06} c="#a44d39"/>
  <Cyl p={[-1.14,(rodBottom+.98+rodTop)/2,0]} r={.078} h={Math.max(.001,rodTop-(rodBottom+.98))} c="#b9c4c5" metal={.84}/>
  <Box p={[-1.14,rodTop,0]} s={[.29,.22,.34]} c="#a44d39" metal={.4}/>
  {[-1,1].map(z=><group key={z}>
   <Box p={[(rx-.85)/2,railY,z*.97]} s={[rx+.85,.10,.13]} c="#446c75" metal={.36}/>
   <Box p={[rx-.19,railY-.14,z*.97]} s={[.22,.27,.21]} c="#3d5b62" metal={.35}/>
   {s.scene>=1&&(s.scene>1||s.progress(1,0)===1)&&(s.slide<1||s.settle<1)?<Box p={[s.loadX,s.loadY-.025,z*.86]} s={[.45,.05,.23]} c="#64757a" metal={.55}/>:null}
  </group>)}
  <Box p={[3.25,s.head+1.12,0]} s={[.43,.27,.91]} c="#343b3f" metal={.55}/>
  <Beam a={[3.25,s.head+1.02,0]} b={[3.25,s.hookY+.06,0]} r={.022} c="#3d4444" metal={.22}/>
  <Box p={[3.25,s.hookY,0]} s={[.27,.20,.21]} c="#42484a" metal={.45}/>
  <mesh position={[3.25,s.hookY-.13,0]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[.09,.027,8,20,Math.PI*1.55]}/><meshStandardMaterial color="#4a5151" metalness={.55} roughness={.4}/></mesh>
  {s.parked<.001&&s.slide===0&&[-1,1].map(z=><Beam key={z} a={[3.25,s.hookY-.16,0]} b={[3.25,s.loadY+HEIGHT,z*.65]} r={.016} c="#555b57"/>)}
  {s.secured>.001&&[-1,1].flatMap(x=>[-1,1].map(z=><Box key={x+"-"+z} p={[x*.72,H+.035,z*.72]} s={[.295,.085,.295]} c="#4c5556" metal={.75}/>))}
  {look==="ao"&&<EffectComposer multisampling={0} enableNormalPass={false}><N8AO aoRadius={.52} intensity={.9} distanceFalloff={.55}/></EffectComposer>}
 </>;
};
