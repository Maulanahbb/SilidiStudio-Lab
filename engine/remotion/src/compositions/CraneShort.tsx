import React,{useState,useEffect} from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig,interpolate,spring,staticFile,delayRender,continueRender,cancelRender} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {evolvePath} from "@remotion/paths";
import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {RGBELoader} from "three/examples/jsm/loaders/RGBELoader.js";
import {CraneStage,type CraneAssets} from "../episodes/CraneStage";
import {DetailOverlay} from "../episodes/CraneDetailOverlay";
import type {DetailFrame} from "../episodes/CraneDetailTypes";
import {state,total,cuts,ease,type CraneProps} from "../episodes/CraneModel";
const fg="#f5f6ef",mint="#9de5d8",sub="#c5d2d3",gold="#e5b56d";
const C=["MENARA YANG BISA TUMBUH","SATU MODUL BARU","RAHASIA DI PUNCAK","CELAH MENJADI SAMBUNGAN","JALUR BEBAN KEMBALI","TUMBUH BERSAMA GEDUNG"];
const D=["JUMLAH SEGMEN BERTAMBAH","RANGKA PEMANJAT","DORONGAN HIDROLIK","MODUL MASUK KE CELAH","STRUKTUR MENOPANG BEBAN","SATU MODUL DEMI SATU"];
const defsC=["Bukan memanjangkan lengan crane","Kait mengangkat segmen menara","Bagian atas naik dan membuka ruang","Rangka baru bertemu menara lama","Sambungan permanen mengambil alih","Mekanisme dapat diulang sesuai rancangan"];
const defsD=["Panjang menara berubah, lengan tetap","Menuntun bagian atas dan segmen baru","Penopang sementara meneruskan beban","Ruang di bawah bagian atas terisi","Beban diteruskan melalui menara baja","Ilustrasi sistem pemanjat eksternal"];
async function loadAssets():Promise<CraneAssets>{
 const glb=new GLTFLoader(),tex=new THREE.TextureLoader(),rgbe=new RGBELoader(),url=(x:string)=>staticFile("crane-hybrid/"+x);
 const [mast,cage,head,diff,normal,rough,hdr,response,planResponse]=await Promise.all([glb.loadAsync(url("mast.glb")),glb.loadAsync(url("cage.glb")),glb.loadAsync(url("head.glb")),tex.loadAsync(url("concrete-diff.jpg")),tex.loadAsync(url("concrete-normal.jpg")),tex.loadAsync(url("concrete-rough.jpg")),rgbe.loadAsync(url("environment.hdr")),fetch(url("settle.json")),fetch(url("detail-callouts.json"))]);
 if(!response.ok||!planResponse.ok)throw Error("required physics/callout cache unavailable");
 const plan=await planResponse.json() as {frames:(DetailFrame|null)[]};if(!Array.isArray(plan.frames))throw Error("invalid detail plan");
 const b=await response.json() as {hz:number;offsets:number[]};if(b.hz!==120||b.offsets.length!==241)throw Error("invalid physics cache");
 diff.colorSpace=THREE.SRGBColorSpace;normal.colorSpace=THREE.NoColorSpace;rough.colorSpace=THREE.NoColorSpace;
 for(const t of [diff,normal,rough]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=4;t.needsUpdate=true;}
 hdr.mapping=THREE.EquirectangularReflectionMapping;
 for(const g of [mast.scene,cage.scene,head.scene])g.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
 return {mast:mast.scene,cage:cage.scene,head:head.scene,diff,normal,rough,hdr,settle:b.offsets,callouts:plan.frames};
}
const PathDraw:React.FC<{d:string;u:number;c?:string;w?:number}>=({d,u,c=mint,w=3})=><path d={d} {...evolvePath(Math.min(1,Math.max(0,u)),d)} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>;
const MiniMast:React.FC<{x:number;y:number;h:number;opacity?:number}>=({x,y,h,opacity=1})=><g transform={`translate(${x},${y})`} opacity={opacity} stroke={mint} strokeWidth="2.7" fill="none"><path d={`M0 0V${h}H38V0Z M0 0L38 ${h/2}L0 ${h} M38 0L0 ${h/2}L38 ${h}`}/></g>;
const Diagram:React.FC<{scene:number;u:number;variant:"C"|"D";motion:number}>=({scene,u,variant,motion})=>{
 const p=ease(u),b=ease(motion),strong=variant==="D";
 return <svg width="100%" height="103" viewBox="0 0 900 103">
  {(scene===0||scene===5)&&<g>
   {[0,1,2].map(i=><MiniMast key={i} x={18} y={65-i*27} h={27} opacity={.85}/>)}
   <MiniMast x={18} y={11-27*p} h={27} opacity={p}/>
   <PathDraw d="M91 75V16 M82 26L91 16L100 26" u={p} c={gold} w={3.5}/>
   <text x="126" y="36" fill={fg} fontSize="25" fontWeight="700">{scene===0?"TINGGI = JUMLAH SEGMEN":"MODUL + MODUL"}</text><text x="126" y="68" fill={sub} fontSize="19">Bentuk struktur berubah secara bertahap</text>
  </g>}
  {scene===1&&<g>
   <PathDraw d="M28 9H340 M198 9V74" u={p} c={gold}/><MiniMast x={179} y={53-32*b} h={39}/><path d="M198 9V21" stroke={gold} strokeWidth="3"/>
   <text x="370" y="36" fontWeight="700" fontSize="24" fill={fg}>PENGANGKATAN MODUL</text><text x="370" y="66" fill={sub} fontSize="19">Kait crane membawa segmen baru</text>
  </g>}
  {scene===2&&<g>
   <rect x="45" y="52" width="34" height="43" rx="5" fill="#7f9295"/><path d={`M62 54V${43-25*b}M29 ${43-25*b}H95`} stroke={mint} strokeWidth="7" strokeLinecap="round"/>
   <PathDraw d="M131 81V14 M121 25L131 14L141 25" u={p} c={gold} w={3.5}/>
   <text x="180" y="36" fill={fg} fontSize="25" fontWeight="750">HIDROLIK → GERAK NAIK</text><text x="180" y="66" fill={sub} fontSize="19">{strong?"Gaya diteruskan melalui penopang sementara":"Celah terbuka di bawah bagian atas"}</text>
  </g>}
  {scene===3&&<g>
   <MiniMast x={27} y={55} h={38}/><rect x="12" y="3" width="69" height="13" rx="3" fill="#72888d"/>
   <MiniMast x={27+190*(1-b)} y={16} h={39}/>
   <PathDraw d="M265 42H91 M103 32L91 42L103 52" u={p} c={gold}/>
   <text x="310" y="36" fill={fg} fontSize="25" fontWeight="750">MASUK KE RUANG BARU</text><text x="310" y="66" fill={sub} fontSize="19">Rekonstruksi jalur pemasukan</text>
  </g>}
  {scene===4&&<g>
   <MiniMast x={40} y={9} h={42}/><MiniMast x={40} y={51} h={42}/>
   <PathDraw d="M59 6V93 M52 82L59 93L66 82" u={p} c={gold} w={3.5}/>
   <path d="M25 51H94" stroke={mint} strokeWidth="3" opacity={.5+.5*p}/>
   <text x="130" y="36" fill={fg} fontSize="25" fontWeight="750">SAMBUNGAN PERMANEN</text><text x="130" y="66" fill={sub} fontSize="19">Jalur beban melalui struktur baja</text>
  </g>}
 </svg>;
};
export const CraneShort:React.FC<CraneProps>=(p)=>{
 const f=useCurrentFrame(),{fps,width,height}=useVideoConfig(),s=state(f,p),r=cuts(p),local=f-r[s.scene*2],d=p.variant==="D";
 const [a,setA]=useState<CraneAssets|null>(null),[handle]=useState(()=>delayRender("Load verified GLB/PBR/HDR/physics cache",{timeoutInMilliseconds:120000}));
 useEffect(()=>{let alive=true;loadAssets().then(v=>{if(alive)setA(v);}).catch(e=>cancelRender(e));return()=>{alive=false;};},[]);
 useEffect(()=>{if(a){if(a.callouts.length!==total(p)){cancelRender(new Error("callout plan does not match measured timeline"));return;}continueRender(handle);}},[a,handle,p]);
 const u=spring({frame:local,fps,config:{damping:25,stiffness:110,mass:.82},durationInFrames:32}),alpha=interpolate(local,[0,12],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
 return <AbsoluteFill style={{backgroundColor:"#b8cbd5",fontFamily:"Arial,sans-serif"}}>
  {a&&<ThreeCanvas width={width} height={height} dpr={1} shadows gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.02}}><CraneStage frame={f} props={p} assets={a}/></ThreeCanvas>}
  <AbsoluteFill style={{pointerEvents:"none",background:"linear-gradient(180deg,rgba(15,30,36,.90) 0%,rgba(15,30,36,.40) 8%,transparent 16%,transparent 77%,rgba(15,30,36,.47) 84%,rgba(15,30,36,.96) 100%)"}}/>
  {a&&p.variant==="C"&&<DetailOverlay frame={f} plan={a.callouts}/>}
  <div style={{position:"absolute",left:58,right:126,top:72,display:"flex",justifyContent:"space-between",color:fg,fontWeight:800,fontSize:26,letterSpacing:2}}>MADEVERSE <span style={{color:mint,fontSize:20}}>04 / CRANE</span></div>
  <div style={{position:"absolute",left:58,right:126,top:123,display:"flex",gap:7}}>{p.sceneFrames.map((n,i)=>{const t=Math.max(0,Math.min(1,(f-r[i*2]+1)/n));return <div key={i} style={{flex:n,height:4,background:"#677d80",borderRadius:3,overflow:"hidden"}}><div style={{height:4,width:(t*100)+"%",background:mint}}/></div>;})}</div>
  {!(a&&p.variant==="C"&&a.callouts[f])&&<div style={{position:"absolute",left:60,right:126,top:155,color:fg,fontSize:22,fontWeight:650,letterSpacing:1.3}}>{s.scene===0?"BAGAIMANA CRANE BISA TUMBUH?":s.scene===2?"DETAIL SISTEM PEMANJAT":"REKONSTRUKSI PROSES"}</div>}
  <div style={{position:"absolute",left:60,right:126,top:1535,opacity:alpha,overflow:"hidden",color:fg}}>
   <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}><div style={{height:4,width:44*Math.min(1,u),background:gold,borderRadius:3}}/><span style={{fontSize:20,color:mint,fontWeight:800,letterSpacing:2.0}}>TAHAP {String(s.scene+1).padStart(2,"0")} / 06</span></div>
   <div style={{clipPath:`inset(0 ${Math.max(0,1-u)*100}% 0 0)`,fontSize:d?48:51,lineHeight:1.08,fontWeight:900,letterSpacing:-.7}}>{(d?D:C)[s.scene]}</div>
   <div style={{fontSize:25,lineHeight:1.17,color:sub,marginTop:9,opacity:Math.min(1,u)}}>{(d?defsD:defsC)[s.scene]}</div>
   <div style={{marginTop:9}}><Diagram scene={s.scene} u={s.sceneU} variant={p.variant} motion={s.progress(s.scene,s.scene===1||s.scene===4?0:1)}/></div>
  </div>
  <div style={{position:"absolute",left:60,right:126,bottom:73,fontSize:16,color:"#c1cdd0",letterSpacing:1.0,display:"flex",justifyContent:"space-between"}}><span>ILUSTRASI • BUKAN PANDUAN OPERASI</span><span>{Math.round((f+1)/total(p)*100)}%</span></div>
 </AbsoluteFill>;
};
