import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {AbsoluteFill,Audio,Composition,cancelRender,continueRender,delayRender,registerRoot,staticFile,useCurrentFrame,useVideoConfig} from "remotion";
import * as T from "three";
import {actor} from "./core";
import {createCafe} from "./world";
import {makeEnvironment} from "../ink360-minute/scene";
import {frameState,Runtime,Timeline,loadPlan} from "./rig";
import measured from "./timeline.json";
type Props={timeline:Timeline;audioPath:string;silent?:boolean;captions?:boolean};
type RR=Runtime&{renderer:T.WebGLRenderer};
async function materials(){const entries=await (await fetch(staticFile("ink360/manifest.json"))).json(),loader=new T.TextureLoader();
 async function make(id:string,x:number,y:number){const load=async(kind:string)=>{const e=entries.find((n:any)=>n.asset===id&&n.type===kind);if(!e)throw Error("missing material "+id+"/"+kind);const t=await loader.loadAsync(staticFile("ink360/"+e.file));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=8;if(kind==="diff")t.colorSpace=T.SRGBColorSpace;return t};const [map,normalMap,roughnessMap]=await Promise.all([load("diff"),load("nor_gl"),load("rough")]);return new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.9,normalScale:new T.Vector2(.38,.38)});}
 const [paving,brick]=await Promise.all([make("brick_pavement",8,2),make("brick_wall_001",2,2)]);return {paving,brick};}
const Film:React.FC<Props>=({timeline,audioPath,silent=false,captions=true})=>{
 const f=useCurrentFrame(),{width,height}=useVideoConfig(),ref=useRef<HTMLCanvasElement>(null),[handle]=useState(()=>delayRender("Cafe film geometry and verified measured motion")),[rt,setRt]=useState<RR|null>(null),released=useRef(false);
 useEffect(()=>{let alive=true,renderer:T.WebGLRenderer|undefined;(async()=>{
  if(timeline.frames!==measured.frames||timeline.shots[0].startFrame!==0||timeline.shots.at(-1)!.endFrame!==timeline.frames)throw Error("timeline mismatch");
  const [mat,plan]=await Promise.all([materials(),fetch(staticFile("ink360-wrong-thief/motion-plan.json")).then(r=>{if(!r.ok)throw Error("Missing preflight motion plan");return r.json()})]);
  if(!alive||!ref.current)return;
  renderer=new T.WebGLRenderer({canvas:ref.current,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color("#b7c9d1");scene.fog=new T.Fog("#c7d6db",28,80);scene.environment=makeEnvironment(renderer);scene.environmentIntensity=.43;
  const sun=new T.DirectionalLight("#fff0d9",2.65);sun.position.set(-4.6,6.2,4.8);sun.target.position.set(0,.65,-.2);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:32});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00017;sun.shadow.normalBias=.016;
  scene.add(sun,sun.target,new T.HemisphereLight("#edf4ff","#806c58",1.0));
  const fill=new T.DirectionalLight("#d8e5f2",.52);fill.position.set(5,4,5);scene.add(fill);
  for(const x of [-2,0,2]){const light=new T.PointLight("#ffd6a0",5.6,6,2);light.position.set(x,2.52,-.45);scene.add(light);}
  const world=createCafe(scene,mat),courier=actor(scene,"courier"),supervisor=actor(scene,"supervisor"),barista=actor(scene,"barista");const runtime={scene,world,courier,supervisor,barista,timeline,renderer,camera:new T.PerspectiveCamera(43,width/height,.055,80)};
  scene.updateMatrixWorld(true);loadPlan(runtime,plan);setRt(runtime);
 })().catch(e=>{if(alive)cancelRender(e instanceof Error?e:new Error(String(e)))});return()=>{alive=false;renderer?.dispose()}},[timeline,width,height]);
 useLayoutEffect(()=>{if(!rt)return;try{const qa=frameState(rt,f,timeline);rt.renderer.render(rt.scene,rt.camera);
 if(f%30===0||!released.current){const gl=rt.renderer.getContext(),pixels=new Uint8Array(width*height*4),bins=new Set<number>();gl.finish();gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let sum=0,sq=0,n=0;for(let i=0;i<pixels.length;i+=76){bins.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));const y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];sum+=y;sq+=y*y;n++;}const std=Math.sqrt(Math.max(0,sq/n-(sum/n)**2));console.log("CAFE_FRAME",JSON.stringify({frame:f,key:qa.key,bins:bins.size,std,triangles:rt.renderer.info.render.triangles}));if(bins.size<10||std<5||rt.renderer.info.render.triangles<500)throw Error("Empty scene at "+f);}
 if(!released.current){released.current=true;continueRender(handle);}
 }catch(e){cancelRender(e instanceof Error?e:new Error(String(e)))}},[rt,f,timeline,width,height,handle]);
 const caption=timeline.captions.find(([a,b])=>f/30>=a&&f/30<b),words=caption?.[2].split(" ")??[];
 return <AbsoluteFill style={{background:"#b7c9d1"}}><canvas ref={ref} width={width} height={height} style={{display:"block",width:"100%",height:"100%"}}/>{!silent&&<Audio src={staticFile(audioPath)}/>}
 {captions&&caption&&<div style={{position:"absolute",bottom:height*.075,left:width*.055,right:width*.055,textAlign:"center",fontFamily:"Arial, sans-serif",fontWeight:900,fontSize:width*.062,lineHeight:1.12,color:"#fffefa",WebkitTextStroke:width*.0022+"px #261722",paintOrder:"stroke fill",textShadow:"0 2px 3px #261722"}}>{words.map((word,i)=><span key={i} style={{color:i===words.length-1?"#ffe763":"#fffefa"}}>{i?" ":""}{word}</span>)}</div>}
 </AbsoluteFill>;
};
const defaults:Props={timeline:measured as Timeline,audioPath:"ink360-wrong-thief/mix.wav"};
const Root:React.FC=()=> <><Composition id="WrongThiefPreview" component={Film} width={432} height={768} fps={30} durationInFrames={measured.frames} defaultProps={defaults}/><Composition id="WrongThiefNative" component={Film} width={1080} height={1920} fps={30} durationInFrames={measured.frames} defaultProps={defaults}/></>;
registerRoot(Root);
