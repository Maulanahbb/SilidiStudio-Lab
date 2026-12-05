import React from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig,interpolate,spring} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";
import {PoolStage} from "../episodes/PoolStage";
import {state,total,ease,cuts,type PoolProps} from "../episodes/PoolModel";
const titlesC=["DARI TANAH KOSONG","JALUR DI BALIK TANAH","RANGKA BAJA","CANGKANG BETON","FINISHING","AIR MULAI MENGALIR"];
const titlesD=["RUANG UNTUK AIR","SISTEM TERSEMBUNYI","TEKANAN & TARIKAN","STRUKTUR MENAHAN AIR","LAPISAN TERAKHIR","SATU SISTEM BEKERJA"];
const descC=["Bentuk digali sebelum struktur dibuat","Pipa menghubungkan pompa dan filter","Tulangan mengikuti dasar dan dinding","Beton semprot membungkus tulangan","Permukaan dan batu tepi diselesaikan","Dari lubang tanah menjadi kolam"];
const descD=["Air dan tanah sama-sama memberi beban","Jalur keluar dan kembali ke kolam","Baja membantu beton menahan tarik","Perawatan beton mendukung kekuatan","Interior dan tepi membentuk hasil akhir","Air disirkulasikan melalui penyaringan"];
const fg="#f7f8f3",muted="#c3d1d4",accent="#91e3d8",gold="#ffd17b";
const ChapterGraphic:React.FC<{scene:number;u:number;variant:"C"|"D";frame:number}>=({scene,u,variant,frame})=>{
 const t=ease(u),stroke={stroke:accent,fill:"none",strokeWidth:3,strokeLinecap:"round" as const,strokeLinejoin:"round" as const};
 const detail=variant==="D";
 return <svg width="100%" height="115" viewBox="0 0 900 115">
  {scene===0&&<g transform="translate(6,10)">
    <path d="M0 28H130L155 78H298L324 28H455" stroke="#9aa3a0" strokeWidth="3" fill="none"/>
    <path d="M0 28H455" stroke="#728781" strokeWidth="2" strokeDasharray="6 7" opacity=".6"/>
    <path d={`M190 30V${32+43*t}m-7-8 7 8 7-8 M263 30V${32+43*t}m-7-8 7 8 7-8`} {...stroke}/>
    <text x="480" y="39" fill={fg} fontSize="25" fontWeight="700">{detail?"TANAH → RUANG":"GALIAN"}</text><text x="480" y="68" fill={muted} fontSize="19">Rekonstruksi proses</text>
   </g>}
  {(scene===1||scene===5)&&<g transform="translate(3,6)">
    <path d="M44 38H356H629H810V91H44V38" stroke="#617b80" strokeWidth="2.5" fill="none" strokeLinejoin="round"/>
    {Array.from({length:11},(_,i)=>{const k=(frame/170+i/11)%1,l=2*(766+53),d=k*l,x=d<766?44+d:d<819?810:d<1585?810-(d-819):44,y=d<766?38:d<819?38+d-766:d<1585?91:91-(d-1585);return <circle key={i} cx={x} cy={y} r={3.5} fill={i%3===0?gold:accent} opacity={.75}/>;})}
    {[[44,"KOLAM"],[356,"POMPA"],[629,"FILTER"],[810,"KEMBALI"]].map(([x,label],i)=><g key={i}><circle cx={Number(x)} cy="38" r="15" fill="#173138" stroke={accent} strokeWidth="2.5"/><circle cx={Number(x)} cy="38" r="4.2" fill={accent}/><text x={Number(x)} y="13" textAnchor="middle" fill={fg} fontSize="19" fontWeight="700">{label}</text></g>)}
   </g>}
  {scene===2&&<g transform="translate(12,4)">
    <rect x="0" y="8" width="260" height="80" rx="8" fill="#77888b" opacity=".27"/>
    {Array.from({length:8},(_,i)=><path key={i} d={`M${15+i*33} 13V83`} stroke={accent} strokeWidth="3" opacity={.25+.75*ease(t*2-i*.08)}/>)}
    {Array.from({length:4},(_,i)=><path key={i} d={`M9 ${19+i*21}H251`} stroke={accent} strokeWidth="3" opacity={.25+.75*t}/>)}
    <path d="M290 49h52m-12-9 12 9-12 9 M445 49h-52m12-9-12 9 12 9" stroke={gold} fill="none" strokeWidth="3"/>
    <text x="470" y="40" fill={fg} fontWeight="700" fontSize="23">BETON + BAJA</text><text x="470" y="67" fill={muted} fontSize="19">Menahan beban bersama</text>
   </g>}
  {scene===3&&<g transform="translate(8,10)">
    <path d="M10 12V72H240V12" stroke="#73878b" strokeWidth="15" fill="none" strokeLinejoin="round"/>
    <path d="M10 12V72H240V12" stroke={accent} strokeWidth="9" strokeDasharray={`${366*t} 366`} fill="none" strokeLinejoin="round"/>
    <path d="M276 42H329m-10-8 10 8-10 8" {...stroke}/><text x="355" y="34" fontSize="24" fontWeight="700" fill={fg}>BENTUK → RAWAT</text><text x="355" y="65" fill={muted} fontSize="19">Beton berkembang kekuatannya</text>
   </g>}
  {scene===4&&<g transform="translate(7,9)">
    <path d="M4 72H288V90H4Z" fill="#919a97"/><path d="M4 53H288V71H4Z" fill="#cee3dd"/><path d="M4 31H288V52H4Z" fill={accent} opacity={.4+.6*t}/>
    {Array.from({length:9},(_,i)=><path key={i} d={`M${4+i*35.5} 31V52`} stroke="#193940" strokeWidth="2"/>)}
    <text x="325" y="40" fontSize="24" fontWeight="700" fill={fg}>LAPISAN PERMUKAAN</text><text x="325" y="68" fill={muted} fontSize="19">Ilustrasi susunan material</text>
   </g>}
 </svg>;
};
export const PoolShort:React.FC<PoolProps>=(props)=>{
 const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig(),s=state(frame,props),d=props.variant==="D",ranges=cuts(props);
 const sceneLocal=frame-ranges[s.scene*2],reveal=spring({frame:sceneLocal,fps,config:{damping:24,stiffness:105,mass:.8},durationInFrames:35}),inAlpha=interpolate(sceneLocal,[0,14],[0,1],{extrapolateRight:"clamp",extrapolateLeft:"clamp"}),p=(frame+1)/total(props);
 return <AbsoluteFill style={{backgroundColor:"#d0dedb",fontFamily:"Arial, sans-serif"}}>
  <ThreeCanvas width={width} height={height} dpr={1} gl={{antialias:true,preserveDrawingBuffer:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:.97}}><PoolStage frame={frame} props={props}/></ThreeCanvas>
  <AbsoluteFill style={{pointerEvents:"none",background:"linear-gradient(180deg,rgba(15,31,36,.85) 0%,rgba(15,31,36,.34) 8%,transparent 16%,transparent 76%,rgba(15,31,36,.48) 84%,rgba(15,31,36,.96) 100%)"}}/>
  <div style={{position:"absolute",left:58,right:125,top:74,display:"flex",justifyContent:"space-between",alignItems:"center",color:fg}}>
    <div style={{fontSize:27,letterSpacing:2.6,fontWeight:850}}>MADEVERSE<span style={{color:accent}}> / </span>ENGINEERING</div>
    <div style={{fontSize:20,letterSpacing:1.1,color:accent,fontWeight:750}}>01 / POOL</div>
  </div>
  <div style={{position:"absolute",left:58,right:125,top:125,height:5,display:"flex",gap:8}}>
    {props.sceneFrames.map((v,i)=>{const a=ranges[i*2],u=Math.max(0,Math.min(1,(frame-a+1)/v));return <div key={i} style={{flex:v,height:5,borderRadius:3,background:"#52686b",overflow:"hidden"}}><div style={{width:(u*100)+"%",height:"100%",background:accent}}/></div>;})}
  </div>
  <div style={{position:"absolute",left:60,right:122,top:158,color:fg,fontSize:23,letterSpacing:1.4,fontWeight:650,opacity:.95}}>{s.scene===0?"BAGAIMANA KOLAM DIBANGUN?":d&&s.scene===1?"POTONGAN SKEMATIS":d&&s.scene===5&&s.part===1?"POTONGAN SISTEM SIRKULASI":"PROSES KONSTRUKSI"}</div>
  <div style={{position:"absolute",left:60,right:121,top:1540,opacity:inAlpha,transform:`translateY(${Math.max(0,1-reveal)*22}px)`,color:fg}}>
   <div style={{display:"flex",alignItems:"center",gap:15,marginBottom:12}}><div style={{width:47,height:4,background:gold,borderRadius:2}}/><span style={{fontSize:20,fontWeight:800,letterSpacing:2.2,color:accent}}>TAHAP {String(s.scene+1).padStart(2,"0")} / 06</span></div>
   <div style={{fontSize:d?49:54,fontWeight:900,letterSpacing:-.8,lineHeight:1.08}}>{(d?titlesD:titlesC)[s.scene]}</div>
   <div style={{fontSize:26,color:muted,fontWeight:500,marginTop:9,lineHeight:1.18}}>{(d?descD:descC)[s.scene]}</div>
   <div style={{marginTop:13,opacity:d?1:.86}}><ChapterGraphic scene={s.scene} u={s.sceneU} variant={props.variant} frame={frame}/></div>
  </div>
  <div style={{position:"absolute",left:60,right:121,bottom:75,display:"flex",justifyContent:"space-between",color:"#b8c9cb",fontSize:17,letterSpacing:1.2,fontWeight:650}}><span>REKONSTRUKSI ILUSTRATIF</span><span>{Math.round(p*100)}%</span></div>
 </AbsoluteFill>;
};
