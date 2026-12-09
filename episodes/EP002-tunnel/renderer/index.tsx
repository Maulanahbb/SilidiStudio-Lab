import React,{useEffect,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,staticFile,delayRender,continueRender,cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Props,DEFAULT,total,state,cameraFor,ease,titles,subtitles} from './model';
import {World} from './world';
import {Guidance} from './guidance';
const fg='#f5f6ef',mint='#9de5d8',amber='#e5b56d';
const TunnelShort:React.FC<Props>=(p)=>{
 const f=useCurrentFrame(),{width,height}=useVideoConfig(),s=state(f,p),c=cameraFor(s);
 const [tex,setTex]=useState<THREE.Texture|null>(null),[handle]=useState(()=>delayRender('Load approved concrete texture',{timeoutInMilliseconds:120000}));
 useEffect(()=>{let live=true;new THREE.TextureLoader().loadAsync(staticFile('ep002-assets/concrete-diff.jpg')).then(t=>{if(!live)return;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=4;t.needsUpdate=true;setTex(t)}).catch(e=>cancelRender(e));return()=>{live=false}},[handle]);
 useEffect(()=>{if(tex)continueRender(handle)},[tex,handle]);
 const alpha=ease(s.u/.07),lines=['Pernah terpikir bagaimana caranya?','01  /  ELEMEN BETON','02  /  FONDASI','03  /  TRANSPORTASI','04  /  PENENGGELAMAN','05  /  PENYAMBUNGAN','06  /  KEDAP AIR','07  /  PERLINDUNGAN'];
 return <AbsoluteFill style={{background:'#183e52',fontFamily:'Arial, sans-serif'}}>
 {tex&&<ThreeCanvas width={width} height={height} dpr={1} shadows camera={{position:c.pos,fov:c.fov,near:.08,far:130}} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.0}}><World s={s} map={tex}/></ThreeCanvas>}
 <AbsoluteFill style={{pointerEvents:'none',background:'linear-gradient(180deg,rgba(12,28,38,.94) 0%,rgba(12,28,38,.43) 9%,transparent 19%,transparent 72%,rgba(12,28,38,.48) 83%,rgba(12,28,38,.97) 100%)'}}/>
 <Guidance s={s}/>
 <div style={{position:'absolute',left:58,right:100,top:72,display:'flex',justifyContent:'space-between',color:fg,fontSize:27,fontWeight:800,letterSpacing:2}}>MADEVERSE<span style={{color:mint,fontSize:21}}>02 / TUNNEL</span></div>
 <div style={{position:'absolute',left:58,right:100,top:124,display:'flex',gap:7}}>{p.sceneFrames.map((n,i)=>{const begin=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0),u=Math.max(0,Math.min(1,(f-begin+1)/n));return <div key={i} style={{flex:n,height:4,borderRadius:3,background:'#647b81',overflow:'hidden'}}><div style={{height:4,background:mint,width:(u*100)+'%'}}/></div>})}</div>
 <div style={{position:'absolute',left:58,right:100,top:171,color:mint,fontSize:20,fontWeight:700,letterSpacing:1.8}}>ENGINEERING / IMMERSI</div>
 <div style={{position:'absolute',left:60,right:100,top:1540,color:fg,opacity:alpha}}>
 <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:11}}><div style={{width:44*alpha,height:4,borderRadius:3,background:amber}}/><span style={{color:mint,fontSize:20,fontWeight:800,letterSpacing:1.1}}>{lines[s.i]}</span></div>
 <div style={{fontSize:52,fontWeight:900,lineHeight:1.02,letterSpacing:-.8,maxWidth:900}}>{titles[s.i]}</div>
 <div style={{fontSize:26,color:'#d0dddf',lineHeight:1.18,marginTop:14}}>{subtitles[s.i]}</div>
 <div style={{display:'flex',alignItems:'center',gap:9,marginTop:25}}>{Array.from({length:8},(_,i)=><div key={i} style={{width:i===s.i?40:12,height:8,borderRadius:4,background:i<=s.i?mint:'#547078',opacity:i===s.i?1:.62}}/>)}</div>
 </div>
 <div style={{position:'absolute',bottom:73,left:60,right:100,display:'flex',justifyContent:'space-between',fontSize:16,color:'#c3d0d1',letterSpacing:1.1}}><span>ILUSTRASI • BUKAN PANDUAN KONSTRUKSI</span><span>{Math.round((f+1)/total(p)*100)}%</span></div>
 </AbsoluteFill>
};
const Root:React.FC=()=><Composition id="MadeverseTunnelPortrait" component={TunnelShort} width={1080} height={1920} fps={60} durationInFrames={total(DEFAULT)} defaultProps={DEFAULT} calculateMetadata={({props}:{props:Props})=>({durationInFrames:total(props),fps:60,width:1080,height:1920})}/>;
registerRoot(Root);
