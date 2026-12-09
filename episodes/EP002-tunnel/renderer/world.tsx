import React,{useLayoutEffect,useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {EffectComposer,N8AO} from '@react-three/postprocessing';
import {State,V,L,WIDTH,HEIGHT,SEA,cameraFor,ease,mix} from './model';

const C={concrete:'#c3c6bc',dark:'#526a72',cut:'#e6dfca',steel:'#68848b',amber:'#e2ac49',rubber:'#26373b',sand:'#c7c0ae',rock:'#a6a79e'};
export type SurfaceMaps={diff:THREE.Texture;normal:THREE.Texture;rough:THREE.Texture;hdr:THREE.Texture};
const Panel:React.FC<{p:V;d:V;c:string;maps:SurfaceMaps|null}>=({p,d,c,maps})=>{const geometry=useMemo(()=>new RoundedBoxGeometry(...d,2,Math.min(.055,...d.map(x=>x*.18))),[...d]);return <mesh position={p} geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={c} roughness={.88} normalMap={maps?.normal??null} normalScale={new THREE.Vector2(.18,.18)} roughnessMap={maps?.rough??null}/></mesh>;};
export const Box:React.FC<{p:V;d:V;c:string;metal?:number;rough?:number;alpha?:number;map?:THREE.Texture|null}>=({p,d,c,metal=0,rough=.8,alpha=1,map=null})=><mesh position={p} castShadow={alpha===1} receiveShadow><boxGeometry args={d}/><meshStandardMaterial color={c} roughness={rough} metalness={metal} transparent={alpha<1} opacity={alpha} depthWrite={alpha===1} map={null}/></mesh>;
export const Rod:React.FC<{a:V;b:V;r?:number;c?:string;metal?:number}>=({a,b,r=.035,c=C.steel,metal=.4})=>{
 const [p,q,len]=useMemo(()=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av);return [av.clone().add(bv).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),d.length()]},[...a,...b]);return len<.001?null:<mesh position={p} quaternion={q} castShadow><cylinderGeometry args={[r,r,len,8]}/><meshStandardMaterial color={c} metalness={metal} roughness={.56}/></mesh>;
};
const Seal:React.FC<{x:number;compression?:number;bright?:boolean}>=({x,compression=0,bright=false})=>{
 const thick=mix(.16,.08,compression),col=C.rubber;
 return <group position={[x,0,0]}>
 {[-1,1].map(k=><React.Fragment key={k}><Box p={[0,k*(HEIGHT/2-.09),0]} d={[thick,.17,WIDTH-.08]} c={col}/><Box p={[0,0,k*(WIDTH/2-.09)]} d={[thick,HEIGHT-.18,.17]} c={col}/>{bright&&<><Box p={[.07,k*(HEIGHT/2-.16),0]} d={[.045,.08,WIDTH-.22]} c={C.amber} metal={.35}/><Box p={[.07,0,k*(WIDTH/2-.16)]} d={[.045,HEIGHT-.31,.08]} c={C.amber} metal={.35}/></>}</React.Fragment>)}
 </group>;
};
const EndWall:React.FC<{x:number;fade?:number}>=({x,fade=1})=><group position={[x,0,0]}>
 <Box p={[0,0,0]} d={[.11,HEIGHT-.55,WIDTH-.54]} c="#628c97" metal={.28} alpha={fade}/>
 {[-1,1].map(k=><group key={'rim'+k}><Box p={[.065,k*(HEIGHT/2-.32),0]} d={[.06,.10,WIDTH-.59]} c="#d6ad56" metal={.3} alpha={fade}/><Box p={[.065,0,k*(WIDTH/2-.32)]} d={[.06,HEIGHT-.64,.10]} c="#d6ad56" metal={.3} alpha={fade}/></group>)}
 {[-1,1].flatMap(k=>Array.from({length:8},(_,j)=><mesh key={'bolt'+k+'-'+j} position={[.13,k*(HEIGHT/2-.35),-1.23+j*.35]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.035,.035,.035,10]}/><meshStandardMaterial color="#d3d9d2" metalness={.7} roughness={.38}/></mesh>))}
 {[-1,0,1].map(k=><Box key={k} p={[.075,0,k*.92]} d={[.12,HEIGHT-.56,.11]} c="#b4bfc1" metal={.7} alpha={fade}/>)}
 {[-1,1].map(k=><Box key={k} p={[.08,k*.63,0]} d={[.14,.095,WIDTH-.55]} c="#b4bfc1" metal={.7} alpha={fade}/>)}
 </group>;
export const Tube:React.FC<{x:number;y:number;cut?:boolean;sealed?:boolean;frontSeal?:boolean;compression?:number;map:THREE.Texture|null;maps?:SurfaceMaps|null;endFade?:number}>=({x,y,cut=false,sealed=true,frontSeal=false,compression=0,map,maps=null,endFade=1})=>{
 const wall=.30,roof=cut?2.05:WIDTH,roofZ=cut?-(WIDTH-roof)/2:0;
 return <group position={[x,y,0]}>
 <Panel p={[0,-HEIGHT/2+wall/2,0]} d={[L,wall,WIDTH]} c={C.concrete} maps={maps}/>
 <Panel p={[0,HEIGHT/2-wall/2,roofZ]} d={[L,wall,roof]} c={C.concrete} maps={maps}/>
 <Panel p={[0,0,-WIDTH/2+wall/2]} d={[L,HEIGHT-2*wall,wall]} c={C.concrete} maps={maps}/>
 <Panel p={[0,cut?-.70:0,WIDTH/2-wall/2]} d={[L,cut?.64:HEIGHT-2*wall,wall]} c={cut?C.cut:C.concrete} maps={maps}/>
 <Panel p={[0,0,0]} d={[L,HEIGHT-2*wall,.20]} c="#aeb9b8" maps={maps}/>
 {cut&&<><Box p={[0,HEIGHT/2-wall/2,roofZ+roof/2+.012]} d={[L-.08,wall-.035,.027]} c={C.cut}/><Box p={[0,-.37,WIDTH/2-wall/2]} d={[L-.08,.035,wall]} c={C.cut}/></>}
 {/* Cast segment joints, bevels, drainage/utility details and continuous lighting in cutaway. */}
 {[-2.4,-1.2,0,1.2,2.4].map(a=><group key={'joint'+a}>
  <Box p={[a,HEIGHT/2+.004,roofZ]} d={[.024,.012,roof-.08]} c="#879b9d"/>
  <Box p={[a,0,-WIDTH/2-.008]} d={[.025,HEIGHT-.09,.017]} c="#899da0"/>
  {cut&&<Box p={[a,.84,.115]} d={[.07,.17,.04]} c="#64878a" metal={.35}/>}
 </group>)}
 {cut&&[-1,1].map(k=><group key={'utility'+k}>
  <Box p={[0,-HEIGHT/2+wall+.08,k*1.48]} d={[L-.2,.13,.22]} c="#bfc7bc"/>
  <Rod a={[-L/2+.18,.90,k*.16]} b={[L/2-.18,.90,k*.16]} r={.035} c="#6d858b"/>
  {Array.from({length:8},(_,j)=><Box key={j} p={[-3.05+j*.87,.86,k*.17]} d={[.18,.06,.12]} c="#e6e8cf"/>)}
 </group>)}

 {[-1,1].map(k=><React.Fragment key={k}>
 <Box p={[0,-HEIGHT/2+wall+.035,k*.77]} d={[L-.12,.06,1.22]} c="#35454b"/>
 <Box p={[0,-HEIGHT/2+wall+.075,k*.77]} d={[L-.2,.025,.032]} c="#e9dab3"/>
 {Array.from({length:7},(_,j)=><Box key={j} p={[-2.85+j*.95,-HEIGHT/2+wall+.09,k*.77]} d={[.48,.014,.055]} c="#e7e7d8"/>)}
 {[-2.4,-1.2,0,1.2,2.4].map(a=><Box key={a} p={[a,HEIGHT/2+.014,k===1?-.22:-1.2]} d={[.023,.028,cut?.72:1.5]} c="#687b7e"/>)}
 </React.Fragment>)}
 {[-3.53,3.53].map(a=><group key={a}><Box p={[a,HEIGHT/2+.036,roofZ]} d={[.14,.07,roof]} c="#7e8d8d"/><Box p={[a,0,-WIDTH/2-.025]} d={[.14,HEIGHT,.07]} c="#7e8d8d"/><Box p={[a,cut?-.7:0,WIDTH/2+.025]} d={[.14,cut?.7:HEIGHT,.07]} c="#7e8d8d"/></group>)}
 {sealed&&endFade>.015&&<><EndWall x={-L/2+.24} fade={endFade}/><EndWall x={L/2-.24} fade={endFade}/></>}
 {frontSeal&&<Seal x={-L/2-.04} compression={compression} bright/>}
 {[-1,1].map(k=><group key={k}>{[-2.8,2.8].map(a=><group key={a}><Box p={[a,HEIGHT/2+.065,k*1.02]} d={[.42,.13,.24]} c={C.amber} metal={.5}/><Rod a={[a-.16,HEIGHT/2+.14,k*1.02]} b={[a+.16,HEIGHT/2+.14,k*1.02]} r={.045} c={C.amber}/></group>)}</group>)}
 </group>;
};
const RockField:React.FC<{z:number;count?:number;spread?:number;y?:number}>=({z,count=48,spread=17,y=-.18})=>{
 const data=useMemo(()=>Array.from({length:count},(_,j)=>{const r=(k:number)=>{const q=Math.sin((j+1)*127.1+k*311.7)*43758.5453;return q-Math.floor(q)};return {p:[(r(1)-.5)*spread,y+r(2)*.08,z+(r(3)-.5)*1.25] as V,rot:[r(4)*3,r(5)*3,r(6)*3] as V,s:.10+r(7)*.20}}),[z,count,spread,y]);
 return <>{data.map((v,j)=><mesh key={j} position={v.p} rotation={v.rot} scale={[v.s, v.s*.52,v.s*.75]} receiveShadow><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={j%3===0?'#a79d87':'#7f8581'} roughness={.95}/></mesh>)}</>;
};
const Ground:React.FC<{s:State;map:THREE.Texture|null}>=({s,map})=>{
 const dock=s.i===1,cover=s.fill;
 return <>
 <Box p={[0,-.85,0]} d={[48,1.2,31]} c={dock?'#c2c7be':C.sand} map={map}/>
 {dock?<><Box p={[0,-.28,0]} d={[15,.45,8]} c="#9ba7a4" map={map}/>{[-1,1].map(k=><Box key={k} p={[0,1.1,k*4.4]} d={[20,2.8,.6]} c="#748582" map={map}/>)}{[-2.8,0,2.8].map(x=><Box key={x} p={[x,-.01,0]} d={[.35,.15,4.0]} c="#596b70"/>)}</>:<>
 <Box p={[0,-.075,0]} d={[30,.15,4.1]} c="#858a85" map={map}/>
 {[-1,1].map(k=><group key={k}>
 <Box p={[0,.44,k*10.5]} d={[48,1.38,12.8]} c={C.sand}/>
 <mesh position={[0,.46,k*3.08]} rotation={[k*-.36,0,0]} receiveShadow><boxGeometry args={[48,.24,2.65]}/><meshStandardMaterial color="#b1b2a4" roughness={.94}/></mesh>
 <Box p={[0,-.035,k*1.95]} d={[27,.07,.25]} c="#9aaba9"/>
 <RockField z={k*2.07} count={45} y={.02}/>
 {cover>.01&&<><Box p={[0,cover*.65,k*2.15]} d={[15.4,Math.max(.02,cover*1.30),1.05]} c="#b9b7a7"/><RockField z={k*2.05} count={38} spread={15} y={cover*1.3}/></>}
 </group>)}
 {cover>.03&&<group><Box p={[0,2.67+cover*.25,-.50]} d={[14.5,Math.max(.02,cover*.50),2.45]} c="#bebbac"/><RockField z={-.35} count={70} spread={14.3} y={2.68+cover*.5}/></group>}
 </>}
 </>;
};
const Pontoon:React.FC<{x:number;z:number;y:number;d?:number}>=({x,z,y,d=1})=><group position={[x,y,z]}>
 <Box p={[0,-.14,0]} d={[4.9*d,.5,1.05]} c="#385662" metal={.28}/>
 <Box p={[0,.19,0]} d={[4.8*d,.16,1.03]} c="#d9b571"/>
 {[-1,1].map(k=><group key={k}><Box p={[k*1.67*d,.5,0]} d={[.52,.55,.60]} c="#d6a654" metal={.4}/><Rod a={[k*1.67*d,.3,-.48]} b={[k*1.67*d,1.3,-.48]} r={.04} c="#dee3d8"/><Rod a={[k*1.67*d,1.3,-.48]} b={[k*1.67*d,1.3,.48]} r={.055} c="#dee3d8"/></group>)}
 </group>;
const Tug:React.FC<{x:number;y:number;z:number}>=({x,y,z})=><group position={[x,y,z]}>
 <mesh position={[0,-.16,0]} scale={[1.36,.40,.56]} castShadow><sphereGeometry args={[1,32,16]}/><meshStandardMaterial color="#355c70" metalness={.25} roughness={.48}/></mesh>
 <Box p={[0,-.045,0]} d={[2.13,.08,.97]} c="#e7e6d7"/>
 {[-1,1].map(k=><group key={k}>{[-.83,-.42,0,.42,.83].map(a=><Rod key={a} a={[a,.19,k*.45]} b={[a,.39,k*.45]} r={.018} c="#d3e0dc"/>)}<Rod a={[-.85,.39,k*.45]} b={[.85,.39,k*.45]} r={.019} c="#e0e5dd"/></group>)}
 <Box p={[0,.12,0]} d={[1.9,.18,.93]} c="#b77e43"/><Box p={[.36,.49,0]} d={[.72,.56,.69]} c="#e0ded1"/><Box p={[.60,.62,0]} d={[.27,.23,.72]} c="#203c4a"/><Rod a={[.2,.7,0]} b={[.2,1.23,0]} r={.025} c="#d9cdb3"/>
 </group>;
const Water:React.FC<{s:State}>=({s})=>{
 const surface=s.i===3||s.i===4;
 return <>{surface&&<>
 {/* Open water cross-section: do not put a transparent full-screen slab in front of the mechanism. */}
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,SEA,-10.8]} renderOrder={3}><planeGeometry args={[56,18]}/><meshStandardMaterial color="#7ebbc4" opacity={.55} transparent depthWrite={false} roughness={.44} metalness={.06} side={THREE.DoubleSide}/></mesh>
 <Rod a={[-28,SEA,-1.8]} b={[28,SEA,-1.8]} r={.018} c="#91c8ce" metal={0}/>
 {Array.from({length:12},(_,j)=><group key={j} position={[(j%4-1.5)*6,SEA+.013,-3.8-Math.floor(j/4)*4]}><mesh><boxGeometry args={[3.2,.008,.018]}/><meshBasicMaterial color="#d7eeee" transparent opacity={.25} depthWrite={false}/></mesh></group>)}
 </>}

 </>;
};
const Cam:React.FC<{s:State}>=({s})=>{
 const {camera}=useThree();const k=cameraFor(s);
 useLayoutEffect(()=>{const c=camera as THREE.PerspectiveCamera;c.fov=k.fov;c.near=.08;c.far=130;c.position.set(...k.pos);c.lookAt(...k.target);c.updateProjectionMatrix();c.updateMatrixWorld(true)},[camera,k.fov,...k.pos,...k.target]);return null;
};
export const World:React.FC<{s:State;maps:SurfaceMaps}>=({s,maps})=>{
 const map=maps.diff;const {scene}=useThree();
 useLayoutEffect(()=>{const previous=scene.environment;scene.environment=maps.hdr;return()=>{scene.environment=previous;};},[scene,maps]);
 const {i,u,m}=s;
 const isDock=i===1,join=i===5||i===6;
 const showOld=i===0||i>=4,showNew=i!==2;
 const cut=i===0||i===1||i>=5;
 const center=i===1?0:i===0||i===7?3.6:s.nx,yy=i===1?1.45:i===0||i===7?1.325:s.y;
 return <>
 <Cam s={s}/><color attach="background" args={[isDock?'#b8cbd5':i===3?'#b9d4db':'#9fbfc8']}/><fog attach="fog" args={[isDock?'#b8cbd5':'#9fbfc8',32,90]}/>
 <hemisphereLight args={['#ecf5ff','#777d71',1.1]}/><ambientLight intensity={.28}/>
 <directionalLight position={[-16,31,19]} color="#fff0d7" intensity={2.2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={.1} shadow-camera-far={100} shadow-bias={-.0004} shadow-normalBias={.025}/>
 <directionalLight position={[14,19,-16]} color="#b8d9f3" intensity={.65}/>
 <Ground s={s} map={map}/>
 {showOld&&<Tube x={-3.6} y={1.325} cut={i>=5||i===0} sealed={i!==0&&i!==7} map={map} maps={maps} endFade={i===7?0:1}/>}
 {showNew&&<Tube x={center} y={yy} cut={cut} sealed={i!==0&&i!==7} frontSeal={join} compression={i===6?ease((u-.17)/.68):0} map={map} maps={maps} endFade={i===7?0:1}/>}
 {i===3&&<><Tug x={center+5.8} y={SEA+.03} z={.15}/><Rod a={[center+L/2,yy+.85,0]} b={[center+4.95,SEA,.15]} r={.024} c="#e7d5a1"/></>}
 {i===4&&[-1,1].map(k=><group key={k}><Pontoon x={center} y={SEA+.12} z={k*2.1}/>{[-1,1].map(a=><Rod key={a} a={[center+a*1.67,SEA+.66,k*2.1]} b={[center+a*2.8,yy+HEIGHT/2+.1,k*1.02]} r={.029} c="#decba6"/>)}</group>)}
 {(i===5||i===6)&&(()=>{const gap=Math.max(.08,center-3.6+.36),remain=i===5?1:Math.max(.025,1-ease((u-.12)/.62)),h=(HEIGHT-.56)*remain;return <Box p={[(center-3.6)/2,.29+h/2,0]} d={[gap,h,WIDTH-.57]} c="#62bed3" alpha={.43}/>;})()}
 {i===7&&<group position={[0,.32,0]}><Box p={[-4+8*m,.26,.78]} d={[.76,.40,.55]} c="#d6a657" metal={.23}/><Box p={[-4+8*m+.12,.5,.78]} d={[.34,.18,.46]} c="#577e89"/></group>}
 <Water s={s}/>
 <EffectComposer multisampling={0} enableNormalPass={false}><N8AO aoRadius={.40} intensity={.8} distanceFalloff={.55}/></EffectComposer>
 </>;
};
