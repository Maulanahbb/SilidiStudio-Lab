import React,{useEffect,useLayoutEffect,useState,useRef} from "react";
import {useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from "remotion";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/examples/jsm/loaders/GLTFLoader.js";
const names=["G1_01_face","G1_02_profile","G1_03_reverse","G1_04_twoshot"];
const Stage:React.FC<{index:number}>=({index})=>{
 const {camera}=useThree();
 const [handle]=useState(()=>delayRender("Load exact baked Blender art scene"));
 const [asset,setAsset]=useState<GLTF|null>(null);
 const released=useRef(false);
 useEffect(()=>{
  let alive=true;
  new GLTFLoader().load(staticFile("models/dispatch-art-comparison.glb"),g=>{
   if(!alive)return;
   g.scene.traverse(o=>{
    if((o as THREE.Mesh).isMesh){const m=o as THREE.Mesh;m.castShadow=true;m.receiveShadow=true;}
    if((o as THREE.DirectionalLight).isDirectionalLight){
     const l=o as THREE.DirectionalLight;l.castShadow=true;l.shadow.mapSize.set(2048,2048);
     l.shadow.camera.left=-8;l.shadow.camera.right=8;l.shadow.camera.top=8;l.shadow.camera.bottom=-8;
     l.shadow.camera.near=.05;l.shadow.camera.far=45;l.shadow.bias=-.0002;l.shadow.normalBias=.012;
    }
   });
   g.scene.updateMatrixWorld(true);
   if(g.cameras.length!==4){cancelRender(new Error("Missing comparison cameras"));return;}
   setAsset(g);
  },undefined,e=>cancelRender(new Error("Required dispatch GLB missing: "+String(e))));
  return()=>{alive=false;};
 },[]);
 useLayoutEffect(()=>{
  if(!asset)return;
  const c=asset.cameras.find(x=>x.name===names[index])??asset.cameras[index];
  if(!c||!(c instanceof THREE.PerspectiveCamera)||!(camera instanceof THREE.PerspectiveCamera)){cancelRender(new Error("Camera not imported"));return;}
  c.updateMatrixWorld(true);c.getWorldPosition(camera.position);c.getWorldQuaternion(camera.quaternion);
  camera.fov=c.fov;camera.near=c.near;camera.far=c.far;camera.aspect=720/1280;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  if(!released.current){released.current=true;continueRender(handle);}
 },[asset,camera,index,handle]);
 return <><color attach="background" args={["#b5c9d9"]}/><hemisphereLight args={["#c8dcff","#a99b86",.55]}/>{asset&&<primitive object={asset.scene}/>}</>;
};
const Gate:React.FC=()=>{const index=Math.min(3,useCurrentFrame()),{width,height}=useVideoConfig();return <AbsoluteFill><ThreeCanvas width={width} height={height} shadows dpr={1} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.NoToneMapping,toneMappingExposure:1}}><Stage index={index}/></ThreeCanvas></AbsoluteFill>;};
const Root:React.FC=()=> <Composition id="DispatchArtGate" component={Gate} width={720} height={1280} fps={30} durationInFrames={4}/>;
registerRoot(Root);
