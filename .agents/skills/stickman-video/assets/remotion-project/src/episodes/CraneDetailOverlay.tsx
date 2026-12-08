import React from "react";
import {AbsoluteFill} from "remotion";
import {evolvePath} from "@remotion/paths";
import type {DetailFrame} from "./CraneDetailTypes";
const accent="#F3C574",mint="#A2E9DD",ink="#102128",white="#F8FAF2";
export const DetailOverlay:React.FC<{frame:number;plan:(DetailFrame|null)[]}>=({frame,plan})=>{
 const p=plan[frame];if(!p||p.alpha<=0)return null;
 const {anchor:a,route:r,badge:b}=p;
 const path=r.map((v,i)=>(i?"L":"M")+v[0].toFixed(2)+" "+v[1].toFixed(2)).join(" ");
 const draw=r.length>=2?evolvePath(Math.max(0,Math.min(1,p.draw)),path):{};
 const code=String(p.shot).padStart(2,"0");
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" fontFamily="Arial,sans-serif">
   <defs><clipPath id="detail-rail-reveal"><rect x="60" y="148" width={894*p.draw} height="92"/></clipPath></defs>
   <g opacity={p.alpha}>
    <g clipPath="url(#detail-rail-reveal)">
     <path d="M60 154V226" stroke={accent} strokeWidth="3"/>
     <text x="76" y="169" fill={mint} fontSize="16" fontWeight="800" letterSpacing="2">DETAIL {code} / {p.tag}</text>
     <text x="76" y="204" fill={white} fontSize="32" fontWeight="850" letterSpacing=".1" stroke={ink} strokeWidth="1" paintOrder="stroke">{p.title}</text>
     <text x="76" y="230" fill="#D8E5E5" fontSize="22" fontWeight="550">{p.sub}</text>
    </g>
    {r.length>=2&&<><path d={path} {...draw} stroke={ink} strokeOpacity=".90" strokeWidth="5.2" fill="none" strokeLinecap="round"/><path d={path} {...draw} stroke={accent} strokeWidth="2.3" fill="none" strokeLinecap="round"/></>}
    <g transform={`translate(${a[0]},${a[1]})`} opacity={p.draw}>
     {p.kind==="bracket"?<><path d="M-9 -3V-9H-3M3 -9H9V-3M9 3V9H3M-3 9H-9V3" stroke={ink} strokeWidth="5" fill="none"/><path d="M-9 -3V-9H-3M3 -9H9V-3M9 3V9H3M-3 9H-9V3" stroke={mint} strokeWidth="2.2" fill="none"/></>:p.kind==="diamond"?<path d="M0 -8L8 0L0 8L-8 0Z" fill="none" stroke={mint} strokeWidth="2.5"/>:<><circle r="8" fill="none" stroke={ink} strokeWidth="5"/><circle r="8" fill="none" stroke={mint} strokeWidth="2.2"/></>}
     <circle r="2.6" fill={accent} stroke={ink} strokeWidth=".7"/>
    </g>
    {b&&<g transform={`translate(${b[0]},${b[1]})`} opacity={Math.max(0,Math.min(1,(p.draw-.65)/.35))}><circle r="16" fill={ink} fillOpacity=".92" stroke={accent} strokeWidth="1.7"/><text y="5" textAnchor="middle" fill={white} fontSize="14" fontWeight="800">{code}</text></g>}
   </g>
  </svg>
 </AbsoluteFill>;
};
