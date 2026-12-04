import React,{useMemo} from "react";
import * as THREE from "three";
import {ease,mix,type Vec} from "./director";
const INK="#292326",WHITE="#fffdf5",R=.345;
type Mood="calm"|"sly"|"surprise"|"stern";
const xyz=(v:THREE.Vector3):Vec=>[v.x,v.y,v.z];
const surf=(x:number,y:number):Vec=>[x,y,Math.sqrt(Math.max(.001,R*R-x*x-y*y))+.006];
const Ball:React.FC<{p:Vec;r:number;c:string;scale?:Vec}>=({p,r,c,scale=[1,1,1]})=><mesh position={p} scale={scale} castShadow><sphereGeometry args={[r,24,16]}/><meshStandardMaterial color={c} roughness={.93}/></mesh>;
const Line:React.FC<{a:Vec;b:Vec;r?:number;c?:string}>=({a,b,r=.023,c=INK})=>{
 const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),len=Math.max(v.length(),.001),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
 return <mesh position={mix(a,b,.5)} quaternion={q} castShadow><cylinderGeometry args={[r,r,len,12]}/><meshStandardMaterial color={c} roughness={.9}/></mesh>;
};
const Stroke:React.FC<{pts:Vec[];r?:number}>=({pts,r=.009})=>{
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
 return <mesh><tubeGeometry args={[curve,12,r,6,false]}/><meshBasicMaterial color={INK}/></mesh>;
};
function solve(a:Vec,target:Vec,pole:Vec,l1=.43,l2=.43):[Vec,Vec]{
 const start=new THREE.Vector3(...a),d=new THREE.Vector3(...target).sub(start),actual=d.length();
 if(actual<1e-6)d.set(0,-1,0);else d.divideScalar(actual);
 const len=Math.max(.015,Math.min(l1+l2-.002,actual));
 const p=new THREE.Vector3(...pole);p.addScaledVector(d,-p.dot(d));if(p.lengthSq()<1e-5)p.set(0,0,1).addScaledVector(d,-d.z);p.normalize();
 const along=(len*len+l1*l1-l2*l2)/(2*len),perp=Math.sqrt(Math.max(0,l1*l1-along*along));
 return [xyz(start.clone().addScaledVector(d,along).addScaledVector(p,perp)),xyz(start.clone().addScaledVector(d,len))];
}
const Arm:React.FC<{a:Vec;target:Vec}>=({a,target})=>{
 const [e,h]=solve(a,target,[0,-.8,.6]);
 return <><Line a={a} b={e}/><Ball p={e} r={.024} c={INK}/><Line a={e} b={h}/><Ball p={h} r={.045} c={INK}/><Ball p={h} r={.036} c={WHITE}/></>;
};
const Leg:React.FC<{a:Vec;foot:Vec}>=({a,foot})=>{
 const [k,h]=solve(a,foot,[0,0,1],.34,.34);
 return <><Line a={a} b={k} r={.022}/><Line a={k} b={h} r={.022}/><Ball p={[h[0],.045,h[2]+.035]} r={.068} scale={[.69,.54,1.45]} c={INK}/></>;
};
const Face:React.FC<{mood:Mood;blink:boolean}>=({mood,blink})=>{
 const shock=mood==="surprise",stern=mood==="stern",sly=mood==="sly";
 return <>
 {[-1,1].map(s=>{
 const x=s*.094,y=.046;
 return <group key={s}>
 {blink?<Stroke pts={[surf(x-.031,y),surf(x,y-.004),surf(x+.031,y)]}/>:<mesh position={surf(x,y)} scale={[shock?.017:.013,shock?.033:.023,.012]}><sphereGeometry args={[1,16,12]}/><meshBasicMaterial color={INK}/></mesh>}
 <Stroke r={.011} pts={[surf(x-.035,.123+(stern?s*.01:0)),surf(x,.137+(shock?.028:0)),surf(x+.035,.120+(sly&&s>0?.032:0))]}/>
 </group>;
 })}
 {shock?<mesh position={surf(0,-.107)} scale={[.038,.048,.011]}><sphereGeometry args={[1,20,12]}/><meshBasicMaterial color={INK}/></mesh>:
 <Stroke r={.010} pts={stern?[surf(-.051,-.112),surf(0,-.096),surf(.051,-.112)]:[surf(-.058,-.084),surf(0,-.112),surf(.055,-.076)]}/>}
 </>;
};
export const ClockActor:React.FC<{position:Vec;role:"worker"|"foreman";frame:number;gaze:Vec;mood:Mood;reach?:Vec;reachWeight?:number;reaction?:number}>=({position,role,frame,gaze,mood,reach,reachWeight=0,reaction=0})=>{
 const foreman=role==="foreman",shirt=foreman?"#356b73":"#f5f0dd",t=frame/30;
 const bob=.009*Math.sin(t*3.1+(foreman?1:0));
 const hip:Vec=[position[0]-.045*reaction,.66,position[2]],shoulder:Vec=[position[0]+.035*reachWeight,1.28+bob,position[2]];
 const head:Vec=[shoulder[0]+.02,1.68+bob+.035*reaction,shoulder[2]];
 const yaw=Math.max(-1.25,Math.min(1.25,Math.atan2(gaze[0]-head[0],gaze[2]-head[2])));
 const right:Vec=[shoulder[0]+.135,shoulder[1],shoulder[2]],left:Vec=[shoulder[0]-.135,shoulder[1],shoulder[2]];
 const restR:Vec=[right[0]+.11+.03*Math.sin(t*2),.83+.02*Math.cos(t*3),right[2]+.05],restL:Vec=[left[0]-.09-.11*reaction,.86+.20*reaction,left[2]+.055];
 const hand=mix(restR,reach??restR,ease(reachWeight));
 const blink=(frame+(foreman?39:0))%97>=93&&mood!=="surprise";
 const hair=useMemo(()=>new THREE.SphereGeometry(R+.006,36,20,0,Math.PI*2,0,1.0),[]);
 return <group>
 <Leg a={[hip[0]-.065,hip[1],hip[2]]} foot={[position[0]-.13,.065,position[2]+.025]}/>
 <Leg a={[hip[0]+.065,hip[1],hip[2]]} foot={[position[0]+.13,.065,position[2]-.025]}/>
 <group position={mix(hip,shoulder,.5)} rotation={[0,0,-.065*reachWeight+.08*reaction]}>
  <mesh castShadow scale={[1.09,1.04,.70]}><capsuleGeometry args={[.145,.33,6,24]}/><meshStandardMaterial color={INK} roughness={.9}/></mesh>
  <mesh castShadow scale={[1.02,1,.65]}><capsuleGeometry args={[.143,.32,6,24]}/><meshStandardMaterial color={shirt} roughness={.88}/></mesh>
  <mesh position={[0,.135,.105]} rotation={[0,0,Math.PI/4]}><boxGeometry args={[.064,.064,.012]}/><meshStandardMaterial color={foreman?"#27343b":"#b76732"}/></mesh>
  <mesh position={[0,.006,.105]}><boxGeometry args={[.048,.21,.012]}/><meshStandardMaterial color={foreman?"#27343b":"#b76732"}/></mesh>
  <mesh position={[.09,.08,.104]}><boxGeometry args={[.075,.065,.009]}/><meshStandardMaterial color={foreman?"#d1b464":"#e1d5b8"}/></mesh>
 </group>
 <Arm a={right} target={hand}/><Arm a={left} target={restL}/>
 <group position={head} rotation={[.045*reachWeight,yaw,-.055*reaction]}>
  <mesh castShadow><sphereGeometry args={[R,40,32]}/><meshStandardMaterial color={WHITE} roughness={.97}/></mesh>
  <mesh scale={1.032}><sphereGeometry args={[R,40,32]}/><meshBasicMaterial color={INK} side={THREE.BackSide}/></mesh>
  {foreman?<group position={[0,.285,0]}><mesh castShadow><cylinderGeometry args={[.255,.286,.08,32]}/><meshStandardMaterial color="#294b61" roughness={.86}/></mesh><mesh position={[0,-.035,.185]} scale={[.29,.024,.22]}><sphereGeometry args={[1,24,12]}/><meshStandardMaterial color={INK}/></mesh></group>:
  <><mesh geometry={hair} castShadow><meshStandardMaterial color="#4a382a" roughness={.96}/></mesh><Ball p={[-.12,.235,.185]} r={.113} scale={[1.6,.7,.64]} c="#4a382a"/></>}
  <Face mood={mood} blink={blink}/>
 </group>
 </group>;
};
