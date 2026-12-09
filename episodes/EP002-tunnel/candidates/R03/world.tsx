import React,{useLayoutEffect,useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {EffectComposer,N8AO} from '@react-three/postprocessing';
import {State,V,L,WIDTH,HEIGHT,SEA,cameraFor,ease,mix} from './model';

const C={concrete:'#a6ada9',dark:'#425e67',cut:'#d2c8ad',steel:'#416d78',amber:'#d6a03d',rubber:'#25383c',sand:'#aa9c83',rock:'#868c83'};
export type SurfaceMaps={diff:THREE.Texture;normal:THREE.Texture;rough:THREE.Texture;hdr:THREE.Texture};
const Panel:React.FC<{p:V;d:V;c:string;maps:SurfaceMaps|null}>=({p,d,c,maps})=>{const geometry=useMemo(()=>new RoundedBoxGeometry(...d,2,Math.min(.055,...d.map(x=>x*.18))),[...d]);return <mesh position={p} geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={c} roughness={.88} envMapIntensity={.55} normalMap={maps?.normal??null} normalScale={new THREE.Vector2(.32,.32)} roughnessMap={maps?.rough??null}/></mesh>;};
export const Box:React.FC<{p:V;d:V;c:string;metal?:number;rough?:number;alpha?:number;map?:THREE.Texture|null}>=({p,d,c,metal=0,rough=.8,alpha=1,map=null})=><mesh position={p} castShadow={alpha===1} receiveShadow><boxGeometry args={d}/><meshStandardMaterial color={c} roughness={rough} metalness={metal} transparent={alpha<1} opacity={alpha} depthWrite={alpha===1} map={null}/></mesh>;
export const Rod:React.FC<{a:V;b:V;r?:number;c?:string;metal?:number}>=({a,b,r=.035,c=C.steel,metal=.4})=>{
 const [p,q,len]=useMemo(()=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av);return [av.clone().add(bv).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),d.length()]},[...a,...b]);return len<.001?null:<mesh position={p} quaternion={q} castShadow><cylinderGeometry args={[r,r,len,8]}/><meshStandardMaterial color={c} metalness={metal} roughness={.56}/></mesh>;
};
const Seal:React.FC<{x:number;compression?:number;bright?:boolean}>=({x,compression=0,bright=false})=>{
 const thick=mix(.16,.09,compression),col=C.rubber;
 return <group position={[x-thick/2,0,0]}>
 {[-1,1].map(k=><React.Fragment key={k}><Box p={[0,k*(HEIGHT/2-.09),0]} d={[thick,.17,WIDTH-.08]} c={col}/><Box p={[0,0,k*(WIDTH/2-.09)]} d={[thick,HEIGHT-.18,.17]} c={col}/>{bright&&<><Box p={[.07,k*(HEIGHT/2-.16),0]} d={[.045,.08,WIDTH-.22]} c={C.amber} metal={.35}/><Box p={[.07,0,k*(WIDTH/2-.16)]} d={[.045,HEIGHT-.31,.08]} c={C.amber} metal={.35}/></>}</React.Fragment>)}
 </group>;
};
const EndWall:React.FC<{x:number;fade?:number}>=({x,fade=1})=><group position={[x,0,0]}>
 <Box p={[0,0,0]} d={[.11,HEIGHT-.55,WIDTH-.54]} c="#346474" metal={.42} alpha={fade}/>
 {[-1,1].map(k=><group key={'rim'+k}><Box p={[.065,k*(HEIGHT/2-.32),0]} d={[.06,.10,WIDTH-.59]} c="#c49a40" metal={.4} alpha={fade}/><Box p={[.065,0,k*(WIDTH/2-.32)]} d={[.06,HEIGHT-.64,.10]} c="#d6ad56" metal={.3} alpha={fade}/></group>)}
 {[-1,1].flatMap(k=>Array.from({length:8},(_,j)=><mesh key={'bolt'+k+'-'+j} position={[.13,k*(HEIGHT/2-.35),-1.23+j*.35]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.035,.035,.035,10]}/><meshStandardMaterial color="#d3d9d2" metalness={.7} roughness={.38}/></mesh>))}
 {[-1,0,1].map(k=><Box key={k} p={[.075,0,k*.92]} d={[.12,HEIGHT-.56,.11]} c="#72919b" metal={.5} alpha={fade}/>)}
 {[-1,1].map(k=><Box key={k} p={[.08,k*.63,0]} d={[.14,.095,WIDTH-.55]} c="#72919b" metal={.5} alpha={fade}/>)}
 </group>;
export const Tube:React.FC<{x:number;y:number;cut?:boolean;sealed?:boolean;frontSeal?:boolean;compression?:number;map:THREE.Texture|null;maps?:SurfaceMaps|null;endFade?:number}>=({x,y,cut=false,sealed=true,frontSeal=false,compression=0,map,maps=null,endFade=1})=>{
 const wall=.30,roof=cut?1.81:WIDTH,roofZ=cut?-(WIDTH-roof)/2:0;
 return <group position={[x,y,0]}>
 <Panel p={[0,-HEIGHT/2+wall/2,0]} d={[L,wall,WIDTH]} c={C.concrete} maps={maps}/>
 <Panel p={[0,HEIGHT/2-wall/2,roofZ]} d={[L,wall,roof]} c={C.concrete} maps={maps}/>
 <Panel p={[0,0,-WIDTH/2+wall/2]} d={[L,HEIGHT-2*wall,wall]} c={C.concrete} maps={maps}/>
 <Panel p={[0,cut?-.93:0,WIDTH/2-wall/2]} d={[L,cut?.24:HEIGHT-2*wall,wall]} c={cut?C.cut:C.concrete} maps={maps}/>
 <Panel p={[0,0,0]} d={[L,HEIGHT-2*wall,.20]} c="#8b999b" maps={maps}/>
 {cut&&<><Box p={[0,HEIGHT/2-wall/2,roofZ+roof/2+.012]} d={[L-.08,wall-.035,.027]} c={C.cut}/><Box p={[0,-.80,WIDTH/2-wall/2]} d={[L-.08,.035,wall]} c={C.cut}/></>}
 {/* Cast segment joints, bevels, drainage/utility details and continuous lighting in cutaway. */}
 {[-2.4,-1.2,0,1.2,2.4].map(a=><group key={'joint'+a}>
  <Box p={[a,HEIGHT/2+.004,roofZ]} d={[.024,.012,roof-.08]} c="#697d81"/>
  <Box p={[a,0,-WIDTH/2-.008]} d={[.025,HEIGHT-.09,.017]} c="#6b8080"/>
  {cut&&<Box p={[a,.84,.115]} d={[.07,.17,.04]} c="#64878a" metal={.35}/>}
 </group>)}
 {cut&&[-1,1].map(k=><group key={'utility'+k}>
  <Box p={[0,-HEIGHT/2+wall+.08,k*1.48]} d={[L-.2,.13,.22]} c="#bfc7bc"/>
  <Rod a={[-L/2+.18,.90,k*.16]} b={[L/2-.18,.90,k*.16]} r={.035} c="#6d858b"/>
  {Array.from({length:8},(_,j)=><Box key={j} p={[-3.05+j*.87,.86,k*.17]} d={[.18,.06,.12]} c="#e6e8cf"/>)}
 </group>)}

 {cut&&<>{[-1.82,1.82].map(a=><group key={'frame'+a}><Box p={[a,.78,-.04]} d={[.17,.32,.25]} c="#66828b" metal={.25}/><Box p={[a,-.64,1.45]} d={[.18,.42,.14]} c="#627d83"/></group>)}{Array.from({length:9},(_,j)=><Rod key={'cutbar'+j} a={[-3.15+j*.79,-.89,1.43]} b={[-3.15+j*.79,-.79,1.43]} r={.015} c="#8a6746" metal={.35}/>)}</>}
 {[-1,1].map(k=><React.Fragment key={k}>
 <Box p={[0,-HEIGHT/2+wall+.035,k*.77]} d={[L-.12,.06,1.22]} c="#35454b"/>
 <Box p={[0,-HEIGHT/2+wall+.075,k*.77]} d={[L-.2,.025,.032]} c="#e9dab3"/>
 {Array.from({length:7},(_,j)=><Box key={j} p={[-2.85+j*.95,-HEIGHT/2+wall+.09,k*.77]} d={[.48,.014,.055]} c="#e7e7d8"/>)}
 {[-2.4,-1.2,0,1.2,2.4].map(a=><Box key={a} p={[a,HEIGHT/2+.014,k===1?-.22:-1.2]} d={[.023,.028,cut?.72:1.5]} c="#687b7e"/>)}
 </React.Fragment>)}
 {[-3.53,3.53].map(a=><group key={a}><Box p={[a,HEIGHT/2+.036,roofZ]} d={[.14,.07,roof]} c="#7e8d8d"/><Box p={[a,0,-WIDTH/2-.025]} d={[.14,HEIGHT,.07]} c="#7e8d8d"/><Box p={[a,cut?-.93:0,WIDTH/2+.025]} d={[.14,cut?.25:HEIGHT,.07]} c="#7e8d8d"/></group>)}
 {sealed&&endFade>.015&&<><EndWall x={-L/2+.24} fade={endFade}/><EndWall x={L/2-.24} fade={endFade}/></>}
 {frontSeal&&<Seal x={-L/2} compression={compression} bright/>}
 {[-1,1].map(k=><group key={k}>{[-2.8,2.8].map(a=><group key={a}><Box p={[a,HEIGHT/2+.065,k*1.02]} d={[.42,.13,.24]} c={C.amber} metal={.5}/><Rod a={[a-.16,HEIGHT/2+.14,k*1.02]} b={[a+.16,HEIGHT/2+.14,k*1.02]} r={.045} c={C.amber}/></group>)}</group>)}
 </group>;
};
// A bounded engineering cutaway, rather than a flat infinite slab.
const Layer:React.FC<{points:[number,number][];length:number;c:string}>=({points,length,c})=>{
 const geometry=useMemo(()=>{const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:1});g.translate(0,0,-length/2);g.rotateY(Math.PI/2);return g;},[length,JSON.stringify(points)]);
 return <mesh geometry={geometry} receiveShadow castShadow><meshStandardMaterial color={c} roughness={.96} envMapIntensity={.32}/></mesh>;
};
const Gravel:React.FC<{cx?:number;z:number;y:number;length:number;width:number;count:number;size?:number}>=({cx=0,z,y,length,width,count,size=.15})=>{
 const data=useMemo(()=>Array.from({length:count},(_,j)=>{const r=(k:number)=>{const q=Math.sin((j+1)*127.1+k*311.7)*43758.5453;return q-Math.floor(q)};return {p:[cx+(r(1)-.5)*length,y+r(2)*size*.16,z+(r(3)-.5)*width] as V,rot:[r(4)*3,r(5)*3,r(6)*3] as V,s:size*(.45+r(7)*.9)}}),[cx,z,y,length,width,count,size]);
 const geom=useMemo(()=>new THREE.DodecahedronGeometry(1,0),[]);
 const mat=useMemo(()=>new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.96,envMapIntensity:.3}),[]);
 const inst=useMemo(()=>{const mesh=new THREE.InstancedMesh(geom,mat,count),obj=new THREE.Object3D();data.forEach((v,i)=>{obj.position.set(...v.p);obj.rotation.set(...v.rot);obj.scale.set(v.s,v.s*.55,v.s*.79);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new THREE.Color(['#797f79','#9b9686','#b1ad9b','#8a9290'][i%4]));});mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;return mesh;},[geom,mat,data,count]);
 return <primitive object={inst}/>;
};
const Ground:React.FC<{s:State;map:THREE.Texture|null}>=({s,map})=>{
 const dock=s.i===1,cover=s.fill,len=22;
 if(dock)return <group>
  <Box p={[0,-.36,0]} d={[17,.7,10]} c="#929b98"/>
  <Box p={[0,-.08,0]} d={[13,.16,4.6]} c="#747e7f"/>
  {[-1,1].map(k=><group key={k}><Box p={[0,.18,k*3.8]} d={[17,.36,.95]} c="#a2aaa5"/>{[-6,-3,0,3,6].map(x=><group key={x}><Box p={[x,.15,k*2.75]} d={[.4,.3,.65]} c="#64787a"/><Rod a={[x,.3,k*3.6]} b={[x,1.25,k*3.6]} r={.023} c="#d6a03d"/></group>)}<Rod a={[-7,1.16,k*3.6]} b={[7,1.16,k*3.6]} r={.025} c="#d6a03d"/></group>)}
  {[-2.8,0,2.8].map(x=><Box key={x} p={[x,-.015,0]} d={[.4,.1,3.9]} c="#435d64"/>)}
  <group position={[-6.5,.1,-2.85]}><Box p={[0,.2,0]} d={[1.3,.4,.8]} c={C.amber}/><Box p={[0,.45,0]} d={[1.1,.12,.66]} c={C.dark}/>{[-.45,.45].map(x=><Rod key={x} a={[x,.08,-.36]} b={[x,.08,.36]} r={.14} c="#273a3e"/>)}</group>
 </group>;
 return <>
  <Layer length={len} points={[[-6.3,-1.85],[6.3,-1.85],[6.3,-1.10],[-6.3,-1.10]]} c="#777c75"/>
  <Layer length={len} points={[[-6.3,-1.1],[6.3,-1.1],[6.3,-.55],[-6.3,-.55]]} c="#b7a48b"/>
  <Layer length={len} points={[[-6.3,-.55],[-6.3,.76],[-3.8,.76],[-2.02,-.18],[2.02,-.18],[3.8,.76],[6.3,.76],[6.3,-.55]]} c="#9e9989"/>
  <Box p={[0,-.12,0]} d={[len-.25,.24,4.0]} c="#697d7e"/>
  <Gravel z={0} y={-.045} length={len-.4} width={3.8} count={290} size={.07}/>
  {[-1,1].map(k=><group key={k}><Gravel z={k*2.07} y={-.05} length={len-.4} width={.6} count={95} size={.13}/><Gravel z={k*4.9} y={.74} length={len-.4} width={1.8} count={105} size={.10}/>{cover>.01&&<><Box p={[0,cover*.58,k*2.05]} d={[14.6,Math.max(.025,cover*1.16),.95]} c="#a2a08e"/><Gravel z={k*2.1} y={cover*1.16} length={14.5} width={.9} count={130} size={.14}/></>}</group>)}
  {cover>.03&&<><Box p={[0,2.66+cover*.21,-.64]} d={[14.5,Math.max(.025,cover*.42),2.12]} c="#9c9b89"/><Gravel z={-.62} y={2.67+cover*.43} length={14.3} width={2.0} count={220} size={.14}/></>}
 </>;
};
const Winch:React.FC<{x:number;z:number;y:number}>=({x,z,y})=><group position={[x,y,z]}>
 <Box p={[0,.13,0]} d={[.66,.24,.60]} c="#c59435" metal={.25}/>
 <Rod a={[0,.31,-.26]} b={[0,.31,.26]} r={.20} c="#304d58" metal={.58}/>
 {[-1,1].map(k=><Rod key={k} a={[0,.31,k*.24]} b={[0,.31,k*.29]} r={.23} c="#d0a44b" metal={.45}/>)}
 {Array.from({length:7},(_,j)=><mesh key={j} position={[0,.31,-.18+j*.06]}><torusGeometry args={[.20,.012,5,20]}/><meshStandardMaterial color="#b5b8aa" roughness={.5} metalness={.45}/></mesh>)}
 </group>;
const Pontoon:React.FC<{x:number;z:number;y:number}>=({x,z,y})=><group position={[x,y,z]}>
 <Panel p={[0,-.13,0]} d={[5.2,.64,1.28]} c="#365d6a" maps={null}/>
 <Panel p={[0,.235,0]} d={[5.14,.13,1.27]} c="#869896" maps={null}/>
 {[-1,1].map(k=><group key={k}><Box p={[0,.30,k*.62]} d={[5.0,.08,.08]} c={C.amber}/>{[-2.35,-1.2,0,1.2,2.35].map(x=><Rod key={x} a={[x,.32,k*.58]} b={[x,.66,k*.58]} r={.022} c="#c0c9bf"/>)}<Rod a={[-2.35,.66,k*.58]} b={[2.35,.66,k*.58]} r={.022} c="#c0c9bf"/></group>)}
 {[-1,1].map(k=><group key={k}><Winch x={k*1.67} y={.32} z={0}/><Box p={[k*1.67,.94,-.40]} d={[.15,1.23,.15]} c={C.amber}/><Box p={[k*1.67,1.38,0]} d={[.18,.18,1.03]} c={C.amber}/><Rod a={[k*1.67,.35,.44]} b={[k*1.67,1.35,-.39]} r={.047} c="#477582"/><Rod a={[k*1.67,1.32,-.09]} b={[k*1.67,1.32,.10]} r={.12} c="#365b67" metal={.55}/></group>)}
 </group>;
const Tug:React.FC<{x:number;y:number;z:number}>=({x,y,z})=><group position={[x,y,z]}>
 <mesh position={[0,-.15,0]} scale={[1.38,.43,.58]} castShadow><sphereGeometry args={[1,32,16]}/><meshStandardMaterial color="#345f71" metalness={.20} roughness={.5}/></mesh>
 <Panel p={[0,.10,0]} d={[2.0,.17,1.02]} c="#928b74" maps={null}/>
 <Panel p={[.31,.51,0]} d={[.88,.67,.80]} c="#c6d0c9" maps={null}/>
 {[-1,1].map(k=><group key={k}>{[.03,.3,.57].map(a=><Box key={a} p={[a,.62,k*.405]} d={[.21,.22,.024]} c="#355464" metal={.3}/>)}{[-.9,-.47,0,.47,.9].map(a=><Rod key={a} a={[a,.22,k*.46]} b={[a,.42,k*.46]} r={.018} c="#d0d8cb"/>)}<Rod a={[-.9,.42,k*.46]} b={[.9,.42,k*.46]} r={.019} c="#d0d8cb"/></group>)}
 <Panel p={[.31,.89,0]} d={[1,.12,.89]} c="#e2b453" maps={null}/>
 <Rod a={[.18,.92,0]} b={[.18,1.48,0]} r={.026} c="#d4d7c9"/>
 <Rod a={[.18,1.32,-.27]} b={[.18,1.32,.27]} r={.022} c="#d4d7c9"/>
 <Winch x={-.68} y={.19} z={0}/>
 </group>;
const Dredger:React.FC<{s:State}>=({s})=>{
 const bucketY=1.1+.45*ease(s.u/.5);
 return <group>
 <Pontoon x={-2.5} z={-2.8} y={SEA}/>
 <Box p={[-2.6,SEA+.65,-2.8]} d={[1.35,.76,1.05]} c="#b9c5c0"/>
 <Box p={[-2.05,SEA+1.2,-2.8]} d={[.72,.52,.83]} c="#d7a83f"/>
 {[-1,1].map(k=><group key={k}><Rod a={[-2.3,SEA+.7,-2.8+k*.27]} b={[.0,SEA+2.1,k*.24]} r={.11} c={C.amber}/><Rod a={[-2.0,SEA+.55,-2.8+k*.27]} b={[.0,SEA+2.1,k*.24]} r={.058} c="#496e76"/></group>)}
 <Rod a={[0,SEA+2.1,0]} b={[0,bucketY+.55,0]} r={.035} c="#53676a"/>
 <Box p={[0,bucketY+.42,0]} d={[.35,.28,.48]} c="#3e606b" metal={.4}/>
 {[-1,1].map(k=><group key={k} position={[0,bucketY,k*.28]} rotation={[k*(.20+.45*(1-ease(s.u/.5))),0,0]}><Panel p={[0,0,0]} d={[.92,.54,.49]} c="#64777a" maps={null}/>{[-.34,-.17,0,.17,.34].map(a=><Box key={a} p={[a,-.27,k*.23]} d={[.095,.13,.14]} c="#c19c47" metal={.45}/>)}</group>)}
 </group>;
};
const Car:React.FC<{x:number;z:number;c:string;dir?:number}>=({x,z,c,dir=1})=><group position={[x,.48,z]} rotation={[0,dir===1?0:Math.PI,0]}>
 <Panel p={[0,.015,0]} d={[.67,.19,.34]} c={c} maps={null}/><Panel p={[-.05,.145,0]} d={[.36,.15,.29]} c="#3f6470" maps={null}/>
 {[-.21,.21].flatMap(a=>[-.17,.17].map(k=><Rod key={a+':'+k} a={[a,-.075,k-.025]} b={[a,-.075,k+.025]} r={.084} c="#263438" metal={.05}/>))}
 </group>;
const Water:React.FC<{s:State}>=({s})=>{
 if(s.i===1)return null;
 const surface=s.i===0||s.i===2||s.i===3||s.i===4||s.i===7;
 return <>
 {surface&&<><mesh rotation={[-Math.PI/2,0,0]} position={[0,SEA,-7.0]} renderOrder={3}><planeGeometry args={[38,12]}/><meshStandardMaterial color="#438ca7" opacity={.55} transparent depthWrite={false} roughness={.35} metalness={.12} side={THREE.DoubleSide} envMapIntensity={.45}/></mesh>
 <Rod a={[-19,SEA,-1.0]} b={[19,SEA,-1.0]} r={.024} c="#82bdca" metal={0}/>
 {Array.from({length:15},(_,j)=><group key={j} position={[(j%5-2)*5.8,SEA+.014,-3.2-Math.floor(j/5)*3]}><mesh><boxGeometry args={[2.7,.012,.026]}/><meshBasicMaterial color="#c5dce0" transparent opacity={.29} depthWrite={false}/></mesh></group>)}
 </>}
 </>;
};
const Cam:React.FC<{s:State}>=({s})=>{
 const {camera}=useThree();const k=cameraFor(s);
 useLayoutEffect(()=>{const c=camera as THREE.PerspectiveCamera;c.fov=k.fov;c.near=.08;c.far=130;c.position.set(...k.pos);c.lookAt(...k.target);c.updateProjectionMatrix();c.updateMatrixWorld(true)},[camera,k.fov,...k.pos,...k.target]);return null;
};
export const World:React.FC<{s:State;maps:SurfaceMaps}>=({s,maps})=>{
 const map=maps.diff;const {scene}=useThree();
 useLayoutEffect(()=>{const previous=scene.environment,oldIntensity=scene.environmentIntensity;scene.environment=maps.hdr;scene.environmentIntensity=.52;return()=>{scene.environment=previous;scene.environmentIntensity=oldIntensity;};},[scene,maps]);
 const {i,u,m}=s;
 const isDock=i===1,join=i===5||i===6;
 const showOld=i===0||i>=4,showNew=i!==2;
 const cut=i===0||i===1||i>=5;
 const center=i===1?0:i===0||i===7?3.6:s.nx,yy=i===1?1.45:i===0||i===7?1.325:s.y;
 return <>
 <Cam s={s}/><color attach="background" args={[isDock?'#b8cbd5':i===3?'#aecbd4':'#94b4bf']}/><fog attach="fog" args={[isDock?'#b8cbd5':'#94b4bf',38,100]}/>
 <hemisphereLight args={['#ecf5ff','#777d71',.84]}/><ambientLight intensity={.15}/>
 <directionalLight position={[-16,31,19]} color="#fff0d7" intensity={1.8} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={.1} shadow-camera-far={100} shadow-bias={-.0004} shadow-normalBias={.025}/>
 <directionalLight position={[14,19,-16]} color="#b8d9f3" intensity={.65}/>
 <Ground s={s} map={map}/>
 {i===2&&<Dredger s={s}/>}
 {(i===0||i===7)&&<><Car x={-5.4+3.2*m} z={.78} c="#d2a44a"/><Car x={1.0+3.8*m} z={.78} c="#547b88"/><Car x={4.9-2.8*m} z={-.78} c="#d0d4c8" dir={-1}/></>}
 {showOld&&<Tube x={-3.6} y={1.325} cut={i>=5||i===0} sealed={i!==0&&i!==7} map={map} maps={maps} endFade={i===7?0:1}/>}
 {showNew&&<Tube x={center} y={yy} cut={cut} sealed={i!==0&&i!==7} frontSeal={join} compression={i===6?ease((u-.17)/.68):0} map={map} maps={maps} endFade={i===7?0:1}/>}
 {i===3&&<><Tug x={center+5.8} y={SEA+.03} z={.15}/><Rod a={[center+L/2,yy+.85,0]} b={[center+4.95,SEA,.15]} r={.024} c="#e7d5a1"/></>}
 {i===4&&[-1,1].map(k=><group key={k}><Pontoon x={center} y={SEA+.12} z={k*2.1}/>{[-1,1].map(a=><Rod key={a} a={[center+a*1.67,SEA+1.32,k*2.1]} b={[center+a*2.8,yy+HEIGHT/2+.1,k*1.02]} r={.029} c="#decba6"/>)}</group>)}
 {(i===5||i===6)&&(()=>{const left=-.24,right=center-L/2+.24,gap=right-left,remain=i===5?1:Math.max(.025,1-ease((u-.12)/.62)),h=(HEIGHT-.56)*remain;return <><Box p={[(left+right)/2,.29+h/2,0]} d={[gap,h,WIDTH-.57]} c="#328eae" alpha={.60}/>{i===6&&<><Box p={[center-L/2+.25,2.83,1.17]} d={[.48,.32,.42]} c="#467e8b" metal={.40}/><Rod a={[(left+right)/2,.42,1.13]} b={[(left+right)/2,2.84,1.13]} r={.043} c="#408a9b"/><Rod a={[(left+right)/2,2.84,1.13]} b={[center-L/2+.25,2.84,1.17]} r={.045} c="#408a9b"/><Rod a={[center-L/2+.49,2.84,1.17]} b={[center-L/2+1.1,2.84,1.17]} r={.05} c="#408a9b"/></>}</>;})()}
 {i===7&&<group position={[0,.32,0]}><Box p={[-4+8*m,.26,.78]} d={[.76,.40,.55]} c="#d6a657" metal={.23}/><Box p={[-4+8*m+.12,.5,.78]} d={[.34,.18,.46]} c="#577e89"/></group>}
 <Water s={s}/>
 <EffectComposer multisampling={0} enableNormalPass={false}><N8AO aoRadius={.45} intensity={.95} distanceFalloff={.55}/></EffectComposer>
 </>;
};
