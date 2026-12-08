import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {AbsoluteFill,Audio,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from "remotion";
import * as T from "three";
import {actorArt,worldArt} from "./art-direction";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {beat,cameraFor,choreography,createActor,makeLabels,type Timeline,type Actor,type Label} from "./motion";
type Props={timeline:Timeline;frames:number;audioPath:string};
type Runtime={renderer:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera;clerk:Actor;boss:Actor;labels:Label[]};
const names=["dispatch-art-comparison.glb","clerk.glb","supervisor.glb"];
function check(r:T.WebGLRenderer,w:number,h:number){const gl=r.getContext(),buf=new Uint8Array(4),colors=new Set<number>();gl.finish();for(let x=1;x<18;x++)for(let y=1;y<30;y++){gl.readPixels(Math.floor(w*x/18),Math.floor(h*y/30),1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);colors.add((buf[0]>>4)*256+(buf[1]>>4)*16+(buf[2]>>4));}if(colors.size<15||r.info.render.calls<40)throw Error("Blank or incomplete frame "+colors.size);}
const Video:React.FC<Props>=({timeline,audioPath})=>{
 const frame=useCurrentFrame(),{width,height}=useVideoConfig(),canvas=useRef<HTMLCanvasElement>(null),[handle]=useState(()=>delayRender("Load real GLB assets and render first frame")),[runtime,setRuntime]=useState<Runtime|null>(null),released=useRef(false);
 useEffect(()=>{
  let alive=true,r:T.WebGLRenderer|undefined;
  (async()=>{
   if(!canvas.current)throw Error("Missing canvas");
   const loader=new GLTFLoader(),[world,cl,boss]=await Promise.all(names.map(n=>loader.loadAsync(staticFile("independent-motion/"+n))));
   if(!alive)return;
   const baked:T.Object3D[]=[];world.scene.traverse(o=>{if(o.name.startsWith("Baked__"))baked.push(o);});if(baked.length<40)throw Error("Missing old static actors");baked.forEach(o=>o.removeFromParent());
   const scene=new T.Scene();scene.background=new T.Color("#b5c9d9");scene.add(world.scene);
   scene.add(new T.HemisphereLight("#e1ecff","#ae937d",.75));
   world.scene.traverse(o=>{
    if((o as T.Mesh).isMesh){const m=o as T.Mesh;m.castShadow=true;m.receiveShadow=true;}
    if((o as T.DirectionalLight).isDirectionalLight){const l=o as T.DirectionalLight;l.intensity=2.8;l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.05,far:45});l.shadow.camera.updateProjectionMatrix();l.shadow.bias=-.00015;l.shadow.normalBias=.015;}
    if((o as T.PointLight).isPointLight){const l=o as T.PointLight;l.intensity=6;l.decay=2;}
   });
   actorArt(cl.scene);actorArt(boss.scene);worldArt(world.scene);
   const ca=createActor(cl.scene),ba=createActor(boss.scene);scene.add(ca.group,ba.group);scene.updateMatrixWorld(true);
   const labels=makeLabels(world.scene);
   r=new T.WebGLRenderer({canvas:canvas.current,antialias:true,preserveDrawingBuffer:true,alpha:false});r.setSize(width,height,false);r.setPixelRatio(1);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.08;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
   console.log("MOTION_ASSETS_READY",JSON.stringify({clerk:ca.skinCount,boss:ba.skinCount,bakedRemoved:baked.length,labels:labels.length}));
   setRuntime({renderer:r,scene,camera:new T.PerspectiveCamera(45,width/height,.05,80),clerk:ca,boss:ba,labels});
  })().catch(e=>{if(alive)cancelRender(e instanceof Error?e:new Error(String(e)))});
  return()=>{alive=false;r?.dispose()};
 },[width,height]);
 useLayoutEffect(()=>{
  if(!runtime)return;
  try{
   const d=choreography(timeline,frame,runtime.clerk,runtime.boss,runtime.labels),c=cameraFor(d.index,d.u,runtime.clerk.group.position);
   runtime.camera.position.copy(c.p);runtime.camera.lookAt(c.q);runtime.camera.fov=c.fov;runtime.camera.updateProjectionMatrix();runtime.camera.updateMatrixWorld(true);
   runtime.scene.updateMatrixWorld(true);runtime.renderer.render(runtime.scene,runtime.camera);
   if(frame%12===0||!released.current)check(runtime.renderer,width,height);
   if(Object.keys(d.contacts).length||frame%15===0)console.log("MOTION_QA",JSON.stringify({frame,...d}));
   if(!released.current){released.current=true;continueRender(handle);}
  }catch(e){cancelRender(e instanceof Error?e:new Error(String(e)));}
 },[runtime,frame,timeline,width,height,handle]);
 const sec=frame/30,caption=timeline.captions.find(([a,b])=>sec>=a&&sec<b)?.[2]??"";
 const {index}=beat(timeline,frame);
 return <AbsoluteFill style={{backgroundColor:"#b5c9d9"}}><canvas ref={canvas} width={width} height={height} style={{display:"block",width:"100%",height:"100%"}}/>
 {audioPath&&<Audio src={staticFile(audioPath)}/>}
 <div style={{position:"absolute",left:65,right:65,bottom:index===2?300:315,textAlign:"center",fontFamily:"Arial, sans-serif",fontWeight:900,fontSize:77,lineHeight:1.06,color:"white",WebkitTextStroke:"8px #1a1717",paintOrder:"stroke fill",textShadow:"0 3px 3px #101010"}}>{caption}</div></AbsoluteFill>;
};
const dummy:Props={frames:30,audioPath:"",timeline:{fps:30,duration:1,shots:[{key:"rush",start:0,end:1,line:"",speech_start:0,speech_end:1}],captions:[],voice:"placeholder for Remotion metadata only"}};
const Root:React.FC=()=> <Composition id="DispatchMotionGate" component={Video} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={dummy} calculateMetadata={({props})=>{if(props.timeline.shots.length!==5||props.frames!==Math.round(props.timeline.duration*30))throw Error("Expected five measured cues and frame count");return {durationInFrames:props.frames,props}}}/>;
registerRoot(Root);
