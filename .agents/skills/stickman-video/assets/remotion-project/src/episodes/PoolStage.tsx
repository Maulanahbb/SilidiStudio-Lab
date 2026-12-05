import React,{useLayoutEffect,useMemo,useRef} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {Box,Beam,paintTexture} from "./MonasWorld";
import {state,cameraAt,stagger,clamp,floorBars,wallBars,suction,pumpToFilter,returns,pipeSample,type V,type PoolProps} from "./PoolModel";
const soil="#b39573",steel="#515c62",concrete="#b9b7ad",finish="#d1e3df",tile="#328e9c",water="#3ea6c7";
const vlerp=(a:V,b:V,t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const Camera:React.FC<{frame:number;props:PoolProps}>=({frame,props})=>{const {camera}=useThree(),s=cameraAt(frame,props);useLayoutEffect(()=>{camera.position.set(...s.p);camera.lookAt(...s.q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=s.fov;camera.near=.05;camera.far=130;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);},[camera,s]);return null;};
type B={p:V;s:V;c:string};
const Batch:React.FC<{items:B[];map?:THREE.Texture}>=({items,map})=>{
 const r=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const m=r.current;if(!m)return;const o=new THREE.Object3D();items.forEach((a,i)=>{o.position.set(...a.p);o.scale.set(...a.s.map(x=>Math.max(.0001,x)) as V);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(a.c));});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;},[items]);
 return <instancedMesh key={items.length} ref={r} args={[undefined,undefined,items.length]} frustumCulled={false}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#ffffff" map={map} roughness={.83}/></instancedMesh>;
};
const Cy:React.FC<{p:V;r:number;h:number;c:string;rotation?:V;metal?:number}>=({p,r,h,c,rotation=[0,0,0],metal=0})=><mesh position={p} rotation={rotation}><cylinderGeometry args={[r,r,h,24]}/><meshStandardMaterial color={c} metalness={metal} roughness={.63}/></mesh>;
const Ball:React.FC<{p:V;r:number;c:string}>=({p,r,c})=><mesh position={p}><sphereGeometry args={[r,12,8]}/><meshStandardMaterial color={c} roughness={.78}/></mesh>;
const Pipe:React.FC<{path:V[];progress:number;c:string;r?:number}>=({path,progress,c,r=.065})=>{
 return <group>{path.slice(1).map((b,i)=>{const u=stagger(progress,i,path.length-1),a=path[i];return u>.001?<React.Fragment key={i}><Beam a={a} b={vlerp(a,b,u)} r={r} c={c} metal={.05}/>{u>.99&&<Ball p={b} r={r*1.04} c={c}/>}</React.Fragment>:null;})}</group>;
};
const Excavator:React.FC<{u:number}>=({u})=>{
 // Continuous stylized jointed machine. Terrain lowering is an editorial time-lapse.
 const z=4.6-9.2*u,x=-4.82,cycle=u*10,frac=cycle-Math.floor(cycle),swing=Math.sin(Math.PI*frac),dig=1-swing;
 const base:V=[x,.73,z],boom:V=[x+1.26,1.88,z-.36],elbow:V=[x+2.20+dig*.66,.42+1.07*swing,z-.20],bucket:V=[x+3.02+dig*.55,-.28-1.08*dig+.70*swing,z+.10];
 return <group>
  {[-1,1].map(s=><group key={s}><Box p={[x+s*.47,.25,z]} s={[.42,.48,1.63]} c="#343c3d" shadow={false}/>{Array.from({length:10},(_,i)=><Box key={i} p={[x+s*.47,.47,z-.75+i*.166]} s={[.47,.065,.12]} c="#555b56" shadow={false}/>)}{[-.57,0,.57].map(k=><Cy key={k} p={[x+s*.71,.24,z+k]} r={.18} h={.08} rotation={[0,0,Math.PI/2]} c="#687477"/>)}</group>)}
  <Cy p={[x,.53,z]} r={.62} h={.14} c="#535b56"/>
  <Box p={[x,.87,z]} s={[1.24,.55,1.24]} c="#e2a33c" shadow={false}/>
  <Box p={[x-.18,1.36,z+.10]} s={[.72,.64,.83]} c="#d99933" shadow={false}/>
  <Box p={[x+.20,1.43,z+.10]} s={[.075,.48,.65]} c="#587e89" rough={.22} shadow={false}/>
  <Box p={[x-.18,1.43,z+.53]} s={[.58,.48,.065]} c="#587e89" rough={.22} shadow={false}/>
  <Beam a={base} b={boom} r={.15} c="#d99b36"/><Beam a={boom} b={elbow} r={.13} c="#e6ab43"/><Beam a={elbow} b={bucket} r={.10} c="#cf942f"/>
  <Beam a={[x+.20,.93,z-.23]} b={[boom[0]-.28,boom[1]-.28,boom[2]]} r={.044} c="#bcc2bd" metal={.4}/>
  <Ball p={boom} r={.15} c="#606660"/><Ball p={elbow} r={.13} c="#626964"/>
  <group position={bucket} rotation={[0,0,-.35+dig*.55]}><Box p={[.10,-.09,0]} s={[.48,.28,.55]} c="#5b615b" shadow={false}/>{[-.19,0,.19].map(k=><Box key={k} p={[.35,-.20,k]} s={[.22,.095,.095]} c="#777c70" shadow={false}/>)}</group>
  {frac>.14&&frac<.84&&Array.from({length:8},(_,i)=>{const f=clamp((frac-.14)/.7),q=(i+1)/9;return <Ball key={i} p={[bucket[0]-.25*q,bucket[1]+.12+q*.34,bucket[2]+Math.sin(u*30+i)*.14]} r={.035+.05*(1-f)} c="#a38664"/>;})}
 </group>;
};
const Garden:React.FC<{cut:boolean;final:number}>=({cut,final})=>{
 const soilMap=useMemo(()=>paintTexture("soil"),[]),paving=useMemo(()=>paintTexture("paving"),[]);
 const house=[{p:[-7.3,1.35,-6.4] as V,s:[3.4,2.7,4.8] as V,c:"#d8d5c9"},{p:[-7.3,2.76,-6.4] as V,s:[3.8,.24,5.1] as V,c:"#4c5557"},{p:[-5.56,1.34,-6.4] as V,s:[.055,1.9,3.0] as V,c:"#719aa4"}];
 const left=[{p:[-5.57,-.91,0] as V,s:[3.74,1.82,17.8] as V,c:soil},{p:[6.10,-.91,0] as V,s:[2.68,1.82,17.8] as V,c:soil},{p:[0,-.91,-7.22] as V,s:[7.4,1.82,3.36] as V,c:soil},{p:[0,-.91,7.22] as V,s:[7.4,1.82,3.36] as V,c:soil}];
 return <>
  <color attach="background" args={["#c3dce3"]}/><fog attach="fog" args={["#c3dce3",45,115]}/>
  <hemisphereLight args={["#f1f8ff","#96917f",1.65]}/><directionalLight position={[-15,25,18]} intensity={2.75} color="#fff1d8"/><directionalLight position={[18,13,-15]} intensity={1.15} color="#c9e7f7"/>
  <Box p={[0,-2.12,0]} s={[40,.55,40]} c="#9c9d85" shadow={false}/>
  <Box p={[0,-1.90,0]} s={[14.82,.20,17.8]} c="#9b8064" map={soilMap} shadow={false}/>
  {left.map((a,i)=><React.Fragment key={i}><Box {...a} map={soilMap} shadow={false}/><Box p={[a.p[0],.005,a.p[2]]} s={[a.s[0],.025,a.s[2]]} c={final>.85?"#769260":"#a89a79"} shadow={false}/></React.Fragment>)}
  {cut?<Box p={[4.23,-1.54,0]} s={[1.06,.55,11.22]} c="#a58c70" map={soilMap} shadow={false}/>:<Box p={[4.23,-.91,0]} s={[1.06,1.82,11.22]} c={soil} map={soilMap} shadow={false}/>}
  <Box p={[5.64,.06,1.03]} s={[1.4,.12,3.6]} c="#acb1ac" map={paving} shadow={false}/>
  <Batch items={house}/>
  {[-1,1].flatMap(s=>Array.from({length:6},(_,i)=><group key={s+"-"+i} position={[s*7.8,0,-8.1+i*3.2]}><Cy p={[0,.75,0]} r={.09} h={1.5} c="#876d52"/><mesh position={[0,1.66,0]}><icosahedronGeometry args={[.85,1]}/><meshStandardMaterial color={i%2?"#648c61":"#759866"} roughness={1}/></mesh></group>))}
  {[-1,1].map(s=><Box key={s} p={[0,.46,s*8.7]} s={[14.5,.92,.15]} c="#b9bcb2" shadow={false}/>)}
 </>;
};
const Earth:React.FC<{a:number;b:number}>=({a,b})=>{
 const map=useMemo(()=>paintTexture("soil"),[]);
 const items=Array.from({length:60},(_,i):B=>{const row=Math.floor(i/6),col=i%6,p=stagger(row<5?a:b,row<5?i:i-30,30),h=1.8*(1-p);return{p:[-3.7+(col+.5)*7.4/6,-1.8+h/2,5.6-(row+.5)*11.2/10],s:[7.4/6-.003,h,11.2/10-.003],c:soil};});
 return <Batch items={items} map={map}/>;
};
const Reinforcement:React.FC<{a:number;b:number}>=({a,b})=>{
 const all=useMemo(()=>[...floorBars.map((m,i)=>({...m,u:stagger(a,i,floorBars.length)})),...wallBars.map((m,i)=>({...m,u:stagger(b,i,wallBars.length)}))],[a,b]);
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const r=ref.current;if(!r)return;const o=new THREE.Object3D();all.forEach((m,i)=>{const A=new THREE.Vector3(...m.a),B=new THREE.Vector3(...vlerp(m.a,m.b,m.u)),d=B.clone().sub(A),len=Math.max(.0001,d.length());o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.lengthSq()>1e-10?d.normalize():new THREE.Vector3(0,1,0));o.scale.set(.032*Math.max(.0001,m.u),len,.032*Math.max(.0001,m.u));o.updateMatrix();r.setMatrixAt(i,o.matrix);});r.instanceMatrix.needsUpdate=true;},[all]);
 return <instancedMesh ref={ref} args={[undefined,undefined,all.length]} frustumCulled={false}><cylinderGeometry args={[1,1,1,8]}/><meshStandardMaterial color={steel} roughness={.56} metalness={.38}/></instancedMesh>;
};
const Shell:React.FC<{floor:number;walls:number;surface:number}>=({floor,walls,surface})=>{
 const parts:B[]=[];
 for(let i=0;i<10;i++){const u=stagger(floor,i,10),z=5.28-(i+.5)*10.56/10;parts.push({p:[0,-1.76+.14*u,z],s:[6.56,.28*u,10.56/10],c:concrete});}
 for(const s of [-1,1]){
  for(let i=0;i<10;i++){const u=stagger(walls,i,12),h=1.62*u;parts.push({p:[s*3.14,-1.48+h/2,5.28-(i+.5)*10.56/10],s:[.28,h,10.56/10],c:concrete});}
  for(let i=0;i<6;i++){const u=stagger(walls,6+i,12),h=1.62*u;parts.push({p:[-3+(i+.5)*6/6,-1.48+h/2,s*5.14],s:[6/6,h,.28],c:concrete});}
 }
 const lining:B[]=[];
 for(let i=0;i<10;i++){const u=stagger(surface,i,10);lining.push({p:[0,-1.478+.012*u,5-(i+.5)*10/10],s:[5.99,.024*u,10/10],c:finish});}
 for(const s of [-1,1]){
  for(let i=0;i<10;i++){const u=stagger(surface,i,10);lining.push({p:[s*(3-.012*u),-.72,5-(i+.5)],s:[.024*u,1.52,1],c:finish});}
  for(let i=0;i<6;i++){const u=stagger(surface,i,10);lining.push({p:[-3+(i+.5),-.72,s*(5-.012*u)],s:[1,1.52,.024*u],c:finish});}
 }
 return <><Batch items={parts}/>{surface>.0001&&<Batch items={lining}/>}</>;
};
const Finishing:React.FC<{p:number}>=({p})=>{
 const coping:B[]=[],tiles:B[]=[],deck:B[]=[];
 for(const s of [-1,1]){
  for(let i=0;i<20;i++){const z=5.32-(i+.5)*10.64/20,u=stagger(p,i,24);coping.push({p:[s*3.14,.19+.26*(1-u),z],s:[.48,.12,10.64/20-.018],c:"#e1dcd0"});for(let j=0;j<3;j++){tiles.push({p:[s*2.976,-.11-j*.095,z],s:[.022,.085,.505],c:(i+j)%4===0?"#6eb4bd":tile});}}
  for(let i=0;i<12;i++){const x=-3+(i+.5)*.5,u=stagger(p,12+i,24);coping.push({p:[x,.19+.26*(1-u),s*5.14],s:[.484,.12,.48],c:"#e1dcd0"});for(let j=0;j<3;j++)tiles.push({p:[x,-.11-j*.095,s*4.976],s:[.48,.085,.022],c:(i+j)%5===0?"#6eb4bd":tile});}
  for(let i=0;i<20;i++){const u=stagger(p,i,24);deck.push({p:[s*3.65,.07-.08*(1-u),5.43-(i+.5)*10.86/20],s:[.50,.12*u,10.86/20-.013],c:i%2?"#c2bcb0":"#cbc5b9"});}
  for(let i=0;i<14;i++){const u=stagger(p,i+10,24);deck.push({p:[-3.9+(i+.5)*7.8/14,.07-.08*(1-u),s*5.65],s:[7.8/14-.013,.12*u,.55],c:"#c8c1b5"});}
 }
 const cs=coping.map((b,i)=>({...b,s:[b.s[0],b.s[1]*stagger(p,i%24,24),b.s[2]] as V}));
 const ts=tiles.map((b,i)=>({...b,s:[b.s[0]*Math.max(.0001,stagger(p,i%24,24)),b.s[1],b.s[2]] as V}));
 return <><Batch items={cs}/><Batch items={ts}/><Batch items={deck}/></>;
};
const Equipment:React.FC<{u:number}>=({u})=>u<.001?null:<group scale={[1,Math.max(.001,u),1]}>
 <Box p={[5.55,.27,2.15]} s={[.58,.35,.75]} c="#404d55" shadow={false}/>
 <Cy p={[5.55,.53,2.15]} r={.30} h={.51} c="#44777f"/><Cy p={[5.55,.81,2.15]} r={.21} h={.075} c="#2f3e47"/>
 <Cy p={[5.55,.61,.05]} r={.48} h={1.02} c="#dddcd2"/><Ball p={[5.55,1.10,.05]} r={.32} c="#d5d8cf"/><Cy p={[5.55,1.34,.05]} r={.11} h={.12} c="#485a61"/>
 </group>;
const SurfaceWater:React.FC<{height:number;frame:number}>=({height,frame})=>{
 const mat=useMemo(()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},deep:{value:new THREE.Color("#188db2")},light:{value:new THREE.Color("#a3e0df")}},vertexShader:"varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",fragmentShader:"varying vec2 vUv; uniform float t; uniform vec3 deep; uniform vec3 light; void main(){vec2 p=vUv*vec2(15.,24.);float a=sin(p.x*1.8+sin(p.y*.92+t*.9)+t*.55);float b=sin(p.y*1.46+sin(p.x*1.12-t*.72));float c=pow(max(0.,(a+b)*.5),8.);float w=.22+.08*a+.07*b+.42*c;gl_FragColor=vec4(mix(deep,light,clamp(w,0.,1.)),.76+.08*c);}" }),[]);
 useLayoutEffect(()=>{mat.uniforms.t.value=frame/60;},[mat,frame]);
 if(height<=.0001)return null;
 return <mesh position={[0,-1.45+1.27*height,0]} rotation={[-Math.PI/2,0,0]} material={mat} renderOrder={5}><planeGeometry args={[5.94,9.94,1,1]}/></mesh>;
};
const Spray:React.FC<{scene:number;part:number;progress:number;frame:number}>=({scene,part,progress,frame})=>{
 if(scene!==3||progress<=.015||progress>=.985)return null;
 const z=5.0-10*progress,head:V=[part===0?-3.6:3.6,.62,z],target:V=part===0?[-.5,-1.4,z]:[3.0,-.64,z];
 return <group><Beam a={[head[0]+(part===0?-.85:.85),.06,z+.2]} b={head} r={.055} c="#454b4d"/><Beam a={head} b={vlerp(head,target,.17)} r={.09} c="#777d7b"/>{Array.from({length:18},(_,i)=>{const u=((frame*.043+i/18)%1),p=vlerp(head,target,u);return <Ball key={i} p={[p[0],p[1]+Math.sin(i*2.3)*.11*u,p[2]+Math.cos(i*1.7)*.20*u]} r={.033+.02*u} c="#babcb4"/>;})}</group>;
};
export const PoolStage:React.FC<{frame:number;props:PoolProps}>=({frame,props})=>{
 const s=state(frame,props),p=s.progress,cut=s.scene===1||(props.variant==="D"&&s.scene===5&&s.part===1),ex=(p(0,0)+p(0,1))/2,fill=p(5,0),flow=s.scene===5&&s.part===1;
 return <>
  <Camera frame={frame} props={props}/><Garden cut={cut} final={p(4,1)}/>
  <Earth a={p(0,0)} b={p(0,1)}/>
  {s.scene===0&&<Excavator u={ex}/>}
  {(s.scene>=1)&&<>
   <Pipe path={suction} progress={p(1,0)} c="#e6e8e3"/>
   <Equipment u={p(1,1)}/>
   <Pipe path={pumpToFilter} progress={p(1,1)} c="#e1e5df"/>
   <Pipe path={returns} progress={p(1,1)} c="#82b5bd"/>
  </>}
  {s.scene>=2&&s.scene<=3&&<Reinforcement a={p(2,0)} b={p(2,1)}/>}
  {s.scene>=3&&<Shell floor={p(3,0)} walls={p(3,1)} surface={p(4,0)}/>}
  {s.scene>=3&&<Spray scene={s.scene} part={s.part} progress={s.motion} frame={frame}/>}
  {s.scene>=4&&p(4,1)>.001&&<Finishing p={p(4,1)}/>}
  {s.scene>=4&&p(4,0)>.999&&<>
   {[0,1,2].map(i=><Box key={i} p={[-2.15,-1.36+i*.31,4.27+i*.26]} s={[1.33,.24,.43]} c={finish} shadow={false}/>)}
   <Box p={[2.985,-.18,3]} s={[.026,.22,.42]} c="#57696d" shadow={false}/>
   <Cy p={[2.978,-.49,-2.6]} r={.11} h={.025} rotation={[0,0,Math.PI/2]} c="#e7e9e2"/>
  </>}
  {s.scene===5&&<SurfaceWater height={fill} frame={frame}/>}
  {flow&&props.variant==="D"&&[suction,pumpToFilter,returns].flatMap((path,j)=>Array.from({length:7},(_,i)=><Ball key={j+"-"+i} p={pipeSample(path,(frame/180+i/7)%1)} r={.093} c={j===0?"#f6c875":"#8ef2e4"}/>))}
  {flow&&props.variant==="C"&&<mesh position={[2.97,-.48,-2.6]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[.12+.07*Math.sin(frame*.045)**2,.017,8,24]}/><meshBasicMaterial color={water}/></mesh>}
 </>;
};
