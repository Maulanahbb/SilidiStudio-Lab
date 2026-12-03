import React,{useMemo,useLayoutEffect,useRef} from "react";
import * as THREE from "three";
import {SkyDome360} from "../components/three/world360/World360Kit";
import {Atmosphere360Extras} from "../components/three/world360/World360FullComponents";
import {Box,Beam,paintTexture,clamp01,smooth,lerp,type Vec3} from "./MonasWorld";
type Bar={a:Vec3;b:Vec3;w:number;d:number;at:number;color:string};
const IRON="#735340", LIGHT="#9e7756", DARK="#4e3b32", WOOD="#9e7951";
const v3=(p:Vec3)=>new THREE.Vector3(...p);
const hash=(n:number)=>{const q=Math.sin(n*91.713+17.4)*43758.5;return q-Math.floor(q)};
const seg=(a:Vec3,b:Vec3,w:number,at:number,color=IRON,d=w):Bar=>({a,b,w,d,at,color});
function interp(y:number,ys:number[],vs:number[]){for(let i=1;i<ys.length;i++)if(y<=ys[i])return lerp(vs[i-1],vs[i],clamp01((y-ys[i-1])/(ys[i]-ys[i-1])));return vs[vs.length-1];}
const ys=[0,2.6,5.7,8.5,11.5];
const legCenter=(y:number)=>interp(y,ys,[5,4.08,2.95,2.02,1.04]);
const legHalf=(y:number)=>interp(y,ys,[1.25,.98,.72,.57,.50]);
const corner=(sx:number,sz:number,cx:number,cz:number,y:number,offset=0):Vec3=>[sx*(legCenter(y)+offset)+cx*legHalf(y),y+.22,sz*(legCenter(y)+offset)+cz*legHalf(y)];
const signs=[[-1,-1],[1,-1],[1,1],[-1,1]];
export const upperHalf=(y:number)=>interp(y,[11.5,14,18,22,25.5,27.6,29.2],[1.54,1.22,.84,.56,.39,.29,.23]);
const topCorner=(x:number,z:number,y:number):Vec3=>[x*upperHalf(y),y+.22,z*upperHalf(y)];
function towerBars(offset:number):Bar[]{
 const out:Bar[]=[];
 const lower=[0,1.1,2.2,3.35,4.5,5.7,6.85,8.0,9.15,10.3,11.5];
 for(const [sx,sz] of signs){
  for(let i=1;i<lower.length;i++){
   const lo=lower[i-1],hi=lower[i],o=hi<=5.7?offset*(1-hi/11.4):0;
   const prev=lo<5.7?offset*(1-lo/11.4):0;
   const A=signs.map(([x,z])=>corner(sx,sz,x,z,lo,prev)),B=signs.map(([x,z])=>corner(sx,sz,x,z,hi,o));
   for(let j=0;j<4;j++){
    const k=(j+1)%4;
    out.push(seg(A[j],B[j],.105,lo,IRON,.135),seg(B[j],B[k],.066,hi-.12,LIGHT),seg(A[j],B[k],.052,lo+.10,DARK),seg(A[k],B[j],.045,lo+.17,IRON));
   }
  }
 }
 const upper=Array.from({length:24},(_,i)=>11.5+(29.2-11.5)*i/23);
 for(let i=1;i<upper.length;i++){
  const lo=upper[i-1],hi=upper[i],a=signs.map(([x,z])=>topCorner(x,z,lo)),b=signs.map(([x,z])=>topCorner(x,z,hi));
  for(let j=0;j<4;j++){const k=(j+1)%4;out.push(seg(a[j],b[j],.08,lo,IRON,.10),seg(b[j],b[k],.041,hi-.04,LIGHT),seg(a[j],b[k],.040,lo+.06,DARK),seg(a[k],b[j],.032,lo+.13,IRON));}
 }
 // The four decorative arches below the first floor, not presented as load-bearing reconstruction.
 for(let side=0;side<4;side++){
  const point=(j:number,r:number):Vec3=>{
   const t=j/18,x=lerp(-4.78,4.78,t),y=.82+4.45*Math.sin(Math.PI*t)+r,z=4.85-.98*Math.sin(Math.PI*t);
   return side===0?[x,y,z]:side===1?[-z,y,x]:side===2?[-x,y,-z]:[z,y,-x];
  };
  for(let j=0;j<18;j++){const a=point(j,0),b=point(j+1,0),c=point(j,.31),d=point(j+1,.31);out.push(seg(a,b,.086,5.35,LIGHT),seg(c,d,.075,5.35,IRON),seg(a,d,.028,5.45,DARK),seg(a,c,.034,5.42,IRON));}
 }
 // Deep perimeter girders and diagonal lattice beneath each platform.
 for(const [y,h,w] of [[5.7,0.68,7.65],[11.5,.48,3.65],[27.6,.22,.93]]){
  const r=w/2,bot=y-h+.22,top=y+.22;
  for(let side=0;side<4;side++){
   const q=(i:number,n:number,yy:number):Vec3=>{const x=lerp(-r,r,i/n);return side===0?[x,yy,r]:side===1?[-r,yy,x]:side===2?[-x,yy,-r]:[r,yy,-x]};
   const n=y===5.7?12:y===11.5?8:4;
   for(let j=0;j<n;j++){out.push(seg(q(j,n,bot),q(j+1,n,bot),.09,y-.35,IRON),seg(q(j,n,top),q(j+1,n,top),.09,y-.20,LIGHT),seg(q(j,n,bot),q(j+1,n,top),.055,y-.25,DARK),seg(q(j,n,top),q(j+1,n,bot),.041,y-.25,IRON));}
  }
 }
 return out;
}
const Bars:React.FC<{items:Bar[];height:number;grow?:boolean}>=({items,height,grow=true})=>{
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const m=ref.current;if(!m)return;const O=new THREE.Object3D(),Y=new THREE.Vector3(0,1,0);
  items.forEach((s,i)=>{const a=v3(s.a),b=v3(s.b),t=grow?smooth((height-s.at)/.62):(height>=s.at?1:0);const end=a.clone().lerp(b,t),d=end.clone().sub(a);O.position.copy(a.clone().add(end).multiplyScalar(.5));O.quaternion.setFromUnitVectors(Y,d.lengthSq()>1e-9?d.clone().normalize():Y);O.scale.set(s.w*t,Math.max(.00001,d.length()),s.d*t);O.updateMatrix();m.setMatrixAt(i,O.matrix);m.setColorAt(i,new THREE.Color(s.color));});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
 },[items,height,grow]);
 return <instancedMesh ref={ref} args={[undefined,undefined,items.length]} frustumCulled={false} castShadow receiveShadow><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#ffffff" roughness={.74} metalness={.18}/></instancedMesh>;
};
export const EiffelTower:React.FC<{height:number;offset:number;complete:boolean}>=({height,offset,complete})=>{
 const bars=useMemo(()=>towerBars(offset),[offset]);
 return <group>
 <Bars items={bars} height={height}/>
 {signs.map(([x,z])=><group key={x+"_"+z}>
  <Box p={[x*5,.12,z*5]} s={[2.68,.24,2.68]} c="#92857a"/>
  <Box p={[x*5,.34,z*5]} s={[2.42,.20,2.42]} c="#d1c3a9"/>
  {signs.map(([a,b])=><Box key={a+"_"+b} p={[x*5+a*.83,.51,z*5+b*.83]} s={[.5,.22,.5]} c="#76604d" metal={.22}/>)}
 </group>)}
 {[[5.7,7.65],[11.5,3.66],[27.6,1.03]].map(([y,w])=><group key={y} visible={height>=y+.1}>
  <Box p={[0,y+.24,0]} s={[w,.15,w]} c="#80634d" metal={.24}/>
  <Box p={[0,y+.32,0]} s={[w*.91,.07,w*.91]} c="#c6ad89"/>
  {[-1,1].map(s=><React.Fragment key={s}>
   <Box p={[s*(w/2-.045),y+.5,0]} s={[.055,.12,w]} c="#71533b"/><Box p={[0,y+.5,s*(w/2-.045)]} s={[w,.12,.055]} c="#71533b"/>
   {Array.from({length:y===5.7?16:y===11.5?9:4},(_,i)=>{const n=y===5.7?16:y===11.5?9:4,q=-w*.47+i*w*.94/(n-1);return <React.Fragment key={i}><Box p={[q,y+.43,s*(w/2-.045)]} s={[.035,.24,.035]} c="#70513a"/><Box p={[s*(w/2-.045),y+.43,q]} s={[.035,.24,.035]} c="#70513a"/></React.Fragment>})}
  </React.Fragment>)}
  {y===5.7&&[-1,1].map(s=><group key={s} position={[s*2.18,y+.57,0]}><Box p={[0,0,0]} s={[1.26,.42,2.75]} c="#a68b72"/><Box p={[0,.25,0]} s={[1.36,.10,2.84]} c="#5e625e"/>{Array.from({length:7},(_,i)=><Box key={i} p={[s*.638,.03,-1.15+i*.38]} s={[.025,.23,.24]} c="#46636c" metal={.1}/>)}</group>)}
 </group>)}
 {height>28.9&&<group><mesh position={[0,29.45,0]} castShadow><cylinderGeometry args={[.12,.27,.45,12]}/><meshStandardMaterial color="#a0784d" metalness={.3}/></mesh><Beam a={[0,29.65,0]} b={[0,30.22,0]} r={.047} c="#6d5640"/><mesh position={[0,29.73,0]}><sphereGeometry args={[.08,10,8]}/><meshStandardMaterial color="#b39658" metalness={.35}/></mesh></group>}
 {complete&&<group><Beam a={[0,29.95,0]} b={[0,30.42,0]} r={.025} c="#6d5640"/></group>}
 </group>;
};
export const Scaffold:React.FC<{height:number;alpha:number}>=({height,alpha})=>{
 const bars=useMemo(()=>{const a:Bar[]=[];for(const [sx,sz] of signs){const x=sx*2.9,z=sz*2.9;const corners=signs.map(([u,v])=>[x+u*.67,z+v*.67]);for(let i=0;i<6;i++){const y=i*.89+.05;for(let j=0;j<4;j++){const k=(j+1)%4,A=corners[j],B=corners[k];a.push(seg([A[0],y,A[1]],[A[0],y+.89,A[1]],.095,y,WOOD),seg([A[0],y+.89,A[1]],[B[0],y+.89,B[1]],.070,y,WOOD),seg([A[0],y,A[1]],[B[0],y+.89,B[1]],.055,y,"#765638"));}}}
 for(let j=0;j<5;j++){const x=-1.7+j*.85;for(const z of [-.85,.85]){a.push(seg([x,.05,z],[x,5.05,z],.12,0,WOOD));for(let i=1;i<6;i++){const y=i*.83;a.push(seg([x-.42,y,z],[x+.42,y+.78,z],.045,y,WOOD));}}}
 return a;},[]);
 return <group visible={alpha>.01} position={[0,-(1-alpha)*.9,0]}><Bars items={bars} height={Math.min(5.6,height+.6)} grow={false}/></group>;
};
type I={p:Vec3;s:Vec3;yaw:number;c:string};
const Instances:React.FC<{items:I[];tree?:boolean;texture?:THREE.Texture}>=({items,tree=false,texture})=>{
 const r=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const m=r.current;if(!m)return;const o=new THREE.Object3D();items.forEach((q,i)=>{o.position.set(...q.p);o.scale.set(...q.s);o.rotation.set(0,q.yaw,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(q.c));});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();},[items]);
 return <instancedMesh ref={r} args={[undefined,undefined,items.length]} castShadow={tree} receiveShadow>{tree?<icosahedronGeometry args={[1,1]}/>:<boxGeometry args={[1,1,1]}/>}<meshStandardMaterial color="#fff" map={texture} roughness={.9}/></instancedMesh>;
};
export const ParisWorld:React.FC<{frame:number;fps:number;park:boolean;warm:number;detail:boolean}>=({frame,fps,park,warm,detail})=>{
 const soil=useMemo(()=>paintTexture("soil"),[]),paving=useMemo(()=>paintTexture("paving"),[]),facade=useMemo(()=>paintTexture("facade"),[]);
 const buildings=useMemo(()=>Array.from({length:55},(_,i):I=>{const a=i/55*Math.PI*2,r=40+hash(i+87)*22,h=2.7+hash(i+130)*3.9;return {p:[Math.cos(a)*r,h/2,Math.sin(a)*r],s:[3.0+hash(i+22)*3,h,3.7+hash(i+96)*2],yaw:-a,c:["#d1c2ac","#e4d6c0","#c9c3af","#ccc7bd"][i%4]};}),[]);
 const roofs=useMemo(()=>buildings.map((b):I=>({p:[b.p[0],b.p[1]*2+.26,b.p[2]],s:[b.s[0]*1.05,.5,b.s[2]*1.05],yaw:b.yaw,c:"#677477"})),[buildings]);
 const trees=useMemo(()=>{const arr:I[]=[];for(const x of [-14,14])for(let z=-23;z<=25;z+=3.3)arr.push({p:[x,1.2+hash(z+90)*.2,z],s:[.82,1.0,.85],yaw:z,c:hash(z+42)>.5?"#5b8352":"#77945c"});return arr;},[]);
 const trunks=useMemo(()=>trees.map((q):I=>({p:[q.p[0],.51,q.p[2]],s:[.11,1.02,.11],yaw:0,c:"#80674b"})),[trees]);
 return <>
 <color attach="background" args={[detail?"#b7ced4":"#b8d4e0"]}/><fog attach="fog" args={[warm>.6?"#e3c6a7":"#cadbdf",72,185]}/>
 <SkyDome360 sunPos={[-35,35,-64]}/><Atmosphere360Extras frame={frame} fps={fps}/>
 <hemisphereLight args={["#e3f1ff","#9a866b",1.3]}/>
 <directionalLight position={[-24,39,21]} intensity={2.35+warm*.45} color={warm>.5?"#ffd5a4":"#fff1da"} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={36} shadow-camera-bottom={-24} shadow-camera-far={115} shadow-bias={-.0004}/>
 <directionalLight position={[23,19,-22]} intensity={.8} color="#c2e4ff"/>
 <Box p={[0,-.22,0]} s={[190,.40,190]} c="#b2a58a" shadow={false}/>
 <Box p={[0,.006,0]} s={[28,.045,36]} c={park?"#c5bda8":"#ad9270"} map={park?paving:soil} shadow={false}/>
 <Box p={[0,.004,27.5]} s={[24,.075,16]} c="#9bab72"/>
 <Box p={[0,.018,27.5]} s={[4.1,.08,16]} c="#c6bca7" map={paving}/>
 {[-1,1].map(s=><React.Fragment key={s}><Box p={[s*20,.01,0]} s={[12,.06,57]} c={park?"#81975a":"#a5a17a"}/><Box p={[s*13,.025,0]} s={[1.8,.07,54]} c="#d5c5a8" map={paving}/></React.Fragment>)}
 <Box p={[0,-.015,-27.7]} s={[170,.055,13.8]} c="#648f9a" metal={.12} rough={.43} shadow={false}/>
 {Array.from({length:18},(_,i)=><Box key={i} p={[-48+(i*7.9+frame/fps*.25)%96,.017,-24.0-(i%5)*1.5]} s={[2.5,.015,.035]} c="#9bb7b5" shadow={false}/>)}
 <Box p={[0,.095,-27.6]} s={[4.1,.18,15.3]} c="#bcb09b"/>{[-1,1].map(s=><Box key={s} p={[s*2.13,.30,-27.6]} s={[.14,.36,15.3]} c="#c9b8a4"/>)}
 <Instances items={buildings} texture={facade}/><Instances items={roofs}/><Instances items={trunks}/><Instances items={trees} tree/>
 </>;
};
export const SiteProps:React.FC<{complete:boolean}>=({complete})=><group visible={!complete}>
 {[-1,1].map(s=><React.Fragment key={s}>
 {Array.from({length:8},(_,i)=><Box key={i} p={[s*(9.1+(i%2)*.42),.15+Math.floor(i/4)*.16,-6.1+Math.floor(i/2)*.65]} s={[.25,.19,1.48]} c={i%2?"#84644c":"#705542"} metal={.2}/>)}
 <group position={[s*10.3,.26,5.8]}><Box p={[0,.03,0]} s={[1.55,.22,.8]} c="#8c6b4c"/>{[-.53,.53].map(x=>[-.47,.47].map(z=><mesh key={x+"_"+z} position={[x,-.05,z]} rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.27,.27,.10,12]}/><meshStandardMaterial color="#645145"/></mesh>))}<Box p={[0,.24,0]} s={[1.2,.32,.68]} c="#b39c79"/></group>
 </React.Fragment>)}
 </group>;
export const FoundationModel:React.FC<{progress:number;caisson:boolean}>=({progress,caisson})=>{
 const soil=useMemo(()=>paintTexture("soil"),[]);
 const y=smooth(progress);
 return <group position={[-35,0,0]}>
 <Box p={[0,.38,0]} s={[7.6,.76,5.8]} c="#97734d" map={soil}/>
 <Box p={[0,.94,-2.58]} s={[7.6,.36,.64]} c="#b39265" map={soil}/>
 <Box p={[-3.48,.94,0]} s={[.64,.36,4.55]} c="#b39265" map={soil}/>
 <Box p={[3.48,.94,0]} s={[.64,.36,4.55]} c="#b39265" map={soil}/>
 <Box p={[0,.81,0]} s={[5.8,.13,4.7]} c="#9f9883"/>
 {Array.from({length:16},(_,i)=><Box key={i} p={[(i%4-1.5)*1.23,.91, (Math.floor(i/4)-1.5)*.89]} s={[1.13,.13,.78]} c={i%3===0?"#bcb7a2":"#a9a28f"}/>)}
 <group visible={!caisson}>
  <Box p={[0,1.23,0]} s={[4.9,.53,3.6]} c="#bbb6a6"/>
  <Box p={[0,1.77,0]} s={[3.5,.55,2.6]} c="#d3c6ae"/>
  <Box p={[0,2.10,0]} s={[2.5,.13,1.8]} c="#776150" metal={.25}/>
 </group>
 <group visible={caisson}>
  <mesh position={[0,1.44,0]}><boxGeometry args={[6.1,.72,4.65]}/><meshStandardMaterial color="#649eaa" transparent opacity={.27} depthWrite={false}/></mesh>
  <group position={[0,.82+(1-y)*1.2,0]}>
   <Box p={[0,1.12,0]} s={[2.95,.15,2.1]} c="#866b4f" metal={.25}/>
   <Box p={[-1.42,.56,0]} s={[.12,1.15,2.05]} c="#8f7459" metal={.3}/>
   <Box p={[1.42,.56,0]} s={[.12,1.15,2.05]} c="#8f7459" metal={.3}/>
   <Box p={[0,.56,-1.0]} s={[2.82,1.15,.13]} c="#8f7459" metal={.3}/>
   <Beam a={[0,1.2,0]} b={[0,3.2,0]} r={.12} c="#697d81"/>
   {Array.from({length:6},(_,i)=><mesh key={i} position={[.34*Math.sin(i*2),.25+(i%3)*.28,.48*Math.cos(i*2)]}><sphereGeometry args={[.065,8,6]}/><meshBasicMaterial color="#d2eeec" transparent opacity={.72}/></mesh>)}
  </group>
 </group>
 </group>;
};
export const Workshop:React.FC<{progress:number;showRivet:boolean;phase:number}>=({progress,showRivet,phase})=>{
 const t=smooth(progress);
 const p=showRivet?phase:0;
 return <group position={[39,0,0]}>
 <Box p={[0,.06,0]} s={[11,.13,8.1]} c="#a28d72"/>
 <Box p={[0,2.5,-4.0]} s={[11,5,.19]} c="#bc9271"/>
 {[-1,1].map(s=><React.Fragment key={s}>{Array.from({length:5},(_,i)=><Box key={i} p={[s*(1.05+i*.92),3.0,-3.88]} s={[.59,1.6,.045]} c="#66838b"/>)}<Box p={[s*5.45,2.6,-1.1]} s={[.20,5.2,5.85]} c="#b38b6a"/></React.Fragment>)}
 {Array.from({length:6},(_,i)=><Beam key={i} a={[-5.45,4.9,-3.75+i*.95]} b={[5.45,4.9,-3.75+i*.95]} r={.075} c="#72513b"/>)}
 <Box p={[0,1.02,0]} s={[4.3,.19,2.0]} c="#8b6a4c"/>{signs.map(([x,z])=><Box key={x+"-"+z} p={[x*1.82,.51,z*.74]} s={[.19,1.02,.19]} c="#6a5140"/>)}
 {!showRivet&&<group>
  {Array.from({length:4},(_,i)=><group key={i} position={[-1.2+i*.8,1.19,(1-t)*.50]}><Box p={[0,0,0]} s={[.28,.18,1.37]} c="#6d625a" metal={.4}/><Box p={[0,.12,0]} s={[.16,.14,1.37]} c="#927a60" metal={.25}/>{[-.42,.42].map(z=><mesh key={z} position={[0,.22,z]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.065,.022,8,14]}/><meshStandardMaterial color="#4d4640" metalness={.45}/></mesh>)}</group>)}
  <Box p={[0,1.19+(1-t)*.36,.57]} s={[3.38,.18,.17]} c="#7e6956" metal={.28}/>
  <Box p={[-3.8,.32,.65]} s={[1.4,.48,1.2]} c="#8b7353"/>
  <Beam a={[-3.8,.62,.65]} b={[-3.8,2.8,.65]} r={.13} c="#6e6257"/>
  <mesh position={[-3.8,2.31,.65]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.48,.48,.14,22]}/><meshStandardMaterial color="#755d46" metalness={.3}/></mesh>
 </group>}
 {showRivet&&<group position={[0,1.12,0]}>
  <Box p={[0,.10,0]} s={[2.6,.16,.86]} c="#666865" metal={.35} rough={.57}/>
  <Box p={[0,.29,.15]} s={[1.45,.18,.87]} c="#8f8172" metal={.3} rough={.63}/>
  {[-.46,0,.46].map(x=><mesh key={x} position={[x,.39,.20]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.115,.032,9,20]}/><meshStandardMaterial color="#3e4240" metalness={.3}/></mesh>)}
  <group position={[0,.43+(1-smooth(p*2.4))*.83,.20]}>
    <mesh position={[0,.08,0]}><cylinderGeometry args={[.090,.090,.42,18]}/><meshStandardMaterial color={p<.7?"#ff6c2a":"#55595a"} emissive={p<.55?"#ff5a12":"#000000"} emissiveIntensity={p<.55?.55:0} metalness={.35} roughness={.45}/></mesh>
    <mesh position={[0,.27,0]} scale={[1,.36+.35*smooth(p),1]}><sphereGeometry args={[.145,16,12]}/><meshStandardMaterial color={p<.7?"#de7842":"#777b77"} metalness={.4}/></mesh>
  </group>
  <group position={[.06,.82+.65*(1-Math.exp(-Math.pow((p-.57)/.11,2))),.20]} rotation={[0,0,-.11]}><Box p={[0,.10,0]} s={[.36,.25,.23]} c="#646564" metal={.5}/><Beam a={[.10,.14,0]} b={[.69,.94,0]} r={.055} c="#8c623d"/></group>
  {p>.48&&p<.76&&Array.from({length:10},(_,i)=>{const q=(p-.48)/.28;return <mesh key={i} position={[Math.cos(i*2.4)*q*.7,.6+Math.sin(q*Math.PI)*(.21+hash(i)*.3),.20+Math.sin(i*2.4)*q*.5]}><sphereGeometry args={[.018,6,5]}/><meshBasicMaterial color="#ffb652" transparent opacity={1-q}/></mesh>;})}
 </group>}
 </group>;
};
export const JackModel:React.FC<{progress:number}>=({progress})=>{
 const u=smooth(progress);
 return <group position={[-35,0,8.5]}>
 <Box p={[0,.13,0]} s={[4.3,.25,3.8]} c="#93826b"/>
 <Box p={[0,.55,0]} s={[3.1,.64,2.5]} c="#c2bba5"/>
 <Box p={[0,1.0,0]} s={[2.9,.2,2.2]} c="#6a655d" metal={.25}/>
 {[-.82,.82].map(x=><group key={x} position={[x,1.1,0]}>
  <mesh position={[0,.25,0]} castShadow><cylinderGeometry args={[.25,.28,.5,18]}/><meshStandardMaterial color="#7d5b43" metalness={.38}/></mesh>
  <mesh position={[0,.52+.22*u,0]}><cylinderGeometry args={[.115,.115,.43+.32*u,16]}/><meshStandardMaterial color="#c1c6bb" metalness={.63} roughness={.3}/></mesh>
  <Box p={[0,.82+.41*u,0]} s={[.52,.14,.63]} c="#5f6057" metal={.35}/>
 </group>)}
 <Box p={[0,2.06+.42*u,0]} s={[2.68,.34,1.83]} c="#825e43" metal={.23}/>
 {[-1,1].map(x=><Beam key={x} a={[x*.9,2.21+.42*u,0]} b={[x*.45,3.61+.42*u,0]} r={.13} c="#76543e"/>)}
 <Box p={[0,1.30,.83]} s={[.74,.5,.56]} c="#b18b58"/>
 <Box p={[0,1.57,.83]} s={[.66,.035,.48]} c="#d9ba8a"/>
 <Beam a={[-1.08,1.24,0]} b={[-1.65,1.02,.87]} r={.036} c="#57615d"/>
 <Beam a={[-1.65,.98,.87]} b={[-1.65,1.75-.15*Math.sin(progress*Math.PI*4),1.21]} r={.055} c="#785637"/>
 </group>;
};
export const Hoist:React.FC<{height:number;progress:number}>=({height,progress})=>{
 const y=Math.max(3.4,height-1.2),x=Math.max(1.1,upperHalf(Math.max(11.5,y))+.56),load=y-2.2+1.5*smooth(progress);
 return <group>
 <Box p={[x,y,0]} s={[.65,.35,.74]} c="#897156" metal={.25}/>
 <mesh position={[x,y+.41,0]}><cylinderGeometry args={[.18,.2,.42,16]}/><meshStandardMaterial color="#777066" metalness={.28}/></mesh>
 <Beam a={[x,y+.2,0]} b={[x,y+1.7,0]} r={.068} c="#8a6541"/>
 <Beam a={[x,y+1.7,0]} b={[x+1.7,y+1.1,0]} r={.069} c="#946941"/>
 <Beam a={[x,y+.25,0]} b={[x+1.7,y+1.1,0]} r={.034} c="#70563f"/>
 <Beam a={[x+1.7,y+1.1,0]} b={[x+1.7,load+.43,0]} r={.018} c="#4c4c44"/>
 <Box p={[x+1.7,load,0]} s={[.21,.82,.28]} c="#8c6b50" metal={.3}/>
 </group>;
};
export const WindArrows:React.FC<{time:number}>=({time})=><group>
 {[3,7.8,12.8,18,23.0].map((y,i)=>{const x=-8.6+Math.sin(time*2+i)*.32;return <group key={y} position={[x,y,1.1]} rotation={[0,0,-Math.PI/2]}><mesh position={[0,1.1,0]}><cylinderGeometry args={[.055,.055,2.15,10]}/><meshBasicMaterial color="#74e0db"/></mesh><mesh position={[0,2.26,0]}><coneGeometry args={[.19,.48,12]}/><meshBasicMaterial color="#74e0db"/></mesh></group>})}
 </group>;
