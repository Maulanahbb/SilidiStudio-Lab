import React,{useMemo,useLayoutEffect,useEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {EffectComposer,N8AO} from '@react-three/postprocessing';
import * as THREE from 'three';
import {State,V,FACE,R,ARC_START,ARC_END,clamp,ease,mix,lerp,sub,norm,robotPose,depositParticle,cameraFor} from './model';
const C={steel:'#95aeb1',steelLight:'#c6d4d4',dark:'#294b52',deep:'#1a363d',amber:'#dba947',mint:'#84c9c4',cyan:'#66b7c9',floor:'#789398',pale:'#d4e0df',oxide:'#cc934c'};
export type Maps={hdr:THREE.Texture;flange:THREE.Group;floor:THREE.Texture};
type BoxProps={p:V;d:V;c:string;metal?:number;rough?:number;map?:THREE.Texture|null;rotation?:V};
const Box:React.FC<BoxProps>=({p,d,c,metal=.25,rough=.72,map=null,rotation=[0,0,0]})=><mesh position={p} rotation={rotation} castShadow receiveShadow><boxGeometry args={d}/><meshStandardMaterial color={c} metalness={metal} roughness={rough} map={map} envMapIntensity={.42}/></mesh>;
const Rod:React.FC<{a:V;b:V;r:number;c:string;r2?:number;metal?:number}>=({a,b,r,c,r2,metal=.35})=>{
 const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av),h=v.length(),p=av.addScaledVector(v,.5),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
 return <mesh position={p} quaternion={q} castShadow receiveShadow><cylinderGeometry args={[r2??r,r,h,24,1]}/><meshStandardMaterial color={c} metalness={metal} roughness={.64} envMapIntensity={.42}/></mesh>;
};
const Ball:React.FC<{p:V;r:number;c:string;scale?:V;metal?:number;detail?:number}>=({p,r,c,scale=[1,1,1],metal=.42,detail=24})=><mesh position={p} scale={scale} castShadow receiveShadow><sphereGeometry args={[r,detail,16]}/><meshStandardMaterial color={c} metalness={metal} roughness={.64} envMapIntensity={.42}/></mesh>;
const Tube:React.FC<{points:V[];radius:number;color:string}>=({points,radius,color})=>{
 const curve=useMemo(()=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),[JSON.stringify(points)]);
 const geo=useMemo(()=>new THREE.TubeGeometry(curve,40,radius,10,false),[curve,radius]);useEffect(()=>()=>geo.dispose(),[geo]);
 return <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.78}/></mesh>;
};
function ringMesh(ri:number,ro:number,y0:number,y1:number,a:number,b:number){
 const n=96,vertices:number[]=[],indices:number[]=[];
 for(let j=0;j<=n;j++){const t=mix(a,b,j/n),c=Math.cos(t),s=Math.sin(t);vertices.push(ri*c,y0,ri*s,ro*c,y0,ro*s,ri*c,y1,ri*s,ro*c,y1,ro*s);}
 const quad=(a:number,b:number,c:number,d:number)=>indices.push(a,b,c,a,c,d);
 for(let j=0;j<n;j++){const i=j*4,k=i+4;quad(i,k,k+2,i+2);quad(i+1,i+3,k+3,k+1);quad(i+2,k+2,k+3,i+3);quad(i,i+1,k+1,k);}
 quad(0,2,3,1);const i=n*4;quad(i,i+1,i+3,i+2);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const Ring:React.FC<{ri:number;ro:number;y0:number;y1:number;a:number;b:number;color:string;rough?:number}>=({ri,ro,y0,y1,a,b,color,rough=.68})=>{
 const g=useMemo(()=>ringMesh(ri,ro,y0,y1,a,b),[ri,ro,y0,y1,a,b]);useEffect(()=>()=>g.dispose(),[g]);
 return <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={color} metalness={.48} roughness={rough} envMapIntensity={.40} side={THREE.DoubleSide}/></mesh>;
};
const Floor:React.FC<{map:THREE.Texture;lab?:boolean}>=({map,lab=false})=><>
 <Box p={[0,-.20,0]} d={[26,.36,26]} c={lab?'#a2b6ba':'#758f94'} map={map} metal={.05} rough={.91}/>
 {[-7,-3.5,3.5,7].map(x=><Box key={x} p={[x,.001,-1]} d={[.035,.014,15]} c="#b0c0bb" metal={0}/>)}
 <Box p={[0,3.1,-6.4]} d={[18,6.2,.28]} c={lab?'#9db2b8':'#54737b'} metal={.05}/>
 {[-7,-3.5,0,3.5,7].map(x=><group key={x}><Box p={[x,3.0,-6.17]} d={[.16,5.7,.18]} c="#344f56"/><Box p={[x,5.50,-4.4]} d={[.15,.14,3.2]} c="#d8e9e2"/></group>)}
 <Box p={[0,5.7,-6.02]} d={[17.5,.20,.25]} c={C.amber}/>
 <Box p={[-8,2.8,-1.0]} d={[.25,5.6,10.4]} c="#607e86"/>
 </>;
const Feeder:React.FC=()=> <group position={[-2.75,0,-.65]}>
 <Box p={[0,.38,0]} d={[1.05,.76,.86]} c={C.deep}/>
 <Box p={[0,1.28,0]} d={[.85,1.02,.75]} c={C.dark}/>
 <Rod a={[0,1.8,0]} b={[0,2.27,0]} r={.20} r2={.43} c={C.steel}/>
 <Rod a={[0,2.27,0]} b={[0,3.0,0]} r={.43} c={C.steel}/>
 <Rod a={[0,3.02,0]} b={[0,3.09,0]} r={.47} c={C.amber}/>
 <Box p={[.03,1.42,.40]} d={[.52,.40,.07]} c="#172c31"/>
 <Box p={[.03,1.45,.445]} d={[.36,.20,.02]} c="#76b4aa"/>
 {[-.24,.24].map(x=><Rod key={x} a={[x,1.1,.42]} b={[x,1.1,.47]} r={.055} c={C.amber}/>)}
 </group>;
const Shop:React.FC<{s:State;maps:Maps}>=({s,maps})=>{
 const {a,b,e}=robotPose(s);const n=s.nozzle,angle=mix(ARC_END,ARC_START,s.progress);
 const f=s.finish,toolY=1.26+1.19*(1-Math.sin(Math.PI*ease(f))),toolX=mix(-2.9,1.0,ease(f));
 return <>
 <Floor map={maps.floor}/>
 {/* Deep industrial set: equipment and enclosure stay behind the working face. */}
 <Box p={[3.8,1.3,-3.9]} d={[1.5,2.6,1.0]} c={C.dark}/>
 <Box p={[3.8,1.65,-3.36]} d={[1.10,1.35,.08]} c="#587982"/>
 {Array.from({length:8},(_,j)=><Box key={j} p={[3.8,1.2+j*.13,-3.31]} d={[.86,.045,.04]} c="#203e46"/>)}
 <Box p={[3.8,2.75,-3.9]} d={[.12,.30,.12]} c={C.amber}/>
 {[-5.4,5.4].map(x=><group key={x}><Box p={[x,1.48,-3.8]} d={[.14,2.96,.14]} c={C.amber}/><Box p={[x,3.0,-4.65]} d={[.17,.17,1.7]} c={C.amber}/><Box p={[x,1.50,-4.7]} d={[.075,2.80,.07]} c={C.dark}/></group>)}
 <Box p={[0,3.0,-5.42]} d={[10.8,.14,.18]} c={C.amber}/>
 <Feeder/>
 <Rod a={[-4.16,.42,-1.7]} b={[-4.16,2.6,-1.7]} r={.28} c="#65858B"/><Rod a={[-4.16,2.6,-1.7]} b={[-4.16,2.8,-1.7]} r={.12} c={C.amber}/>
 <Tube points={[[-4.16,2.8,-1.7],[-3.7,3.4,-2.4],[e[0]+.22,e[1]+.28,e[2]], [b[0]+.22,b[1]+.15,b[2]]]} radius={.054} color="#528EA1"/>
 <Box p={[0,.28,0]} d={[5.05,.56,3.75]} c="#496870"/>
 <Box p={[0,.59,0]} d={[4.90,.06,3.6]} c="#789298" metal={.38}/>
 {[-1,1].map(k=><group key={k}><Box p={[k*2.28,.55,-1.2]} d={[.32,.3,.38]} c={C.amber}/><Box p={[k*2.20,.70,-1.2]} d={[.52,.16,.30]} c="#9fb1b3"/><Rod a={[k*2.3,.70,-1.2]} b={[k*2.3,.91,-1.2]} r={.095} c={C.deep}/></group>)}
 <primitive object={maps.flange}/>
 {/* Back sector nominal metal, front sector recessed. Deposited volume grows behind the nozzle. */}
 <Ring ri={1.105} ro={1.565} y0={1.021} y1={1.197} a={ARC_END+.002} b={ARC_START+Math.PI*2-.002} color="#aebfc0" rough={.50}/>
 <Ring ri={1.105} ro={1.565} y0={1.021} y1={mix(1.225,1.197,f)} a={Math.min(ARC_END-.010,angle+.003)} b={ARC_END-.002} color={f>.98?'#b4c6c7':'#829ea0'} rough={mix(.78,.48,f)}/>
 {/* Robot base and physically connected two-link pose; not an OEM robot simulation. */}
 <Rod a={[0,.15,-3]} b={[0,.65,-3]} r={.67} c={C.deep}/>
 <Rod a={[0,.65,-3]} b={a} r={.39} c={C.amber}/>
 <Ball p={a} r={.42} c={C.dark}/>
 <Rod a={a} b={e} r={.27} r2={.24} c={C.amber}/>
 <Rod a={lerp(a,e,.10)} b={lerp(a,e,.88)} r={.13} c="#eac36d"/>
 <Ball p={e} r={.32} c={C.dark}/>
 <Rod a={e} b={b} r={.23} r2={.16} c={C.amber}/>
 <Ball p={b} r={.23} c={C.deep}/>
 <Rod a={b} b={[n[0],n[1]+.35,n[2]]} r={.19} c={C.steel}/>
 <Rod a={[n[0],n[1]+.35,n[2]]} b={n} r={.18} r2={.10} c={C.steelLight}/>
 <Rod a={[n[0],n[1]+.64,n[2]]} b={[n[0],n[1]+.78,n[2]]} r={.23} c={C.deep}/>
 <Tube points={[[ -2.75,1.9,-.65],[-2.6,3.45,-2.15],[e[0]-.24,e[1]+.30,e[2]], [b[0]-.25,b[1]+.15,b[2]], [n[0]-.17,n[1]+.61,n[2]]]} radius={.059} color="#203a42"/>
 {/* Deterministic, finite-lived visible powder particles; no flame or sparks. */}
 {Array.from({length:30},(_,j)=>{const t=((s.frame+j*5)%31)/31,fade=ease(t/.12)*ease((1-t)/.12)*s.spray,r=.023*(.72+.36*Math.sin(j*2.6));return <mesh key={j} position={[n[0]+Math.sin(j*2.399)*(.016+t*.084),mix(n[1]-.035,1.205,t),n[2]+Math.cos(j*2.399)*(.016+t*.084)]} scale={Math.max(.0001,fade)}><sphereGeometry args={[r,12,8]}/><meshStandardMaterial color={j%3===0?'#d5e7e7':'#a4babc'} metalness={.42} roughness={.63}/></mesh>})}
 {/* Separate finishing head, shown only in the explicit finishing stage, not nozzle machining. */}
 {s.i===8&&<group>
  <Box p={[toolX,3.40,.90]} d={[.46,.44,.46]} c={C.dark}/>
  <Rod a={[toolX,3.2,.90]} b={[toolX,toolY,.90]} r={.12} c={C.steel}/>
  <Rod a={[toolX,toolY+.09,.90]} b={[toolX,toolY-.06,.90]} r={.26} c={C.steelLight}/>
 </group>}
 </>;
};
const profile:[number,number][]=[[-3.3,.59],[-2.5,.57],[-1.65,.44],[-.72,.25],[.02,.23],[.82,.30],[1.72,.44],[2.65,.59],[3.3,.64]];
function inner(x:number){let i=0;while(i<profile.length-2&&x>profile[i+1][0])i++;return mix(profile[i][1],profile[i+1][1],clamp((x-profile[i][0])/(profile[i+1][0]-profile[i][0])));}
function nozzleGeometry(){
 const pts=[...profile.map(([x,r])=>new THREE.Vector2(r,x)),...profile.slice().reverse().map(([x,r])=>new THREE.Vector2(r+.23,x)),new THREE.Vector2(profile[0][1],profile[0][0])];
 const g=new THREE.LatheGeometry(pts,120,.78,Math.PI*2-1.56);g.rotateZ(-Math.PI/2);return g;
}
function cutFace(phi:number){
 const pts=[...profile.map(([x,r])=>new THREE.Vector2(x,r)),...profile.slice().reverse().map(([x,r])=>new THREE.Vector2(x,r+.23))];
 const g=new THREE.ShapeGeometry(new THREE.Shape(pts));const pos=g.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i),r=pos.getY(i);pos.setXYZ(i,x,-r*Math.sin(phi),r*Math.cos(phi));}g.computeVertexNormals();return g;
}
const Nozzle:React.FC<{s:State}>=({s})=>{
 const shell=useMemo(nozzleGeometry,[]),faceA=useMemo(()=>cutFace(.78),[]),faceB=useMemo(()=>cutFace(Math.PI*2-.78),[]);
 useEffect(()=>()=>{shell.dispose();faceA.dispose();faceB.dispose()},[shell,faceA,faceB]);
 return <>
 <Box p={[0,-1.35,0]} d={[8.3,.24,3.5]} c="#436069"/>
 <Box p={[-2.5,-.93,0]} d={[.55,.72,1.30]} c={C.dark}/>
 <Box p={[2.6,-.93,0]} d={[.55,.72,1.30]} c={C.dark}/>
 <mesh geometry={shell} castShadow receiveShadow><meshStandardMaterial color={C.steel} roughness={.57} metalness={.55} side={THREE.DoubleSide}/></mesh>
 {[faceA,faceB].map((g,i)=><mesh key={i} geometry={g} castShadow receiveShadow><meshStandardMaterial color={C.amber} roughness={.74} metalness={.28} side={THREE.DoubleSide}/></mesh>)}
 <mesh position={[-3.34,0,0]} rotation={[0,Math.PI/2,0]} castShadow receiveShadow><torusGeometry args={[.76,.09,12,96]}/><meshStandardMaterial color={C.deep} roughness={.68} metalness={.43}/></mesh>
 <Rod a={[-2.8,1.35,0]} b={[-2.8,.72,0]} r={.15} c={C.steel}/>
 {Array.from({length:76},(_,j)=>{const t=((s.frame+j*7)%94)/94,x=mix(-3.1,3.55,.35*t+.65*t*t),r=inner(Math.min(3.3,x))*.65,phi=j*2.399+0.1*Math.sin(j),rad=r*(.25+.68*((j*13)%23)/23),fade=ease(t/.065)*ease((1-t)/.08);return <mesh key={j} position={[x,rad*Math.sin(phi),rad*Math.cos(phi)]} scale={Math.max(.0001,fade)}><sphereGeometry args={[j%4===0?.046:.032,12,8]}/><meshStandardMaterial color={j%4===0?'#d8e5df':'#83bcc6'} roughness={.62} metalness={.30}/></mesh>})}
 </>;
};
function roughParticle(){
 const g=new THREE.SphereGeometry(1,64,40),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const r=Math.abs(x)>.95?1:.964+.025*Math.sin(x*8+y*5)*Math.cos(z*9-y*2);p.setXYZ(i,x*r,y*r,z*r);}g.computeVertexNormals();return g;
}
const Micro:React.FC<{s:State}>=({s})=>{
 const g=useMemo(roughParticle,[]);useEffect(()=>()=>g.dispose(),[g]);
 return <>
 <Box p={[1.43,0,0]} d={[1.26,2.75,2.55]} c={C.steel} metal={.50} rough={.64}/>
 <Box p={[1.55,-1.49,0]} d={[2.5,.22,3.0]} c={C.deep}/>
 <Box p={[-.2,-1.70,0]} d={[6.6,.16,3.8]} c="#819a9d"/>
 {Array.from({length:10},(_,j)=><Box key={j} p={[1.0,-1.16+j*.23,-1.283]} d={[.22,.035,.026]} c="#a8babb" metal={.4}/>)}
 <mesh geometry={g} position={s.particle} scale={s.scale} castShadow receiveShadow><meshStandardMaterial color="#c7d6d6" metalness={.52} roughness={.60} envMapIntensity={.45}/></mesh>
 {/* Sparse oxide fragments on a visible contact rim. Separate mesh positions, matte edges. */}
 {Array.from({length:8},(_,j)=>{const t=j*2*Math.PI/8,rad=mix(.48,.98,s.deform),p:V=[s.particle[0]+s.scale[0]*.52-.08*s.crack,Math.sin(t)*rad*.80,Math.cos(t)*rad*.80];return <mesh key={j} position={p} rotation={[t,.12,.18+s.crack*.8]} scale={[.08,.095,.035]}><icosahedronGeometry args={[1,0]}/><meshStandardMaterial color={C.oxide} roughness={.84} metalness={.12}/></mesh>})}
 </>;
};
const Interface:React.FC<{compare?:boolean}>=({compare=false})=>{
 const Piece:React.FC<{x:number;oxide:boolean;small?:boolean}>=({x,oxide,small=false})=><group position={[x,0,0]} scale={small?.72:1}>
  <Box p={[0,-.58,0]} d={[2.6,1.02,1.85]} c="#81999d" metal={.44}/>
  {[-.78,0,.78].map((a,j)=><mesh key={j} position={[a,.43,0]} scale={[.47,.45,.90]} castShadow receiveShadow><sphereGeometry args={[1,32,20]}/><meshStandardMaterial color={j%2?'#acbfc1':'#bdcccc'} metalness={.46} roughness={.63}/></mesh>)}
  <Box p={[0,-.025,0]} d={[2.55,.075,1.82]} c={C.dark} metal={.28}/>
  {oxide&&[-.86,-.13,.58].map((a,j)=><Box key={j} p={[a,.037,.82]} d={[.28+(j===1?.13:0),.07,.14]} c={C.oxide} metal={.06} rough={.86} rotation={[0,0,(j-1)*.11]}/>)}
  <Box p={[0,-1.22,0]} d={[2.9,.16,2.05]} c="#3d5961"/>
 </group>;
 return compare?<><Piece x={-1.55} oxide={false} small/><Piece x={1.55} oxide small/></>:<Piece x={0} oxide/>;
};
const Deposit:React.FC<{s:State}>=({s})=><>
 <Box p={[0,.19,0]} d={[4.05,.49,2.65]} c={C.steel} metal={.45}/>
 <Box p={[0,-.12,0]} d={[4.35,.14,2.95]} c={C.deep}/>
 {/* Fixed pitch keeps illustrative particles separated; each lands before flattening. */}
 {Array.from({length:15},(_,j)=>{const q=depositParticle(j,s);return <mesh key={j} position={q.pos} scale={q.scale} castShadow receiveShadow><sphereGeometry args={[1,28,18]}/><meshStandardMaterial color={j%3===0?'#a7bfc0':'#bdcfd0'} metalness={.43} roughness={.66}/></mesh>})}
 </>;
const Lab:React.FC<{s:State;maps:Maps}>=({s,maps})=><>
 <Floor map={maps.floor} lab/>
 <Box p={[0,.65,0]} d={[5.1,1.3,2.5]} c="#617f88"/>
 <Box p={[0,1.34,0]} d={[5.25,.12,2.62]} c="#b5c7c8"/>
 <Box p={[-1.05,1.43,.36]} d={[1.44,.12,1.0]} c="#8fa7ac"/>
 <Ball p={[-1.05,1.62,.36]} r={.18} c="#c7d5d5"/>
 <Box p={[1.22,2.0,-.25]} d={[1.75,1.25,1.50]} c={C.dark}/>
 <Box p={[1.22,2.03,.535]} d={[1.42,.90,.07]} c="#90afb4"/>
 <Box p={[1.22,2.04,.582]} d={[.91,.58,.025]} c="#314f56"/>
 <Box p={[1.89,2.10,.59]} d={[.15,.44,.07]} c={C.amber}/>
 <Box p={[1.21,2.80,-.25]} d={[1.4,.16,1.2]} c="#7d999f"/>
 {Array.from({length:5},(_,j)=><Box key={j} p={[1.21,2.87,-.65+j*.19]} d={[.78,.025,.055]} c="#334f56"/>)}
 <Box p={[-1.96,1.85,-.65]} d={[.68,.88,.72]} c="#4a6670"/>
 <Box p={[-1.96,2.03,-.265]} d={[.48,.25,.035]} c="#72bbb2"/>
 </>;
const Nano:React.FC<{s:State}>=({s})=><>
 <Box p={[0,-1.50,0]} d={[4.1,.20,2.5]} c={C.deep}/>
 {Array.from({length:48},(_,j)=>{const col=j%8,row=Math.floor(j/8),ordered:V=[(col-3.5)*.43,(row-2.5)*.43,Math.sin((row+col)*Math.PI/2)*.23],v:V=[ordered[0]+.14*Math.sin(j*12.1),ordered[1]+.19*Math.cos(j*7.7),.48*Math.sin(j*4.19)],p=lerp(v,ordered,s.transform);return <Ball key={j} p={p} r={.142} c={j%3===0?'#b2c6c7':C.oxide} detail={20} metal={.10}/>})}
 </>;
const Result:React.FC=()=> <>{[-1.35,1.35].map((x,j)=><group key={x} position={[x,0,0]}>
 <Box p={[0,-1.28,0]} d={[1.95,.24,1.50]} c={C.deep}/>
 <Box p={[0,1.35,0]} d={[1.95,.24,1.50]} c={C.deep}/>
 <Rod a={[-.79,-1.18,-.55]} b={[-.79,1.24,-.55]} r={.07} c="#6c9099"/>
 <Rod a={[.79,-1.18,-.55]} b={[.79,1.24,-.55]} r={.07} c="#6c9099"/>
 <Box p={[0,-.60,0]} d={[.87,1.08,.84]} c="#91a9ad"/>
 <Box p={[0,.60,0]} d={[.87,1.08,.84]} c="#c0cdcf"/>
 <Box p={[0,0,0]} d={[.87,.12,.84]} c={j?C.mint:C.oxide} metal={.12}/>
 <Box p={[0,.99,0]} d={[1.23,.20,1.02]} c="#526f77"/>
 <Box p={[0,-.99,0]} d={[1.23,.20,1.02]} c="#526f77"/>
 </group>)}</>;
const Camera:React.FC<{s:State}>=({s})=>{const {camera}=useThree(),c=cameraFor(s);useLayoutEffect(()=>{const cam=camera as THREE.PerspectiveCamera;cam.position.set(...c.pos);cam.up.set(0,1,0);cam.lookAt(...c.target);cam.fov=c.fov;cam.near=.35;cam.far=100;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)},[camera,c.fov,...c.pos,...c.target]);return null};
export const World:React.FC<{s:State;maps:Maps}>=({s,maps})=>{
 const {scene}=useThree();useLayoutEffect(()=>{const previous=scene.environment,old=scene.environmentIntensity;scene.environment=maps.hdr;scene.environmentIntensity=.45;return()=>{scene.environment=previous;scene.environmentIntensity=old;}},[scene,maps]);
 const shop=s.i<=2||s.i===8||s.i===15,lab=s.i===11,wide=shop||lab;
 return <>
 <Camera s={s}/><color attach="background" args={[wide?'#9fb7bc':'#91a9ad']}/><fog attach="fog" args={[wide?'#9fb7bc':'#91a9ad',wide?23:15,wide?70:45]}/>
 <hemisphereLight args={['#f1f8ff','#758177',.95]}/><ambientLight intensity={.18}/>
 <directionalLight position={[-8,14,9]} color="#fff1db" intensity={2.5} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-near={.2} shadow-camera-far={48} shadow-bias={-.0005} shadow-normalBias={.035}/>
 <directionalLight position={[7,7,-8]} color="#c4e8ff" intensity={.85}/>
 {shop?<Shop s={s} maps={maps}/>:s.i===3?<Nozzle s={s}/>:s.i===4||s.i===5?<Micro s={s}/>:s.i===6||s.i===9?<Interface/>:s.i===7?<Deposit s={s}/>:s.i===10?<Interface compare/>:lab?<Lab s={s} maps={maps}/>:s.i===12?<Nano s={s}/>:<Result/>}
 {!wide&&<Box p={[0,-1.95,0]} d={[18,.14,16]} c="#8fa6a8" metal={0} rough={.90}/>}
 <EffectComposer multisampling={4} enableNormalPass={false}><N8AO aoRadius={.37} intensity={.82} distanceFalloff={.56}/></EffectComposer>
 </>;
};
