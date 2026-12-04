import React,{useMemo,useRef,useLayoutEffect} from "react";
import * as THREE from "three";
import {Box} from "./MonasWorld";
import type {V} from "./EiffelRepairModel";
type Item={p:V;s:V;c:string;yaw?:number};
const seed=(n:number)=>{const a=Math.sin(n*127.1+19.73)*43758.5453123;return a-Math.floor(a);};
const Batch:React.FC<{items:Item[];kind?:"box"|"tree"|"roof"}>=({items,kind="box"})=>{
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{
  const m=ref.current;if(!m)return;const o=new THREE.Object3D();
  for(let i=0;i<items.length;i++){const a=items[i];o.position.set(...a.p);o.scale.set(...a.s);o.rotation.set(0,a.yaw??0,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(a.c));}
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();
 },[items]);
 return <instancedMesh ref={ref} args={[undefined,undefined,items.length]}>{kind==="tree"?<icosahedronGeometry args={[1,2]}/>:kind==="roof"?<cylinderGeometry args={[.42,.707,1,4,1,false,Math.PI/4]}/>:<boxGeometry args={[1,1,1]}/>}<meshStandardMaterial color="#fff" roughness={.91}/></instancedMesh>;
};
function soilTexture(){
 const c=document.createElement("canvas");c.width=c.height=1024;
 const g=c.getContext("2d")!;g.fillStyle="#baa58a";g.fillRect(0,0,1024,1024);
 for(let i=0;i<22000;i++){
  const x=seed(i*5+1)*1024,y=seed(i*5+2)*1024,v=seed(i*5+3),s=.8+v*2.8;
  g.fillStyle=i%2?"rgba(104,81,58,.12)":"rgba(229,210,174,.18)";g.fillRect(x,y,s,s*.67);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,6);t.anisotropy=8;return t;
}
function contactTexture(){
 const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d")!,r=g.createRadialGradient(64,64,8,64,64,63);
 r.addColorStop(0,"rgba(45,33,22,.25)");r.addColorStop(.45,"rgba(45,33,22,.16)");r.addColorStop(1,"rgba(45,33,22,0)");
 g.fillStyle=r;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export const EiffelDetailWorld:React.FC<{cutaway?:boolean}>=({cutaway=false})=>{
 const soil=useMemo(soilTexture,[]),contact=useMemo(contactTexture,[]);
 const city=useMemo(()=>{
  const walls:Item[]=[],roofs:Item[]=[],windows:Item[]=[],trim:Item[]=[],trunks:Item[]=[],trees:Item[]=[],supplies:Item[]=[];
  const colors=["#c4b69f","#d2c0a4","#b9ada0","#d4c6b1","#b9b7a8"];
  // Period-inspired urban perimeter on all four sides. Backdrop remains a schematic,
  // not a geographic reconstruction of the 1889 Paris street grid.
  for(let side=0;side<4;side++)for(let i=0;i<9;i++){
   const k=side*9+i,along=(i-4)*6.25,r=side===2?43:35+seed(k+10)*4.5;
   const x=side===0?along:side===1?r:side===2?along:-r,z=side===0?r:side===1?along:side===2?-r:along;
   const w=4.8+seed(k+20)*.7,d=4.4+seed(k+100)*.9,h=3.1+seed(k+300)*2.4;
   walls.push({p:[x,h/2,z],s:[w,h,d],c:colors[k%colors.length]});
   roofs.push({p:[x,h+.48,z],s:[w*1.05,.96,d*1.05],c:k%3===0?"#756b62":"#657478"});
   trim.push({p:[x,h-.05,z],s:[w+.10,.10,d+.10],c:"#e0cfb8"});
   for(let level=0;level<3;level++)for(let col=0;col<3;col++){
    const y=.75+level*(h-.85)/3,dx=(col-1)*w*.26,dz=(col-1)*d*.26;
    for(const s of [-1,1]){
     windows.push({p:[x+dx,y,z+s*(d/2+.022)],s:[.42,.61,.034],c:"#566b70"});
     windows.push({p:[x+s*(w/2+.022),y,z+dz],s:[.034,.61,.42],c:"#566b70"});
    }
   }
   trim.push({p:[x+.7,h+1,z+.7],s:[.28,.94,.30],c:"#a99279"});
  }
  for(let side=0;side<4;side++)for(let i=0;i<9;i++){
   const along=(i-4)*5.3,r=side===2?21.5:21;
   const x=side===0?along:side===1?r:side===2?along:-r,z=side===0?r:side===1?along:side===2?-r:along;
   if(Math.abs(along)<2.9)continue;
   const h=1.5+seed(side*30+i)*.55;
   trunks.push({p:[x,h*.36,z],s:[.13,h*.72,.13],c:"#78664d"});
   trees.push({p:[x,h,z],s:[.75,h*.60,.70],c:i%3===0?"#758b58":"#627d4b"});
  }
  for(const s of [-1,1])for(let n=0;n<8;n++)supplies.push({p:[s*(9.7+(n%2)*.38),.13+Math.floor(n/2)*.16,-4.8+(n%2)*.3],s:[.24,.15,1.65],c:n%2?"#77634b":"#8d7959"});
  return {walls,roofs,windows,trim,trunks,trees,supplies};
 },[]);
 return <>
  <color attach="background" args={["#b6d0df"]}/>
  <fog attach="fog" args={["#c4d7df",92,205]}/>
  <hemisphereLight args={["#e9f3ff","#aa9275",1.42]}/>
  <directionalLight position={[-24,37,22]} color="#fff0d7" intensity={2.8}/>
  <directionalLight position={[21,17,-25]} color="#d3e9ff" intensity={1.16}/>
  <directionalLight position={[2,14,32]} color="#fff5e6" intensity={.38}/>
  {cutaway?<group>
   <Box p={[0,-1.25,0]} s={[180,.40,180]} c="#8d7962" shadow={false}/>
   {[-1,1].map(s=><React.Fragment key={s}>
    <Box p={[s*49,-.515,0]} s={[82,1.03,180]} c="#a9957c" shadow={false}/>
    <Box p={[0,-.515,s*49]} s={[16,1.03,82]} c="#a9957c" shadow={false}/>
    <Box p={[s*10.75,.014,0]} s={[5.50,.026,35]} c="#b49d81" map={soil} shadow={false}/>
    <Box p={[0,.014,s*12.75]} s={[16,.026,9.50]} c="#b49d81" map={soil} shadow={false}/>
   </React.Fragment>)}
   <Box p={[0,-1.036,0]} s={[15.98,.025,15.98]} c="#8c7a64" map={soil} shadow={false}/>
  </group>:<group>
   <Box p={[0,-.22,0]} s={[180,.40,180]} c="#aaa58f" shadow={false}/>
   <Box p={[0,.012,0]} s={[27,.045,35]} c="#b49d81" map={soil} shadow={false}/>
  </group>}
  <Box p={[0,-.012,-29]} s={[150,.06,12]} c="#719aa8" rough={.78} shadow={false}/>
  <Box p={[0,.035,-22.95]} s={[150,.10,.56]} c="#c8bba3" shadow={false}/>
  <Box p={[0,.036,-35.15]} s={[150,.10,.56]} c="#c8bba3" shadow={false}/>
  {[-1,1].map(s=><React.Fragment key={s}>
   <Box p={[s*18,.025,0]} s={[5.2,.055,42]} c="#8e9c73" shadow={false}/>
   <Box p={[s*26,.022,0]} s={[5.6,.045,54]} c="#b1aaa0" shadow={false}/>
   <Box p={[s*13.9,.042,0]} s={[.24,.06,35]} c="#d6c9af" shadow={false}/>
  </React.Fragment>)}
  <Box p={[0,.022,26]} s={[53,.045,5.6]} c="#b1aaa0" shadow={false}/>
  <Batch items={city.walls}/><Batch items={city.roofs} kind="roof"/><Batch items={city.windows}/><Batch items={city.trim}/><Batch items={city.trunks}/><Batch items={city.trees} kind="tree"/><Batch items={city.supplies}/>
  {!cutaway&&[-1,1].flatMap(x=>[-1,1].map(z=><mesh key={x+"-"+z} position={[x*5,.038,z*5]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[4.0,4.0]}/><meshBasicMaterial map={contact} transparent depthWrite={false}/></mesh>))}
 </>;
};
