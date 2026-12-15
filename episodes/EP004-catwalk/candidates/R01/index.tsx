import React,{useEffect,useMemo,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,staticFile,delayRender,continueRender,cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {Props,DEFAULT,total,state,cameraFor,planLayout,PAD} from './model';
import {World,Maps} from './world';
import {Overlay} from './overlay';
const Video:React.FC<Props>=(p)=>{
 const f=Math.max(0,useCurrentFrame()-PAD),{width,height}=useVideoConfig(),s=state(f,p),c=cameraFor(s);
 const plans=useMemo(()=>planLayout(p),[JSON.stringify(p)]),[maps,setMaps]=useState<Maps|null>(null),[handle]=useState(()=>delayRender('EP004 HDR and original Blender tower',{timeoutInMilliseconds:120000}));
 useEffect(()=>{let live=true;const url=(v:string)=>staticFile('ep004-assets/'+v);
 Promise.all([new RGBELoader().loadAsync(url('environment.hdr')),new GLTFLoader().loadAsync(url('tower.glb'))]).then(([hdr,tower])=>{
 if(!live)return;hdr.mapping=THREE.EquirectangularReflectionMapping;tower.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)if(m instanceof THREE.MeshStandardMaterial){m.roughness=Math.max(.65,m.roughness);m.envMapIntensity=.36}}});setMaps({hdr,tower:tower.scene});
 }).catch(cancelRender);return()=>{live=false}},[handle]);
 useEffect(()=>{if(maps)continueRender(handle)},[maps,handle]);
 return <AbsoluteFill style={{background:'#B2C6C7',fontFamily:'Arial,sans-serif'}}>
 {maps&&<ThreeCanvas width={width} height={height} dpr={1.5} shadows camera={{position:c.pos,fov:c.fov,near:.35,far:170}} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.02}}><World s={s} maps={maps}/></ThreeCanvas>}
 <Overlay s={s} dock={plans[s.i]}/>
 </AbsoluteFill>;
};
const Root:React.FC=()=> <Composition id="MadeverseCatwalkPortrait" component={Video} width={1080} height={1920} fps={60} durationInFrames={total(DEFAULT)+PAD} defaultProps={DEFAULT} calculateMetadata={({props}:{props:Props})=>({durationInFrames:total(props)+PAD,fps:60,width:1080,height:1920})}/>;
registerRoot(Root);
