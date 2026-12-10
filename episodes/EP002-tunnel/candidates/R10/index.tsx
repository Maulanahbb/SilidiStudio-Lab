import React,{useEffect,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,staticFile,delayRender,continueRender,cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Props,DEFAULT,total,state,cameraFor,ease,titles,subtitles} from './model';
import {World,type SurfaceMaps} from './world';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {Diagram} from './diagram';
import {Guidance} from './guidance';
const fg='#f5f6ef',mint='#9de5d8',amber='#e5b56d';
const TunnelShort:React.FC<Props>=(p)=>{
 const f=useCurrentFrame(),{width,height}=useVideoConfig(),s=state(f,p),c=cameraFor(s);
 const [maps,setMaps]=useState<SurfaceMaps|null>(null),[handle]=useState(()=>delayRender('Load approved PBR/HDR textures',{timeoutInMilliseconds:120000}));
 useEffect(()=>{let live=true;const t=new THREE.TextureLoader(),glb=new GLTFLoader(),url=(v:string)=>staticFile('ep002-assets/'+v);Promise.all([t.loadAsync(url('concrete-diff.jpg')),t.loadAsync(url('concrete-normal.jpg')),t.loadAsync(url('concrete-rough.jpg')),new RGBELoader().loadAsync(url('environment.hdr')),glb.loadAsync(url('grab-jaw.glb')),glb.loadAsync(url('grab-head.glb')),glb.loadAsync(url('dredger-vessel.glb'))]).then(([diff,normal,rough,hdr,jaw,head,vessel])=>{if(!live)return;diff.colorSpace=THREE.SRGBColorSpace;normal.colorSpace=THREE.NoColorSpace;rough.colorSpace=THREE.NoColorSpace;for(const x of [diff,normal,rough]){x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(2,2);x.anisotropy=8;x.minFilter=THREE.LinearMipmapLinearFilter;x.magFilter=THREE.LinearFilter;x.generateMipmaps=true;x.needsUpdate=true;}hdr.mapping=THREE.EquirectangularReflectionMapping;for(const a of [jaw.scene,head.scene,vessel.scene])a.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});setMaps({diff,normal,rough,hdr,grabJaw:jaw.scene,grabHead:head.scene,dredger:vessel.scene});}).catch(e=>cancelRender(e));return()=>{live=false}},[handle]);
 useEffect(()=>{if(maps)continueRender(handle)},[maps,handle]);
 const alpha=ease(s.u/.07);
 return <AbsoluteFill style={{background:'#b8cbd5',fontFamily:'Arial, sans-serif'}}>
 {maps&&<ThreeCanvas width={width} height={height} dpr={1.5} shadows camera={{position:c.pos,fov:c.fov,near:.35,far:130}} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.02}}><World s={s} maps={maps}/></ThreeCanvas>}
 <AbsoluteFill style={{pointerEvents:'none',background:'linear-gradient(180deg,rgba(15,30,36,.90) 0%,rgba(15,30,36,.40) 8%,transparent 16%,transparent 77%,rgba(15,30,36,.47) 84%,rgba(15,30,36,.96) 100%)'}}/>
 <Guidance s={s}/>
 <div style={{position:'absolute',left:58,right:126,top:72,display:'flex',justifyContent:'space-between',color:fg,fontSize:26,fontWeight:800,letterSpacing:2}}>MADEVERSE<span style={{color:mint,fontSize:21}}>02 / TUNNEL</span></div>
 <div style={{position:'absolute',left:58,right:126,top:124,display:'flex',gap:7}}>{p.sceneFrames.map((n,i)=>{const begin=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0),u=Math.max(0,Math.min(1,(f-begin+1)/n));return <div key={i} style={{flex:n,height:4,borderRadius:3,background:'#647b81',overflow:'hidden'}}><div style={{height:4,background:mint,width:(u*100)+'%'}}/></div>})}</div>
 <div style={{position:'absolute',left:60,right:126,top:155,color:fg,fontSize:22,fontWeight:650,letterSpacing:1.3,opacity:s.i===6&&s.shot===1?1:1-ease(s.age/32)}}>{s.i===6&&s.shot===1?'DETAIL SAMBUNGAN / SKEMA DIPERBESAR':s.i===0?'BAGAIMANA TEROWONGAN DIBANGUN?':'REKONSTRUKSI PROSES'}</div>
 <div style={{position:'absolute',left:60,right:126,top:1535,color:fg,opacity:alpha}}>
 <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:11}}><div style={{width:44*alpha,height:4,borderRadius:3,background:amber}}/><span style={{color:mint,fontSize:20,fontWeight:800,letterSpacing:2}}>{'TAHAP '+String(s.i+1).padStart(2,'0')+' / 08'}</span></div>
 <div style={{fontSize:51,fontWeight:900,lineHeight:1.08,letterSpacing:-.8,maxWidth:900}}>{titles[s.i]}</div>
 <div style={{fontSize:25,color:'#c5d2d3',lineHeight:1.17,marginTop:9}}>{subtitles[s.i]}</div>
 <div style={{marginTop:9}}><Diagram s={s}/></div>
 </div>
 <div style={{position:'absolute',bottom:73,left:60,right:126,display:'flex',justifyContent:'space-between',fontSize:16,color:'#c3d0d1',letterSpacing:1.1}}><span>ILUSTRASI • BUKAN PANDUAN KONSTRUKSI</span><span>{Math.round((f+1)/total(p)*100)}%</span></div>
 </AbsoluteFill>
};
const Root:React.FC=()=><Composition id="MadeverseTunnelPortrait" component={TunnelShort} width={1080} height={1920} fps={60} durationInFrames={total(DEFAULT)} defaultProps={DEFAULT} calculateMetadata={({props}:{props:Props})=>({durationInFrames:total(props),fps:60,width:1080,height:1920})}/>;
registerRoot(Root);
