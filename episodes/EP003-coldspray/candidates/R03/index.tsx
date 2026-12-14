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
 const plans=useMemo(()=>planLayout(p),[JSON.stringify(p)]);
 const [maps,setMaps]=useState<Maps|null>(null),[handle]=useState(()=>delayRender('EP003 locked HDR and original GLB',{timeoutInMilliseconds:120000}));
 useEffect(()=>{let live=true;const url=(v:string)=>staticFile('ep003-assets/'+v);
 Promise.all([new RGBELoader().loadAsync(url('environment.hdr')),new GLTFLoader().loadAsync(url('flange.glb')),new THREE.TextureLoader().loadAsync(url('concrete-diff.jpg'))]).then(([hdr,flange,floor])=>{
  if(!live)return;hdr.mapping=THREE.EquirectangularReflectionMapping;floor.colorSpace=THREE.SRGBColorSpace;floor.wrapS=floor.wrapT=THREE.RepeatWrapping;floor.repeat.set(6,6);floor.anisotropy=8;floor.minFilter=THREE.LinearMipmapLinearFilter;floor.magFilter=THREE.LinearFilter;floor.generateMipmaps=true;floor.needsUpdate=true;
  flange.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)if(m instanceof THREE.MeshStandardMaterial){m.envMapIntensity=.43;m.roughness=Math.max(.48,m.roughness);}}});
  setMaps({hdr,flange:flange.scene,floor});
 }).catch(cancelRender);return()=>{live=false;};},[handle]);
 useEffect(()=>{if(maps)continueRender(handle);},[maps,handle]);
 return <AbsoluteFill style={{background:'#9FB7BC',fontFamily:'Arial,sans-serif'}}>
 {maps&&<ThreeCanvas width={width} height={height} dpr={1.5} shadows camera={{position:c.pos,fov:c.fov,near:.35,far:100}} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.02}}><World s={s} maps={maps}/></ThreeCanvas>}
 <Overlay s={s} l={plans[s.i]}/>
 </AbsoluteFill>;
};
const Root:React.FC=()=> <Composition id="MadeverseColdSprayPortrait" component={Video} width={1080} height={1920} fps={60} durationInFrames={total(DEFAULT)+PAD} defaultProps={DEFAULT} calculateMetadata={({props}:{props:Props})=>({durationInFrames:total(props)+PAD,fps:60,width:1080,height:1920})}/>;
registerRoot(Root);
