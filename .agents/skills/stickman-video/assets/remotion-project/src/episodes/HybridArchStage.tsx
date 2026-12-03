import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character25D } from "../components/three/Character25D";
import { PostEffects3D } from "../components/three/PostEffects3D";
import { SkyDome360 } from "../components/three/world360/World360Kit";
import type { EpisodeStageProps } from "./types";

// Original, stylized educational demonstration. Dimensions are fictional.
type V = [number, number, number];
const R = 3.0, OUT = 3.62, BASE = 0.85, DEPTH = 2.65, N = 13;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => { const t = clamp(n); return t*t*(3-2*t); };
const mix = (a: V,b: V,t: number): V => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const colors = ["#d8b383","#bd9066","#edcaa0","#c7a17d","#e1b58c"];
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
    <boxGeometry args={[w,delta.length(),w]}/><meshStandardMaterial color={color} roughness={.94}/>
  </mesh>;
};
const ArchStone: React.FC<{i: number; lift: number; visible: boolean}> = ({i,lift,visible}) => {
  const geometry = useMemo(() => {
    const gap = .008, a=i*Math.PI/N+gap, b=(i+1)*Math.PI/N-gap;
    const shape = new THREE.Shape();
    shape.moveTo(R*Math.cos(a), R*Math.sin(a));
    for(let j=1;j<=5;j++){const t=a+(b-a)*j/5;shape.lineTo(R*Math.cos(t),R*Math.sin(t));}
    for(let j=0;j<=5;j++){const t=b-(b-a)*j/5;shape.lineTo(OUT*Math.cos(t),OUT*Math.sin(t));}
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape,{depth:DEPTH,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:6});
  },[i]);
  return <mesh visible={visible} geometry={geometry} position={[0,BASE+lift,-DEPTH/2]} castShadow receiveShadow>
    <meshStandardMaterial color={i===6?"#e7bc66":colors[i%colors.length]} roughness={.82}/>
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
type Shot = {from: V; to: V; target: V; targetEnd: V; fov: number};
const shots: Shot[] = [
  {from:[-3.2,4.6,14.9],to:[-.6,3.4,13.5],target:[0,2.1,0],targetEnd:[0,2.0,0],fov:50},
  {from:[-7.6,2.8,6.9],to:[-6.4,2.4,5.9],target:[-3.0,1.7,.7],targetEnd:[-3.0,1.6,.5],fov:48},
  {from:[-.6,5.9,15.0],to:[2.6,4.2,13.9],target:[0,2.1,0],targetEnd:[0,2.3,0],fov:50},
  {from:[5.6,3.8,8.2],to:[4.2,3.5,7.4],target:[1.15,2.8,0],targetEnd:[.9,2.9,0],fov:48},
  {from:[1.5,5.2,6.2],to:[.6,4.6,5.1],target:[0,4.0,0],targetEnd:[0,4.1,0],fov:43},
  {from:[.8,2.3,11.4],to:[-.7,2.0,11.7],target:[0,2.8,0],targetEnd:[0,2.9,0],fov:54},
  {from:[-5.5,1.9,9.5],to:[-4.1,2.5,10.1],target:[-.7,2.0,0],targetEnd:[0,2.4,0],fov:52},
  {from:[.9,4.1,15.1],to:[7.3,6.0,14.5],target:[0,2.4,0],targetEnd:[0,2.2,0],fov:51},
];
const Centering: React.FC<{drop:number}> = ({drop}) => (
  <group position={[0,-3.3*drop,0]} visible={drop<.98}>
    {[-.97,.97].map(z=><group key={z}>
      {Array.from({length:18},(_,i)=>{
        const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
        const A=polar(R-.09,a),B=polar(R-.09,b);
        return <Beam key={i} a={[A[0],A[1],z]} b={[B[0],B[1],z]} w={.18}/>;
      })}
      {[-2.5,-1.65,-.82,0,.82,1.65,2.5].map(x=>{
        const top=BASE+Math.sqrt((R-.18)**2-x*x);
        return <React.Fragment key={x}>
          <Beam a={[x,-1.33,z]} b={[x,top,z]} w={.18}/>
          <Beam a={[x,-.8,z]} b={[x+(x<=0?.55:-.55),Math.min(top-.15,1.4),z]} w={.12} color="#a87448"/>
        </React.Fragment>;
      })}
    </group>)}
    {[-2.4,-1.6,-.8,0,.8,1.6,2.4].map(x=><Beam key={x} a={[x,BASE+Math.sqrt((R-.16)**2-x*x),-1.38]} b={[x,BASE+Math.sqrt((R-.16)**2-x*x),1.38]} w={.14}/>)}
  </group>
);
const ForceArrow: React.FC<{a:V;b:V}> = ({a,b}) => {
  const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b);
  const d=B.clone().sub(A), length=d.length();
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  return <group position={A} quaternion={q}>
    <mesh position={[0,length*.39,0]}><cylinderGeometry args={[.052,.052,length*.78,10]}/><meshBasicMaterial color="#7ce8ed"/></mesh>
    <mesh position={[0,length*.88,0]}><coneGeometry args={[.14,length*.24,12]}/><meshBasicMaterial color="#7ce8ed"/></mesh>
  </group>;
};
const World: React.FC<{time:number}> = ({time}) => (
  <>
    <SkyDome360 sunPos={[-22,27,-48]}/>
    <fog attach="fog" args={["#c7d7cd",25,84]}/>
    <hemisphereLight args={["#d6edff","#71644e",1.25]}/>
    <directionalLight position={[-12,18,9]} intensity={2.3} color="#fff1d5" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-near={.5} shadow-camera-far={50} shadow-bias={-.00035}/>
    <directionalLight position={[8,7,-14]} intensity={.7} color="#a0dcf4"/>
    <Block p={[0,-1.68,0]} s={[80,.4,95]} color="#927e5f"/>
    {[-1,1].map(side=><React.Fragment key={side}>
      <Block p={[side*18,-.78,0]} s={[29.4,1.55,95]} color="#b5a47b"/>
      <Block p={[side*18,.018,0]} s={[29.1,.055,94]} color="#768c57"/>
      <Block p={[side*11,.065,0]} s={[15.2,.05,2.9]} color="#ad9371"/>
      {Array.from({length:11},(_,i)=>{
        const x=side*(6.4+((i*19)%10)*.95), z=-26+i*5.05;
        return <group key={i} position={[x,0,z]}>
          <mesh position={[0,.9,0]} castShadow><cylinderGeometry args={[.13,.22,1.8,7]}/><meshStandardMaterial color="#72583d"/></mesh>
          <mesh position={[0,2.0,0]} castShadow><icosahedronGeometry args={[.91+(i%3)*.12,0]}/><meshStandardMaterial color={i%2?"#537d55":"#77995b"}/></mesh>
          <mesh position={[.45,1.55,.2]} castShadow><icosahedronGeometry args={[.65,0]}/><meshStandardMaterial color="#64884c"/></mesh>
        </group>;
      })}
      {Array.from({length:6},(_,i)=><mesh key={i} position={[side*(17+i%3*8),2.3,-31+i*12]} scale={[6,4.5+(i%3),8]}><icosahedronGeometry args={[1,0]}/><meshStandardMaterial color={i%2?"#6d8d73":"#9da67a"} roughness={1}/></mesh>)}
    </React.Fragment>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.66,0]} receiveShadow>
      <planeGeometry args={[6.6,95]}/><meshStandardMaterial color="#337f8a" roughness={.46} metalness={.12}/>
    </mesh>
    {Array.from({length:27},(_,i)=>{
      const z=-23+((i*3.67+time*.8)%46), x=-2.8+((i*1.37)%5.6);
      return <mesh key={i} position={[x,-.636,z]} rotation={[-Math.PI/2,0,.13*Math.sin(i)]}><planeGeometry args={[.24+(i%4)*.08,.7+(i%5)*.14]}/><meshBasicMaterial color="#8bc5c1" transparent opacity={.20+(i%3)*.07}/></mesh>;
    })}
    {[-1,1].map(s=><group key={s}>
      {Array.from({length:3},(_,row)=>Array.from({length:3},(_,j)=>
        <Block key={row+"-"+j} p={[s*(3.35+(j-1)*.54),-.37+row*.49,0]} s={[.53,.475,3.08]} color={colors[(row+j)%5]}/>
      ))}
      <Block p={[s*3.38,.8,0]} s={[1.64,.27,3.08]} color="#c5a181"/>
      {Array.from({length:5},(_,i)=><Block key={i} p={[s*(5.3+(i%2)*.62),.2,1.8+Math.floor(i/2)*.46]} s={[.56,.39,.42]} rot={[0,(i%2)*.16,0]} color={colors[i]}/>)}
    </group>)}
  </>
);
export const HybridArchStage: React.FC<EpisodeStageProps> = ({globalFrame,globalSec,fps,activeSceneIdx,localFrame,activeScene,mouthOpen}) => {
  const scene=Math.min(3,activeSceneIdx);
  const t=clamp(localFrame/Math.max(1,activeScene.durationInFrames-1));
  const beat=t<.48?0:1;
  const shot=shots[scene*2+beat];
  const u=ease(beat===0?t/.48:(t-.48)/.52);
  const p=mix(shot.from,shot.to,u), target=mix(shot.target,shot.targetEnd,u);
  const pairProgress=scene===0?2:scene===1?2+4*ease(t):6;
  const keyLift=scene<2?2.7:scene===2?2.7*(1-ease((t-.08)/.43)):0;
  const drop=scene===3?ease((t-.08)/.51):0;
  const w=scene===1?ease(t):scene>=2?1:0;
  const actA=scene===0?(beat===0?"stand":"lean_inspect"):scene===1?(beat===0?"walk_a":"lean_inspect"):scene===2?"point_angry":"shrug";
  const actB=scene===0?"stand":scene===1?"hold_sign":scene===2?"lean_inspect":t<.5?"walk_b":"stand";
  return <>
    <Camera p={p} target={target} fov={shot.fov}/>
    <World time={globalSec}/>
    <Centering drop={drop}/>
    {Array.from({length:N},(_,i)=>{
      const layer=Math.min(i,N-1-i);
      const isKey=i===6;
      const visible=isKey?scene>=2:layer<pairProgress;
      const lift=isKey?keyLift:layer<2?0:1.6*(1-ease(pairProgress-layer));
      return <ArchStone key={i} i={i} lift={lift} visible={visible}/>;
    })}
    <group visible={scene<=2}>
      <Beam a={[4.95,0,-2.05]} b={[4.95,6.6,-2.05]} w={.28}/>
      <Beam a={[4.95,6.6,-2.05]} b={[0,6.6,0]} w={.22}/>
      <Beam a={[4.95,4.65,-2.05]} b={[2.45,6.6,-1.02]} w={.18}/>
      <Beam a={[4.95,2.2,-2.05]} b={[6.2,.05,-2.05]} w={.20}/>
      {scene===2&&keyLift>.12?<Beam a={[0,6.6,0]} b={[0,BASE+OUT+keyLift,0]} w={.042} color="#34404a"/>:null}
    </group>
    <Character25D preset="engineer" outfitColor="#d17b42" hatColor="#a5c9d1" position={[-4.45+.62*w,.06,1.88]} scale={.88} billboard={false} yaw={.38} eyeLook={[.55,-.1]} stance={actA} eyeStyle={scene===0?"wide_shock":scene===3?"squint_happy":"calm_half"} mouthStyle={scene===0?"shocked":scene===3?"smile":"auto"} mouthOpen={scene===0?mouthOpen*.55:0} sweatDrop={scene===0&&beat===1} frame={globalFrame} fps={fps}/>
    <Character25D preset="citizen" outfitColor="#40878b" hatColor="#c5ae78" position={[4.52-.43*w,.06,1.8]} scale={.90} billboard={false} yaw={-.32} flipX eyeLook={[.5,-.2]} stance={actB} eyeStyle={scene===3?"squint_happy":scene===2?"wide_shock":"calm_half"} mouthStyle={scene===3?"grin_teeth":"auto"} mouthOpen={0} propLabel="PLAN" frame={globalFrame} fps={fps}/>
    {scene>=2&&((scene===2&&t>.57)||scene===3)&&<group>
      {[-1,1].map(s=><React.Fragment key={s}>
        <ForceArrow a={[s*.53,4.02,1.43]} b={[s*1.52,3.72,1.43]}/>
        <ForceArrow a={[s*1.78,3.55,1.43]} b={[s*2.48,2.56,1.43]}/>
        <ForceArrow a={[s*2.63,2.35,1.43]} b={[s*3.25,1.15,1.43]}/>
      </React.Fragment>)}
    </group>}
    {scene===2&&t>.35&&t<.67&&Array.from({length:10},(_,i)=><mesh key={i} position={[(i%5-2)*.22*(t-.25),4.1+(i%3)*.13+(t-.35)*.5,1.38+(i%2)*.13]}><sphereGeometry args={[.04,6,5]}/><meshBasicMaterial color="#efdbb2" transparent opacity={clamp(1-(t-.35)/.32)*.7}/></mesh>)}
    <PostEffects3D config={{bloom:true,bloomIntensity:.22,bloomThreshold:.94,vignette:true,motionBlur:false}} radialBlurStrength={0}/>
  </>;
};
