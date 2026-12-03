import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character25D } from "../components/three/Character25D";
import { PostEffects3D } from "../components/three/PostEffects3D";
import { SkyDome360 } from "../components/three/world360/World360Kit";
import { Atmosphere360Extras, CanyonRiverWater3D, TerrainHeightfield360, FieldWorkstationDetailed3D, sampleTerrainHeight } from "../components/three/world360/World360FullComponents";
import { getWoodSleeperTexture, getCanyonStrataTextures } from "../components/three/world360/ProceduralWorldTextures";
import { GlbAssetLoader } from "../components/three/DioramaProps3D";
import { Particles3D } from "../components/three/Particles3D";
import { Stickman3D } from "../components/three/Stickman3D";
import { POSES, interpolatePose } from "../lib/poses";
import type { Particle3DEmitter } from "../types/scene";
import type { EpisodeStageProps } from "./types";

// Original, stylized educational demonstration. Dimensions are fictional.
type V = [number, number, number];
const R = 3.0, OUT = 3.62, BASE = 0.85, DEPTH = 2.65, N = 13;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => { const t = clamp(n); return t*t*(3-2*t); };
const colors = ["#bba38e","#ccb69d","#ddc4a5","#a99682","#d5bca2"];
const polar = (r: number,a: number): V => [r*Math.cos(a), BASE+r*Math.sin(a), 0];

const Block: React.FC<{p: V; s: V; color: string; rot?: V; roughness?: number}> = ({p,s,color,rot=[0,0,0],roughness=.9}) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <boxGeometry args={s}/><meshStandardMaterial color={color} roughness={roughness}/>
  </mesh>
);
const Beam: React.FC<{a: V; b: V; w?: number; color?: string}> = ({a,b,w=.14,color="#8d5c37"}) => {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const delta = to.clone().sub(from);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
  return <mesh position={from.clone().add(to).multiplyScalar(.5)} quaternion={q} castShadow receiveShadow>
    <boxGeometry args={[w,delta.length(),w]}/><meshStandardMaterial color={color} map={color==="#8d5c37"||color==="#a87448" ? getWoodSleeperTexture() ?? undefined : undefined} roughness={.94}/>
  </mesh>;
};
const ArchStone: React.FC<{i: number; lift: number; slide: number; visible: boolean}> = ({i,lift,slide,visible}) => {
  const geometry = useMemo(() => {
    const gap = .013, a=i*Math.PI/N+gap, b=(i+1)*Math.PI/N-gap;
    const shape = new THREE.Shape();
    shape.moveTo(R*Math.cos(a), R*Math.sin(a));
    for(let j=1;j<=5;j++){const t=a+(b-a)*j/5;shape.lineTo(R*Math.cos(t),R*Math.sin(t));}
    for(let j=0;j<=5;j++){const t=b-(b-a)*j/5;shape.lineTo(OUT*Math.cos(t),OUT*Math.sin(t));}
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape,{depth:DEPTH,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.012,bevelThickness:.012,curveSegments:6});
  },[i]);
  return <mesh visible={visible} geometry={geometry} position={[slide,BASE+lift,-DEPTH/2]} castShadow receiveShadow>
    <meshStandardMaterial color={i===6?"#e4b96e":colors[i%colors.length]} bumpMap={getCanyonStrataTextures().bumpMap ?? undefined} bumpScale={.026} roughness={.9}/>
  </mesh>;
};
const Camera: React.FC<{p:V; target:V; fov:number}> = ({p,target,fov}) => {
  const {camera}=useThree();
  useLayoutEffect(()=>{
    camera.position.set(...p); camera.lookAt(...target);
    if(camera instanceof THREE.PerspectiveCamera){camera.fov=fov;camera.updateProjectionMatrix();}
  },[camera,p,target,fov]);
  return null;
};

type Shot = {name:string; pos:V[]; target:V[]; fov:[number,number]; speed:number};
// Twelve motivated shots. Camera direction and actor direction are separate.
const shots: Shot[] = [
 {name:"reaction-hook",pos:[[-5.65,1.85,6.65],[-5.25,1.72,5.9],[-4.9,1.62,5.65]],target:[[-4.52,1.22,2.15],[-4.49,1.18,2.15],[-4.46,1.12,2.15]],fov:[43,39],speed:.08},
 {name:"gap-establish",pos:[[-3.5,4.8,19.3],[-1.7,4.1,18.1],[.1,3.8,17.8]],target:[[0,2.0,0],[0,2.1,0],[0,2.2,0]],fov:[53,51],speed:.18},
 {name:"wood-insert",pos:[[2.7,2.8,7.4],[2.1,2.0,6.5],[1.6,1.72,6.1]],target:[[1.35,1.9,.35],[1.25,1.63,.42],[1.1,1.45,.55]],fov:[47,43],speed:.10},
 {name:"foreman-ots",pos:[[4.6,2.0,6.8],[4.0,1.9,6.1],[3.8,1.75,5.85]],target:[[4.5,1.1,2.05],[4.48,1.15,2.05],[4.4,1.22,2.05]],fov:[44,42],speed:.07},
 {name:"build-truck",pos:[[1.4,4.1,19.1],[.1,3.5,18.2],[-1.5,3.7,18.1]],target:[[0,2.25,0],[0,2.35,0],[0,2.55,0]],fov:[53,50],speed:.15},
 {name:"stone-profile",pos:[[6.7,4.25,10.6],[5.5,4.0,9.5],[4.7,3.8,8.4]],target:[[1.7,2.6,0],[1.4,2.9,0],[1.0,3.12,0]],fov:[48,44],speed:.12},
 {name:"keystone-macro",pos:[[1.6,5.4,6.6],[.7,5.1,5.65],[.15,4.9,5.35]],target:[[0,4.94,0],[0,4.58,0],[0,4.23,0]],fov:[43,41],speed:.08},
 {name:"arch-low-angle",pos:[[.7,1.4,12.6],[-.25,1.35,11.7],[-1.1,1.55,11.8]],target:[[0,3.0,0],[0,3.05,0],[0,2.9,0]],fov:[55,52],speed:.12},
 {name:"compression-illustration",pos:[[0,3.8,18.3],[.5,3.4,17.4],[1.0,3.25,17.0]],target:[[0,2.55,0],[0,2.6,0],[0,2.55,0]],fov:[52,51],speed:.05},
 {name:"form-release",pos:[[-1.0,1.8,15.4],[0,1.1,14.3],[.75,.8,14.2]],target:[[0,2.0,0],[0,1.85,0],[0,1.6,0]],fov:[54,54],speed:.10},
 {name:"relief-reaction",pos:[[5.25,1.9,6.9],[5.1,1.75,6.3],[4.7,1.65,5.85]],target:[[4.5,1.15,2.05],[4.4,1.18,2.05],[4.35,1.2,2.05]],fov:[43,39],speed:.07},
 {name:"spline-hero-reveal",pos:[[0.2,5.9,20.5],[6.0,6.9,19.3],[11.8,8.9,17.1]],target:[[0,2.0,0],[0,2.15,0],[0,2.05,0]],fov:[54,57],speed:.26},
];
const spline = (v:V[]) => new THREE.CatmullRomCurve3(v.map(q=>new THREE.Vector3(...q)), false, "centripetal");
const toV = (v:THREE.Vector3):V => [v.x,v.y,v.z];
const SCALE=.24;
// Reuse the full world heightfield, with a graded worksite on both banks.
// Source z=39 becomes local x=0; the original west-east gorge becomes our north-south river.
const grade = (x:number,z:number):number => {
 const h=sampleTerrainHeight(x,z);
 if(h<=0)return h;
 const width=1-ease((Math.abs(x)-31)/24);
 const length=1-ease((Math.abs(z-39)-24)/14);
 return h*(1-width*length)-.02*width*length;
};
const landY=(x:number,z:number)=>SCALE*grade(-z/SCALE,39+x/SCALE);
const World:React.FC<{frame:number;fps:number;inspection:number;light:number}> = ({frame,fps,inspection,light}) => (
 <>
  <color attach="background" args={["#8db8d6"]}/>
  <fog attach="fog" args={["#e7bc91",35,135]}/>
  <SkyDome360 sunPos={[-25,26,-48]}/>
  <Atmosphere360Extras frame={frame} fps={fps}/>
  <hemisphereLight args={["#c4e5ff","#957454",1.0+light*.10]}/>
  <directionalLight position={[-10,15,8]} intensity={2.55+light*.25} color="#fff0d0" castShadow shadow-mapSize-width={1536} shadow-mapSize-height={1536} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-near={.1} shadow-camera-far={55} shadow-bias={-.00035}/>
  <directionalLight position={[11,5,-11]} intensity={.92} color="#b0d6f7"/>
  <group rotation={[0,Math.PI/2,0]} scale={SCALE}>
   <group position={[0,0,-39]}>
    <TerrainHeightfield360 heightSampler={grade}/>
    <CanyonRiverWater3D frame={frame} fps={fps}/>
   </group>
  </group>
  <group>
   {[-1,1].map(s=><group key={s}>
    <Block p={[s*3.62,-.90,0]} s={[1.9,1.9,3.30]} color="#8e8372"/>
    {Array.from({length:3},(_,row)=>Array.from({length:3},(_,j)=>
     <Block key={row+"-"+j} p={[s*(3.57+(j-1)*.54),.04+row*.25,0]} s={[.525,.24,3.12]} color={colors[(row+j)%5]}/>
    ))}
    <Block p={[s*3.53,.79,0]} s={[1.70,.19,3.16]} color="#bea891"/>
    {Array.from({length:6},(_,i)=><Block key={i} p={[s*(5.25+(i%3)*.52),landY(s*(5.25+(i%3)*.52),3.3)+.16,3.3+Math.floor(i/3)*.47]} s={[.49,.32,.41]} rot={[0,(i%3)*.12,0]} color={colors[i%colors.length]}/>)}
   </group>)}
   <FieldWorkstationDetailed3D position={[-6.45,landY(-6.45,1.15),1.15]} caliperGap={.14+.12*inspection} heatRatio={.25} month="MAY"/>
   <GlbAssetLoader publicPath="models/hybrid_arch_crane.glb" position={[-5.52,.02,0]} rotation={[0,Math.PI/2,0]} scale={1.2} anchorBottom={false} required/>
   {Array.from({length:28},(_,i)=>{
     const side=i%2===0?-1:1, x=side*(6.9+(i%7)*1.12), z=-15+((i*23)%29);
     const y=landY(x,z);
     return <mesh key={i} position={[x,y+.13,z]} rotation={[0,i*1.7,0]} scale={[.23+(i%3)*.11,.19+(i%2)*.10,.19+(i%4)*.08]} castShadow receiveShadow><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#8a6b4d":"#c09a73"} roughness={.97}/></mesh>;
   })}
  </group>
 </>
);
const Centering:React.FC<{drop:number;visible:boolean}>=({drop,visible})=>(
 <group position={[0,-.28*ease(drop*2.5),-6.2*ease((drop-.13)/.87)]} visible={visible}>
  {[-.97,.97].map(z=><group key={z}>
    {Array.from({length:18},(_,i)=>{
     const a=i*Math.PI/18,b=(i+1)*Math.PI/18,A=polar(R-.09,a),B=polar(R-.09,b);
     return <Beam key={i} a={[A[0],A[1],z]} b={[B[0],B[1],z]} w={.18}/>;
    })}
    {[-2.45,-1.62,-.8,0,.8,1.62,2.45].map(x=>{
      const top=BASE+Math.sqrt((R-.18)**2-x*x);
      return <React.Fragment key={x}>
       <Beam a={[x,-3.0,z]} b={[x,top,z]} w={.19}/>
       <Beam a={[x,-.8,z]} b={[x+(x<=0?.53:-.53),Math.min(top-.15,1.4),z]} w={.13} color="#a87448"/>
      </React.Fragment>;
    })}
   </group>)}
  {[-2.4,-1.6,-.8,0,.8,1.6,2.4].map(x=><Beam key={x} a={[x,BASE+Math.sqrt((R-.16)**2-x*x),-1.38]} b={[x,BASE+Math.sqrt((R-.16)**2-x*x),1.38]} w={.15}/>)}
 </group>
);
const ForceArrow:React.FC<{a:V;b:V;amount:number}>=({a,b,amount})=>{
 const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), d=B.clone().sub(A);
 const len=d.length(), q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 return <group position={A} quaternion={q} scale={Math.max(.001,amount)}>
  <mesh position={[0,len*.39,0]}><cylinderGeometry args={[.046,.046,len*.78,10]}/><meshBasicMaterial color="#3dd9ec"/></mesh>
  <mesh position={[0,len*.88,0]}><coneGeometry args={[.13,len*.24,12]}/><meshBasicMaterial color="#3dd9ec"/></mesh>
 </group>;
};
const ContactDust:React.FC<{frame:number;fps:number;totalFrames:number;startSec:number}>=({frame,fps,totalFrames,startSec})=>{
 const emitters=useMemo<Particle3DEmitter[]>(()=>[
  {type:"dust_tumble",position:[-.31,4.15,1.30],startAt:0,startAtSec:startSec,durationSec:.72,scale:.29,color:"#d5ae80",count:16,wind:[-.35,.65,.1]},
  {type:"dust_tumble",position:[.31,4.15,1.30],startAt:0,startAtSec:startSec,durationSec:.72,scale:.29,color:"#d5ae80",count:16,wind:[.35,.65,.1]}
 ],[startSec]);
 return <Particles3D emitters={emitters} frame={frame} fps={fps} totalFrames={totalFrames}/>;
};
export const HybridArchV2Stage: React.FC<EpisodeStageProps> = ({globalFrame,totalFrames,fps,activeSceneIdx,localFrame,activeScene,mouthOpen,sceneStarts})=>{
 const scene=Math.min(3,activeSceneIdx);
 const t=clamp(localFrame/Math.max(1,activeScene.durationInFrames-1));
 const dur=Math.max(.1,activeScene.durationSec);
 const cue=(visual:string,fallback:number)=>clamp((activeScene.visualCues.find(c=>c.visual===visual)?.startSec ?? fallback*dur)/dur);
 const cut1=.30,cut2=.66;
 const beat=t<cut1?0:t<cut2?1:2;
 const progress=ease(beat===0?t/cut1:beat===1?(t-cut1)/(cut2-cut1):(t-cut2)/(1-cut2));
 const curves=useMemo(()=>shots.map(s=>({p:spline(s.pos),q:spline(s.target)})),[]);
 const shot=shots[scene*3+beat],curve=curves[scene*3+beat];
 const p=toV(curve.p.getPoint(progress)),target=toV(curve.q.getPoint(progress));
 const fov=shot.fov[0]+(shot.fov[1]-shot.fov[0])*progress;
 const buildStart=scene===1?Math.min(.54,Math.max(.14,cue("symmetrical_build",.40)-.12)):.25;
 const pairProgress=scene===0?2:scene===1?2+4*ease((t-buildStart)/(.98-buildStart)):6;
 const contact=scene===2?Math.max(.25,Math.min(.55,cue("keystone",.36))):.36;
 const keyLift=scene<2?1.20:scene===2?1.20*(1-ease((t-.015)/(contact-.015))):0;
 const removeStart=scene===3?Math.max(.10,Math.min(.46,cue("support_removal",.32)-.08)):.26;
 const drop=scene===3?ease((t-removeStart)/(.66-removeStart)):0;
 const keyContactSec=(sceneStarts[2]??0)/fps+(scene===2?contact*dur:0);
 const inspect=scene===0?ease(t):scene===1?1-ease(t):.2;
 const faceYaw=scene===0?.34+.30*ease(t):scene===1?.65:scene===2?.70:.36;
 const actA=scene===0?(beat===0?"stand":"lean_inspect"):scene===1?(beat===0?"lean_inspect":"point_angry"):scene===2?"stand":"shrug";
 const poseMix=scene===0?ease(t*.9):scene===1?ease(t*1.7):scene===2?ease((t-.12)*2):ease(t*2);
 const pose=scene===0?interpolatePose(POSES.standing,POSES.thinking,poseMix):scene===1?interpolatePose(POSES.thinking,POSES.pointing,poseMix):scene===2?interpolatePose(POSES.pointing,POSES.look_up,poseMix):interpolatePose(POSES.look_up,POSES.shrug,poseMix);
 const arrows=scene===2?ease((t-Math.max(contact+.08,cue("force",.58)-.05))/.22):scene===3?1:0;
 const keyTop=BASE+OUT+keyLift;
 const ropeEnd=scene===2?Math.min(5.95,keyTop+.13+ease((t-contact-.10)/.32)*1.15):5.84;
 return <>
  <Camera p={p} target={target} fov={fov}/>
  <World frame={globalFrame} fps={fps} inspection={inspect} light={scene===3?ease(t):0}/>
  <Centering drop={drop} visible={scene<3||beat<2}/>
  {Array.from({length:N},(_,i)=>{
   const layer=Math.min(i,N-1-i),key=i===6;
   const v=key?scene>=2:layer<pairProgress;
   const place=layer<2?1:ease((pairProgress-layer)/.94);
   return <ArchStone key={i} i={i} visible={v} lift={key?keyLift:layer<2?0:1.25*(1-place)} slide={key?0:Math.sign(Math.cos((i+.5)*Math.PI/N))*.58*(1-place)}/>;
  })}
  <Beam a={[0,6.02,0]} b={[0,ropeEnd,0]} w={.035} color="#2b3439"/>
  {scene===2&&t<contact+.09&&<>
   <Beam a={[0,ropeEnd,0]} b={[-.34,keyTop,-.52]} w={.027} color="#2b3439"/>
   <Beam a={[0,ropeEnd,0]} b={[.34,keyTop,.52]} w={.027} color="#2b3439"/>
  </>}
  <Character25D preset="engineer" outfitColor="#d17b42" hatColor="#a5c9d1" position={[-4.52,landY(-4.52,2.15)+.025,2.15]} scale={.99} billboard={false} yaw={faceYaw} eyeLook={[.65,-.08]} stance={actA} eyeStyle={scene===0&&beat===0?"wide_shock":scene===3?"squint_happy":"calm_half"} mouthStyle={scene===0&&beat===0?"shocked":scene===3?"smile":"auto"} mouthOpen={scene===0&&beat===0?mouthOpen*.36:0} sweatDrop={scene===0&&beat===0} frame={globalFrame} fps={fps}/>
  <Stickman3D pose={pose} position={[4.50,landY(4.50,2.05)+.035,2.05]} yaw3d={-2.04+.32*(scene===3?ease(t):0)} scale={.89} outfitColor="#39868b" headColor="#f5e5cc" hat="conductor_cap" neckwear="bandana" neckwearColor="#c76b42" vestButtons toonOutline handProp="none" expression={scene===3?"happy":scene===2?"surprised":"thinking"} eyeLook={[-.28,-.08]} frame={globalFrame} fps={fps}/>
  {arrows>.005&&[-1,1].map(s=><React.Fragment key={s}>
   <ForceArrow a={[s*.53,4.04,1.45]} b={[s*1.49,3.74,1.45]} amount={arrows}/>
   <ForceArrow a={[s*1.75,3.55,1.45]} b={[s*2.48,2.60,1.45]} amount={ease((arrows-.12)/.88)}/>
   <ForceArrow a={[s*2.66,2.32,1.45]} b={[s*3.30,1.07,1.45]} amount={ease((arrows-.26)/.74)}/>
  </React.Fragment>)}
  {scene===2&&<ContactDust frame={globalFrame} fps={fps} totalFrames={totalFrames} startSec={keyContactSec}/>}
  <PostEffects3D config={{bloom:true,bloomIntensity:.27,bloomThreshold:.90,vignette:true,motionBlur:true}} radialBlurStrength={shot.speed*Math.sin(progress*Math.PI)*.65}/>
 </>
};
