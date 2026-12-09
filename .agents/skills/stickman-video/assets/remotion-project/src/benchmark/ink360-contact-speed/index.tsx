import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {AbsoluteFill,Audio,Composition,cancelRender,continueRender,delayRender,registerRoot,staticFile,useCurrentFrame,useVideoConfig} from "remotion";
import * as T from "three";
import {actor} from "../ink360-minute/core";
import {createWorld,makeEnvironment} from "../ink360-minute/scene";
import {frameState,Runtime,Timeline,clipTimeline,COUNT} from "./director";
import {createDetails,Detail} from "./details";
import measuredTimeline from "../ink360-minute/timeline.json";

type Props={timeline:Timeline;audioPath:string;silent?:boolean;captions?:boolean};
type RenderRuntime=Runtime&{renderer:T.WebGLRenderer;detail:Detail};
async function loadMaterials(){
 const entries=await (await fetch(staticFile("ink360/manifest.json"))).json() as {asset:string;type:string;file:string}[];
 const loader=new T.TextureLoader();
 async function make(id:string,repeatX:number,repeatY:number){
  const get=async(kind:string)=>{const e=entries.find(x=>x.asset===id&&x.type===kind);if(!e)throw Error("Missing verified texture "+id+"/"+kind);const map=await loader.loadAsync(staticFile("ink360/"+e.file));map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeatX,repeatY);map.anisotropy=4;if(kind==="diff")map.colorSpace=T.SRGBColorSpace;return map};
  const [map,normalMap,roughnessMap]=await Promise.all([get("diff"),get("nor_gl"),get("rough")]);return new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.95,normalScale:new T.Vector2(.55,.55)});
 }
 const [paving,brick]=await Promise.all([make("brick_pavement",16,3.3),make("brick_wall_001",1.4,2)]);return {paving,brick};
}
const Minute:React.FC<Props>=({timeline,audioPath,silent=false,captions=true})=>{
 const f=useCurrentFrame(),{width,height}=useVideoConfig(),ref=useRef<HTMLCanvasElement>(null),[handle]=useState(()=>delayRender("Ink360 complete world and measured narration")),[rt,setRt]=useState<RenderRuntime|null>(null),released=useRef(false);
 useEffect(()=>{let alive=true,renderer:T.WebGLRenderer|undefined;(async()=>{
  if(timeline.frames!==COUNT||timeline.shots[0].startFrame!==0||timeline.shots.at(-1)!.endFrame!==COUNT)throw Error("Director timeline coverage mismatch");
  const m=await loadMaterials();if(!alive)return;if(!ref.current)throw Error("Missing WebGL canvas");
  renderer=new T.WebGLRenderer({canvas:ref.current,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color("#4788cd");scene.fog=new T.Fog("#aacce4",35,85);scene.environment=makeEnvironment(renderer);scene.environmentIntensity=.42;
  const sun=new T.DirectionalLight("#fff1dc",3.0);sun.position.set(-5,6,4);sun.target.position.set(0,.7,-1);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:34});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;
  const fill=new T.DirectionalLight("#dcecff",.65);fill.position.set(5,4,6);scene.add(sun,sun.target,fill,new T.HemisphereLight("#e6f0ff","#87745f",.85));
  const officeLight=new T.PointLight("#ffe3b3",11,8,2);officeLight.position.set(.2,2.5,-6.3);scene.add(officeLight);
  const world=createWorld(scene,m),courier=actor(scene),supervisor=actor(scene,"supervisor"),detail=createDetails(scene,world);scene.updateMatrixWorld(true);
  setRt({scene,world,courier,supervisor,detail,renderer,camera:new T.PerspectiveCamera(39,width/height,.035,80)});
 })().catch(e=>{if(alive)cancelRender(e instanceof Error?e:new Error(String(e)))});return()=>{alive=false;renderer?.dispose()}},[width,height,timeline]);
 useLayoutEffect(()=>{if(!rt)return;try{
  const qa=frameState(rt,f,timeline);rt.renderer.render(rt.scene,rt.camera);
  console.log("INK_MINUTE_POSE",JSON.stringify(qa));
  if(!released.current||f%30===0){const gl=rt.renderer.getContext(),pixels=new Uint8Array(width*height*4),bins=new Set<number>();gl.finish();gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);for(let i=0;i<pixels.length;i+=76)bins.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));let sum=0,sum2=0,n=0;for(let i=0;i<pixels.length;i+=76){const y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];sum+=y;sum2+=y*y;n++}const std=Math.sqrt(Math.max(0,sum2/n-(sum/n)**2));if(bins.size<12||std<6||rt.renderer.info.render.triangles<500)throw Error("Empty or blocked scene frame: bins="+bins.size+" lumaStd="+std);console.log("INK_MINUTE_FRAME",JSON.stringify({frame:f,colorBins:bins.size,drawCalls:rt.renderer.info.render.calls,triangles:rt.renderer.info.render.triangles}));}
  if(!released.current){released.current=true;continueRender(handle)}
 }catch(e){cancelRender(e instanceof Error?e:new Error(String(e)))}}
 ,[rt,f,width,height,handle,timeline]);
 const cap=timeline.captions.find(([start,end])=>f/30>=start&&f/30<end),words=cap?.[2].split(" ")??[];
 return <AbsoluteFill style={{backgroundColor:"#4788cd"}}>
  <canvas ref={ref} width={width} height={height} style={{display:"block",width:"100%",height:"100%"}}/>
  {!silent&&<Audio src={staticFile(audioPath)}/>}
  {captions&&cap&&<div style={{position:"absolute",bottom:height*.074,left:width*.055,right:width*.055,textAlign:"center",fontFamily:"Arial, sans-serif",fontWeight:900,fontSize:width*.063,lineHeight:1.12,letterSpacing:-width*.001,color:"#fffefa",WebkitTextStroke:`${width*.0022}px #261722`,paintOrder:"stroke fill",textShadow:`0 ${width*.004}px ${width*.002}px #261722`}}>
   {words.map((word,i)=><span key={i} style={{color:i===words.length-1?"#ffe763":"#fffefa"}}>{i?" ":""}{word}</span>)}
  </div>}
 </AbsoluteFill>
};
const defaults:Props={timeline:clipTimeline(measuredTimeline as Timeline),audioPath:"ink360-contact-speed/mix.wav",silent:false,captions:true};
const Root:React.FC=()=> <>
 <Composition id="Ink360ContactSpeedPreview" component={Minute} width={432} height={768} fps={30} durationInFrames={COUNT} defaultProps={defaults}/>
 <Composition id="Ink360ContactSpeedNative" component={Minute} width={1080} height={1920} fps={30} durationInFrames={COUNT} defaultProps={defaults}/>
</>;
registerRoot(Root);
