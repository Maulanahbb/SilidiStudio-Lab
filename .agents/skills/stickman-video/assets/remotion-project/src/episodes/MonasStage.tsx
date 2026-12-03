import React, {useLayoutEffect,useMemo} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {Character25D} from "../components/three/Character25D";
import {GlbAssetLoader} from "../components/three/DioramaProps3D";
import {Particles3D} from "../components/three/Particles3D";
import {PostEffects3D} from "../components/three/PostEffects3D";
import {UrbanWorld,Podium,Shaft,Foundation,Gallery,Flag,DimensionLabel,Beam,Box,paintTexture,clamp01,smooth,lerp,type Vec3} from "./MonasWorld";
import type {EpisodeStageProps} from "./types";
import type {Particle3DEmitter} from "../types/scene";

type Shot={name:string;p:Vec3[];q:Vec3[];fov:[number,number];blur:number};
const shot=(name:string,a:Vec3,b:Vec3,c:Vec3,d:Vec3,e:Vec3,f:Vec3,fo:[number,number],blur=.07):Shot=>({name,p:[a,b,c],q:[d,e,f],fov:fo,blur});
const S=[
 [
  shot("hero-hook",[14,18,35],[12,16,33],[10,15,32],[0,13.3,0],[0,13.3,0],[0,13.1,0],[51,50]),
  shot("host-look-up",[-2.88,.91,13.34],[-2.55,.86,13.0],[-2.34,.84,12.92],[-2.2,.42,11.4],[-2.2,.43,11.4],[-2.2,.48,11.4],[42,39]),
  shot("time-rewind",[10,9,29],[6,7,26],[2,5.6,24],[0,8.8,0],[0,7,0],[0,5.7,0],[55,57],.16),
 ],
 [
  shot("empty-site",[-14,7,18],[-11,6,16],[-9.5,5.8,15.0],[0,.8,0],[0,.9,0],[0,1.05,0],[52,51]),
  shot("first-pile",[3.2,3.45,6.0],[2.7,3.0,5.3],[2.35,2.65,4.95],[0,1.9,0],[0,1.85,0],[0,1.65,0],[43,41]),
  shot("pile-section",[-8.5,9,13.2],[-3.9,10.9,12.8],[1.0,11.3,11.5],[0,.6,0],[0,.7,0],[0,.75,0],[53,53],.11),
 ],
 [
  shot("base-assembly",[12,9.4,23],[8.3,8.6,21],[4.5,7.7,20],[0,1.55,0],[0,1.65,0],[0,2.0,0],[55,53]),
  shot("cawan-reveal",[10.4,6.2,17.4],[5.5,6.0,17.4],[1.5,5.4,16.5],[0,2.2,0],[0,2.4,0],[0,2.6,0],[53,52],.09),
 ],
 [
  shot("tower-rise-ground",[8.4,4.0,22.0],[7.3,5.0,21.0],[6.5,7.8,20.5],[0,5.3,0],[0,7.2,0],[0,9.4,0],[55,56],.11),
  shot("climb-the-shaft",[6.9,12.6,14.6],[6.3,16.0,13.5],[5.8,20.6,12.5],[0,12,0],[0,16,0],[0,20.2,0],[48,47],.16),
  shot("observation-deck",[5.6,24.8,9.8],[4.2,24.0,8.5],[3.7,23.7,8.0],[0,23.0,0],[0,23.0,0],[0,23.08,0],[42,40]),
 ],
 [
  shot("museum-cutaway",[5.8,4.1,10.9],[2.2,3.8,10.2],[-.5,3.45,9.1],[0,1.5,0],[0,1.5,0],[0,1.6,0],[52,49]),
  shot("museum-detail",[2.8,2.6,5.0],[1.2,2.5,4.8],[.4,2.42,4.2],[2.6,1.58,-.2],[2.8,1.62,-.5],[3.0,1.65,-.7],[44,42]),
 ],
 [
  shot("crown-incoming",[7.3,27.1,13.1],[5.6,27.0,11.4],[4.2,26.6,10.4],[0,26.1,0],[0,25.8,0],[0,25.5,0],[46,43]),
  shot("gold-install",[2.8,26.3,7.1],[1.4,25.9,6.6],[.4,25.4,6.4],[0,25.4,0],[0,25.2,0],[0,24.95,0],[40,37]),
  shot("gold-orbit",[3.6,27.3,8.0],[6.2,27.6,6.5],[8.0,27.8,3.8],[0,25.1,0],[0,25.1,0],[0,25.0,0],[42,42],.1),
 ],
 [
  shot("height-cawan",[7.0,5.3,15.1],[5.0,4.8,14.3],[3.4,4.4,13.6],[0,2.05,0],[0,2.06,0],[0,2.08,0],[49,48]),
  shot("height-gallery",[1.5,3.8,11.2],[-1.5,3.6,10.9],[-3.0,3.5,11.2],[0,1.5,0],[0,1.5,0],[0,1.52,0],[49,48]),
  shot("width-cawan",[6.6,7.0,15.0],[2.9,7.8,14.9],[-1.6,8.2,14.1],[0,3.0,0],[0,3.0,0],[0,3.0,0],[53,53]),
 ],
 [
  shot("host-payoff",[-2.65,.86,13.1],[-2.43,.82,12.94],[-2.18,.85,13.02],[-2.2,.42,11.4],[-2.2,.45,11.4],[-2.2,.46,11.4],[42,40]),
  shot("park-reveal",[12,11,38],[19,14,37],[24,18,34],[0,11.2,0],[0,12.3,0],[0,13.0,0],[55,54],.12),
  shot("golden-finale",[18,18,37],[10,20,40],[2,21,42],[0,13.4,0],[0,13.3,0],[0,13.25,0],[49,47],.07),
 ],
];
const curve=(v:Vec3[])=>new THREE.CatmullRomCurve3(v.map(x=>new THREE.Vector3(...x)),false,"centripetal");
const vec=(p:THREE.Vector3):Vec3=>[p.x,p.y,p.z];
const Camera:React.FC<{p:Vec3;q:Vec3;fov:number;impact:number}>=({p,q,fov,impact})=>{
 const {camera}=useThree();
 useLayoutEffect(()=>{camera.position.set(p[0]+impact*.022,p[1]-impact*.026,p[2]);camera.lookAt(...q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=fov;camera.updateProjectionMatrix();}},[camera,p,q,fov,impact]);
 return null;
};
const PulseDust:React.FC<{frame:number;fps:number;total:number;when:number;position:Vec3;count?:number}>=({frame,fps,total,when,position,count=16})=>{
 const emitters=useMemo<Particle3DEmitter[]>(()=>[{type:"dust_tumble",position,startAt:0,startAtSec:when,durationSec:.85,scale:.25,color:"#cbb58d",count,wind:[.45,.65,.1]}],[when,position,count]);
 return <Particles3D emitters={emitters} frame={frame} fps={fps} totalFrames={total}/>;
};
const Measure:React.FC<{a:Vec3;b:Vec3;label:string;at:Vec3;width:number}>=({a,b,label,at,width})=><>
 <Beam a={a} b={b} r={.027} c="#2bceca" metal={.04}/>
 {([a,b] as Vec3[]).map((q,i)=><mesh key={i} position={q}><sphereGeometry args={[.075,12,8]}/><meshBasicMaterial color="#64f3dd"/></mesh>)}
 <DimensionLabel text={label} p={at} width={width}/>
 </>;
export const MonasStage:React.FC<EpisodeStageProps>=({globalFrame,globalSec,totalFrames,fps,activeSceneIdx,localFrame,activeScene,mouthOpen,sceneStarts})=>{
 const scene=Math.min(7,activeSceneIdx),t=clamp01(localFrame/Math.max(1,activeScene.durationInFrames-1));
 const dur=activeScene.durationSec||1;
 const cue=(name:string,fallback:number)=>clamp01((activeScene.visualCues.find(c=>c.visual===name)?.startSec??fallback*dur)/dur);
 const shots=S[scene],beat=Math.min(shots.length-1,Math.floor(t*shots.length));
 const u=smooth(t*shots.length-beat);
 const allCurves=useMemo(()=>S.map(v=>v.map(s=>({p:curve(s.p),q:curve(s.q)}))),[]);
 const cur=allCurves[scene][beat],chosen=shots[beat];
 const p=vec(cur.p.getPoint(u)),q=vec(cur.q.getPoint(u));
 const fov=lerp(chosen.fov[0],chosen.fov[1],u);
 const marble=useMemo(()=>paintTexture("marble"),[]);
 const soil=useMemo(()=>paintTexture("soil"),[]);
 const full=scene===0||scene>=7;
 const foundation=scene===1;
 const cutaway=scene===4;
 const park=full?1:0;
 const baseProgress=scene===0||scene>=3?1:scene===2?smooth((t-.05)/.89):0;
 const towerProgress=scene===0||scene>=4?1:scene===3?smooth((t+.02)/.78):0;
 const liftStart=scene===5?Math.max(.27,Math.min(.65,cue("gold",.42))):.42;
 const flameDrop=scene===5?smooth((t-.08)/(liftStart-.08)):1;
 const flameY=scene===5?23.6+2.5*(1-flameDrop):23.6;
 const goldVisible=scene===0||scene>=5;
 const impact=scene===1?Math.max(.19,Math.min(.72,cue("pile",.50))):0;
 const impactAbs=(sceneStarts[1]??0)/fps+impact*dur;
 const thump=scene===1?Math.exp(-Math.pow((t-impact)/.035,2)):0;
 const warm=scene===7?smooth(t*.8+.2):scene===0?.30:0;
 const hostShown=(scene===0&&beat===1)||(scene===7&&beat===0);
 const hostX=-2.2-.07*Math.sin(globalSec*1.9);
 const lookUp=scene===0?smooth((u-.08)/.60):.28;
 const reach=scene===0?smooth((u-.10)/.70)*.82:.28+.40*Math.sin(u*Math.PI);
 return <>
  <Camera p={p} q={q} fov={fov} impact={thump}/>
  <UrbanWorld frame={globalFrame} fps={fps} park={park} pit={foundation} warm={warm}/>
  <group visible={foundation}><Foundation t={t} impact={impact} soil={soil}/></group>
  <group visible={baseProgress>.002}><Podium progress={baseProgress} cutaway={cutaway||scene===6&&beat===1} marble={marble}/></group>
  <group visible={towerProgress>.002&&!cutaway&&!(scene===6&&beat===1)}><Shaft progress={towerProgress} marble={marble}/></group>
  <group visible={cutaway||scene===6&&beat===1}><Gallery/></group>
  <group visible={goldVisible&&!cutaway&&!(scene===6&&beat===1)}>
   <GlbAssetLoader publicPath="models/monas_flame_original.glb" position={[0,flameY,0]} anchorBottom={false} required/>
  </group>
  <group visible={scene===5&&flameDrop<.995}>
   {/* A schematic hoisting rig, not a claim about the exact historical crane. */}
   <GlbAssetLoader publicPath="models/hybrid_arch_crane.glb" position={[-27.14,0,0]} rotation={[0,Math.PI/2,0]} scale={5.9} anchorBottom={false} required/>
   <Beam a={[0,29.5,0]} b={[0,Math.min(29.49,flameY+2.78),0]} r={.022} c="#3e4b4e" metal={.48}/>
  </group>
  <group visible={scene===1}><PulseDust frame={globalFrame} fps={fps} total={totalFrames} when={impactAbs} position={[0,1.1,0]}/></group>
  {scene===1&&<DimensionLabel text="1961" p={[0,5.13,0]} width={2.05}/>}
  {scene===3&&beat===2&&<DimensionLabel text="115 m" p={[1.75,23.45,0]} width={1.05}/>}
  {scene===6&&beat===0&&<Measure a={[5.1,.06,5.0]} b={[5.1,3.4,5.0]} at={[5.4,1.73,5.0]} label="17 m" width={1.65}/>}
  {scene===6&&beat===1&&<Measure a={[-5.55,.92,4.7]} b={[-5.55,2.52,4.7]} at={[-5.45,1.78,4.7]} label="8 m" width={1.52}/>}
  {scene===6&&beat===2&&<Measure a={[-4.5,3.65,4.65]} b={[4.5,3.65,4.65]} at={[0,4.04,4.65]} label="45 × 45 m" width={2.65}/>}
  {scene===0&&beat===0&&<DimensionLabel text="132 m" p={[3.8,19.0,0]} width={2.8}/>}
  {scene===7&&beat===2&&<DimensionLabel text="1975" p={[0,28.3,0]} width={2.45}/>}
  <group visible={full}><Flag p={[4.9,.08,10.6]} sec={globalSec}/></group>
  <group visible={hostShown}>
   <Character25D preset="engineer" position={[hostX,.084,11.4]} scale={.51} outfitColor="#d18a43" hatColor="#aec5d7" billboard={false} yaw={scene===0?-.25-.52*lookUp:-.24+.46*smooth(u)} eyeLook={[scene===0?.36+.56*lookUp:.30,-.68*lookUp]} eyeStyle={scene===0?(u<.27?"wide_shock":"open_dots"):"squint_happy"} mouthStyle={scene===0?(u<.26?"shocked":"auto"):"smile"} mouthOpen={hostShown?mouthOpen*.7:0} stance="stand" acting={{lean:scene===0?.12*lookUp:.08*Math.sin(u*Math.PI),reach,open:scene===7?.62*smooth(u):.05,headLift:lookUp,walk:0}} frame={globalFrame} fps={fps}/>
  </group>
  <PostEffects3D config={{bloom:true,bloomIntensity:.23,bloomThreshold:.87,vignette:true,motionBlur:true}} radialBlurStrength={chosen.blur*Math.sin(Math.PI*u)*.55}/>
 </>;
};
