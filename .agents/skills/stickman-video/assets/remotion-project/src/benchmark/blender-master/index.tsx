import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import * as THREE from "three";
import {GLTFLoader,type GLTF} from "three/examples/jsm/loaders/GLTFLoader.js";
import {useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from "remotion";
import {EiffelDetailWorld} from "../../episodes/EiffelDetailWorld";
import {Box,Beam,paintTexture} from "../../episodes/MonasWorld";
type V=[number,number,number];
const FPS=30,TOTAL=228;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const travel=(t:number)=>1.95*ease((t-2)/1.48);
type Loaded={scene:THREE.Group;mixer:THREE.AnimationMixer;action:THREE.AnimationAction;duration:number;faces:THREE.Mesh[]};
const Actor:React.FC<{frame:number}>=({frame})=>{
 const [handle]=useState(()=>delayRender("Load and evaluate the Blender skin/animation"));
 const [asset,setAsset]=useState<Loaded|null>(null);
 const released=useRef(false);
 useEffect(()=>{
  let alive=true;
  new GLTFLoader().load(staticFile("models/blender-master-actor.glb"),(g:GLTF)=>{
   if(!alive)return;
   const faces:THREE.Mesh[]=[];let skins=0;
   g.scene.traverse(o=>{
    const m=o as THREE.Mesh;
    if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;if((m as THREE.SkinnedMesh).isSkinnedMesh)skins++;if(m.morphTargetDictionary)faces.push(m);}
   });
   const clip=[...g.animations].sort((a,b)=>b.duration-a.duration)[0];
   if(!clip||clip.duration<7.4||!skins||!faces.length){cancelRender(new Error("GLB skeletal/morph/animation validation failed"));return;}
   const mixer=new THREE.AnimationMixer(g.scene),action=mixer.clipAction(clip);
   action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
   console.log("GLB_RUNTIME_OK",skins,faces.length,clip.name,clip.duration);
   setAsset({scene:g.scene,mixer,action,duration:clip.duration,faces});
  },undefined,e=>cancelRender(new Error("Required master actor GLB failed: "+String(e))));
  return()=>{alive=false;};
 },[]);
 useLayoutEffect(()=>{
  if(!asset)return;
  const t=frame/FPS;
  asset.action.enabled=true;asset.action.paused=false;asset.action.play();asset.mixer.setTime(Math.min(t,asset.duration-.00001));
  const blink=Math.max(0,1-Math.abs((t%2.32)-1.23)/.065);
  const concern=ease((t-3.95)/.14)*(1-ease((t-5.2)/.25));
  const surprise=ease((t-5.42)/.14)*(1-ease((t-6.16)/.32));
  const smile=ease((t-6.25)/.35);
  const values:Record<string,number>={Blink:blink*(1-surprise),Widen:surprise,Squint:concern*.55,Concern:concern,Angry:surprise*.20,Smile:smile,Frown:concern*.70,Open:surprise,Talk:0};
  for(const m of asset.faces){
   const d=m.morphTargetDictionary!,v=m.morphTargetInfluences!;
   for(const [k,i] of Object.entries(d))v[i]=values[k]??0;
  }
  asset.scene.updateMatrixWorld(true);if(!released.current){released.current=true;continueRender(handle);}
 },[asset,frame,handle]);
 return asset?<group position={[0,.12,0]}><primitive object={asset.scene}/></group>:null;
};
const World:React.FC=()=>{
 const paving=useMemo(()=>paintTexture("paving"),[]);
 return <>
 <EiffelDetailWorld/>
 <directionalLight position={[-3,7,5]} intensity={1.25} color="#fff0d5" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={.1} shadow-camera-far={30} shadow-bias={-.0002} shadow-normalBias={.02}/>
 <Box p={[0,.055,0]} s={[18,.11,21]} c="#bab4a6" map={paving} shadow={false}/>
 <Box p={[0,.058,5.6]} s={[18,.12,.19]} c="#d9c6a7"/>
 <Box p={[0,.018,8.7]} s={[23,.04,6]} c="#6a6c6c" shadow={false}/>
 {[-4.8,4.8].map(x=><group key={x}>
  <Box p={[x,2.2,-4.5]} s={[4.0,4.4,2.6]} c="#bca287"/>
  <Box p={[x,4.42,-4.5]} s={[4.22,.17,2.78]} c="#817469"/>
  {[.95,2.80].flatMap(y=>[-1.18,0,1.18].map(dx=><group key={y+"-"+dx}><Box p={[x+dx,y,-3.17]} s={[.76,1.18,.07]} c="#cfc1a9"/><Box p={[x+dx,y,-3.12]} s={[.64,1.05,.036]} c="#63808c" metal={.16}/><Box p={[x+dx,y,-3.09]} s={[.038,1.05,.018]} c="#c7bea6"/><Box p={[x+dx,y-.58,-3.07]} s={[.83,.10,.22]} c="#cab899"/></group>))}
 </group>)}
 {[-4.2,4.2].map(x=><group key={x} position={[x,.12,3.9]}>
  <Beam a={[0,0,0]} b={[0,2.9,0]} r={.04} c="#4b595b"/><Box p={[0,.16,0]} s={[.22,.32,.22]} c="#53615f"/><Box p={[0,2.91,0]} s={[.25,.32,.25]} c="#eee3be"/><Box p={[0,3.12,0]} s={[.33,.09,.33]} c="#46565a"/>
 </group>)}
 {/* Parcel station: a fixed prop near the reach target, not attached to the hand. */}
 <Box p={[-.24,.225,1.59]} s={[.38,.21,.36]} c="#836246"/>
 <Box p={[-.24,.375,1.59]} s={[.32,.09,.29]} c="#c9a270"/>
 <Box p={[-.24,.435,1.59]} s={[.27,.12,.23]} c="#cfb48a"/>
 <Box p={[-.24,.498,1.59]} s={[.052,.006,.23]} c="#e7d4b4"/>
 </>;
};
const Camera:React.FC<{frame:number}>=({frame})=>{
 const {camera}=useThree();
 const t=frame/FPS,z=travel(t);
 let p:V,q:V,fov:number;
 if(t<2){const a=t/2*2*Math.PI+.15;const r=4.0;p=[r*Math.sin(a),1.43,r*Math.cos(a)];q=[0,1.12,0];fov=44;}
 else if(t<3.50){p=[-.74,1.55,z-3.20];q=[0,1.10,z+.1];fov=48;}
 else if(t<4.04){const u=ease((t-3.50)/.54);p=[mix(-2.5,-2.1,u),1.52,z-1.65];q=[0,1.13,z];fov=45;}
 else if(t<5.42){const u=ease((t-4.04)/1.38);p=[mix(-2.32,-1.9,u),1.43,z-2.5];q=[-.11,1.00,z-.12];fov=43;}
 else {const u=ease((t-5.42)/2.16);p=[mix(-.6,-.25,u),mix(1.50,1.56,u),z-mix(2.38,1.95,u)];q=[0,mix(1.28,1.49,u),z];fov=42;}
 useLayoutEffect(()=>{camera.position.set(...p);camera.lookAt(...q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=fov;camera.near=.04;camera.far=260;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);},[camera,p,q,fov]);
 return null;
};
const Gate:React.FC=()=>{const frame=useCurrentFrame(),{width,height}=useVideoConfig();return <AbsoluteFill style={{backgroundColor:"#b6d0df"}}><ThreeCanvas width={width} height={height} shadows dpr={1} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.0}}><Camera frame={frame}/><World/><Actor frame={frame}/></ThreeCanvas></AbsoluteFill>;};
const Root:React.FC=()=> <Composition id="BlenderMasterGate" component={Gate} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL}/>;
registerRoot(Root);
