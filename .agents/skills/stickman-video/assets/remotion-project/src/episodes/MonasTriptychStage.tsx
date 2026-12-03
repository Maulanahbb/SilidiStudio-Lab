import React, {useLayoutEffect,useMemo} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {Character25D} from "../components/three/Character25D";
import {GlbAssetLoader} from "../components/three/DioramaProps3D";
import {Particles3D} from "../components/three/Particles3D";
import {PostEffects3D} from "../components/three/PostEffects3D";
import {UrbanWorld,Podium,Shaft,Foundation,Gallery,Flag,Beam,Box,paintTexture,clamp01,smooth,lerp,type Vec3} from "./MonasWorld";
import type {EpisodeStageProps} from "./types";
import type {Particle3DEmitter} from "../types/scene";
import {monasBeat,type MonasKind,type MonasVariant} from "./MonasTriptychData";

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

const semantic:Record<MonasKind,number>={hero:0,foundation:1,base:2,rise:3,gallery:4,flame:5,measure:6,final:7};
const aShots:Record<MonasKind,Shot[]>={
 hero:[shot("hero-scale",[19,16,42],[13,14,39],[8,14,37],[0,13.4,0],[0,13.3,0],[0,13.2,0],[48,46]),S[0][1],shot("historical-site",[15,8,23],[9,7,20],[5,6,18],[0,1.6,0],[0,1.25,0],[0,.9,0],[54,52])],
 foundation:S[1],base:S[2],rise:S[3],gallery:S[4],flame:S[5],measure:S[6],final:[S[7][0],S[7][1],S[7][2]]
};
const bShots:Record<MonasKind,Shot[]>={
 hero:[shot("low-angle-hero",[8,3.7,34],[6,4.7,32],[4,6.0,31],[0,14.6,0],[0,14.5,0],[0,14.2,0],[55,54]),shot("host-diagram",[-3.35,1.02,13.9],[-2.87,.96,13.55],[-2.58,.93,13.2],[-2.2,.54,11.4],[-2.2,.56,11.4],[-2.2,.56,11.4],[40,40]),shot("anatomy-high",[17,23,33],[20,24,30],[25,24,26],[0,12.7,0],[0,12.8,0],[0,12.8,0],[50,49])],
 foundation:[shot("foundation-axonometric",[11,13,14],[8,13,13],[6,12,12],[0,.85,0],[0,.85,0],[0,.85,0],[49,48]),shot("pile-contact",[2.8,2.9,5.6],[2.1,2.75,5.0],[1.7,2.65,4.7],[0,1.8,0],[0,1.8,0],[0,1.7,0],[45,43]),shot("foundation-plan",[-5.5,14.5,10],[-2.6,15.5,9.0],[0.1,15.5,8.7],[0,.7,0],[0,.7,0],[0,.7,0],[50,49])],
 base:[shot("base-explode",[12,10,20],[9,10,19],[6.8,9.8,18.8],[0,2.6,0],[0,2.6,0],[0,2.6,0],[50,49]),shot("cawan-profile",[-13,5.4,18],[-8,5.2,17],[-4,5.5,16],[0,2.3,0],[0,2.3,0],[0,2.4,0],[51,50])],
 rise:[shot("shaft-erect",[-11,5.1,29],[-8,7.8,28],[-6,11.0,27],[0,7.0,0],[0,9.8,0],[0,12.5,0],[55,54]),shot("shaft-truck",[-8,10.5,16],[-7,14.0,15],[-6,20.4,14],[0,10,0],[0,14,0],[0,19.8,0],[47,45]),shot("deck-technical",[8,25.8,10],[6,25.1,8.9],[4.8,24.8,8.0],[0,23.2,0],[0,23.2,0],[0,23.2,0],[44,42])],
 gallery:[shot("museum-axonometric",[-8,7.4,12.1],[-4.0,6.1,11.1],[-1,5.7,11],[0,1.5,0],[0,1.5,0],[0,1.5,0],[53,51]),shot("gallery-tracking",[-3.9,2.8,5.2],[-2.6,2.7,4.8],[-1.1,2.65,4.8],[-3.3,1.6,-.7],[-3.1,1.6,-.7],[-3.0,1.6,-.5],[44,42])],
 flame:[shot("hoist-technical",[9,28,15],[6.9,28.0,13],[5.8,27.2,12],[0,26.4,0],[0,26.1,0],[0,25.7,0],[48,46]),shot("flame-insert",[-3.2,27.1,7.5],[-1.9,26.6,7.0],[-.4,26,6.8],[0,25.7,0],[0,25.4,0],[0,25.2,0],[42,39]),shot("crown-reveal",[0,27,9.0],[5,27,8.5],[8.1,28,6.3],[0,25.2,0],[0,25.2,0],[0,25.2,0],[46,43])],
 measure:S[6],final:[shot("assembled-axonometric",[-22,23,38],[-19,22,38],[-15,21,38],[0,13.2,0],[0,13.2,0],[0,13.2,0],[48,47]),shot("assembled-orbit",[-10,18,38],[0,18,39],[11,20,38],[0,13.2,0],[0,13.2,0],[0,13.2,0],[48,47]),shot("end-elevation",[11,16,39],[5,17,39],[0,17,39],[0,13.2,0],[0,13.2,0],[0,13.2,0],[48,47])]
};
const cShots:Record<MonasKind,Shot[]>={
 hero:[shot("mystery-gold",[3,28,8.0],[.8,27.3,7.6],[-1,26.9,7.2],[0,25.2,0],[0,25.2,0],[0,25.1,0],[42,39]),shot("host-discovery",[-2.95,.96,13.4],[-2.63,.91,13.18],[-2.37,.87,13.0],[-2.2,.49,11.4],[-2.2,.49,11.4],[-2.2,.49,11.4],[43,39]),shot("rewind-from-above",[-17,12,26],[-11,9,23],[-6,7,20],[0,3.8,0],[0,2.3,0],[0,1.0,0],[55,53])],
 foundation:[shot("commemorative-site",[-14,8,-17],[-11,6,-16],[-8,5.8,-15],[0,.7,0],[0,.9,0],[0,1,0],[52,51]),shot("first-impact",[2.7,3.8,-6],[2.2,3.25,-5.4],[1.6,2.8,-4.9],[0,1.9,0],[0,1.8,0],[0,1.7,0],[44,42]),shot("foundation-swing",[7,11,12],[9,12,10],[11,12,8],[0,.8,0],[0,.8,0],[0,.8,0],[53,51])],
 base:[shot("date-height",[11,5,19],[7,4.8,18],[3,4.6,18],[0,2.2,0],[0,2.2,0],[0,2.2,0],[52,51]),shot("cawan-corner",[-12,6.5,18],[-7.5,6.6,17.5],[-4,7,17],[0,2.7,0],[0,2.7,0],[0,2.7,0],[52,50])],
 gallery:[shot("museum-reveal",[6,6.2,11],[3.4,5.6,10],[1.4,5.0,9.8],[0,1.4,0],[0,1.4,0],[0,1.4,0],[52,50]),shot("museum-depth",[2.8,3.0,7.8],[1.8,2.8,6.5],[.5,2.8,5.6],[0,1.55,-.2],[0,1.55,-.5],[0,1.55,-.8],[46,44])],
 measure:[shot("plan-square",[0,13,14],[0,16,13],[.7,18,11],[0,3.0,0],[0,3.1,0],[0,3.1,0],[49,48]),shot("measure-edge",[-10,7.3,15],[-6.8,7.9,14],[-3.7,8.5,13],[0,3.2,0],[0,3.2,0],[0,3.2,0],[52,50]),shot("symbol-reveal",[12,11,18],[9,10,17],[6,9,17],[0,3.1,0],[0,3.1,0],[0,3.1,0],[53,51])],
 rise:[shot("tower-silhouette",[10,3.9,-28],[8,6,-27],[6,10,-26],[0,7,0],[0,10,0],[0,12.6,0],[55,53]),shot("upward-travel",[6,11,-16],[5,16,-15],[4.8,20.5,-13.5],[0,10.6,0],[0,16,0],[0,20.6,0],[49,47]),shot("deck-orbit",[-6,25,10],[-4,25,9],[-3,24.7,8.4],[0,23.2,0],[0,23.2,0],[0,23.2,0],[44,42])],
 flame:[shot("crown-approach",[-7.3,28.5,13],[-5.7,27.6,12],[-4.2,27.1,10.5],[0,26.4,0],[0,26.1,0],[0,25.7,0],[47,44]),shot("gold-rim",[3.6,27.4,-7.5],[2.0,27,-7],[.5,26.3,-6.8],[0,25.4,0],[0,25.3,0],[0,25.2,0],[42,39]),shot("golden-orbit",[-4.8,27.2,9.5],[-7.3,28,7.8],[-9.5,28.5,4],[0,25.2,0],[0,25.2,0],[0,25.2,0],[46,44])],
 final:[shot("host-pride",[-2.95,.93,13.55],[-2.57,.88,13.17],[-2.31,.85,13.0],[-2.2,.49,11.4],[-2.2,.5,11.4],[-2.2,.5,11.4],[42,40]),shot("sunset-spiral",[-23,16,36],[-16,19,38],[-8,21,40],[0,13.4,0],[0,13.3,0],[0,13.3,0],[49,48]),shot("sunset-end",[-8,21,42],[0,22,43],[10,23,42],[0,13.6,0],[0,13.5,0],[0,13.4,0],[48,47])]
};
const TABLE:Record<MonasVariant,Record<MonasKind,Shot[]>>={a:aShots,b:bShots,c:cShots};
const MeterLine:React.FC<{a:Vec3;b:Vec3}>=({a,b})=><>
 <Beam a={a} b={b} r={.03} c="#4bede0" metal={0}/>
 {[a,b].map((q,i)=><mesh key={i} position={q}><sphereGeometry args={[.10,10,6]}/><meshBasicMaterial color="#a3fff2"/></mesh>)}
 </>;
const Crane:React.FC<{top:number;amount:number}>=({top,amount})=><group visible={amount<.99}>
 {[-.55,.55].map(dx=>[-.55,.55].map(z=><Beam key={dx+"_"+z} a={[-6.5+dx,.03,z]} b={[-6.5+dx,31.8,z]} r={.065} c="#c59b4d"/>))}
 {Array.from({length:10},(_,i)=><React.Fragment key={i}>{[-.55,.55].map(z=><React.Fragment key={z}><Beam a={[-7.05,i*3.15,z]} b={[-5.95,i*3.15,z]} r={.048} c="#d3a450"/><Beam a={[-7.05,i*3.15,z]} b={[-5.95,(i+1)*3.15,z]} r={.045} c="#bf9350"/></React.Fragment>)}</React.Fragment>)}
 {[-.32,.32].map(z=><React.Fragment key={z}><Beam a={[-8.8,31.8,z]} b={[1.0,31.8,z]} r={.095} c="#bd934d"/><Beam a={[-8.8,32.45,z]} b={[1,32.45,z]} r={.056} c="#c5a15b"/>{Array.from({length:7},(_,i)=><Beam key={i} a={[-8.8+i*1.4,31.8,z]} b={[-8.8+(i+1)*1.4,32.45,z]} r={.035} c="#bd934d"/>)}</React.Fragment>)}
 <Box p={[-8.1,31.7,0]} s={[1.2,.7,.85]} c="#677376" metal={.12}/>
 <Beam a={[0,31.78,0]} b={[0,top+.04,0]} r={.022} c="#39444b" metal={.35}/>
 <mesh position={[0,top+.08,0]}><torusGeometry args={[.15,.027,8,18,Math.PI*1.55]}/><meshStandardMaterial color="#4d555b" metalness={.45} roughness={.4}/></mesh>
 </group>;
const Scaffold:React.FC<{growth:number}>=({growth})=>{
 const H=3.5+18.0*growth;
 return <group visible={growth<.995&&growth>.04}>
 {[-1,1].map(x=>[-1,1].map(z=><Beam key={x+"_"+z} a={[x*1.6,3.42,z*1.6]} b={[x*1.6,H,z*1.6]} r={.028} c="#b58451"/>))}
 {Array.from({length:8},(_,i)=>{const y=3.75+i*2.35;return <group key={i} visible={y<H-.35}>{[-1,1].map(s=><React.Fragment key={s}><Beam a={[-1.6,y,s*1.6]} b={[1.6,y,s*1.6]} r={.037} c="#b78e5f"/><Beam a={[s*1.6,y,-1.6]} b={[s*1.6,y,1.6]} r={.037} c="#b78e5f"/>{i%2===0&&<Beam a={[-1.6,y,s*1.6]} b={[1.6,Math.min(y+1.7,H),s*1.6]} r={.024} c="#b78e5f"/>}</React.Fragment>)}</group>;})}
 </group>;
};
const SiteDetails:React.FC<{complete:boolean}>=({complete})=><group>
 {[-1,1].map(s=><React.Fragment key={s}>
 {Array.from({length:10},(_,i)=><Box key={i} p={[s*10.7,.13,-8.6+i*1.8]} s={[.20,.19,1.72]} c={complete?"#dedacf":"#977650"}/>)}
 {!complete&&Array.from({length:5},(_,i)=><Box key={i} p={[s*(8.5+(i%2)*.65),.16+Math.floor(i/3)*.20,-6.8+Math.floor(i/2)*.55]} s={[.55,.29,.49]} c="#b9a384"/>)}
 </React.Fragment>)}
 {complete&&[-1,1].map(s=>[-1,1].map(z=><group key={s+"-"+z} position={[s*13.1,0,z*13.1]}><Box p={[0,.09,0]} s={[3.2,.18,3.2]} c="#6f8658"/><Box p={[0,.18,0]} s={[2.75,.12,2.75]} c="#547c45"/>{Array.from({length:6},(_,i)=><mesh key={i} position={[Math.cos(i*Math.PI/3)*.82,.34,Math.sin(i*Math.PI/3)*.82]} scale={[.34,.25,.34]}><icosahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#698d4e":"#9fac60"}/></mesh>)}</group>))}
 </group>;
export const MonasTriptychStage:React.FC<EpisodeStageProps>=({globalFrame,globalSec,totalFrames,fps,localFrame,activeScene,mouthOpen,sceneStarts,activeSceneIdx})=>{
 const {info,t,beat,beatT}=monasBeat(activeScene.id,localFrame,activeScene.durationInFrames);
 const kind=info.kind,scene=semantic[kind],v=info.variant;
 const set=TABLE[v][kind];
 if(set.length!==info.labels.length)throw new Error("Shot/label count mismatch: "+activeScene.id);
 const u=smooth(beatT),chosen=set[beat];
 const all=useMemo(()=>Object.fromEntries(Object.entries(TABLE).map(([k,m])=>[k,Object.fromEntries(Object.entries(m).map(([s,a])=>[s,a.map(x=>({p:curve(x.p),q:curve(x.q)}))]))])) as Record<MonasVariant,Record<MonasKind,{p:THREE.CatmullRomCurve3;q:THREE.CatmullRomCurve3}[]>>,[]);
 const curr=all[v][kind][beat],p=vec(curr.p.getPoint(u)),q=vec(curr.q.getPoint(u));
 const dur=activeScene.durationSec||1;
 const cue=(fallback:number)=>clamp01((activeScene.visualCues[0]?.startSec??fallback*dur)/dur);
 const marble=useMemo(()=>paintTexture("marble"),[]),soil=useMemo(()=>paintTexture("soil"),[]);
 const full=scene===7||scene===0&&beat!==2;
 const foundation=scene===1,cutaway=scene===4;
 const baseProgress=full||scene>=3?1:scene===2?smooth((t-.035)/.84):0;
 const towerProgress=full||scene===5||scene===7?1:scene===3?smooth((t+.025)/.82):0;
 const keyAt=scene===5?Math.max(.28,Math.min(.62,cue(.46))):.46;
 const flameDrop=scene===5?smooth((t-.02)/(keyAt-.02)):1;
 const flameY=scene===5?23.6+2.55*(1-flameDrop):23.6;
 const impact=scene===1?Math.max(.18,Math.min(.74,cue(.44))):0;
 const impactAbs=(sceneStarts[activeSceneIdx]??0)/fps+impact*dur;
 const thump=scene===1?Math.exp(-Math.pow((t-impact)/.045,2)):0;
 const warm=v==="c"?(full?.83:.33):v==="a"?(scene===7?.88:.22):.07;
 const hostShown=chosen.name.includes("host");
 const hostX=-2.2+(v==="b"?.10*Math.sin(u*Math.PI):-.08*Math.sin(u*Math.PI));
 const look=scene===0?smooth(u):.35+.28*smooth(u);
 const reach=scene===0?.76*smooth(u):.21+.43*Math.sin(u*Math.PI);
 const spread=v==="b"&&scene===2&&beat===0? .5*Math.sin(Math.PI*u):0;
 const showScaffold=scene===3&&beat<2&&towerProgress<.99;
 return <>
 <Camera p={p} q={q} fov={lerp(chosen.fov[0],chosen.fov[1],u)} impact={thump}/>
 <UrbanWorld frame={globalFrame} fps={fps} park={full?1:0} pit={foundation} warm={warm}/>
 <SiteDetails complete={full}/>
 <group visible={foundation}><Foundation t={t} impact={impact} soil={soil} showLabel={false}/></group>
 <group visible={baseProgress>.002&&!cutaway} position={[0,spread,0]}><Podium progress={baseProgress} cutaway={cutaway} marble={marble}/></group>
 {spread>.001&&<><Box p={[0,.12,0]} s={[10.9,.18,10.9]} c="#929b99"/><Box p={[0,.36,0]} s={[10.1,.24,10.1]} c="#b7b1a0"/></>}
 <group visible={towerProgress>.002&&!cutaway&&scene!==6}><Shaft progress={towerProgress} marble={marble}/></group>
 <group visible={cutaway}><Gallery showLabel={false}/></group>
 <group visible={full||scene===5}><GlbAssetLoader publicPath="models/monas_flame_original.glb" position={[0,flameY,0]} anchorBottom={false} required/></group>
 {scene===5&&<Crane top={flameY+2.79} amount={flameDrop}/>}
 {showScaffold&&<Scaffold growth={towerProgress}/>}
 {scene===1&&<PulseDust frame={globalFrame} fps={fps} total={totalFrames} when={impactAbs} position={[0,1.1,0]}/>}
 {scene===2&&v==="c"&&beat===1&&<MeterLine a={[4.7,.06,4.7]} b={[4.7,3.4,4.7]}/>}
 {scene===4&&v==="c"&&beat===1&&<MeterLine a={[-5.36,.92,4.65]} b={[-5.36,2.52,4.65]}/>}
 {scene===6&&<><MeterLine a={[-4.5,3.65,4.6]} b={[4.5,3.65,4.6]}/><MeterLine a={[4.6,3.65,-4.5]} b={[4.6,3.65,4.5]}/></>}
 <group visible={full}><Flag p={[4.9,.08,10.6]} sec={globalSec}/></group>
 <group visible={hostShown}><Character25D preset="engineer" position={[hostX,.084,11.4]} scale={.51} outfitColor="#d18a43" hatColor="#aec5d7" billboard={false} yaw={scene===0?-.26-.48*look:-.22+.47*smooth(u)} eyeLook={[.3+.56*look,-.70*look]} eyeStyle={scene===0?(u<.28?"wide_shock":"open_dots"):"squint_happy"} mouthStyle={scene===0?(u<.24?"shocked":"auto"):"smile"} mouthOpen={hostShown?mouthOpen*.60:0} stance="stand" acting={{lean:.12*Math.sin(u*Math.PI),reach,open:scene===7?.64*smooth(u):.12,headLift:look,walk:0}} frame={globalFrame} fps={fps}/></group>
 <PostEffects3D config={{bloom:true,bloomIntensity:v==="b"?.14:.22,bloomThreshold:.91,vignette:true,motionBlur:true}} radialBlurStrength={chosen.blur*Math.sin(Math.PI*u)*.44}/>
 </>;
};
