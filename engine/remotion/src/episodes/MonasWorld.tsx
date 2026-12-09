import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Atmosphere360Extras } from "../components/three/world360/World360FullComponents";
import { SkyDome360 } from "../components/three/world360/World360Kit";

export type Vec3 = [number, number, number];
export const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
export const smooth=(v:number)=>{const t=clamp01(v);return t*t*t*(10+t*(-15+6*t));};
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const hash=(n:number)=>{const x=Math.sin(n*127.1+9.8)*43758.5453;return x-Math.floor(x);};
const WHITE="#e9e5d9", TRIM="#f5f1e4";
export function paintTexture(kind:"marble"|"paving"|"soil"|"facade"):THREE.CanvasTexture {
 const c=document.createElement("canvas");c.width=256;c.height=256;
 const ctx=c.getContext("2d")!;
 if(kind==="marble"){
  ctx.fillStyle="#f4f1e7";ctx.fillRect(0,0,256,256);
  for(let i=0;i<19;i++){const y=hash(i)*256;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(70,y+hash(i+41)*27,160,y-21,256,y+18);ctx.strokeStyle="rgba(120,125,122,0.045)";ctx.lineWidth=1+hash(i+65)*2;ctx.stroke();}
  ctx.strokeStyle="rgba(107,112,115,0.15)";ctx.lineWidth=1;ctx.strokeRect(0,0,256,256);ctx.beginPath();ctx.moveTo(0,128);ctx.lineTo(256,128);ctx.stroke();
 }else if(kind==="paving"){
  ctx.fillStyle="#878c88";ctx.fillRect(0,0,256,256);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=124+Math.round(hash(i*17+j)*15);ctx.fillStyle="rgb("+v+","+ (v+3)+","+(v+1)+")";ctx.fillRect(i*32+1,j*32+1,30,30);}
 }else if(kind==="soil"){
  ctx.fillStyle="#a68963";ctx.fillRect(0,0,256,256);
  for(let i=0;i<1400;i++){ctx.fillStyle=i%2?"rgba(76,56,34,.13)":"rgba(231,195,149,.17)";ctx.fillRect(hash(i)*256,hash(i+172)*256,1+hash(i+57)*4,1+hash(i+45)*3);}
  for(let i=0;i<6;i++){ctx.fillStyle="rgba(93,60,32,.12)";ctx.fillRect(0,i*47+9,256,8);}
 }else{
  ctx.fillStyle="#b5c6c6";ctx.fillRect(0,0,256,256);
  for(let r=0;r<8;r++)for(let col=0;col<6;col++){ctx.fillStyle=(r+col)%5===0?"#dce5dd":"#6b929e";ctx.fillRect(col*42+9,r*32+7,24,15);}
  ctx.fillStyle="rgba(235,244,241,.36)";for(let i=0;i<8;i++)ctx.fillRect(0,i*32,256,2);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
 if(kind==="marble")t.repeat.set(4,1);
 if(kind==="paving")t.repeat.set(5,5);
 return t;
}
export const Box:React.FC<{p:Vec3;s:Vec3;c:string;map?:THREE.Texture;metal?:number;rough?:number;shadow?:boolean}>=({p,s,c,map,metal=0,rough=.82,shadow=true})=><mesh position={p} castShadow={shadow} receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c} map={map} roughness={rough} metalness={metal}/></mesh>;
export const Beam:React.FC<{a:Vec3;b:Vec3;r?:number;c?:string;metal?:number}>=({a,b,r=.034,c="#6e7d81",metal=.18})=>{
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),l=Math.max(.001,d.length()),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 return <mesh position={A.add(B).multiplyScalar(.5)} quaternion={q} castShadow><cylinderGeometry args={[r,r,l,8]}/><meshStandardMaterial color={c} metalness={metal} roughness={.62}/></mesh>;
};
export const Band:React.FC<{bottom:number;top:number;y0:number;y1:number;c?:string;map?:THREE.Texture}>=({bottom,top,y0,y1,c=WHITE,map})=><mesh position={[0,(y0+y1)/2,0]} castShadow receiveShadow><cylinderGeometry args={[top/Math.SQRT2,bottom/Math.SQRT2,Math.max(.001,y1-y0),4,1,false,Math.PI/4]}/><meshStandardMaterial color={c} map={map} roughness={.66}/></mesh>;

type Instance={p:Vec3;s:Vec3;yaw:number;color:string};
const Instances:React.FC<{items:Instance[];shape:"tree"|"trunk"|"building";texture?:THREE.Texture}>=({items,shape,texture})=>{
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const m=ref.current;if(!m)return;const d=new THREE.Object3D();items.forEach((i,n)=>{d.position.set(...i.p);d.scale.set(...i.s);d.rotation.set(0,i.yaw,0);d.updateMatrix();m.setMatrixAt(n,d.matrix);m.setColorAt(n,new THREE.Color(i.color));});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();},[items]);
 return <instancedMesh ref={ref} args={[undefined,undefined,items.length]} castShadow={shape!=="building"} receiveShadow>{shape==="tree"?<icosahedronGeometry args={[1,1]}/>:shape==="trunk"?<cylinderGeometry args={[.75,1,1,7]}/>:<boxGeometry args={[1,1,1]}/>}<meshStandardMaterial color="#ffffff" map={texture} roughness={.91}/></instancedMesh>;
};
export const UrbanWorld:React.FC<{frame:number;fps:number;park:number;pit:boolean;warm:number}>=({frame,fps,park,pit,warm})=>{
 const paving=useMemo(()=>paintTexture("paving"),[]);
 const soil=useMemo(()=>paintTexture("soil"),[]);
 const facade=useMemo(()=>paintTexture("facade"),[]);
 const skyline=useMemo(()=>Array.from({length:76},(_,i):Instance=>{const a=i/76*Math.PI*2;const r=61+hash(i+12)*28,h=3+hash(i+221)*14;return{p:[Math.cos(a)*r,h/2-.1,Math.sin(a)*r],s:[3+hash(i+35)*5,h,3+hash(i+351)*5],yaw:a*.25,color:["#bdcece","#a7b7b7","#d4d4ca","#c2c9cb"][i%4]};}),[]);
 const cityLow=useMemo(()=>skyline.map((b):Instance=>({...b,p:[b.p[0],b.p[1]*.38,b.p[2]],s:[b.s[0],b.s[1]*.38,b.s[2]],color:"#c2bba8"})),[skyline]);
 const trees=useMemo(()=>{const list:Instance[]=[];for(let i=0;i<72;i++){const a=i/72*Math.PI*2;const r=25+hash(i+200)*23,h=.7+hash(i+211)*.65;list.push({p:[Math.cos(a)*r,h+.5,Math.sin(a)*r],s:[.75+h*.2,h*.88,.78+h*.22],yaw:a,color:["#456a45","#62824f","#75915b","#385e43"][i%4]});}for(const x of [-20,20])for(const z of [-16,-9,9,16])list.push({p:[x,1.3,z],s:[.85,1.15,.85],yaw:z,color:"#6b8c51"});return list;},[]);
 const trunks=useMemo(()=>trees.map((t):Instance=>({p:[t.p[0],t.p[1]*.35,t.p[2]],s:[.07,t.p[1]*.9,.07],yaw:0,color:"#785d43"})),[trees]);
 const sun=useMemo(()=>new THREE.Color("#fff6dc").lerp(new THREE.Color("#ffcc8a"),warm).getStyle(),[warm]);
 return <>
  <color attach="background" args={["#b5d9ed"]}/>
  <fog attach="fog" args={[warm>.2?"#e4c6a5":"#c3d8dd",56,155]}/>
  <SkyDome360 sunPos={[-36,34,-66]}/>
  <Atmosphere360Extras frame={frame} fps={fps}/>
  <hemisphereLight args={["#deefff","#879181",1.32]}/>
  <directionalLight position={[-32,48,24]} color={sun} intensity={2.25+warm*.55} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={33} shadow-camera-bottom={-16} shadow-camera-near={.1} shadow-camera-far={120} shadow-bias={-.00032}/>
  <directionalLight position={[18,25,-29]} intensity={.88} color="#bfdcff"/>
  <Box p={[0,-.14,0]} s={[180,.24,180]} c="#879965" shadow={false}/>
  {/* Clear only the central schematic pit; the lower brown slab conceals the grass plane in its cutaway shot. */}
  {pit&&<Box p={[0,-.018,0]} s={[17.5,.045,17.5]} c="#a88a66" map={soil} shadow={false}/>}
  {(!pit)&&<Box p={[0,.012,0]} s={[18,.08,18]} c={park>.5?"#aeb0a6":"#aa9479"} map={park>.5?paving:soil}/>}
  {[-1,1].map(s=><React.Fragment key={s}>
   <Box p={[s*15.9,-.015,0]} s={[13.4,.09,48]} c={park>.5?"#718f48":"#a99b73"} shadow={false}/>
   <Box p={[0,.01,s*15.8]} s={[18,.09,13.2]} c={park>.5?"#86a35b":"#a99b73"} shadow={false}/>
   <Box p={[s*24.5,.015,0]} s={[4.1,.10,56]} c="#747c7a" map={paving} shadow={false}/>
   <Box p={[0,.017,s*24.5]} s={[49,.10,4.1]} c="#777e7d" map={paving} shadow={false}/>
   <Box p={[0,.032,s*15.8]} s={[3.1,.11,14]} c="#b6b7aa" map={paving} shadow={false}/>
   <Box p={[s*15.7,.032,0]} s={[14,.11,3.1]} c="#b6b7aa" map={paving} shadow={false}/>
   {park>.5&&<>{[-1,1].map(k=><Box key={k} p={[s*12.8,.025,k*12.8]} s={[4.4,.09,4.4]} c="#8ca861" shadow={false}/>)}</>}
  </React.Fragment>)}
  <group visible={park>.5}><Instances items={skyline} shape="building" texture={facade}/></group>
  <group visible={park<=.5}><Instances items={cityLow} shape="building" texture={facade}/></group>
  <Instances items={trunks} shape="trunk"/><Instances items={trees} shape="tree"/>
 </>;
};
const phase=(t:number,i:number,n:number)=>smooth((t-i/n)*n);
export const Podium:React.FC<{progress:number;cutaway:boolean;marble:THREE.Texture}>=({progress,cutaway,marble})=>{
 if(cutaway)return null;
 const parts=[
  {bottom:16,top:14.2,y0:.08,y1:.68,c:"#d4c8ad"},
  {bottom:14.2,top:12.5,y0:.68,y1:1.12,c:"#d9ceb8"},
  {bottom:10.6,top:10.6,y0:1.12,y1:1.67,c:"#e4d9c3"},
  {bottom:4.6,top:5.4,y0:1.67,y1:2.57,c:WHITE},
  {bottom:5.4,top:9.0,y0:2.57,y1:3.23,c:WHITE},
  {bottom:9.06,top:9.06,y0:3.23,y1:3.40,c:TRIM}
 ];
 return <>
  {parts.map((q,i)=>{const u=phase(progress,i,parts.length);return <group key={i} visible={u>.002} position={[0,-(1-u)*.65,0]}><Band {...q} map={i>2?marble:undefined}/></group>;})}
  <group visible={progress>.95}>
   <Box p={[0,3.405,0]} s={[8.75,.035,8.75]} c="#9f745f" shadow={false}/>
   {[-1,1].map(s=><React.Fragment key={s}>
    <Box p={[s*4.48,3.46,0]} s={[.12,.13,9.0]} c={TRIM}/>
    <Box p={[0,3.46,s*4.48]} s={[9.0,.13,.12]} c={TRIM}/>
    {Array.from({length:8},(_,i)=><Box key={i} p={[0,.095+i*.105,s*(7.75-i*.20)]} s={[3.6,.19,.28]} c="#d6cbb5"/>)}
    {[-1,1].map(k=><group key={k} position={[s*5.94,.90,k*5.94]} rotation={[0,Math.PI/4*s*k,0]}><Box p={[0,0,0]} s={[2.6,.18,.62]} c={TRIM}/><Box p={[0,-.12,0]} s={[2.54,.10,.45]} c="#777c77"/></group>)}
   </React.Fragment>)}
  </group>
 </>;
};
const H0=3.4,H1=22.12,SEG=16;
const shaftWidth=(y:number)=>lerp(1.70,1.23,clamp01((y-H0)/(H1-H0)));
export const Shaft:React.FC<{progress:number;marble:THREE.Texture}>=({progress,marble})=><>
 {Array.from({length:SEG},(_,i)=>{const a=H0+(H1-H0)*i/SEG,b=H0+(H1-H0)*(i+1)/SEG,u=phase(progress,i,SEG+1);return <group key={i} visible={u>.002} position={[0,(1-u)*.40,0]}><Band bottom={shaftWidth(a)} top={shaftWidth(b)} y0={a} y1={lerp(a+.006,b,u)} map={marble} c={i%3===0?"#ede9df":"#f2eee4"}/></group>;})}
 <group visible={progress>.945}>
  <Band bottom={1.24} top={2.28} y0={22.12} y1={22.76} c={WHITE} map={marble}/>
  <Band bottom={2.30} top={2.34} y0={22.76} y1={22.90} c={TRIM}/>
  <Box p={[0,23.05,0]} s={[2.17,.32,2.17]} c="#485966" metal={.16} rough={.42}/>
  {[-1,1].map(s=><React.Fragment key={s}>{Array.from({length:8},(_,i)=><React.Fragment key={i}><Box p={[-.96+i*.274,23.07,s*1.10]} s={[.036,.36,.032]} c={TRIM}/><Box p={[s*1.10,23.07,-.96+i*.274]} s={[.032,.36,.036]} c={TRIM}/></React.Fragment>)}<Box p={[s*1.13,23.24,0]} s={[.09,.10,2.30]} c={TRIM}/><Box p={[0,23.24,s*1.13]} s={[2.30,.10,.09]} c={TRIM}/></React.Fragment>)}
  <Box p={[0,23.30,0]} s={[2.38,.15,2.38]} c={TRIM}/>
  <Band bottom={1.46} top={1.19} y0={23.38} y1={23.60} c="#b88b3c"/>
 </group>
</>;
export const Flag:React.FC<{p:Vec3;sec:number}>=({p,sec})=>{
 const g=useMemo(()=>new THREE.PlaneGeometry(1.06,.68,20,8),[]);
 useLayoutEffect(()=>{const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i);a.setZ(i,Math.sin((x+.53)*10-sec*3.5)*(x+.53)*.075);}a.needsUpdate=true;g.computeVertexNormals();},[g,sec]);
 const tex=useMemo(()=>{const c=document.createElement("canvas");c.width=128;c.height=80;const ctx=c.getContext("2d")!;ctx.fillStyle="#cf1728";ctx.fillRect(0,0,128,40);ctx.fillStyle="#fafafa";ctx.fillRect(0,40,128,40);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;},[]);
 return <group position={p}><Beam a={[0,0,0]} b={[0,2.75,0]} r={.025} c="#d0d5d2"/><mesh geometry={g} position={[.53,2.35,0]} castShadow><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={.87}/></mesh></group>;
};
export const DimensionLabel:React.FC<{text:string;p:Vec3;width?:number;c?:string}>=({text,p,width=1.25,c="#123747"})=>{
 const tex=useMemo(()=>{const cv=document.createElement("canvas");cv.width=512;cv.height=160;const ctx=cv.getContext("2d")!;ctx.clearRect(0,0,512,160);ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(6,12,500,136,21);ctx.fill();ctx.strokeStyle="#78e1d7";ctx.lineWidth=5;ctx.stroke();ctx.fillStyle="#ffffff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 78px Arial";ctx.fillText(text,256,84);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;},[text,c]);
 return <sprite position={p} scale={[width,width*.3125,1]}><spriteMaterial map={tex} transparent depthTest={false} depthWrite={false}/></sprite>;
};
export const Foundation:React.FC<{t:number;impact:number;soil:THREE.Texture;showLabel?:boolean}>=({t,impact,soil,showLabel=true})=>{
 const hit= Math.exp(-Math.pow((t-impact)/.055,2));
 const pileY=lerp(-.65,-1.35,smooth((t-impact+.10)/.18));
 return <group>
 {/* Exploded illustrative section ABOVE ground: no hidden geometry, no claim of exact pile layout. */}
 <Box p={[0,.22,0]} s={[10.8,.42,10.8]} c="#8b6a4b" map={soil}/>
 <Box p={[0,.84,-5.05]} s={[10.8,1.35,.63]} c="#a38359" map={soil}/>
 <Box p={[-5.05,.84,0]} s={[.63,1.35,10.8]} c="#a38359" map={soil}/>
 <Box p={[5.05,.84,0]} s={[.63,1.35,10.8]} c="#a38359" map={soil}/>
 {Array.from({length:25},(_,i)=>{const x=(i%5-2)*1.78,z=(Math.floor(i/5)-2)*1.78,u=smooth((t-.04-i*.014)/.30);return <mesh key={i} position={[x,.44+u*.57,z]} castShadow><cylinderGeometry args={[.145,.145,lerp(.18,1.30,u),10]}/><meshStandardMaterial color="#c5c0b1" roughness={.78}/></mesh>;})}
 <group position={[0,0,0]}>
  {[-.57,.57].map(x=><React.Fragment key={x}><Beam a={[x,.42,-.52]} b={[x,4.7,-.52]} r={.074} c="#536b73"/><Beam a={[x,.42,.52]} b={[x,4.7,.52]} r={.074} c="#536b73"/><Beam a={[x,.55,-.52]} b={[x,4.55,.52]} r={.037} c="#647981"/></React.Fragment>)}
  <Beam a={[-.63,4.70,0]} b={[.63,4.70,0]} r={.09} c="#6c7d83"/>
  <mesh position={[0,2.85-hit*.80+pileY*.12,0]} castShadow><cylinderGeometry args={[.25,.28,.58,12]}/><meshStandardMaterial color="#c8a05e" metalness={.38} roughness={.45}/></mesh>
  <Beam a={[0,4.68,0]} b={[0,3.12-hit*.80+pileY*.12,0]} r={.025} c="#344149"/>
 </group>
 {showLabel&&<DimensionLabel text="ILUSTRASI" p={[0,1.8,5.28]} width={2.1}/>}
 </group>;
};
export const Gallery:React.FC<{showLabel?:boolean}>=({showLabel=true})=> <group>
 <Box p={[0,.46,0]} s={[11.5,.86,10.8]} c="#cdbca2"/>
 <Box p={[0,.92,0]} s={[10.5,.12,9.2]} c="#a9a18d"/>
 <Box p={[0,1.79,-4.52]} s={[10.5,1.74,.2]} c="#e3d6bd"/>
 {[-1,1].map(s=><Box key={s} p={[s*5.15,1.79,-.22]} s={[.20,1.74,8.8]} c="#dfd1b7"/>)}
 {[-1,1].map(s=>Array.from({length:4},(_,i)=><group key={s+"-"+i} position={[s*3.65,0,-3.10+i*1.85]}>
 <Box p={[0,1.10,0]} s={[1.3,.34,1.03]} c="#817362"/>
 <Box p={[0,1.44,0]} s={[1.23,.06,.97]} c="#b99762" metal={.12}/>
 <mesh position={[0,1.66,0]}><boxGeometry args={[1.23,.42,.97]}/><meshStandardMaterial color="#b2ded9" transparent opacity={.22} depthWrite={false} roughness={.15}/></mesh>
 <Box p={[0,1.51,0]} s={[.78,.11,.57]} c="#d2b381"/>
 </group>))}
 <Box p={[0,2.44,-4.35]} s={[9.9,.10,.18]} c="#f0ca7e"/>
 {showLabel&&<DimensionLabel text="MUSEUM" p={[0,2.3,-4.24]} width={2.5}/>}
 </group>;
