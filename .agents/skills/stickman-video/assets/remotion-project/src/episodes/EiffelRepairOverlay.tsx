import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import type {Layout} from "./EiffelRepairLayout";
import {FPS_FACTOR} from "./EiffelRepairModel";
import planJson from "../generated/eiffel-v2-layout.json";
const plan=planJson as unknown as (Layout|null)[];
const accent="#b9f5e9",ink="#213b3e",white="#fffaf0";
const Pin:React.FC<{p:Layout}>=({p})=>{
 if(!p.anchor)return null;const [x,y]=p.anchor;
 const common={stroke:accent,strokeWidth:3.2,fill:"none",strokeLinecap:"round" as const,strokeLinejoin:"round" as const};
 switch(p.style){
 case "ring":return <g><circle cx={x} cy={y} r={12} {...common}/><circle cx={x} cy={y} r={3.2} fill={accent}/></g>;
 case "reticle":return <g><path d={`M ${x} ${y-12} L ${x+12} ${y} ${x} ${y+12} ${x-12} ${y} Z`} {...common}/><circle cx={x} cy={y} r={3} fill={accent}/></g>;
 case "bracket":return <path d={`M${x-6} ${y-10}h-6v20h6 M${x+6} ${y-10}h6v20h-6`} {...common}/>;
 case "angle":return <g><path d={`M${x-10} ${y+9}L${x} ${y}L${x+10} ${y+9}`} {...common}/><circle cx={x} cy={y} r={3.1} fill={accent}/></g>;
 case "datum":return <g><path d={`M${x} ${y} l-9 13h18Z`} {...common}/><circle cx={x} cy={y} r={3} fill={accent}/></g>;
 case "rail":return <g><path d={`M${x-9} ${y-7}h18m-18 14h18`} {...common}/><circle cx={x} cy={y} r={3.2} fill={accent}/></g>;
 case "scale":return <g><path d={`M${x-14} ${y}h28 M${x} ${y-10}v20`} {...common}/><circle cx={x} cy={y} r={3.2} fill={accent}/></g>;
 case "date":return <g><circle cx={x} cy={y} r={8} {...common}/><circle cx={x} cy={y} r={3.3} fill={accent}/></g>;
 default:return <circle cx={x} cy={y} r={5} fill={accent} stroke={ink} strokeWidth={2}/>;
 }
};
const Label:React.FC<{p:Layout}>=({p})=>{
 const {x,y,w,h}=p.rect,reverse=p.dock==="right"&&p.mode==="line",tx=reverse?x+w:x;
 const align=reverse?"end":"start";
 const main=p.style==="scale"?62:p.style==="date"?46:p.style==="ring"?42:p.style==="reticle"?36:34;
 const mainY=p.style==="scale"?54:p.style==="date"?42:30,subY=p.style==="scale"?88:p.style==="date"?77:65;
 const underline=y+h-7,direction=reverse?-1:1;
 return <g fontFamily="Arial, sans-serif" textAnchor={align} opacity={p.alpha}>
  <text x={tx} y={y+mainY} fontSize={main} fontWeight={850} fill={white} stroke={ink} strokeWidth={3.6} paintOrder="stroke">{p.main}</text>
  <text x={tx} y={y+subY} fontSize={26} fontWeight={600} fill="#e5f3ef" stroke={ink} strokeWidth={3.2} paintOrder="stroke">{p.sub}</text>
  {/* Stable typography and a continuous accent rail, no blocking fill. The
      leader docks to the exact endpoint of this line when present. */}
  <path d={`M ${tx} ${underline} h ${direction*Math.min(w, p.style==="rail"?150:p.style==="scale"?168:p.style==="datum"?110:76)}`} fill="none" stroke={ink} strokeWidth={6} strokeLinecap="round"/>
  <path d={`M ${tx} ${underline} h ${direction*Math.min(w, p.style==="rail"?150:p.style==="scale"?168:p.style==="datum"?110:76)}`} fill="none" stroke={accent} strokeWidth={3.4} strokeLinecap="round"/>
  {p.style==="bracket"&&<path d={`M${tx} ${underline-8}v8`} stroke={accent} strokeWidth={3.5}/>}
  {p.style==="datum"&&<path d={`M${tx+direction*104} ${underline-6}v12`} stroke={accent} strokeWidth={3}/>}
 </g>;
};
export const EiffelRepairOverlay:React.FC<{from:number}>=({from})=>{
 const native=useCurrentFrame()+from,f=native/FPS_FACTOR,p=plan[native];
 // Keep alignment stable even during a leader fade. Text-only fallback keeps
 // the same slot and dock side from the nearest valid run in this beat.
 const prev=p&&p.mode==="text"?plan.slice(0,native).reverse().find(q=>q?.key===p.key&&q.slot===p.slot&&q.mode==="line"):null;
 const next=p&&p.mode==="text"?plan.slice(native+1).find(q=>q?.key===p.key&&q.slot===p.slot&&q.mode==="line"):null;
 const label=p&&p.mode==="text"&&(prev||next)?{...p,dock:(prev||next)!.dock,mode:"line" as const}:p;
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg width="100%" height="100%" viewBox="0 0 1080 1920">
   <g fontFamily="Arial,sans-serif" fontWeight={750} stroke={ink} strokeWidth={3} paintOrder="stroke">
    <text x={66} y={115} fontSize={25} fill={white} letterSpacing={1.5}>MADEVERSE / EIFFEL</text>
    <text x={66} y={151} fontSize={20} fill="#dbebe6">{f<336?"01 / EMPAT KAKI":f<726?"02 / PENYATUAN":f<1148?"03 / PENGANGKATAN":f<1498?"04 / RANGKA ATAS":"05 / PENYELESAIAN"}</text>
    <text x={66} y={1745} fontSize={19} fill="#f4f1e5" letterSpacing={1}>REKONSTRUKSI ILUSTRATIF</text>
   </g>
   {p&&p.mode==="line"&&p.anchor&&<g opacity={Math.min(p.alpha,p.lineAlpha)}>
    <polyline points={p.path.map(q=>q.join(",")).join(" ")} stroke={ink} strokeWidth={6.6} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <polyline points={p.path.map(q=>q.join(",")).join(" ")} stroke={accent} strokeWidth={3.6} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <Pin p={p}/>
   </g>}
   {label&&<Label p={label}/>}
  </svg>
 </AbsoluteFill>;
};
