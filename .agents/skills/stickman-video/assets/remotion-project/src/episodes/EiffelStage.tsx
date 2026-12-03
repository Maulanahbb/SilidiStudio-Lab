import React,{useMemo,useLayoutEffect} from "react";
import * as THREE from "three";
import {useThree} from "@react-three/fiber";
import {Character25D} from "../components/three/Character25D";
import {Particles3D} from "../components/three/Particles3D";
import {PostEffects3D} from "../components/three/PostEffects3D";
import {smooth,lerp,type Vec3} from "./MonasWorld";
import {EiffelTower,Scaffold,ParisWorld,SiteProps,FoundationModel,Workshop,JackModel,Hoist,WindArrows} from "./EiffelWorld";
import {eiffelBeat} from "./EiffelData";
import type {EpisodeStageProps} from "./types";
import type {Particle3DEmitter} from "../types/scene";
type Path={p:Vec3[];q:Vec3[];fov:[number,number];speed:number};
const vec=(v:THREE.Vector3):Vec3=>[v.x,v.y,v.z];
const spline=(a:Vec3[])=>new THREE.CatmullRomCurve3(a.map(p=>new THREE.Vector3(...p)),false,"centripetal");
const path=(p:Vec3[],q:Vec3[],fov:[number,number],speed=.12):Path=>({p,q,fov,speed});
const around=(target:Vec3,dist:number,a:number,b:number,lift:number,finalLift:number,fov:[number,number],speed=.12):Path=>{
 const pos=(u:number):Vec3=>{const an=lerp(a,b,u)*Math.PI/180,r=dist*(1-.07*u);return [target[0]+Math.sin(an)*r,target[1]+lerp(lift,finalLift,u),target[2]+Math.cos(an)*r]};
 return path([pos(0),pos(.5),pos(1)],[target,target,target],fov,speed);
};
const host:Vec3=[-7.4,.06,9.2];
function makePath(name:string,variant:"a"|"b",kind:string):Path{
 const k=variant==="b"?-1:1;
 switch(name){
 case "reveal":return around([0,14.5,0],43,27*k,12*k,9,6,[49,48],.12);
 case "host":return path([[-8.3,1.0,11.7],[-7.98,.95,11.4],[-7.82,.94,11.15]],[[host[0],.57,host[2]],[host[0],.59,host[2]],[host[0],.62,host[2]]],[42,40],.06);
 case "under":return path([[1.6,.9,11.8],[.7,1.1,10.1],[-.6,1.25,8.4]],[[0,7.2,0],[0,8.6,0],[0,10.0,0]],[64,61],.15);
 case "rewind":return around([0,2.4,0],24,27*k,-9*k,12,8,[55,54]);
 case "site":return around([0,.65,0],18,34*k,10*k,13.5,16,[56,53]);
 case "dig":return around([-35,1.12,0],9,28*k,10*k,4.6,3.9,[53,50]);
 case "caisson":return around([-35,1.6,0],8,-38*k,-10*k,3.0,2.2,[49,48]);
 case "caissonclose":return around([-35,1.42,0],4.9,15*k,-15*k,1.5,1.1,[43,41]);
 case "workshop":return around([39,1.95,0],9.0,-26*k,12*k,3.9,2.9,[52,49]);
 case "bench":return around([39,1.37,0],4.5,30*k,8*k,2.2,1.8,[45,44]);
 case "benchside":return around([39,1.3,0],4.0,-55*k,-26*k,1.6,1.35,[44,42]);
 case "transport":return around([10.2,.52,5.8],4.1,25*k,-28*k,1.6,1.4,[48,45]);
 case "rivetwide":return around([39,1.62,.1],4.25,27*k,9*k,1.6,1.1,[46,44]);
 case "rivetmacro":return around([39,1.67,.2],2.6,33*k,8*k,1.1,.85,[42,38]);
 case "rivetimpact":return around([39,1.69,.2],2.7,-25*k,-4*k,.98,.65,[42,40]);
 case "rivetcool":return around([39,1.55,.19],2.45,22*k,46*k,.96,1.1,[43,40]);
 case "legwide":return around([0,3.15,0],21,33*k,13*k,5.5,3.5,[53,51]);
 case "leglow":return path([[10.4,.75,13],[9.5,.95,11.8],[8.6,1.25,10.6]],[[4.1,2.4,4.1],[3.9,3.5,3.9],[3.6,4.2,3.6]],[52,49],.14);
 case "scaffold":return around([2.6,2.75,2.6],8.2,33*k,5*k,2.9,2.05,[50,48]);
 case "legtrack":return path([[-8,1.5,12],[-7,3.4,10],[-5.8,6.6,9.2]],[[-4.4,1.7,4.4],[-3.6,3.6,3.6],[-3.1,5.1,3.1]],[51,48],.18);
 case "jointwide":return around([0,5.3,0],18,-23*k,18*k,4.2,2.6,[54,51]);
 case "jack":return around([-35,2.0,8.5],6.9,24*k,5*k,2.4,1.65,[45,43]);
 case "jackside":return around([-35,1.7,8.5],4.9,-35*k,-14*k,1.1,.85,[42,40]);
 case "joint":return around([3.04,5.36,3.04],5.3,35*k,10*k,2.1,1.4,[43,40]);
 case "deck":return around([0,5.65,0],16.5,27*k,-9*k,8.1,6.8,[52,49]);
 case "riseground":return path([[12,2.8,24],[10,5.9,23],[8,10.5,22]],[[0,4.9,0],[0,7.1,0],[0,10,0]],[56,54],.18);
 case "hoist":return around([3.0,8.8,0],9.4,56*k,25*k,2.0,2.6,[45,43]);
 case "riseorbit":return path([[-11*k,7.5,21],[-9*k,12,20],[-6*k,16,18]],[[0,6.8,0],[0,10.1,0],[0,13.0,0]],[52,49],.18);
 case "second":return around([0,11.7,0],10.8,26*k,-13*k,3.5,2.9,[48,46]);
 case "upper":return kind==="summit"?path([[5*k,17,15],[4*k,22,13],[3*k,27,11]],[[0,17,0],[0,22,0],[0,26.4,0]],[50,48],.19):around([0,12,0],14,28*k,-19*k,5.2,4.2,[49,47]);
 case "summit":return around([0,28.8,0],6.6,28*k,-24*k,2.0,1.4,[43,41]);
 case "aerial":return around([0,14,0],48,-28*k,22*k,25,20,[51,49],.14);
 case "topdown":return path([[10*k,37,14],[7*k,39,12],[3*k,40,11]],[[0,13.5,0],[0,12.1,0],[0,10,0]],[54,51]);
 case "profile":return around([0,14.5,0],42,-10*k,10*k,3,3,[50,48]);
 case "wind":return around([0,14.3,0],44,3*k,-9*k,5.5,4,[50,49]);
 default:throw Error("Unknown shot "+name);
 }
}
const Camera:React.FC<{p:Vec3;q:Vec3;fov:number;shake:number}>=({p,q,fov,shake})=>{
 const {camera}=useThree();
 useLayoutEffect(()=>{camera.position.set(p[0]+shake*.025,p[1]-shake*.025,p[2]);camera.lookAt(...q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=fov;camera.updateProjectionMatrix();}},[camera,p,q,fov,shake]);
 return null;
};
const Dust:React.FC<{frame:number;fps:number;total:number;when:number}>=({frame,fps,total,when})=>{
 const emitters=useMemo<Particle3DEmitter[]>(()=>[{type:"dust_tumble",position:[-35,1.1,0],startAt:0,startAtSec:when,durationSec:.68,scale:.23,color:"#c5a77e",count:10,wind:[.18,.5,.12]}],[when]);return <Particles3D emitters={emitters} frame={frame} fps={fps} totalFrames={total}/>;
};
export const EiffelStage:React.FC<EpisodeStageProps>=({globalFrame,globalSec,fps,totalFrames,localFrame,activeScene,activeSceneIdx,sceneStarts,mouthOpen})=>{
 const {info,t,beat,u:raw,shot}=eiffelBeat(activeScene.id,localFrame,activeScene.durationInFrames),kind=info.kind,name=shot[0],v=info.variant;
 const shotPath=useMemo(()=>{const q=makePath(name,v,kind);return {p:spline(q.p),q:spline(q.q),fov:q.fov,speed:q.speed};},[name,v,kind]);
 const u=smooth(raw),p=vec(shotPath.p.getPoint(u)),q=vec(shotPath.q.getPoint(u));
 const final=kind==="final",hero=kind==="hero",foundation=kind==="foundation",factory=kind==="factory",rivet=kind==="rivet",legs=kind==="legs",join=kind==="join",rise=kind==="rise",summit=kind==="summit",wind=kind==="wind";
 const hostShown=name==="host";
 const complete=final||wind||hero&&name!=="rewind"&&name!=="jointwide"||summit&&beat>=2;
 const height=complete?30.3:hero&&name==="jointwide"?5.45:legs?lerp(.35,5.60,smooth(t)):join?lerp(5.15,5.93,smooth((t-.32)/.68)):rise?lerp(5.93,11.82,smooth(t)):summit?lerp(11.82,30.2,smooth(t*1.3)):0;
 const towerVisible=complete||legs||join||rise||summit||hero&&name==="jointwide";
 const offset=join?.21*(1-smooth((t-.36)/.40)):0;
 const details=foundation||factory||rivet||join&&(name==="jack"||name==="jackside");
 const warm=final?.9:v==="a"?.36:.14;
 const caisson=name==="caisson"||name==="caissonclose";
 const impactAt=(sceneStarts[activeSceneIdx]??0)/fps+(activeScene.durationSec||1)*.47;
 const showHoist=rise&&name==="hoist";
 const showScaffold=legs||join&&t<.96||hero&&name==="jointwide";
 const look=hostShown?smooth(raw):0;
 return <>
  <Camera p={p} q={q} fov={lerp(shotPath.fov[0],shotPath.fov[1],u)} shake={rivet&&name==="rivetimpact"?Math.exp(-Math.pow((raw-.6)/.06,2)):0}/>
  <ParisWorld frame={globalFrame} fps={fps} park={complete} warm={warm} detail={details}/>
  <SiteProps complete={complete}/>
  <group visible={towerVisible}><EiffelTower height={height} offset={offset} complete={complete}/></group>
  {showScaffold&&<Scaffold height={height} alpha={join?1-smooth((t-.74)/.26):1}/>}
  {foundation&&<FoundationModel progress={u} caisson={caisson}/>}
  {foundation&&name==="dig"&&<Dust frame={globalFrame} fps={fps} total={totalFrames} when={impactAt}/>}
  {(factory||rivet)&&<Workshop progress={u} showRivet={rivet} phase={name==="rivetmacro"?.12+.35*raw:name==="rivetimpact"?.45+.29*raw:name==="rivetcool"?.75+.25*raw:.4}/>}
  {join&&(name==="jack"||name==="jackside")&&<JackModel progress={name==="jack"?raw:.35+.65*raw}/>}
  {showHoist&&<Hoist height={Math.max(height,8.1)} progress={raw}/>}
  {wind&&name==="wind"&&<WindArrows time={globalSec}/>}
  {hostShown&&<Character25D preset="engineer" position={host} scale={.66} outfitColor="#d18a43" hatColor="#aec5d7" billboard={false} yaw={hero?-.24-.45*look:-.16+.33*look} eyeLook={[.3+.50*look,-.67*look]} eyeStyle={hero&&raw<.3?"wide_shock":final?"squint_happy":"open_dots"} mouthStyle={hero&&raw<.25?"shocked":final?"smile":"auto"} mouthOpen={mouthOpen*.68} stance="stand" acting={{lean:.14*Math.sin(Math.PI*raw),reach:hero?.79*look:.35+.28*Math.sin(Math.PI*raw),open:final?.7*look:.12,headLift:look,walk:0}} frame={globalFrame} fps={fps}/>}
  <PostEffects3D config={{bloom:true,bloomIntensity:.16,bloomThreshold:.94,vignette:true,motionBlur:true}} radialBlurStrength={shotPath.speed*Math.sin(Math.PI*u)*.42}/>
 </>;
};
