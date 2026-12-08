import React from "react";
import {AbsoluteFill} from "remotion";
import {evolvePath} from "@remotion/paths";
import type {DetailFrame} from "./CraneDetailTypes";
const accent="#F3C574",mint="#A2E9DD",ink="#102128",white="#F8FAF2";
export const DetailOverlay:React.FC<{frame:number;plan:(DetailFrame|null)[]}>=({frame,plan})=>{
 const p=plan[frame];if(!p||p.alpha<=0)return null;
 const {slot:s,anchor:a,route:r}=p,right=s.side==="R",tx=right?s.x+s.w-10:s.x+10,align=right?"end":"start";
 const path=r.map((v,i)=>(i?"L":"M")+v[0].toFixed(2)+" "+v[1].toFixed(2)).join(" ");
 const draw=evolvePath(Math.max(0,Math.min(1,p.draw)),path);
 const angle=Math.atan2(a[1]-r[r.length-2][1],a[0]-r[r.length-2][0])*180/Math.PI;
 const main=Math.min(32,(s.w-20)/Math.max(1,p.title.length*.62)),small=Math.min(23,(s.w-20)/Math.max(1,p.sub.length*.55));
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" fontFamily="Arial,sans-serif">
   <defs>
    <linearGradient id="detail-veil" x1={right?"1":"0"} x2={right?"0":"1"}><stop offset="0" stopColor={ink} stopOpacity=".80"/><stop offset=".76" stopColor={ink} stopOpacity=".51"/><stop offset="1" stopColor={ink} stopOpacity="0"/></linearGradient>
    <clipPath id="detail-text-reveal"><rect x={right?s.x+s.w*(1-p.draw):s.x} y={s.y} width={s.w*p.draw} height={s.h}/></clipPath>
   </defs>
   <g opacity={p.alpha}>
    <path d={path} {...draw} stroke={ink} strokeOpacity=".85" strokeWidth={5.4} fill="none" strokeLinejoin="round" strokeLinecap="round"/>
    <path d={path} {...draw} stroke={accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round"/>
    <g transform={`translate(${a[0]},${a[1]})`} opacity={p.draw}>
     {p.kind==="ring"&&<><circle r="8" fill="none" stroke={ink} strokeWidth="5"/><circle r="8" fill="none" stroke={mint} strokeWidth="2.2"/><circle r="2.7" fill={accent}/></>}
     {p.kind==="bracket"&&<><path d="M-10 -4V-10H-4M4 -10H10V-4M10 4V10H4M-4 10H-10V4" stroke={ink} strokeWidth="5" fill="none"/><path d="M-10 -4V-10H-4M4 -10H10V-4M10 4V10H4M-4 10H-10V4" stroke={mint} strokeWidth="2.4" fill="none"/><circle r="2" fill={accent}/></>}
     {p.kind==="diamond"&&<path d="M0 -8L8 0L0 8L-8 0Z" fill={ink} stroke={mint} strokeWidth="2.2"/>}
     {p.kind==="arrow"&&<g transform={`rotate(${angle})`}><path d="M-10 -6L0 0L-10 6" fill="none" stroke={ink} strokeWidth="5"/><path d="M-10 -6L0 0L-10 6" fill="none" stroke={mint} strokeWidth="2.6"/></g>}
    </g>
    <g clipPath="url(#detail-text-reveal)">
     <path d={`M${s.x} ${s.y}H${s.x+s.w}V${s.y+s.h}H${s.x}Z`} fill="url(#detail-veil)"/>
     <path d={`M${right?s.x+s.w-9:s.x+9} ${s.y+3}h${right?-48:48}`} stroke={accent} strokeWidth="3"/>
     <text x={tx} y={s.y+23} textAnchor={align} fontSize="16" fontWeight="800" letterSpacing="1.4" fill={mint}>{p.tag}</text>
     <text x={tx} y={s.y+54} textAnchor={align} fontSize={main} fontWeight="850" letterSpacing="-.35" fill={white} stroke={ink} strokeWidth="1.2" paintOrder="stroke">{p.title}</text>
     <text x={tx} y={s.y+77} textAnchor={align} fontSize={small} fontWeight="550" fill="#D8E5E5" stroke={ink} strokeWidth=".65" paintOrder="stroke">{p.sub}</text>
    </g>
   </g>
  </svg>
 </AbsoluteFill>;
};
