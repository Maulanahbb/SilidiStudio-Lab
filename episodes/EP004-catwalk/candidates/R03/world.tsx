import React,{useMemo,useEffect,useLayoutEffect,useRef} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer,N8AO} from '@react-three/postprocessing';
import {V,State,TOWER,END,Z,cableY,walkY,mix,lerp,ease,cameraFor,hexPoints,heroWorkerX,gait} from './model';
const C={water:'#407c86',waterLight:'#6c9ba0',concrete:'#9bafb0',steel:'#526f76',dark:'#24454d',gold:'#d6a84c',pale:'#c2d0cf',bank:'#859b83',cyan:'#8cddd7'};
export type Maps={hdr:THREE.Texture;tower:THREE.Group};
const Box:React.FC<{p:V;d:V;c:string;rot?:V;metal?:number;rough?:number}>=({p,d,c,rot=[0,0,0],metal=.17,rough=.77})=><mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={d}/><meshStandardMaterial color={c} roughness={rough} metalness={metal} envMapIntensity={.38}/></mesh>;
const Rod:React.FC<{a:V;b:V;r:number;c:string;r2?:number}>=({a,b,r,c,r2})=>{
 const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av),h=v.length(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
 return <mesh position={av.addScaledVector(bv.clone().sub(av),.5)} quaternion={q} castShadow receiveShadow><cylinderGeometry args={[r2??r,r,h,16,1]}/><meshStandardMaterial color={c} roughness={.74} metalness={.32} envMapIntensity={.35}/></mesh>;
};
type B={p:V;d:V;rot?:number};
const Boxes:React.FC<{items:B[];color:string;metal?:number}>=({items,color,metal=.22})=>{
 const ref=useRef<THREE.InstancedMesh>(null);useLayoutEffect(()=>{if(!ref.current)return;const m=new THREE.Object3D();items.forEach((b,i)=>{m.position.set(...b.p);m.scale.set(...b.d);m.rotation.set(0,0,b.rot??0);m.updateMatrix();ref.current!.setMatrixAt(i,m.matrix)});ref.current.instanceMatrix.needsUpdate=true;ref.current.computeBoundingSphere();},[items]);
 return <instancedMesh ref={ref} args={[undefined,undefined,items.length]} castShadow receiveShadow><boxGeometry args={[1,1,1]}/><meshStandardMaterial color={color} roughness={.78} metalness={metal} envMapIntensity={.34}/></instancedMesh>;
};
const Rope:React.FC<{start?:number;end?:number;z:number;yoff:number;r:number;c:string}>=({start=-END,end=END,z,yoff,r,c})=>{
 const g=useMemo(()=>{const n=128;const xs=Array.from({length:n+1},(_,i)=>mix(start,end,i/n));for(const x of [-TOWER,TOWER])if(x>start&&x<end)xs.push(x);xs.sort((a,b)=>a-b);const curve=new THREE.CatmullRomCurve3(xs.map(x=>new THREE.Vector3(x,cableY(x)+yoff,z)));return new THREE.TubeGeometry(curve,144,r,10,false)},[start,end,z,yoff,r]);useEffect(()=>()=>g.dispose(),[g]);
 return <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={c} roughness={.70} metalness={.40} envMapIntensity={.34}/></mesh>;
};
function Arrow({a,b,color=C.gold}:{a:V;b:V;color?:string}){const u=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(),tip=new THREE.Vector3(...b),base=tip.clone().addScaledVector(u,-.24).toArray() as V;return <><Rod a={a} b={base} r={.047} c={color}/><Rod a={base} b={b} r={.112} r2={0} c={color}/></>}
const Tower:React.FC<{x:number;maps:Maps}>=({x,maps})=>{const obj=useMemo(()=>maps.tower.clone(true),[maps.tower]);return <primitive object={obj} position={[x,0,0]}/>};
const Ship:React.FC<{x:number;z:number;color?:string;yaw?:number;wake?:boolean}>=({x,z,color=C.steel,yaw=0,wake=false})=><group position={[x,.06,z]} rotation={[0,yaw,0]}>
 <Box p={[0,.07,0]} d={[2.8,.24,.83]} c={color}/><Box p={[0,.23,0]} d={[2.43,.10,.76]} c={C.dark}/>
 <Box p={[-.72,.44,0]} d={[.54,.37,.62]} c={C.pale}/><Box p={[-.72,.49,.33]} d={[.38,.13,.035]} c={C.dark}/>
 <Rod a={[-.76,.61,0]} b={[-.76,1.02,0]} r={.022} c={C.gold}/>
 {wake&&[-1,1].map(k=><Rod key={k} a={[-1.42,-.048,k*.35]} b={[-3.50,-.048,k*.79]} r={.018} c="#87b0b2"/>)}
 </group>;
const Landscape:React.FC<{s:State}>=({s})=>{const streaks=useMemo(()=>Array.from({length:65},(_,i)=>({p:[-29+(i*9.73)%58,.002,-18+(i*7.31)%36] as V,d:[.7+(i%4)*.26,.006,.065] as V})),[]);return <>
 <Box p={[0,-.15,0]} d={[120,.28,100]} c={C.water} metal={.02} rough={.95}/>
 <Boxes items={streaks} color="#568c94" metal={0}/>
 {[-1,1].map(k=><group key={k} position={[k*33,0,0]}>
 <Box p={[0,-.04,0]} d={[19,.50,34]} c={C.bank}/>
 <Box p={[-k*6.9,.27,0]} d={[4.8,.56,9.3]} c="#9aa89f"/>
 <Box p={[-k*7.7,.84,0]} d={[2.0,.65,5.5]} c={C.concrete}/>
 <Box p={[-k*6.3,1.1,0]} d={[6.7,.21,3.8]} c="#72888c"/>
 {Array.from({length:8},(_,j)=><Box key={j} p={[k*(j%4)*2.4,1+(j%3)*.6,-9+Math.floor(j/4)*3.2]} d={[1.9,2+(j%3)*1.2,2.2]} c={j%2?'#a0b0ab':'#859d9d'}/>)}
 </group>)}
 <Ship x={2.3} z={3.8+Math.min(s.frame/60,18)*.28} yaw={-Math.PI/2} wake color="#8d8170"/><Ship x={-4} z={-7} yaw={Math.PI/2}/>
 {[-1,1].map(k=><mesh key={k} position={[k*38,-1,-20]} scale={[14,5,10]}><sphereGeometry args={[1,32,20]}/><meshStandardMaterial color="#799790" roughness={.95}/></mesh>)}
 </>};
const N=81,DX=2*END/N;
const Catwalk:React.FC<{s:State;z:number}>=({s,z})=>{
 const floor=s.i!==3,omit=s.i===4&&z>0;
 const items=useMemo(()=>{const slats:B[]=[],posts:B[]=[];for(let j=0;j<N;j++){const x=-END+(j+.5)*DX;const slope=Math.atan2(walkY(x+.04)-walkY(x-.04),.08);if(floor&&!(omit&&j===40)){for(let k=-1;k<=1;k++){let xx=x+k*DX/3;slats.push({p:[xx,walkY(xx),z],d:[DX*.25,.052,.90],rot:slope});}}if(floor&&j%2===0&&!(omit&&j===40))for(const side of [-1,1])posts.push({p:[x,walkY(x)+.18,z+side*.46],d:[.035,.37,.035]});}return {slats,posts}},[floor,omit,z]);
 return <>
 {[-.34,.34].map(k=><Rope key={k} z={z+k} yoff={-.80} r={.042} c={C.dark}/>)}
 {floor&&<>
 <Boxes items={items.slats} color="#789097"/>
 <Boxes items={items.posts} color={C.gold}/>
 {[-.46,.46].map(k=><group key={k}><Rope z={z+k} yoff={-.69} r={.039} c={C.gold}/><Rope z={z+k} yoff={-.36} r={.025} c={C.gold}/></group>)}
 </>}
 </>;
};
const Panel:React.FC<{s:State}>=({s})=>{const y=s.panelY,z=Z;return <>
 <Box p={[0,y,z]} d={[DX*.95,.056,.91]} c={C.steel}/>
 {[-.42,.42].map(k=><Box key={k} p={[0,y+.035,z+k]} d={[DX*.93,.035,.035]} c={C.gold}/>)}
 {[-.12,.12].map(x=><Box key={x} p={[x,y+.037,z]} d={[.035,.029,.82]} c={C.pale}/>)}
 {/* Schematic lifting frame stands on adjacent panels. */}
 {[-.72,.72].map(x=><Rod key={x} a={[x,walkY(x),z-.55]} b={[x,walkY(0)+1.55,z-.55]} r={.056} c={C.gold}/>)}
 <Rod a={[-.72,walkY(0)+1.55,z-.55]} b={[.72,walkY(0)+1.55,z-.55]} r={.067} c={C.gold}/>
 <Rod a={[0,walkY(0)+1.55,z-.55]} b={[0,walkY(0)+1.55,z]} r={.06} c={C.steel}/>
 <Rod a={[0,walkY(0)+1.55,z]} b={[0,y+.32,z]} r={.018} c={C.dark}/>
 {[-.20,.20].map(x=><Rod key={x} a={[0,y+.32,z]} b={[x,y+.06,z]} r={.016} c={C.dark}/>)}
 </>};
const Worker:React.FC<{x:number;z:number;seconds:number}>=({x,z,seconds})=>{
 const y=walkY(x)+.026,bob=.008*(1-Math.cos(2*Math.PI*2*seconds*1.35)),hip=.16+bob;
 return <group position={[x,y,z]}>
 {[-1,1].map((k,j)=>{
  const q=gait(seconds,j),fy=q.lift+.017+walkY(x+q.dx)-walkY(x),zz=k*.043,foot:V=[q.dx,fy,zz],knee:V=[q.dx*.43+.020,(fy+hip)*.5+.006,zz],h:V=[0,hip,zz],arm:V=[-.64*q.dx,.19+bob,k*.085];
  return <group key={k}><Rod a={h} b={knee} r={.025} c="#29454c"/><Rod a={knee} b={foot} r={.023} c="#29454c"/><Box p={[q.dx+.018,fy-.003,zz]} d={[.073,.024,.045]} c="#243b41"/><Rod a={[0,.272+bob,k*.083]} b={arm} r={.019} c="#677d78"/><Rod a={arm} b={[-.93*q.dx,.145+bob,k*.085]} r={.017} c="#a99270"/></group>;
 })}
 <Box p={[0,.225+bob,0]} d={[.095,.139,.155]} c="#e4b64e"/>
 <Box p={[.048,.235+bob,0]} d={[.008,.020,.145]} c="#d9e6d7"/>
 <mesh position={[0,.321+bob,0]}><sphereGeometry args={[.044,20,14]}/><meshStandardMaterial color="#b9a084" roughness={.82}/></mesh>
 <mesh position={[0,.354+bob,0]}><sphereGeometry args={[.056,24,14,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#e8b74a" roughness={.78}/></mesh>
 <Box p={[.015,.351+bob,0]} d={[.118,.012,.118]} c="#e1aa39"/>
 </group>;
};
const Haul:React.FC<{s:State}>=({s})=>{const x=s.haulX,y=cableY(x),z=Z;return <>
 <Rope start={-END} end={x} z={z} yoff={0} r={.075} c="#afc3c4"/>
 <Rope z={z-.20} yoff={.33} r={.024} c={C.dark}/>
 <Box p={[x,y+.25,z-.11]} d={[.42,.29,.39]} c={C.gold}/>
 <Rod a={[x-.17,y+.42,z-.20]} b={[x+.17,y+.42,z-.20]} r={.095} c={C.dark}/>
 <Rod a={[x,y+.17,z]} b={[x,y+.015,z]} r={.03} c={C.dark}/>
 <Arrow a={[x-.52,y+.75,z]} b={[x+.72,y+.75,z]}/>
 </>};
const Deck:React.FC<{x:number;y:number}>=({x,y})=><group position={[x,y,0]}>
 <Box p={[0,0,0]} d={[1.975,.13,4.65]} c={C.steel}/>
 <Box p={[0,-.52,0]} d={[1.975,.12,4.65]} c={C.steel}/>
 <Box p={[0,.081,0]} d={[1.96,.032,4.29]} c="#637c80" metal={.04}/>
 <Box p={[0,-.444,0]} d={[1.96,.03,4.29]} c="#637c80" metal={.04}/>
 {[-2.24,2.24].map(z=><group key={z}><Box p={[0,.14,z]} d={[1.98,.14,.08]} c={C.gold}/><Box p={[0,-.39,z]} d={[1.98,.13,.08]} c={C.gold}/><Rod a={[-.93,-.47,z]} b={[.93,-.045,z]} r={.042} c={C.dark}/><Rod a={[.93,-.47,z]} b={[-.93,-.045,z]} r={.042} c={C.dark}/></group>)}
 {[-1.3,0,1.3].map(z=><Box key={z} p={[0,.106,z]} d={[.78,.009,.035]} c="#d0d7ce"/>)}
 </group>;
const Bridge:React.FC<{s:State;maps:Maps}>=({s,maps})=>{
 const later=s.i>=9,complete=s.i===11;
 return <>
 <Landscape s={s}/><Tower x={-TOWER} maps={maps}/><Tower x={TOWER} maps={maps}/>
 {[-END,END].map(x=><group key={x}><Box p={[x,.73,0]} d={[2.45,1.43,5.4]} c={C.concrete}/><Box p={[x,1.48,0]} d={[2.03,.14,4.5]} c={C.dark}/></group>)}
 {!complete&&[-Z,Z].map(z=><Catwalk key={z} z={z} s={s}/>)}
 {s.i<3&&[0,1.95,4.1].map((dx,j)=><Worker key={j} x={heroWorkerX(s)+dx} z={j===2?-Z:Z} seconds={s.frame/60}/>)}
 {s.i===0&&<Arrow a={[heroWorkerX(s)+.34,walkY(heroWorkerX(s)+.34)+.50,Z-.18]} b={[heroWorkerX(s)+.99,walkY(heroWorkerX(s)+.99)+.50,Z-.18]} color="#8cddd7"/>}
 {s.i===4&&<Panel s={s}/>}
 {s.i===5&&<Haul s={s}/>}
 {later&&<>
 {[-Z,Z].map(z=><Rope key={z} z={z} yoff={0} r={.14} c="#afc3c4"/>)}
 {Array.from({length:13},(_,j)=>{const x=(j-6)*2,y=s.i===9&&j===6?s.deckY:2.28;return <group key={j}><Deck x={x} y={y}/>{[-Z,Z].map(z=><Rod key={z} a={[x,cableY(x)-.10,z]} b={[x,y+.12,z]} r={.034} c={C.dark}/>)}</group>})}
 {s.i===9&&<><Ship x={0} z={0} color="#596c6f"/><Arrow a={[.95,s.deckY+.12,2.52]} b={[.95,s.deckY+1.05,2.52]}/></>}
 {s.i===10&&<>{[-2.5,1.5].map(x=><Arrow key={x} a={[x,2.5,Z+.25]} b={[x,cableY(x)-.15,Z+.25]}/>)}<Arrow a={[-4,cableY(-4)+.2,Z]} b={[-6,cableY(-6)+.2,Z]}/></>}
 </>}
 </>;
};
const WireGroup:React.FC<{s:State;many:boolean}>=({s,many})=>{
 const count=many?374:127,spacing=many?s.compact:.175,r=many?.068:.080,pts=hexPoints(count,spacing),ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{if(!ref.current)return;const o=new THREE.Object3D(),c=new THREE.Color();pts.forEach(([y,z],i)=>{o.position.set(0,y,z);o.rotation.set(0,0,Math.PI/2);o.updateMatrix();ref.current!.setMatrixAt(i,o.matrix);c.set(i%11===0?"#b3c8c8":i%5===0?"#849ca1":"#9eb3b5");ref.current!.setColorAt(i,c);});ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;ref.current.computeBoundingSphere();},[spacing,count]);
 return <>
 <Box p={[0,-2.25,0]} d={[7,.24,6]} c={C.dark}/>
 <instancedMesh ref={ref} args={[undefined,undefined,count]} castShadow receiveShadow><cylinderGeometry args={[r,r,2.30,18,1]}/><meshStandardMaterial color="#ffffff" roughness={.73} metalness={.42} envMapIntensity={.35}/></instancedMesh>
 </>;
};
const Anchor:React.FC=()=> <>
 <Box p={[0,-.15,0]} d={[6.8,.30,4.4]} c={C.dark}/>
 <Box p={[-1.4,.58,0]} d={[2.2,1.14,2.65]} c={C.concrete}/>
 <Box p={[-1.4,1.18,-1.15]} d={[2.2,1.15,.34]} c={C.concrete}/>
 <Box p={[-2.32,1.18,0]} d={[.34,1.14,2.65]} c={C.concrete}/>
 <Box p={[-.20,1.18,0]} d={[.28,1.14,1.55]} c={C.steel}/>
 {[-.42,0,.42].map(z=><group key={z}><Rod a={[2.5,2.0,z*.42]} b={[-.17,1.18,z]} r={.11} c="#a5b9ba"/><Rod a={[-.17,1.18,z]} b={[-.67,1.18,z]} r={.18} r2={.13} c={C.gold}/></group>)}
 <Arrow a={[1.2,2.35,.1]} b={[2.4,2.65,.1]}/>
 </>;
const Camera:React.FC<{s:State}>=({s})=>{const {camera}=useThree(),c=cameraFor(s);useLayoutEffect(()=>{const cam=camera as THREE.PerspectiveCamera;cam.position.set(...c.pos);cam.up.set(0,1,0);cam.lookAt(...c.target);cam.fov=c.fov;cam.near=.35;cam.far=170;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)},[camera,c.fov,...c.pos,...c.target]);return null};
export const World:React.FC<{s:State;maps:Maps}>=({s,maps})=>{
 const {scene}=useThree();useLayoutEffect(()=>{const prev=scene.environment,old=scene.environmentIntensity;scene.environment=maps.hdr;scene.environmentIntensity=.36;return()=>{scene.environment=prev;scene.environmentIntensity=old}},[scene,maps]);
 const macro=s.i>=6&&s.i<=8;
 return <>
 <Camera s={s}/><color attach="background" args={[macro?"#92a9ad":"#b2c6c7"]}/><fog attach="fog" args={[macro?"#92a9ad":"#b2c6c7",macro?15:38,macro?45:110]}/>
 <hemisphereLight args={["#f2f9ff","#879384",1.10]}/><ambientLight intensity={.18}/>
 <directionalLight position={[-18,26,14]} color="#fff0dc" intensity={2.25} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-29} shadow-camera-right={29} shadow-camera-top={29} shadow-camera-bottom={-29} shadow-camera-near={.3} shadow-camera-far={85} shadow-bias={-.00045} shadow-normalBias={.025}/>
 <directionalLight position={[14,12,-12]} color="#c4e9ff" intensity={.75}/>
 {s.i===6?<WireGroup s={s} many={false}/>:s.i===7?<WireGroup s={s} many/>:s.i===8?<Anchor/>:<Bridge s={s} maps={maps}/>}
 <EffectComposer multisampling={4} enableNormalPass={false}><N8AO aoRadius={macro?.28:.44} intensity={.76} distanceFalloff={.58}/></EffectComposer>
 </>;
};
