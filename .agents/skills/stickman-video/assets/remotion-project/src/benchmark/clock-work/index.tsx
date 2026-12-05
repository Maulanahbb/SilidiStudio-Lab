import React,{useMemo,useLayoutEffect} from "react";
import {useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig} from "remotion";
import * as THREE from "three";
import {Character25D} from "../../components/three/Character25D";
import {EiffelDetailWorld} from "../../episodes/EiffelDetailWorld";
import {Box,Beam,paintTexture} from "../../episodes/MonasWorld";

type V=[number,number,number];
const FPS=30, TOTAL=300;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*t*(10+t*(-15+6*t));};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const seed=(n:number)=>{const x=Math.sin(n*127.1+19.73)*43758.5453;return x-Math.floor(x);};
const clock:V=[-.65,1.51,.51];
const ink="#39342f";
type Shot={id:string;pos:V[];target:V[];fov:[number,number]};
const shots:Shot[]=[
 {id:"street-establish",pos:[[-2.2,2.55,8.2],[-1.3,2.28,7.5],[-.7,2.02,6.8]],target:[[-.1,1.36,.6],[-.2,1.45,.6],[-.35,1.48,.6]],fov:[49,46]},
 {id:"worker-clock",pos:[[.18,1.68,3.95],[.03,1.61,3.58],[-.25,1.58,3.38]],target:[[-.89,1.22,.59],[-.89,1.25,.59],[-.87,1.30,.59]],fov:[48,45]},
 {id:"clock-evidence",pos:[[-.43,1.71,2.37],[-.61,1.61,2.12],[-.75,1.57,2.02]],target:[[...clock],[...clock],[...clock]],fov:[37,35]},
 {id:"supervisor-observes",pos:[[2.85,1.81,4.1],[2.48,1.73,3.77],[2.20,1.66,3.61]],target:[[1.83,1.20,.78],[1.80,1.27,.78],[1.76,1.31,.78]],fov:[46,43]},
 {id:"reaction-payoff",pos:[[-2.23,1.68,3.95],[-1.85,1.59,3.55],[-1.42,1.57,3.35]],target:[[-1.21,1.29,.72],[-1.21,1.38,.72],[-1.21,1.44,.72]],fov:[45,40]}
];
const asVec=(v:THREE.Vector3):V=>[v.x,v.y,v.z];
const curve=(v:V[])=>new THREE.CatmullRomCurve3(v.map(p=>new THREE.Vector3(...p)),false,"centripetal");
function brickTexture(){
 const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d")!;
 g.fillStyle="#b3a18d";g.fillRect(0,0,1024,1024);
 for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
  const n=y*19+x+10,bx=x*128+(y%2)*64,by=y*64,v=seed(n);
  g.fillStyle="rgb("+Math.round(141+v*37)+","+Math.round(79+v*26)+","+Math.round(55+v*23)+")";g.fillRect(bx+2,by+2,124,60);
  g.fillStyle="rgba(255,225,179,.13)";g.fillRect(bx+2,by+2,124,2);
  g.fillStyle="rgba(54,28,18,.16)";g.fillRect(bx+2,by+59,124,3);
 }
 for(let i=0;i<18000;i++){g.fillStyle=i%2?"rgba(52,27,15,.10)":"rgba(255,214,165,.12)";g.fillRect(seed(i*3+1)*1024,seed(i*3+2)*1024,1+seed(i*3+3)*3,1);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);t.anisotropy=8;return t;
}
function labelTexture(text:string,bg:string,fg:string){
 const c=document.createElement("canvas");c.width=1024;c.height=256;const g=c.getContext("2d")!;
 g.fillStyle=bg;g.fillRect(0,0,1024,256);g.strokeStyle="#d8c9a9";g.lineWidth=7;g.strokeRect(10,10,1004,236);g.fillStyle=fg;g.font="bold 106px Georgia, serif";g.textAlign="center";g.textBaseline="middle";g.fillText(text,512,128,960);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const Sign:React.FC<{p:V;w:number;h:number;text:string;bg?:string;fg?:string}>=({p,w,h,text,bg="#36494d",fg="#f2e4c7"})=>{
 const map=useMemo(()=>labelTexture(text,bg,fg),[text,bg,fg]);
 return <mesh position={p}><planeGeometry args={[w,h]}/><meshBasicMaterial map={map}/></mesh>;
};
const Window:React.FC<{x:number;y:number;z:number;w?:number;h?:number}>=({x,y,z,w=.95,h=1.1})=><group position={[x,y,z]}>
 <Box p={[0,0,-.012]} s={[w+.14,h+.14,.08]} c="#cdb99c"/>
 <Box p={[0,0,.033]} s={[w,h,.04]} c="#52656a" metal={.17} rough={.28}/>
 <Box p={[-w*.29,.12,.057]} s={[w*.25,h*.77,.008]} c="#9aacae" rough={.38}/>
 {[-1,1].map(s=><Box key={s} p={[s*w*.48,0,.075]} s={[.048,h,.045]} c="#63584d"/>)}
 <Box p={[0,0,.075]} s={[.038,h,.045]} c="#d0c4a8"/>
 <Box p={[0,0,.076]} s={[w,.038,.045]} c="#d0c4a8"/>
 <Box p={[0,-h*.55,.1]} s={[w+.20,.10,.18]} c="#c4b29a"/>
</group>;
const Tree:React.FC<{p:V;k:number}>=({p,k})=><group position={p}>
 <mesh position={[0,1.07,0]} castShadow><cylinderGeometry args={[.074,.12,2.14,12]}/><meshStandardMaterial color="#806048" roughness={.96}/></mesh>
 {Array.from({length:9},(_,i)=><mesh key={i} position={[(seed(i+k)-.5)*1.18,1.93+seed(i*13+k)*.86,(seed(i*7+k)-.5)*1.0]} scale={[.69,.78,.64]} castShadow><icosahedronGeometry args={[1,2]}/><meshStandardMaterial color={["#68884b","#758e51","#5c7946"][i%3]} roughness={.96}/></mesh>)}
</group>;
const Crate:React.FC<{p:V;s:number}>=({p,s})=><group position={p} scale={s}>
 <Box p={[0,.30,0]} s={[.65,.60,.58]} c="#b68c5c"/>
 {[-.25,0,.25].map(x=><Box key={x} p={[x,.3,.30]} s={[.025,.57,.025]} c="#86613d"/>)}
 <Box p={[0,.53,.317]} s={[.63,.075,.04]} c="#c8a575"/>
 <Box p={[0,.08,.317]} s={[.63,.075,.04]} c="#c8a575"/>
</group>;
const Van:React.FC=()=> <group position={[5.1,.02,4.95]} rotation={[0,-.18,0]}>
 <Box p={[0,.62,0]} s={[2.72,.67,1.13]} c="#53716b" metal={.17}/>
 <Box p={[.47,1.20,0]} s={[1.76,.89,1.15]} c="#b9ad88" rough={.75}/>
 <Box p={[-.77,1.10,0]} s={[.72,.63,1.09]} c="#688d8a"/>
 <Box p={[-.77,1.30,.559]} s={[.50,.37,.035]} c="#87a4ad" metal={.16} rough={.25}/>
 <Box p={[-1.43,.54,0]} s={[.13,.14,1.18]} c="#aaa9a1" metal={.35}/>
 {[-.91,.91].flatMap(x=>[-.59,.59].map(z=><group key={x+"-"+z} position={[x,.37,z]}><mesh rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.35,.35,.17,28]}/><meshStandardMaterial color="#343334" roughness={.96}/></mesh><mesh position={[0,0,Math.sign(z)*.095]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.16,.16,.04,24]}/><meshStandardMaterial color="#a7a7a1" metalness={.45}/></mesh></group>))}
 <Sign p={[.46,1.21,.584]} w={1.36} h={.38} text="PARCELS" bg="#b9ad88" fg="#334b48"/>
 </group>;
const World:React.FC=()=>{
 const brick=useMemo(brickTexture,[]),paving=useMemo(()=>paintTexture("paving"),[]);
 return <>
  <EiffelDetailWorld/>
  <directionalLight position={[-4,8,5]} color="#fff1d7" intensity={.60} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={.1} shadow-camera-far={30} shadow-bias={-.00015} shadow-normalBias={.015}/>
  <Box p={[0,.055,7.0]} s={[29,.11,20]} c="#66696a" shadow={false}/>
  <Box p={[0,.13,1.09]} s={[24,.12,3.35]} c="#beb8a7" map={paving}/>
  <Box p={[0,.14,2.78]} s={[24,.19,.14]} c="#dbccb4"/>
  <Box p={[0,.113,9.8]} s={[27,.013,.13]} c="#d8cd9b"/>
  {Array.from({length:9},(_,i)=><Box key={i} p={[-11+i*2.8,.114,5.6]} s={[1.2,.013,.075]} c="#ddd1af" shadow={false}/>)}
  <Box p={[-.15,2.53,-1.25]} s={[9.9,5.04,2.50]} c="#fff7eb" map={brick}/>
  <Box p={[-.15,4.97,-1.25]} s={[10.14,.18,2.78]} c="#d2bda1"/>
  <Box p={[-.15,3.53,.09]} s={[10,.17,.19]} c="#c8b39a"/>
  <Box p={[-.15,.30,.10]} s={[10,.35,.20]} c="#a0927d"/>
  {[-4.7,-.65,2.9,4.55].map(x=><Box key={x} p={[x,2.53,.18]} s={[.23,4.9,.36]} c="#c1a98e"/>)}
  {[-3.7,-2.3,-.85,.65,2.15,3.65].map(x=><Window key={x} x={x} y={4.15} z={.045} w={.85} h={1.04}/>)}
  <Box p={[-3.25,1.46,.04]} s={[2.15,2.67,.09]} c="#473e34"/>
  <Box p={[-3.25,1.48,.11]} s={[1.95,2.45,.065]} c="#6c7775"/>
  {Array.from({length:13},(_,i)=><Box key={i} p={[-3.25,.35+i*.182,.155]} s={[1.95,.022,.035]} c="#4e5d5d"/>)}
  <Box p={[-3.25,2.78,.17]} s={[2.28,.20,.25]} c="#d0b89c"/>
  <Window x={.62} y={1.90} z={.065} w={1.42} h={1.10}/>
  <Box p={[2.15,1.40,.06]} s={[1.18,2.38,.10]} c="#443c36"/>
  <Box p={[2.15,1.39,.13]} s={[1.02,2.25,.07]} c="#506f70"/>
  <Box p={[2.15,1.81,.178]} s={[.73,.76,.022]} c="#93abae" metal={.12} rough={.32}/>
  <Box p={[2.50,1.14,.20]} s={[.05,.13,.07]} c="#d7b77b" metal={.45}/>
  <Box p={[1.1,2.95,.15]} s={[3.6,.55,.18]} c="#524d3d"/>
  <Sign p={[1.1,2.95,.246]} w={3.49} h={.48} text="WEST END DISPATCH"/>
  <Box p={[-.65,.96,.26]} s={[.46,1.69,.38]} c="#8f887a"/>
  <Box p={[-.65,1.73,.27]} s={[.53,.12,.39]} c="#b3a48c"/>
  <Box p={[-.65,.24,.27]} s={[.58,.18,.40]} c="#b3a48c"/>
  {[-7.4,7.4].map((x,i)=><group key={x}><Box p={[x,2.9,-1.42]} s={[4.55,5.78,2.70]} c={i?"#d7c7ae":"#bda992"}/><Box p={[x,5.80,-1.42]} s={[4.70,.18,2.89]} c="#8c8175"/>{[1.4,3.25,4.8].flatMap(y=>[-1.2,0,1.2].map(dx=><Window key={y+"-"+dx} x={x+dx} y={y} z={-.015} w={.74} h={1.04}/>))}</group>)}
  <Tree p={[-6.0,.20,1.92]} k={86}/><Tree p={[6.25,.20,1.92]} k={128}/>
  {[-4.55,4.65].map(x=><group key={x} position={[x,.20,2.0]}><Beam a={[0,0,0]} b={[0,3.2,0]} r={.041} c="#4f5654"/><Box p={[0,.12,0]} s={[.19,.24,.19]} c="#4f5654"/><Box p={[0,3.18,0]} s={[.22,.35,.22]} c="#e6d8a2"/><Box p={[0,3.39,0]} s={[.30,.07,.30]} c="#535957"/></group>)}
  <Crate p={[-4.28,.20,.67]} s={.83}/><Crate p={[-4.27,.70,.67]} s={.75}/><Crate p={[3.58,.20,.59]} s={.95}/><Crate p={[4.16,.20,.55]} s={.76}/>
  <Van/>
 </>;
};
const ClockFace:React.FC<{angle:number}>=({angle})=><group position={clock}>
 <mesh rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.295,.295,.10,64]}/><meshStandardMaterial color="#4e514d" metalness={.3} roughness={.55}/></mesh>
 <mesh position={[0,0,.055]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.268,.268,.024,64]}/><meshStandardMaterial color="#f4eedb" roughness={.77}/></mesh>
 {Array.from({length:12},(_,i)=><group key={i} rotation={[0,0,-i*Math.PI/6]}><Box p={[0,.228,.073]} s={[i%3===0?.017:.009,i%3===0?.042:.024,.009]} c={ink} shadow={false}/></group>)}
 <group rotation={[0,0,-mix(4.75,5,angle)*Math.PI/6]}><Box p={[0,.070,.085]} s={[.025,.155,.015]} c="#373836" shadow={false}/></group>
 <group rotation={[0,0,-mix(1.5*Math.PI,2*Math.PI,angle)]}><Box p={[0,.102,.095]} s={[.016,.214,.014]} c="#a44b3b" shadow={false}/></group>
 <mesh position={[0,0,.110]}><sphereGeometry args={[.022,16,12]}/><meshStandardMaterial color="#454542"/></mesh>
 </group>;
const Camera:React.FC<{p:V;q:V;fov:number}>=({p,q,fov})=>{
 const {camera}=useThree();useLayoutEffect(()=>{camera.position.set(...p);camera.lookAt(...q);if(camera instanceof THREE.PerspectiveCamera){camera.fov=fov;camera.near=.05;camera.far=260;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);},[camera,p,q,fov]);return null;
};
const Scene:React.FC<{frame:number}>=({frame})=>{
 const i=Math.min(4,Math.floor(frame/60)),u=ease((frame%60)/59);
 const paths=useMemo(()=>shots.map(s=>({p:curve(s.pos),q:curve(s.target)})),[]);
 const p=asVec(paths[i].p.getPoint(u)),q=asVec(paths[i].q.getPoint(u)),t=frame/FPS;
 const reach= i===1?ease((u-.04)/.40)*(1-ease((u-.76)/.24)):0;
 const turn= i<1?0:i===1?ease((u-.38)/.60):1;
 const alarm=i===4?ease(u/.33):0;
 return <>
  <Camera p={p} q={q} fov={mix(shots[i].fov[0],shots[i].fov[1],u)}/>
  <World/><ClockFace angle={turn}/>
  <Character25D preset="engineer" outfitColor="#b9824b" hatColor="#567b8c" position={[-1.21,.20,.74]} scale={1.15} billboard={false} yaw={.13+.13*reach-.10*alarm} eyeLook={i<3?[.62,-.06]:[.12,.03]} acting={{lean:.18*reach,reach:reach,open:.78*alarm,headLift:.30*alarm}} eyeStyle={i===4&&alarm>.2?"wide_shock":i===0?"calm_half":"open_dots"} mouthStyle={i===4&&alarm>.2?"shocked":i<3?"smug":"auto"} sweatDrop={i===4&&alarm>.4} frame={frame} fps={FPS}/>
  <Character25D preset="citizen" outfitColor="#486c66" hatColor="#685b48" position={[1.83,.20,.82]} scale={1.12} billboard={false} yaw={-.23-.12*ease(i===3?u:0)} flipX={true} acting={{lean:.12*Math.sin(t*1.5),reach:i===3?.55*ease(u):0,open:i===3?.22*ease(u):0}} eyeLook={[-.62,-.08]} eyeStyle={i===3?"angry":"calm_half"} mouthStyle={i===3?"frown":"auto"} frame={frame} fps={FPS}/>
 </>;
};
const VisualGate:React.FC=()=>{const frame=useCurrentFrame(),{width,height}=useVideoConfig();return <AbsoluteFill style={{backgroundColor:"#b6d0df"}}><ThreeCanvas width={width} height={height} shadows dpr={1} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:.93}}><Scene frame={frame}/></ThreeCanvas></AbsoluteFill>};
const Root:React.FC=()=> <Composition id="ClockWorkVisualGate" component={VisualGate} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL}/>;
registerRoot(Root);
