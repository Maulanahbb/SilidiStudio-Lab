import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from "remotion";
import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
const names=["G1_01_face","G1_02_profile","G1_03_reverse","G1_04_twoshot"];
type Runtime={renderer:THREE.WebGLRenderer;scene:THREE.Scene;cameras:THREE.PerspectiveCamera[];meshCount:number};
function measure(renderer:THREE.WebGLRenderer,w:number,h:number){
 const gl=renderer.getContext(),p=new Uint8Array(w*h*4);gl.finish();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
 if(gl.getError()!==gl.NO_ERROR)throw Error("GL readback failed");
 let count=0,sum=0,sq=0;const bins=new Set<number>();
 for(let i=0;i<p.length;i+=4*11){const r=p[i],g=p[i+1],b=p[i+2],v=.2126*r+.7152*g+.0722*b;sum+=v;sq+=v*v;count++;bins.add((r>>4)*256+(g>>4)*16+(b>>4));}
 const sd=Math.sqrt(Math.max(0,sq/count-(sum/count)**2));
 if(sd<5||bins.size<16)throw Error("Blank/low-information WebGL frame: "+JSON.stringify({sd,bins:bins.size}));
 return {sd,bins:bins.size};
}
const Gate:React.FC=()=>{
 const index=Math.min(3,useCurrentFrame()),{width,height}=useVideoConfig();
 const canvas=useRef<HTMLCanvasElement>(null);
 const [handle]=useState(()=>delayRender("Wait for actual nonblank Three.js frame"));
 const [runtime,setRuntime]=useState<Runtime|null>(null);
 const released=useRef(false);
 useEffect(()=>{
  let alive=true,renderer:THREE.WebGLRenderer|undefined,root:THREE.Scene|undefined;
  (async()=>{
   if(!canvas.current)throw Error("Missing canvas");
   const g=await new GLTFLoader().loadAsync(staticFile("models/dispatch-art-comparison.glb"));
   if(!alive)return;
   renderer=new THREE.WebGLRenderer({canvas:canvas.current,antialias:true,preserveDrawingBuffer:true,alpha:false});
   renderer.setPixelRatio(1);renderer.setSize(width,height,false);
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
   root=new THREE.Scene();root.background=new THREE.Color("#b5c9d9");root.add(g.scene);
   root.add(new THREE.HemisphereLight("#e0eaff","#9d8e79",1.15));
   let meshCount=0,dirCount=0,pointCount=0;
   root.traverse(o=>{
    if((o as THREE.Mesh).isMesh){
     const m=o as THREE.Mesh;meshCount++;m.frustumCulled=false;m.castShadow=!m.name.includes("Head_Contour");m.receiveShadow=true;
     // Inverted hull uses reversed triangles and the exported single-sided ink.
     if(m.name.includes("Head_Contour")){
      const old=Array.isArray(m.material)?m.material:[m.material];
      for(const mat of old){mat.side=THREE.FrontSide;mat.needsUpdate=true;}
     }
    }
    if((o as THREE.DirectionalLight).isDirectionalLight){
     const l=o as THREE.DirectionalLight;dirCount++;l.intensity=2.4;l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.camera.left=-8;l.shadow.camera.right=8;l.shadow.camera.top=8;l.shadow.camera.bottom=-8;l.shadow.camera.near=.05;l.shadow.camera.far=45;l.shadow.bias=-.00015;l.shadow.normalBias=.015;l.shadow.camera.updateProjectionMatrix();
    }
    // Blender's KHR export uses photometric conversion; calibrate these
    // light intensities for the real-time renderer rather than clip to white.
    if((o as THREE.PointLight).isPointLight){const l=o as THREE.PointLight;pointCount++;l.intensity=pointCount===1?8:5;l.decay=2;}
   });
   if(meshCount<100||dirCount!==1||pointCount!==2)throw Error("Incomplete GLB scene "+JSON.stringify({meshCount,dirCount,pointCount}));
   root.updateMatrixWorld(true);
   const cameras=names.map(name=>{
    const source=g.cameras.find(c=>c.name===name)??g.scene.getObjectByName(name);
    if(!(source instanceof THREE.PerspectiveCamera))throw Error("Missing named camera "+name);
    source.updateWorldMatrix(true,false);
    const c=source.clone();source.getWorldPosition(c.position);source.getWorldQuaternion(c.quaternion);c.aspect=width/height;c.updateProjectionMatrix();c.updateMatrixWorld(true);return c;
   });
   console.log("SCENE_READY",JSON.stringify({meshCount,dirCount,pointCount,cameras:cameras.map(c=>({name:c.name,p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov}))}));
   setRuntime({renderer,scene:root,cameras,meshCount});
  })().catch(e=>{if(alive)cancelRender(e instanceof Error?e:new Error(String(e)))});
  return()=>{alive=false;if(root)root.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh)m.geometry.dispose()});renderer?.dispose();};
 },[width,height]);
 useLayoutEffect(()=>{
  if(!runtime)return;
  try{
   const c=runtime.cameras[index];runtime.scene.updateMatrixWorld(true);c.updateMatrixWorld(true);
   runtime.renderer.render(runtime.scene,c);
   const stats=measure(runtime.renderer,width,height);
   if(runtime.renderer.info.render.calls<30||runtime.renderer.info.render.triangles<1000)throw Error("Missing rendered geometry");
   console.log("ART_FRAME_READY",JSON.stringify({camera:names[index],...stats,drawCalls:runtime.renderer.info.render.calls,triangles:runtime.renderer.info.render.triangles}));
   if(!released.current){released.current=true;continueRender(handle);}
  }catch(e){cancelRender(e instanceof Error?e:new Error(String(e)));}
 },[runtime,index,width,height,handle]);
 return <AbsoluteFill style={{backgroundColor:"#b5c9d9"}}><canvas ref={canvas} width={width} height={height} style={{display:"block",width:"100%",height:"100%"}}/></AbsoluteFill>;
};
const Root:React.FC=()=> <Composition id="DispatchArtGate" component={Gate} width={720} height={1280} fps={30} durationInFrames={4}/>;
registerRoot(Root);
