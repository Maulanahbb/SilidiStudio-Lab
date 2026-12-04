import React,{useLayoutEffect,useMemo} from "react";
import {useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {Audio} from "@remotion/media";
import {AbsoluteFill,staticFile,useCurrentFrame,useVideoConfig} from "remotion";
import * as THREE from "three";
import {ClockActor} from "./ClockActor";
import {PostEffects3D} from "../../components/three/PostEffects3D";
import {ease,frameState,lerp,poseAt,validateTimeline,worldTour,type CameraPose,type PilotProps,type Vec} from "./director";

const Ink="#292628";
const Box:React.FC<{p:Vec;s:Vec;c:string;metal?:number;rotation?:Vec;map?:THREE.Texture}>=({p,s,c,metal=0,rotation=[0,0,0],map})=>
 <mesh position={p} rotation={rotation} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.78-metal*.4} metalness={metal} map={map}/></mesh>;
const Disc:React.FC<{p:Vec;r:number;depth:number;c:string}>=({p,r,depth,c})=>
 <mesh position={p} rotation={[Math.PI/2,0,0]} castShadow receiveShadow><cylinderGeometry args={[r,r,depth,64]}/><meshStandardMaterial color={c} roughness={.55}/></mesh>;
function usePaint(kind:"brick"|"floor"){
 return useMemo(()=>{
  const c=document.createElement("canvas");c.width=c.height=512;const ctx=c.getContext("2d")!;
  ctx.fillStyle=kind==="brick"?"#d9c5b1":"#9c9d91";ctx.fillRect(0,0,512,512);
  let seed=719;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const h=kind==="brick"?32:64,w=kind==="brick"?96:64;
  for(let y=0;y<512;y+=h)for(let x=-w;x<512;x+=w){
   const xx=x+(kind==="brick"&&Math.round(y/h)%2?w/2:0),v=Math.floor(rand()*29);
   ctx.fillStyle=kind==="brick"? "rgb("+(132+v)+","+(68+v)+","+(48+v)+")":"rgb("+(146+v)+","+(148+v)+","+(140+v)+")";
   ctx.fillRect(xx+2,y+2,w-4,h-4);ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(xx+2,y+h-6,w-4,3);
  }
  for(let i=0;i<5500;i++){ctx.fillStyle=rand()>.5?"rgba(255,255,255,.06)":"rgba(0,0,0,.07)";ctx.fillRect(rand()*512,rand()*512,1+rand()*3,1);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==="brick"?3:5,kind==="brick"?2:5);t.anisotropy=4;return t;
 },[kind]);
}
const Sign:React.FC<{p:Vec;size:[number,number];text:string;bg?:string;fg?:string;rotation?:Vec}>=({p,size,text,bg="#ece9dc",fg="#1c252c",rotation=[0,0,0]})=>{
 const tex=useMemo(()=>{const c=document.createElement("canvas");c.width=768;c.height=256;const g=c.getContext("2d")!;g.fillStyle=bg;g.fillRect(0,0,768,256);g.strokeStyle=fg;g.lineWidth=12;g.strokeRect(9,9,750,238);g.fillStyle=fg;g.font="bold 88px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(text,384,128,690);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;},[text,bg,fg]);
 return <mesh position={p} rotation={rotation}><planeGeometry args={size}/><meshBasicMaterial map={tex} side={THREE.DoubleSide}/></mesh>;
};
const Warehouse:React.FC=()=>{
 const brick=usePaint("brick"),floor=usePaint("floor");
 return <group>
  <Box p={[0,-.10,0]} s={[14,.2,14]} c="#ffffff" map={floor}/>
  <Box p={[0,2.5,-7]} s={[14,5,.22]} c="#ffffff" map={brick}/>
  <Box p={[-7,2.5,0]} s={[.22,5,14]} c="#ffffff" map={brick}/>
  <Box p={[7,2.5,0]} s={[.22,5,14]} c="#ffffff" map={brick}/>
  <Box p={[0,2.5,7]} s={[14,5,.22]} c="#ffffff" map={brick}/>
  {[-5,-2.5,0,2.5,5].map(x=><group key={x}>
   <Box p={[x,2.5,-6.85]} s={[.17,5,.25]} c="#536267" metal={.25}/>
   <Box p={[x+.8,3.15,-6.84]} s={[1.2,1.7,.15]} c="#1f3745"/>
   <Box p={[x+.8,3.15,-6.74]} s={[1.09,1.56,.03]} c="#9bc6db" metal={.16}/>
   <Box p={[x+.8,3.15,-6.71]} s={[.045,1.56,.035]} c="#455258"/>
   <Box p={[x+.8,3.15,-6.71]} s={[1.09,.045,.035]} c="#455258"/>
   <Box p={[x+.8,2.31,-6.7]} s={[1.35,.12,.28]} c="#d9d2bc"/>
  </group>)}
  {[-5.3,5.3].map(x=><group key={x}>
   <Box p={[x,1.25,-3.5]} s={[1.05,.10,3.5]} c="#52616a" metal={.2}/>
   <Box p={[x,2.7,-3.5]} s={[1.05,.10,3.5]} c="#52616a" metal={.2}/>
   {[0,1,2].map(i=><group key={i}><Box p={[x,.58,-4.65+i*1.1]} s={[.84,1.1,.91]} c={["#c39a60","#b78b54","#d2aa72"][i]}/><Box p={[x,1.68,-4.65+i*1.1]} s={[.83,.76,.91]} c="#b78a51"/><Box p={[x,1.68,-4.18+i*1.1]} s={[.19,.75,.018]} c="#e7c08d"/></group>)}
   {[-5.2,-1.8].map(z=><Box key={z} p={[x,1.6,z]} s={[.12,3.2,.12]} c="#40515b" metal={.3}/>)}
  </group>)}
  {[-5,5].map(x=><Box key={x} p={[x,.012,0]} s={[.10,.014,13]} c="#e8c34a"/>)}
  <Box p={[0,2.45,-5.9]} s={[3.1,1.15,.1]} c="#294a58"/><Sign p={[0,2.45,-5.82]} size={[2.8,.85]} text="DISPATCH" bg="#294a58" fg="#f5e9c9"/>
  <Box p={[0,1.78,-.12]} s={[.75,.62,.12]} c="#455963"/><Box p={[0,.75,-.12]} s={[.15,1.5,.17]} c="#455963" metal={.3}/>
  <Box p={[2.55,.97,0]} s={[1.5,.11,1.12]} c="#b49a72"/>
  {[1.92,3.18].map(x=>[-.43,.43].map(z=><Box key={x+":"+z} p={[x,.45,z]} s={[.085,.90,.085]} c="#404d56" metal={.25}/>))}
  <Box p={[2.55,.18,0]} s={[1.3,.08,.9]} c="#60717b"/>
  <Box p={[2.55,1.105,.10]} s={[.39,.15,.33]} c="#313c47"/><Box p={[2.55,1.18,.26]} s={[.32,.10,.04]} c="#18272e"/>
  <Sign p={[2.55,1.18,.285]} size={[.30,.088]} text="4:45 PM" bg="#18272e" fg="#a4f9ba"/>
  <Box p={[2.97,1.12,-.16]} s={[.40,.19,.48]} c="#c99e65"/><Box p={[2.97,1.22,-.16]} s={[.12,.015,.48]} c="#f0d2a3"/>
  {[-1,1].map(i=><Box key={i} p={[i*2.8,4.65,-2.4]} s={[.12,.23,8.4]} c="#4a5b63" metal={.2}/>)}
  {[-4,-1,2,5].map(z=><group key={z}><Box p={[0,4.75,z]} s={[13.7,.14,.18]} c="#4a5962" metal={.2}/><Box p={[0,4.6,z]} s={[2.6,.045,.34]} c="#f4ebc7"/></group>)}
  <Box p={[-4,1.55,-6.55]} s={[2.8,3.0,.16]} c="#9babb0"/>{Array.from({length:12},(_,i)=><Box key={i} p={[-4,.19+i*.235,-6.45]} s={[2.7,.035,.035]} c="#586970"/>)}
  <Sign p={[-4,3.35,-6.43]} size={[1.5,.35]} text="LOADING 02" bg="#e4d9c1"/>
  {[-3.6,-2.6,3.7,4.7].map((x,i)=><group key={x}><Box p={[x,.085,-4.2]} s={[.84,.16,.9]} c="#745132"/><Box p={[x,.45,-4.2]} s={[.78,.57,.72]} c={i%2?"#ad8555":"#c4a06c"}/><Box p={[x,.745,-4.2]} s={[.14,.012,.72]} c="#e9c694"/><Sign p={[x,.45,-3.835]} size={[.24,.115]} text={"LOT "+(31+i)}/></group>)}
  <Box p={[4.6,1.1,-6.48]} s={[1.2,2.2,.12]} c="#425866"/><Box p={[4.6,1.48,-6.40]} s={[.83,.76,.026]} c="#a7c4d4"/><Sign p={[4.6,2.42,-6.39]} size={[1.2,.3]} text="OFFICE"/>
  <Box p={[0,4.94,-4.2]} s={[13.9,.10,5.5]} c="#c9d1d0"/><Box p={[0,4.94,4.2]} s={[13.9,.10,5.5]} c="#c9d1d0"/>
 </group>;
};
const Clock:React.FC<{angle:number}>=({angle})=><group position={[0,1.78,.14]}>
 <Disc p={[0,0,0]} r={.245} depth={.065} c="#252d34"/>
 <Disc p={[0,0,.04]} r={.218} depth={.022} c="#faf6e9"/>
 {Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return <Box key={i} p={[.187*Math.sin(a),.187*Math.cos(a),.059]} s={[i%3===0?.015:.008,i%3===0?.034:.019,.007]} c={Ink} rotation={[0,0,-a]}/>;})}
 <Box p={[.15*Math.sin(angle)/2,.15*Math.cos(angle)/2,.071]} s={[.012,.15,.012]} c="#b33730" rotation={[0,0,-angle]}/>
 <Box p={[.056*Math.sin(lerp(4.75,5,(angle-1.5*Math.PI)/(.5*Math.PI))*Math.PI/6),.056*Math.cos(lerp(4.75,5,(angle-1.5*Math.PI)/(.5*Math.PI))*Math.PI/6),.075]} s={[.02,.112,.014]} c={Ink} rotation={[0,0,-lerp(4.75,5,(angle-1.5*Math.PI)/(.5*Math.PI))*Math.PI/6]}/>
 <Disc p={[0,0,.084]} r={.020} depth={.012} c="#b33730"/>
</group>;
const Camera:React.FC<{pose:CameraPose}>=({pose})=>{
 const {camera}=useThree();
 useLayoutEffect(()=>{camera.position.set(...pose.position);camera.up.set(0,1,0);camera.lookAt(...pose.target);camera.rotateZ(pose.roll);
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=pose.fov;camera.near=.05;camera.far=70;camera.focus=pose.focus;camera.updateProjectionMatrix();}},[camera,pose]);
 return null;
};
const Scene:React.FC<{frame:number;total:number;index:number;progress:number;tour:boolean}>=({frame,total,index,progress,tour})=>{
 const p=tour?worldTour(frame/Math.max(1,total-1)):poseAt(index,progress);
 const adjust=index===0?ease((progress-.24)/.58):1;
 const angle=(1.5+.5*adjust)*Math.PI;
 const reachWeight=index===0?ease(progress/.24)*(1-ease((progress-.84)/.16)):0;
 const tip:Vec=[.15*Math.sin(angle),1.78+.15*Math.cos(angle),.233];
 const workerGaze:Vec=index===0?[lerp(-.3,.02,reachWeight),1.78,.65]:index===4?[1.35,1.52,1.10]:[-.32,1.53,1.2];
 const warm=index===4?ease(progress):0;
 return <>
  <Camera pose={p}/><color attach="background" args={["#9fc3d5"]}/><fog attach="fog" args={["#bdccd0",18,42]}/>
  <hemisphereLight intensity={1.6} color="#e3efff" groundColor="#a28c68"/>
  <ambientLight intensity={.18}/>
  <directionalLight position={[-3.5,7,5.4]} intensity={2.85} color={warm>.5?"#ffe0ae":"#fff5df"} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-near={.3} shadow-camera-far={25} shadow-bias={-.0003} shadow-normalBias={.018}/>
  <Warehouse/><Clock angle={angle}/>
  <ClockActor role="worker" position={[-.54,0,.12]} frame={frame} gaze={workerGaze} mood={index===4?"surprise":index===0?"sly":"calm"} reach={tip} reachWeight={reachWeight} reaction={index===4?ease(progress):0}/>
  <ClockActor role="foreman" position={[1.45,0,.60]} frame={frame} gaze={[-.35,1.45,1.55]} mood={index>=2?"stern":"calm"} reach={[2.25,1.13,.35]} reachWeight={index===2?Math.sin(Math.PI*progress)*.85:0}/>
  {index>=3&&[0,1,2].map(i=><group key={i} position={[2.47+i*.038,1.038+i*.004,.29-i*.06]} rotation={[-Math.PI/2,0,i*.13]}><Sign p={[0,0,0]} size={[.21,.13]} text="4:45" bg="#fff6df" fg="#2d3438"/></group>)}
  <PostEffects3D config={{bloom:true,bloomIntensity:.12,bloomThreshold:1.2,vignette:false,motionBlur:false}} radialBlurStrength={0}/>
 </>;
};
export const ClockPilot:React.FC<PilotProps>=(props)=>{
 const frame=useCurrentFrame(),{width,height}=useVideoConfig(),total=props.mode==="tour"?300:validateTimeline(props.cues);
 const s=frameState(Math.min(frame,total-1),props.cues),cue=props.cues[s.index];
 const words=cue.text.split(" "),k=Math.min(words.length-1,Math.floor(s.progress*words.length/2)*2);
 const measured=cue.captions?.find(c=>s.local>=c.from&&s.local<c.to);
 return <AbsoluteFill style={{backgroundColor:"#29353c"}}>
  <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.2}}>
   <Scene frame={frame} total={total} index={s.index} progress={s.progress} tour={props.mode==="tour"}/>
  </ThreeCanvas>
  {props.mode==="story"&&<AbsoluteFill style={{pointerEvents:"none",justifyContent:"flex-end",alignItems:"center",paddingBottom:height*.19}}>
   <div style={{fontFamily:"Arial, sans-serif",fontSize:77,fontWeight:900,color:"#fff",WebkitTextStroke:"8px #161719",paintOrder:"stroke fill",textAlign:"center",maxWidth:width*.84}}>{cue.captions?(measured?.text??""):words.slice(k,k+2).join(" ")}</div>
  </AbsoluteFill>}
  {props.mode==="story"&&props.audioPath&&<Audio src={staticFile(props.audioPath)} volume={1}/>}
 </AbsoluteFill>;
};
