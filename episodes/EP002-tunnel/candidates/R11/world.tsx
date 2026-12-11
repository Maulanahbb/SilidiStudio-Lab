import React,{useLayoutEffect,useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {EffectComposer,N8AO} from '@react-three/postprocessing';
import {gasketDimensions,macroSeal} from './joint-clearance';
import {State,V,L,WIDTH,HEIGHT,SEA,cameraFor,ease,mix,mouldOpen,wallX,bucketY,bucketClose,soilRemoved,bedFill,detailGap,drain,wallRemoval,dockParkX,grabX,pipeX,pipeY,delivery,dockColumns,dismantle} from './model';

const C={concrete:'#c1c5bf',dark:'#425e67',cut:'#d2c8ad',steel:'#416d78',amber:'#d6a03d',rubber:'#25383c',sand:'#aa9c83',rock:'#868c83'};
export type SurfaceMaps={diff:THREE.Texture;normal:THREE.Texture;rough:THREE.Texture;hdr:THREE.Texture;grabJaw:THREE.Group;grabHead:THREE.Group;dredger:THREE.Group};
const Panel:React.FC<{p:V;d:V;c:string;maps:SurfaceMaps|null}>=({p,d,c,maps})=>{const geometry=useMemo(()=>new RoundedBoxGeometry(...d,3,Math.min(.055,...d.map(x=>x*.18))),[...d]);return <mesh position={p} geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={c} roughness={.84} envMapIntensity={.48} map={null} normalMap={maps?.normal??null} normalScale={new THREE.Vector2(.14,.14)} roughnessMap={maps?.rough??null}/></mesh>;};
export const Box:React.FC<{p:V;d:V;c:string;metal?:number;rough?:number;alpha?:number;map?:THREE.Texture|null}>=({p,d,c,metal=0,rough=.8,alpha=1,map=null})=><mesh position={p} castShadow={alpha===1} receiveShadow><boxGeometry args={d}/><meshStandardMaterial color={c} roughness={Math.max(.62,rough)} metalness={Math.min(.58,metal)} envMapIntensity={.40} transparent={alpha<1} opacity={alpha} depthWrite={alpha===1} map={null}/></mesh>;
export const Rod:React.FC<{a:V;b:V;r?:number;c?:string;metal?:number}>=({a,b,r=.035,c=C.steel,metal=.4})=>{
 const [p,q,len]=useMemo(()=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av);return [av.clone().add(bv).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),d.length()]},[...a,...b]);return len<.001?null:<mesh position={p} quaternion={q} castShadow><cylinderGeometry args={[r,r,len,16]}/><meshStandardMaterial color={c} metalness={Math.min(.58,metal)} roughness={.70} envMapIntensity={.40}/></mesh>;
};
// One extruded closed gasket profile per material, instead of four coplanar corner strips.
// All dimensions illustrative; same compression endpoints as R09.
function ringGeometry(outerW:number,outerH:number,innerW:number,innerH:number,depth:number){
 const shape=new THREE.Shape();
 shape.moveTo(-outerW/2,-outerH/2);shape.lineTo(outerW/2,-outerH/2);shape.lineTo(outerW/2,outerH/2);shape.lineTo(-outerW/2,outerH/2);shape.closePath();
 const hole=new THREE.Path();
 hole.moveTo(-innerW/2,-innerH/2);hole.lineTo(-innerW/2,innerH/2);hole.lineTo(innerW/2,innerH/2);hole.lineTo(innerW/2,-innerH/2);hole.closePath();shape.holes.push(hole);
 const geo=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false,curveSegments:1});
 geo.translate(0,0,-depth/2);geo.rotateY(Math.PI/2);return geo;
}
const Seal:React.FC<{x:number;compression?:number;bright?:boolean}>=({x,compression=0,bright=false})=>{
 const thick=mix(.16,.09,compression);
 const dims=gasketDimensions(WIDTH,HEIGHT);
 const rubber=useMemo(()=>ringGeometry(dims.rubber.outerW,dims.rubber.outerH,dims.rubber.innerW,dims.rubber.innerH,1),[]);
 const guide=useMemo(()=>ringGeometry(dims.guide.outerW,dims.guide.outerH,dims.guide.innerW,dims.guide.innerH,.045),[]);
 return <group position={[x-thick/2,0,0]}>
  <mesh geometry={rubber} scale={[thick,1,1]} castShadow receiveShadow><meshStandardMaterial color={C.rubber} roughness={.96} envMapIntensity={.18}/></mesh>
  {bright&&<mesh geometry={guide} position={[.07,0,0]} receiveShadow><meshStandardMaterial color={C.amber} roughness={.90} metalness={.16} envMapIntensity={.24}/></mesh>}
 </group>;
};
const EndWall:React.FC<{x:number;fade?:number}>=({x,fade=1})=>{const rim=useMemo(()=>ringGeometry(WIDTH-.54,HEIGHT-.54,WIDTH-.74,HEIGHT-.74,.06),[]);return <group position={[x,0,0]}>
 <Box p={[0,0,0]} d={[.11,HEIGHT-.55,WIDTH-.54]} c="#346474" metal={.42} alpha={fade}/>
 <mesh geometry={rim} position={[.065,0,0]} castShadow={fade===1} receiveShadow><meshStandardMaterial color="#d6ad56" metalness={.20} roughness={.88} transparent={fade<1} opacity={fade} depthWrite={fade===1}/></mesh>
 {[-1,1].flatMap(k=>Array.from({length:8},(_,j)=><mesh key={'bolt'+k+'-'+j} position={[.13,k*(HEIGHT/2-.35),-1.23+j*.35]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.035,.035,.035,10]}/><meshStandardMaterial color="#d3d9d2" metalness={.58} roughness={.60}/></mesh>))}
 {[-1,0,1].map(k=><Box key={k} p={[.075,0,k*.92]} d={[.12,HEIGHT-.56,.11]} c="#72919b" metal={.5} alpha={fade}/>)}
 {[-1,1].map(k=><Box key={k} p={[.08,k*.63,0]} d={[.14,.095,WIDTH-.55]} c="#72919b" metal={.5} alpha={fade}/>)}
  {/* Rigid, small front fasteners and bearing plates for the frontal detail view. */}
 {fade>.99&&[-.94,0,.94].map(z=><group key={'face-fastener'+z}>{[-.65,.65].map(y=><group key={y}>
  <Box p={[.165,y,z]} d={[.034,.19,.19]} c="#9aaeb0" metal={.48}/>
  <mesh position={[.189,y,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.035,.035,.036,12]}/><meshStandardMaterial color="#d3d9cd" metalness={.55} roughness={.60}/></mesh>
 </group>)}</group>)}
 </group>;};
export const Tube:React.FC<{x:number;y:number;cut?:boolean;sealed?:boolean;frontSeal?:boolean;compression?:number;map:THREE.Texture|null;maps?:SurfaceMaps|null;endFade?:number;assemblyTint?:number}>=({x,y,cut=false,sealed=true,frontSeal=false,compression=0,map,maps=null,endFade=1,assemblyTint=0})=>{
 const wall=.30,roof=cut?1.81:WIDTH,roofZ=cut?-(WIDTH-roof)/2:0;
 const surface=assemblyTint>0?new THREE.Color(C.concrete).lerp(new THREE.Color('#8bbab9'),assemblyTint).getStyle():C.concrete;
 return <group position={[x,y,0]}>
 <Panel p={[0,-HEIGHT/2+wall/2,0]} d={[L,wall,WIDTH]} c={surface} maps={maps}/>
 <Panel p={[0,HEIGHT/2-wall/2,roofZ]} d={[L,wall,roof]} c={surface} maps={maps}/>
 <Panel p={[0,0,-WIDTH/2+wall/2]} d={[L,HEIGHT-2*wall,wall]} c={surface} maps={maps}/>
 <Panel p={[0,cut?-.93:0,WIDTH/2-wall/2]} d={[L,cut?.24:HEIGHT-2*wall,wall]} c={cut?C.cut:surface} maps={maps}/>
 <Panel p={[0,0,0]} d={[L,HEIGHT-2*wall,.20]} c="#8b999b" maps={maps}/>
 {cut&&<><Box p={[0,HEIGHT/2-wall/2,roofZ+roof/2+.012]} d={[L-.08,wall-.035,.027]} c={C.cut}/><Box p={[0,-.80,WIDTH/2-wall/2]} d={[L-.08,.035,wall]} c={C.cut}/></>}
 {/* Cast segment joints, bevels, drainage/utility details and continuous lighting in cutaway. */}
 {[-2.4,-1.2,0,1.2,2.4].map(a=><group key={'joint'+a}>
  <Box p={[a,HEIGHT/2+.010,roofZ]} d={[.032,.028,roof-.08]} c="#697d81"/>
  <Box p={[a,0,-WIDTH/2-.009]} d={[.032,HEIGHT-.09,.024]} c="#6b8080"/>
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
 <Box p={[0,-HEIGHT/2+wall+.078,k*.77+.47]} d={[L-.2,.025,.048]} c="#e9dab3"/>
 {Array.from({length:7},(_,j)=><Box key={j} p={[-2.85+j*.95,-HEIGHT/2+wall+.078,k*.77]} d={[.48,.022,.066]} c="#e7e7d8"/>)}
 {/* Roof seams authored once above. */}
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
  <Box p={[-2,-.36,0]} d={[22,.7,12]} c="#a5ada7"/>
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
  {[-1,1].map(k=><group key={k}><Gravel z={k*2.07} y={-.05} length={len-.4} width={.6} count={95} size={.13}/><Gravel z={k*4.9} y={.74} length={len-.4} width={1.8} count={105} size={.10}/>{cover>0&&<><Box p={[0,cover*.58,k*2.05]} d={[14.6,Math.max(.001,cover*1.16),.95]} c="#a2a08e"/><Gravel z={k*2.1} y={cover*1.16} length={14.5} width={.9} count={130} size={.14*ease(cover/.13)}/></>}</group>)}
  {cover>0&&<><Box p={[0,2.66+cover*.21,-.64]} d={[14.5,Math.max(.001,cover*.42),2.12]} c="#9c9b89"/><Gravel z={-.62} y={2.67+cover*.43} length={14.3} width={2.0} count={220} size={.14*ease(cover/.13)}/></>}
 </>;
};
// Stable, layered port and ocean context. The near half is cut away for mechanism readability.
const PortBackdrop:React.FC<{dry?:boolean}>=({dry=false})=><group position={[0,dry?0:SEA-.18,dry?-10:-23]}>
 <Box p={[0,-.42,0]} d={[51,.8,13]} c="#9b9d92"/>
 <Box p={[0,.035,3.9]} d={[50,.07,1.8]} c="#53676d"/>
 {Array.from({length:7},(_,i)=><group key={i} position={[-21+i*6.8,0,-1.2]}>
  <Box p={[0,1.05,0]} d={[5.4,2.1,4.6]} c={['#b1b8b1','#929fa0','#c0b9a7'][i%3]}/>
  <Box p={[0,2.18,0]} d={[5.62,.25,4.84]} c="#627b85"/>
  {[-1.5,0,1.5].map(x=><Box key={x} p={[x,.75,2.31]} d={[.95,1.38,.035]} c="#526b75"/>)}
 </group>)}
 {[-13,-5,7,16].map(x=><group key={x} position={[x,0,4.8]}>
  {[-.78,.78].map(k=><group key={k}><Rod a={[k,0,-.6]} b={[k,3.7,-.6]} r={.105} c="#bf9135"/><Rod a={[k,0,.65]} b={[k,3.7,.65]} r={.105} c="#bf9135"/>{[0,1.1,2.2].map(y=><Rod key={y} a={[k,y,-.6]} b={[k,y+1.2,.65]} r={.035} c="#c99d3e"/>)}</group>)}
  <Box p={[0,3.7,0]} d={[2.1,.25,1.6]} c="#d1a13f"/><Rod a={[0,3.75,0]} b={[1.2,5.35,-.8]} r={.12} c="#caa342"/><Rod a={[1.2,5.35,-.8]} b={[1.2,3.2,-.8]} r={.024} c="#556d74"/>
 </group>)}
 {Array.from({length:12},(_,j)=><Box key={j} p={[-22+j*3.9,.39,2.4]} d={[2.2,.74,.88]} c={['#71868a','#bd8f50','#a2a5a0','#527b85'][j%4]}/>)}
 </group>;
const OceanStage:React.FC<{s:State}>=({s})=>{
 const wall=useMemo(()=>{const g=new THREE.PlaneGeometry(52,SEA+1.3,1,16),a=g.attributes.position;const colors:number[]=[];for(let i=0;i<a.count;i++){const k=(a.getY(i)+(SEA+1.3)/2)/(SEA+1.3);const c=new THREE.Color('#21516a').lerp(new THREE.Color('#75bdc9'),k);colors.push(c.r,c.g,c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return g},[]);
 const surface=useMemo(()=>{const g=new THREE.PlaneGeometry(56,39,70,36);const a=g.attributes.position;for(let j=0;j<a.count;j++){const x=a.getX(j),z=a.getY(j);a.setZ(j,.028*Math.sin(x*1.1+z*.86)+.013*Math.sin(z*2.1-x*.58))}g.computeVertexNormals();return g},[]);
 if(s.i===1)return <PortBackdrop dry/>;
 return <>
  <mesh geometry={wall} position={[0,(SEA-1.3)/2,-6.7]}><meshBasicMaterial vertexColors side={THREE.DoubleSide} fog={false}/></mesh>
  <mesh geometry={surface} rotation={[-Math.PI/2,0,0]} position={[0,SEA,-26.2]} receiveShadow><meshStandardMaterial color="#4a9bb0" roughness={.58} metalness={.10} envMapIntensity={.40} side={THREE.DoubleSide}/></mesh>
  <Box p={[0,SEA-.035,-6.63]} d={[52,.05,.085]} c="#91c8cc"/>
  <PortBackdrop/>
 </>;
};
const DockAction:React.FC<{s:State}>=({s})=>{
 const off=1.90+1.05*mouldOpen(s),wx=wallX(s),park=dockParkX(s);
 return <group>
  {/* Illustrative rear-supported runway, no foreground legs in the critical corridor. */}
  {dockColumns.map(([x,_,z])=><group key={x}>
   <Panel p={[x,.13,z]} d={[1.22,.26,1.10]} c="#65767d" maps={null}/>
   {[-.19,.19].map(dx=><group key={dx}>
    {[-.19,.19].map(dz=><Rod key={dz} a={[x+dx,.24,z+dz]} b={[x+dx,5.75,z+dz]} r={.077} c="#d5a13d"/>)}
    {Array.from({length:6},(_,j)=><group key={j}><Rod a={[x+dx,.30+j*.85,z-.19]} b={[x+dx,1.15+j*.85,z+.19]} r={.036} c="#c29742"/><Rod a={[x+dx,.30+j*.85,z+.19]} b={[x+dx,1.15+j*.85,z-.19]} r={.036} c="#c29742"/></group>)}
   </group>)}
   {[-.19,.19].map(dz=><group key={dz}>{Array.from({length:6},(_,j)=><Rod key={j} a={[x-.19,.30+j*.85,z+dz]} b={[x+.19,1.15+j*.85,z+dz]} r={.036} c="#c29742"/>)}</group>)}
   <Panel p={[x,5.7,-2.1]} d={[.46,.42,5.30]} c="#d4a13d" maps={null}/>
   <Rod a={[x,3.95,z]} b={[x,5.53,-1.15]} r={.115} c="#bd9040"/>
   <Box p={[x,5.72,0]} d={[.7,.55,.64]} c="#6b858d" metal={.45}/>
  </group>)}
  <Panel p={[.8,5.62,0]} d={[12.4,.30,.34]} c="#526f7a" maps={null}/>
  {[-1,1].map(k=><Box key={k} p={[.8,5.62+k*.16,0]} d={[12.4,.045,.52]} c="#708991" metal={.32}/>)}
  {Array.from({length:15},(_,j)=><Box key={j} p={[-5+j*.8,5.62,.19]} d={[.045,.23,.032]} c="#b3beb7"/>)}
  <>
   <group position={[park,1.40,off]}>
    <Panel p={[0,0,0]} d={[7.15,2.38,.16]} c="#557b87" maps={null}/>
    {Array.from({length:7},(_,j)=><Box key={j} p={[-3.18+j*1.06,0,.13]} d={[.11,2.32,.17]} c="#cba04b" metal={.38}/>)}
    {[-.86,0,.86].map(y=><Box key={y} p={[0,y,.17]} d={[7.1,.11,.14]} c="#789ca4"/>)}
    {[-2.65,2.65].map(x=><group key={x}><Box p={[x,-1.27,.15]} d={[.62,.24,.43]} c="#54747c"/><Rod a={[x-.18,-1.38,-.04]} b={[x-.18,-1.38,.34]} r={.10} c="#34464b"/><Rod a={[x+.18,-1.38,-.04]} b={[x+.18,-1.38,.34]} r={.10} c="#34464b"/></group>)}
   </group>
   <Rod a={[-11.3,.035,3.0]} b={[3.7,.035,3.0]} r={.035} c="#52676b"/>
   <Rod a={[-11.3,.035,3.34]} b={[3.7,.035,3.34]} r={.035} c="#52676b"/>
  </>
  <>
   <group position={[0,1.45,0]}><EndWall x={-3.37}/><EndWall x={wx}/></group>
   <Box p={[wx,5.41,0]} d={[.51,.25,.65]} c="#405b65" metal={.5}/>
   {[-.65,.65].map(z=><Rod key={z} a={[wx,5.29,z]} b={[wx,2.55,z]} r={.024} c="#48575a"/>)}
   <Box p={[wx,2.59,0]} d={[.18,.14,1.54]} c="#c79a3e"/>
  </>
 </group>;
};
const Winch:React.FC<{x:number;z:number;y:number}>=({x,z,y})=><group position={[x,y,z]}>
 <Box p={[0,.13,0]} d={[.66,.24,.60]} c="#c59435" metal={.25}/>
 <Rod a={[0,.31,-.26]} b={[0,.31,.26]} r={.187} c="#304d58" metal={.48}/>
 {[-1,1].map(k=><Rod key={k} a={[0,.31,k*.24]} b={[0,.31,k*.29]} r={.23} c="#d0a44b" metal={.45}/>)}
 {Array.from({length:7},(_,j)=><mesh key={j} position={[0,.31,-.18+j*.06]}><torusGeometry args={[.200,.017,8,40]}/><meshStandardMaterial color="#899b99" roughness={.76} metalness={.28} envMapIntensity={.35}/></mesh>)}
 </group>;
const Pontoon:React.FC<{x:number;z:number;y:number}>=({x,z,y})=><group position={[x,y,z]}>
 <Panel p={[0,-.13,0]} d={[5.2,.64,1.28]} c="#365d6a" maps={null}/>
 <Panel p={[0,.235,0]} d={[5.14,.13,1.27]} c="#869896" maps={null}/>
 {[-1,1].map(k=><group key={k}><Box p={[0,.30,k*.62]} d={[5.0,.08,.08]} c={C.amber}/>{[-2.35,-1.2,0,1.2,2.35].map(x=><Rod key={x} a={[x,.32,k*.58]} b={[x,.66,k*.58]} r={.027} c="#b6c4bf"/>)}<Rod a={[-2.35,.66,k*.58]} b={[2.35,.66,k*.58]} r={.027} c="#b6c4bf"/></group>)}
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
// Dynamic bed is a continuous, irregular surface, not a disappearing rectangular plug.
// Terrain volume changes only below the grab footprint; no new random data per frame.
const ExcavationBed:React.FC<{s:State;maps:SurfaceMaps}>=({s,maps})=>{
 const geometry=useMemo(()=>{const g=new THREE.PlaneGeometry(22,12.6,88,64);g.rotateX(-Math.PI/2);return g},[]);
 const removed=soilRemoved(s),bed=bedFill(s);
 const col=useMemo(()=>new Float32Array(geometry.attributes.position.count*3),[geometry]);
 useLayoutEffect(()=>{const a=geometry.attributes.position;for(let j=0;j<a.count;j++){
  const x=a.getX(j),z=a.getZ(j),d=Math.abs(z);
  const rough=.035*Math.sin(x*3.4+z*1.7)+.021*Math.cos(x*8.8-z*4.3)+.018*Math.sin(x*15+z*9.2);
  const bank=.78*ease((d-1.9)/2.1);
  const footprint=Math.max(0,1-(x/1.2)**2-(z/1.65)**2);
  const plug=.52*footprint**1.4*(1-removed);
  const fill=.13*bed*ease(footprint*3);
  const y=.015+bank+rough+plug+fill;
  a.setY(j,y);
  const c=new THREE.Color('#8e9b94').lerp(new THREE.Color('#b0a18b'),ease((d-1.4)/2.2)).lerp(new THREE.Color('#a38e70'),Math.min(1,footprint*(1-removed)*1.3));
  c.multiplyScalar(.94+.06*Math.sin(x*7+z*5));col[j*3]=c.r;col[j*3+1]=c.g;col[j*3+2]=c.b;
 }a.needsUpdate=true;geometry.setAttribute('color',new THREE.BufferAttribute(col,3));geometry.computeVertexNormals();},[geometry,col,removed,bed]);
 return <><Layer length={22} points={[[-6.3,-1.85],[6.3,-1.85],[6.3,-1.10],[-6.3,-1.10]]} c="#707c76"/><Layer length={22} points={[[-6.3,-1.1],[6.3,-1.1],[6.3,-.18],[-6.3,-.18]]} c="#a59a85"/>
 <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors side={THREE.DoubleSide} normalMap={maps.normal} normalScale={new THREE.Vector2(.22,.22)} roughness={.97} envMapIntensity={.26}/></mesh>
 {[-1,1].map(k=><group key={k}><Gravel z={k*2.35} y={.14} length={21.7} width={.62} count={125} size={.11}/><Gravel z={k*4.9} y={.79} length={21.7} width={1.65} count={170} size={.09}/></group>)}
 </>;
};
const Glb:React.FC<{asset:THREE.Group}>=({asset})=>{const o=useMemo(()=>asset.clone(true),[asset]);return <primitive object={o}/>;};
const Dredger:React.FC<{s:State;maps:SurfaceMaps}>=({s,maps})=>{
 const by=bucketY(s),closed=bucketClose(s),removed=soilRemoved(s),bed=bedFill(s);
 const open=.84*(1-closed),gx=grabX(s),px=pipeX(s),py=pipeY(s),flow=delivery(s);
 return <group>
  <group position={[gx,0,0]}>
  <group position={[-2.5,SEA,-2.8]}><Glb asset={maps.dredger}/></group>
  <Rod a={[-.09,SEA+2.1,0]} b={[-.09,by+.84,0]} r={.025} c="#53676a"/>
  <Rod a={[.09,SEA+2.1,0]} b={[.09,by+.84,0]} r={.025} c="#53676a"/>
  <group position={[0,by,0]}>
   <Glb asset={maps.grabHead}/>
   {[-1,1].map(k=><group key={k} position={[0,0,k*.12]} rotation={[-k*open,0,0]}><group rotation={[0,k<0?Math.PI:0,0]}><Glb asset={maps.grabJaw}/></group></group>)}
   {closed>.4&&<group position={[0,-.47,0]} scale={[removed,removed,removed]}>{Array.from({length:24},(_,j)=><mesh key={j} position={[(j%6-2.5)*.17,-.045+Math.floor(j/6)*.08,Math.sin(j*2.39)*.19]} rotation={[j*.6,j*.3,0]} scale={[.13,.10,.12]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={j%2?'#9f8b6f':'#b8a385'} roughness={.98}/></mesh>)}</group>}
  </group>
  </group>
  {/* Both pieces of equipment persist through the old cut. The grab leaves to
      the left and the separate delivery vessel approaches from the right. */}
  <group position={[px,0,0]}>
   <Pontoon x={1.4} y={SEA} z={-4.2}/>
   <Rod a={[1.4,SEA+.46,-3.8]} b={[0,SEA+.46,-1.1]} r={.18} c="#527781"/>
   <Rod a={[0,SEA+.46,-1.1]} b={[0,py,-.2]} r={.18} c="#527781"/>
   <Box p={[0,py+.07,-.2]} d={[.44,.28,.48]} c="#d0a249"/>
   {flow>0&&Array.from({length:54},(_,j)=>{const t=((s.frame+j*7)%100)/100,scale=flow*ease(t/.12)*ease((1-t)/.12);return <mesh key={j} position={[.24*Math.sin(j*2.1)*(1+t),.18+(1-t)*(py-.20),-.2+.24*Math.cos(j*3)*(1+t)]} rotation={[j+t,j*.6,0]} scale={[.071*scale,.054*scale,.061*scale]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={j%3===0?'#b3af98':'#7d918b'} roughness={.96}/></mesh>})}
  </group>
  {bed>0&&Array.from({length:7},(_,j)=><group key={j} position={[(j-3)*.26+.15,0,.2]} scale={[1,Math.max(.015,ease((bed-j*.075)/.4)),1]}><Gravel z={0} y={.16} length={.28} width={2.15} count={38} size={.09}/></group>)}
 </group>;
};
const Car:React.FC<{x:number;z:number;c:string;dir?:number}>=({x,z,c,dir=1})=><group position={[x,.48,z]} rotation={[0,dir===1?0:Math.PI,0]}>
 <Panel p={[0,.015,0]} d={[.67,.19,.34]} c={c} maps={null}/><Panel p={[-.05,.145,0]} d={[.36,.15,.29]} c="#3f6470" maps={null}/>
 {[-.21,.21].flatMap(a=>[-.17,.17].map(k=><Rod key={a+':'+k} a={[a,-.075,k-.025]} b={[a,-.075,k+.025]} r={.084} c="#263438" metal={.05}/>))}
 </group>;
const Wake:React.FC<{x:number;z:number;frame:number}>=({x,z,frame})=><group position={[x,SEA+.026,z]}>
 {Array.from({length:12},(_,j)=>{const t=((frame*.006+j/12)%1),xx=-.70-2.9*t;return <mesh key={j} position={[xx,0,(j%2?1:-1)*(.11+t*.62)]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.20+.65*t,.045]}/><meshBasicMaterial color="#cde7e4" transparent opacity={.8*ease(t/.13)*ease((1-t)/.18)} depthWrite={false} side={THREE.DoubleSide}/></mesh>})}
 </group>;
// Deliberately magnified schematic; the preceding shot retains actual relative geometry.
const JointDetail:React.FC<{s:State;maps:SurfaceMaps}>=({s,maps})=>{
 const gap=detailGap(s),level=drain(s),height=Math.max(.025,2.02*level);
 return <>
  <Box p={[0,-.14,0]} d={[8,.28,4.8]} c="#7c8f8e"/>
  {[-1,1].map(k=>{const cx=k<0?-1.5:gap+1.5;return <group key={k} position={[cx,1.325,0]}>
   <Panel p={[0,-1.175,0]} d={[3,.30,3.4]} c="#b4b9b2" maps={maps}/>
   <Panel p={[0,1.175,-.9]} d={[3,.30,1.60]} c="#b4b9b2" maps={maps}/>
   <Panel p={[0,0,-1.55]} d={[3,2.05,.30]} c="#b4b9b2" maps={maps}/>
   <Panel p={[0,-.95,1.55]} d={[3,.15,.30]} c="#d4c5a6" maps={maps}/>
   <EndWall x={k<0?1.28:-1.28}/>
  </group>})}
  <Box p={[gap/2,.29+height/2,0]} d={[gap+.38,height,2.84]} c="#238eb5" rough={.35}/>
  <Box p={[gap/2,.29+height+.014,0]} d={[gap+.38,.024,2.84]} c="#a9e7ed"/>
  {[-1,1].map(k=><React.Fragment key={k}>
   {k<0?<Panel p={[gap/2,macroSeal.side.center,k*1.54]} d={[gap,macroSeal.side.height,.22]} c="#233c42" maps={null}/>:<>{[macroSeal.lower,macroSeal.upper].map(({center:y,height})=><Panel key={y} p={[gap/2,y,1.54]} d={[gap,height,.22]} c="#233c42" maps={null}/>)}</>}
   <Panel p={[gap/2,1.325+k*1.23,0]} d={[gap,.18,3.1]} c="#233c42" maps={null}/>
   {k<0?<Box p={[gap+.035,1.325,k*1.43]} d={[.064,2.36,.075]} c="#d5a047"/>:<>{[.32,2.34].map(y=><Box key={y} p={[gap+.035,y,1.43]} d={[.064,.34,.075]} c="#d5a047"/>)}</>}
  </React.Fragment>)}
  <Box p={[gap+.82,2.82,-.49]} d={[.88,.22,.54]} c="#506d77"/>
  <Rod a={[gap+.51,3.02,-.49]} b={[gap+1.12,3.02,-.49]} r={.26} c="#448191" metal={.42}/>
  <Rod a={[gap/2,.45,.95]} b={[gap/2,2.99,.95]} r={.10} c="#79bcca" metal={.2}/>
  <Rod a={[gap/2,2.99,.95]} b={[gap+.55,2.99,.95]} r={.10} c="#79bcca" metal={.2}/>
  <Rod a={[gap+.55,2.99,.95]} b={[gap+.55,2.99,-.49]} r={.10} c="#79bcca" metal={.2}/>
  <Rod a={[gap+1.12,3.02,-.49]} b={[gap+1.85,3.02,-.49]} r={.09} c="#4d8f9e"/>
  {Array.from({length:7},(_,j)=>{const t=(s.frame*.015+j/7)%1;return <mesh key={j} position={[gap/2, .45+t*2.52,1.058]}><sphereGeometry args={[.043,10,7]}/><meshBasicMaterial color="#c4f8ee" transparent opacity={Math.min(1,level*4)*ease(t/.10)*ease((1-t)/.10)} depthWrite={false}/></mesh>})}
 </>;
};
const Burial:React.FC<{s:State}>=({s})=>{
 const f=s.fill,vesselX=mix(-10,-2.8,ease((s.u-.32)/.21))+6*f;
 return <>
 {/* Separate bulkhead sections are translated into the tube and folded down. No shrinking or beat pop. */}
 {[-1,1].map(k=><group key={k}>{[0,1,2].map(j=>{const d=dismantle(s,k,j);return <group key={j} position={d.p} rotation={[0,0,d.angle]}>
   <Panel p={[0,0,0]} d={[.11,2.04,.90]} c="#346474" maps={null}/>
   {[-.34,.34].map(z=><Box key={z} p={[k*.07,0,z]} d={[.09,2.0,.075]} c="#d6ad56" metal={.35}/>)}
   {[-.78,0,.78].map(y=><Box key={y} p={[k*.07,y,0]} d={[.09,.075,.84]} c="#72939a" metal={.35}/>)}
  </group>})}</group>)}
 <Pontoon x={vesselX} z={-1.8} y={SEA}/>
 <Rod a={[vesselX,SEA+.2,-.5]} b={[vesselX,3.35,-.5]} r={.16} c="#567983"/>
 {f>0&&Array.from({length:30},(_,j)=>{const t=((s.frame+j*11)%90)/90,fade=ease(t/.13)*ease((1-t)/.13)*ease(f/.1);return <mesh key={j} position={[vesselX+.26*Math.sin(j*2.1),3.30-t*.54,-.5+.23*Math.cos(j*2.4)]} scale={[.09*fade,.07*fade,.09*fade]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color="#a59d87" roughness={.95}/></mesh>})}
 </>;
};
const Cam:React.FC<{s:State}>=({s})=>{
 const {camera}=useThree();const k=cameraFor(s);
 useLayoutEffect(()=>{const c=camera as THREE.PerspectiveCamera;c.fov=k.fov;c.near=.35;c.far=130;c.position.set(...k.pos);c.lookAt(...k.target);c.updateProjectionMatrix();c.updateMatrixWorld(true)},[camera,k.fov,...k.pos,...k.target]);return null;
};
export const World:React.FC<{s:State;maps:SurfaceMaps}>=({s,maps})=>{
 const map=maps.diff;const {scene}=useThree();
 useLayoutEffect(()=>{const previous=scene.environment,oldIntensity=scene.environmentIntensity;scene.environment=maps.hdr;scene.environmentIntensity=.48;return()=>{scene.environment=previous;scene.environmentIntensity=oldIntensity;};},[scene,maps]);
 const {i,u,m}=s;
 const isDock=i===1,join=i===5||i===6;
 const showOld=i===0||i>=4,showNew=i!==2;
 const cut=i===0||i>=5;const macro=i===6&&s.shot===1;
 const center=i===1?0:i===0||i===7?3.6:s.nx,yy=i===1?1.45:i===0||i===7?1.325:s.y;
 return <>
 <Cam s={s}/><color attach="background" args={[isDock?'#aebdc4':i===3?'#b5d0d7':'#92b4c1']}/><fog attach="fog" args={[isDock?'#b8cbd5':'#94b4bf',38,100]}/>
 <hemisphereLight args={['#ecf5ff','#777d71',.84]}/><ambientLight intensity={.15}/>
 <directionalLight position={[-16,31,19]} color="#fff0d7" intensity={2.05} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={.1} shadow-camera-far={100} shadow-bias={-.0004} shadow-normalBias={.035}/>
 <directionalLight position={[14,19,-16]} color="#b8d9f3" intensity={.65}/>
 <OceanStage s={s}/>
 {macro?<JointDetail s={s} maps={maps}/>:<>
 {i===2?<ExcavationBed s={s} maps={maps}/>:<Ground s={s} map={map}/>}
 {i===1&&<DockAction s={s}/>}
 {i===2&&<Dredger s={s} maps={maps}/>}
 {i===0&&<><Car x={-5.4+3.2*m} z={.78} c="#d2a44a"/><Car x={1.0+3.8*m} z={.78} c="#547b88"/><Car x={4.9-2.8*m} z={-.78} c="#d0d4c8" dir={-1}/></>}
 {showOld&&<Tube x={-3.6} y={1.325} cut={i>=5||i===0} sealed={i!==0&&i!==7} map={map} maps={maps} endFade={i===7?0:1}/>}
 {showNew&&<Tube x={center} y={yy} cut={cut} sealed={i!==0&&i!==1&&i!==7} frontSeal={join} compression={i===6?ease((u-.17)/.68):0} assemblyTint={i===0?ease((u-.48)/.18):0} map={map} maps={maps} endFade={i===7?0:1}/>}
 {i===3&&<><Tug x={center+5.8} y={SEA+.03} z={.15}/><Wake x={center+5.8} z={.15} frame={s.frame}/><Rod a={[center+L/2,yy+.85,0]} b={[center+4.95,SEA,.15]} r={.024} c="#e7d5a1"/></>}
 {i===4&&[-1,1].map(k=><group key={k}><Pontoon x={center} y={SEA+.12} z={k*2.95}/>{[-1,1].map(a=><Rod key={a} a={[center+a*1.67,SEA+1.44,k*2.95]} b={[center+a*2.8,yy+HEIGHT/2+.1,k*1.02]} r={.029} c="#decba6"/>)}</group>)}
 {(i===5||i===6)&&(()=>{const left=-.24,right=center-L/2+.24,gap=right-left,remain=i===5?1:Math.max(.025,1-ease((u-.12)/.62)),h=(HEIGHT-.56)*remain;return <><Box p={[(left+right)/2,.29+h/2,0]} d={[gap,h,WIDTH-.57]} c="#328eae" alpha={.60}/>{i===6&&<><Box p={[center-L/2+.25,2.83,1.17]} d={[.48,.32,.42]} c="#467e8b" metal={.40}/><Rod a={[(left+right)/2,.42,1.13]} b={[(left+right)/2,2.84,1.13]} r={.043} c="#408a9b"/><Rod a={[(left+right)/2,2.84,1.13]} b={[center-L/2+.25,2.84,1.17]} r={.045} c="#408a9b"/><Rod a={[center-L/2+.49,2.84,1.17]} b={[center-L/2+1.1,2.84,1.17]} r={.05} c="#408a9b"/></>}</>;})()}
 {i===7&&<Burial s={s}/>}
 </>}
 <EffectComposer multisampling={4} enableNormalPass={false}><N8AO aoRadius={.43} intensity={.86} distanceFalloff={.55}/></EffectComposer>
 </>;
};
