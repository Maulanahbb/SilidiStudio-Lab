import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import type {Layout} from "./EiffelRepairLayout";
import planJson from "../generated/eiffel-v2-layout.json";
import {FPS_FACTOR,CUTS,ease} from "./EiffelRepairModel";
const plan=planJson as unknown as (Layout|null)[];
const accent="#87d7cb",ink="#182b30",white="#fff9e8",amber="#e8b86b";
const Pin:React.FC<{p:Layout}>=({p})=>{
 if(!p.anchor)return null;
 const [x,y]=p.anchor;
 return <g><circle cx={x} cy={y} r={5.2} fill={ink}/><circle cx={x} cy={y} r={3.0} fill={accent}/>{p.style==="reticle"&&<circle cx={x} cy={y} r={9} stroke={accent} strokeWidth={1.6} fill="none"/>}</g>;
};
// Motion graphics are contained entirely in the planner's verified safe label
// rectangle. They explain principles, never masquerade as surveyed dimensions.
const MicroDiagram:React.FC<{p:Layout;t:number}>=({p,t})=>{
 const {w,h}=p.rect,advanced=true,u=ease(t),y=h-40;
 const width=Math.min(170,w-24),x=12,stroke={fill:"none",stroke:accent,strokeWidth:2.8,strokeLinecap:"round" as const,strokeLinejoin:"round" as const};
 if(p.key==="foundation")return <g transform={`translate(${x},${y-1})`}>
  <rect x={0} y={18} width={76} height={8} fill="#b1a18c"/>
  <rect x={6} y={9} width={64} height={9} fill="#c2c8c3"/>
  {[0,1,2,3].map(n=><rect key={n} x={10+n*16} y={1} width={11} height={8} fill="#bba38b"/>)}
  <path d="M38 -7V1m-4-4 4 4 4-4" stroke={amber} strokeWidth={2.5} fill="none"/>
  <text x={91} y={19} fill={accent} fontSize={15} fontWeight={700}>POTONGAN</text>
 </g>;
 if(p.style==="metric")return <g transform={`translate(0,${y+7})`}><text x={0} y={15} fill={accent} fontSize={16} fontWeight={750} letterSpacing={1.8}>DATA HISTORIS</text></g>;
 if(!advanced&&!["mechanism","sequence","flow","fact","datum"].includes(p.style))return null;
 if(p.key==="rivet")return <g transform={`translate(${x},${y})`}>
  <rect x={24} y={0} width={42} height={9} rx={1} fill="#b5b4a0"/>
  <rect x={24} y={13} width={42} height={9} rx={1} fill="#b5b4a0"/>
  <path d={`M45 ${-4+3*u}V${27-3*u}`} stroke={accent} strokeWidth={6} strokeLinecap="round"/>
  <path d={`M31 ${-4+3*u}h28 M31 ${27-3*u}h28`} stroke={accent} strokeWidth={3} strokeLinecap="round"/>
  <path d="M10 0v22m-4-5 4 5 4-5 M80 22V0m-4 5 4-5 4 5" {...stroke}/>
  <text x={96} y={15} fill={accent} fontSize={15} fontWeight={700}>ILUSTRASI</text>
 </g>;
 if(p.key==="jack")return <g transform={`translate(${x},${y})`}>
  <rect x={16} y={9} width={38} height={18} rx={2} fill="#879a98"/>
  <path d={`M35 10V${-2-5*u} M12 ${-2-5*u}H58`} {...stroke}/>
  <path d="M77 23V0m-6 6 6-6 6 6" {...stroke}/><text x={94} y={15} fill={accent} fontSize={15} fontWeight={700}>ILUSTRASI</text>
 </g>;
 if(p.style==="sequence"||p.style==="fact")return <g transform={`translate(${x},${y})`}>
  {[0,1,2].map((n)=><g key={n} opacity={.45+.55*ease(t*2-n*.24)}>
   <rect x={n*48} y={2} width={34} height={22} rx={3} fill="none" stroke={accent} strokeWidth={2.2}/>
   {p.style==="fact"?<path d={n===0?`M${n*48+7} 17l7-8 6 5 7-7`:n===1?`M${n*48+9} 7l16 12 M${n*48+9} 19l16-12`:`M${n*48+7} 7h20v12h-20Z`} {...stroke}/>:<text x={n*48+17} y={18} fontSize={14} textAnchor="middle" fill={accent} fontWeight={700}>{n+1}</text>}
   {n<2&&<path d={`M${n*48+37} 13h7`} stroke={accent} strokeWidth={2}/>}
  </g>)}
 </g>;
 if(p.style==="datum")return <g transform={`translate(${x},${y})`}>
  <path d="M0 24H124 M8 24v-9m108 9v-9" {...stroke}/>
  <rect x={18} y={1+12*u} width={88} height={6} rx={1} fill={accent}/>
  <path d="M140 0v22m-5-5 5 5 5-5" {...stroke}/>
 </g>;
 if(p.style==="flow"||p.style==="reticle")return <g transform={`translate(${x},${y})`}>
  <path d="M14 26V0 M48 26V0 M82 26V0" stroke="#a2b3ad" strokeWidth={1.5}/>
  {[0,1,2].map(n=><path key={n} d={`M${14+34*n} ${24-12*u}v-10m-5 5 5-5 5 5`} {...stroke}/>)}
  <path d={`M106 14h${Math.min(width-106,55)}`} stroke={accent} strokeWidth={2}/>
 </g>;
 if(p.style==="angle")return <g transform={`translate(${x},${y})`}>
  <path d="M0 25L21 2H39L60 25 M0 25h60 M10 25L39 2 M50 25L21 2" {...stroke}/>
  <path d="M77 13h36m-6-5 6 5-6 5" {...stroke}/>
 </g>;
 if(p.style==="bracket"||p.style==="ring")return <g transform={`translate(${x},${y+4})`}><path d="M0 0h16v19h-16m70-19H54v19h16 M21 10H49" {...stroke}/><circle cx={35} cy={10} r={4+2*u} fill={accent}/></g>;
 return null;
};
const Label:React.FC<{p:Layout;phase:number}>=({p,phase})=>{
 const {x,y,w,h}=p.rect,reverse=p.dock==="right",tx=reverse?w:0;
 const main=p.style==="metric"?64:p.style==="ring"?42:34,mainY=p.style==="metric"?53:34,subY=p.style==="metric"?83:69;
 // No dark cards, subtitle bars or disconnected dummy leaders. Content appears
 // with a subtle vertical reveal within its own safe bounding region.
 const slide=5*(1-ease(phase));
 return <g transform={`translate(${x},${y})`} opacity={p.alpha} fontFamily="Arial,sans-serif">
  <defs><clipPath id="eiffel-safe-label"><rect x={0} y={0} width={w} height={h}/></clipPath></defs>
  <g clipPath="url(#eiffel-safe-label)">
   <g transform={`translate(0,${slide})`} textAnchor={reverse?"end":"start"}>
    <text x={tx+(reverse?-5:5)} y={mainY} fontSize={main} fill={white} fontWeight={850} stroke={ink} strokeWidth={3.1} paintOrder="stroke">{p.main}</text>
    <text x={tx+(reverse?-5:5)} y={subY} fontSize={25} fill="#e7f4ed" fontWeight={650} stroke={ink} strokeWidth={2.7} paintOrder="stroke">{p.sub}</text>
   </g>
   <g transform={`translate(${reverse?Math.max(0,w-220):0},0)`}><MicroDiagram p={p} t={phase}/></g>
  </g>
  {p.mode==="line"&&<path d={`M${tx} ${h-7}h${(reverse?-1:1)*Math.min(w,58)}`} stroke={accent} strokeWidth={2.7} fill="none" strokeLinecap="round" opacity={p.lineAlpha}/>}
 </g>;
};
export const EiffelRepairOverlay:React.FC<{from:number}>=({from})=>{
 const native=useCurrentFrame()+from,f=native/FPS_FACTOR,p=plan[native],i=Math.max(0,CUTS.findIndex((v,j)=>j<CUTS.length-1&&f>=v&&f<CUTS[j+1]));
 const phase=Math.max(0,Math.min(1,(f-CUTS[i])/22));
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg width="100%" height="100%" viewBox="0 0 1080 1920">
   <g fontFamily="Arial,sans-serif" fontWeight={750} stroke={ink} strokeWidth={2.5} paintOrder="stroke">
    <text x={66} y={115} fontSize={25} fill={white} letterSpacing={1.5}>MADEVERSE / EIFFEL</text>
    <text x={66} y={151} fontSize={19} fill="#dcebe5">{f<118?"01 / LAPISAN TERSEMBUNYI":f<336?"01 / EMPAT KAKI":f<726?"02 / PENYATUAN":f<1148?"03 / PENGANGKATAN":f<1498?"04 / RANGKA ATAS":"05 / HASIL AKHIR"}</text>
    <text x={66} y={1745} fontSize={18} fill="#f4f1e5" letterSpacing={1}>{f<118?"POTONGAN SKEMATIS • BUKAN UKURAN ASLI":"REKONSTRUKSI ILUSTRATIF"}</text>
   </g>
   {p&&p.mode==="line"&&p.anchor&&<g opacity={Math.min(p.alpha,p.lineAlpha)}>
    <polyline points={p.path.map(q=>q.join(",")).join(" ")} stroke={ink} strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <polyline points={p.path.map(q=>q.join(",")).join(" ")} stroke={accent} strokeWidth={2.7} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <Pin p={p}/>
   </g>}
   {p&&<Label p={p} phase={phase}/>}
  </svg>
 </AbsoluteFill>;
};
