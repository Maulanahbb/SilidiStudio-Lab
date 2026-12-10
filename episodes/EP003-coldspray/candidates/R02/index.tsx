import React,{useEffect,useLayoutEffect,useMemo,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {proofState,W,H,FPS,SHOT_FRAMES,FACE,V} from './proof-model';
const C={dark:'#173b42',mint:'#9de5d8',gold:'#e9b949',white:'#f5f6ef'};
type Q=ReturnType<typeof proofState>;
const Box=({pos,size,color,metal=.5}:{pos:V,size:V,color:string,metal?:number})=><mesh position={pos} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.42} metalness={metal}/></mesh>;
function Camera({q}:{q:Q}){const cam=useThree(x=>x.camera);useLayoutEffect(()=>{if(!(cam instanceof THREE.PerspectiveCamera))throw Error('perspective required');cam.position.set(...q.c.pos);cam.up.set(0,1,0);cam.lookAt(...q.c.target);cam.fov=q.c.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);},[cam,q.f]);return null;}
function Surface({q,hdr}:{q:Q,hdr:THREE.Texture}){const rough=useMemo(()=>{const data=new Uint8Array(128*128*4);let seed=14731;for(let y=0;y<128;y++)for(let x=0;x<128;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const a=(y*128+x)*4,v=105+Math.floor((seed>>>24)*.24);data[a]=v;data[a+1]=v;data[a+2]=v;data[a+3]=255;}const t=new THREE.DataTexture(data,128,128,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.needsUpdate=true;return t;},[]);return <>
<Camera q={q}/><color attach="background" args={['#91a9ad']}/><primitive object={hdr} attach="environment"/>
<ambientLight intensity={.5}/><hemisphereLight args={['#f0fcff','#57757a',1.2]}/><directionalLight position={[-5,7,5]} intensity={3.0} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5}/><directionalLight position={[4,2,-3]} intensity={1.3} color="#d8f6ff"/>
<Box pos={[0,-1.62,0]} size={[9,.22,6]} color="#9eb4b5" metal={.15}/><Box pos={[.2,-1.41,0]} size={[5.3,.2,2.9]} color={C.dark}/><Box pos={[1.46,0,0]} size={[.68,2.6,2.2]} color="#95aeb3"/>
<mesh position={[FACE+.012,0,0]} castShadow receiveShadow><boxGeometry args={[.024,2.58,2.18]}/><meshStandardMaterial color="#c0d2d6" metalness={.74} roughness={.43} roughnessMap={rough} bumpMap={rough} bumpScale={.012}/></mesh>
{Array.from({length:12},(_,i)=><mesh key={i} position={[FACE-.045,-1.05+(i%3)*.17,-.68+Math.floor(i/3)*.36]} scale={[.055,.115,.15]} castShadow><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color={i%2?"#b7cbd0":"#95aab0"} metalness={.7} roughness={.46}/></mesh>)}
<mesh position={q.pos} scale={q.scale} castShadow receiveShadow><sphereGeometry args={[1,80,48]}/><meshStandardMaterial color="#c4d8dc" metalness={.72} roughness={.37} roughnessMap={rough} bumpMap={rough} bumpScale={.019}/></mesh>
<mesh position={[FACE-.025,0,0]} rotation={[0,-Math.PI/2,0]} scale={1+q.b*.38} visible={q.stress>.001}><ringGeometry args={[.56,.59,72]}/><meshBasicMaterial color={C.gold} transparent opacity={q.stress*.75} depthWrite={false} side={THREE.DoubleSide}/></mesh>
<Box pos={[1.64,-1.34,.87]} size={[.84,.12,.21]} color={C.gold}/><Box pos={[1.64,-1.34,-.87]} size={[.84,.12,.21]} color={C.gold}/>
</>;}
function Overlay({q}:{q:Q}){const m=q.marker,d=q.dock,e=q.end;return <>
<AbsoluteFill style={{pointerEvents:'none',background:'linear-gradient(180deg,rgba(13,34,40,.93),rgba(13,34,40,.38) 9%,transparent 19%,transparent 70%,rgba(13,34,40,.65) 83%,rgba(13,34,40,.98) 100%)'}}/>
<svg viewBox={'0 0 '+W+' '+H} style={{position:'absolute',width:'100%',height:'100%',pointerEvents:'none'}}><polyline points={m.x+','+m.y+' '+m.x+','+e.y+' '+e.x+','+e.y} fill="none" stroke="#163e45" strokeWidth={6}/><polyline points={m.x+','+m.y+' '+m.x+','+e.y+' '+e.x+','+e.y} fill="none" stroke={C.mint} strokeWidth={2.5}/><circle cx={m.x} cy={m.y} r={11} stroke={C.mint} strokeWidth={3} fill={C.dark}/><circle cx={m.x} cy={m.y} r={4} fill={C.gold}/></svg>
<div style={{position:'absolute',left:d.x,top:d.y,width:d.w,height:d.h,boxSizing:'border-box',border:'2px solid #68a49e',borderRadius:11,background:C.dark,color:C.white,display:'flex',alignItems:'center',padding:'12px 23px',fontSize:28,fontWeight:700}}>Partikel aluminium • memipih</div>
<div style={{position:'absolute',left:58,right:126,top:72,display:'flex',justifyContent:'space-between',fontSize:27,fontWeight:800,letterSpacing:2,color:C.white}}>MADEVERSE<span style={{color:C.mint,fontSize:21}}>03 / COLD SPRAY</span></div>
<div style={{position:'absolute',left:60,top:135,color:C.mint,fontSize:22,fontWeight:750,letterSpacing:1.2}}>DETAIL MIKRO • GERAK DIPERLAMBAT</div>
<div style={{position:'absolute',left:60,right:126,top:1530,color:C.white}}><div style={{fontSize:23,color:C.mint,fontWeight:800,letterSpacing:2,marginBottom:12}}>TAHAP 04 / 06</div><div style={{fontSize:52,lineHeight:1.06,fontWeight:900}}>TUMBUKAN MEMBENTUK IKATAN</div><div style={{fontSize:26,marginTop:16,color:'#d2e0e0'}}>Deformasi plastis saat menyentuh permukaan</div></div>
<div style={{position:'absolute',left:60,right:126,bottom:73,display:'flex',justifyContent:'space-between',fontSize:17,color:'#b9d1d0'}}>SKEMA • BUKAN SIMULASI MATERIAL<span>R02 MOTION PROOF</span></div>
</>;}
const Proof:React.FC=()=>{const f=useCurrentFrame(),q=proofState(f),{width,height}=useVideoConfig();const [hdr,setHdr]=useState<THREE.Texture|null>(null),[handle]=useState(()=>delayRender('Load locked HDR',{timeoutInMilliseconds:120000}));useEffect(()=>{let live=true;new RGBELoader().loadAsync(staticFile('ep003-proof/environment.hdr')).then(t=>{if(!live)return;t.mapping=THREE.EquirectangularReflectionMapping;setHdr(t);}).catch(cancelRender);return()=>{live=false;};},[]);useEffect(()=>{if(hdr)continueRender(handle);},[hdr,handle]);return <AbsoluteFill style={{fontFamily:'Arial,sans-serif',background:'#91a9ad'}}>{hdr&&<ThreeCanvas width={width} height={height} dpr={1} shadows camera={{position:q.c.pos,fov:q.c.fov,near:.05,far:100}} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.03}}><Surface q={q} hdr={hdr}/></ThreeCanvas>}<Overlay q={q}/></AbsoluteFill>;};
const Root=()=> <Composition id="MadeverseColdSprayMicroProof" component={Proof} durationInFrames={SHOT_FRAMES} width={W} height={H} fps={FPS}/>;
registerRoot(Root);
