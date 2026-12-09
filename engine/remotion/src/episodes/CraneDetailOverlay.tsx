import React from "react";
import {AbsoluteFill} from "remotion";
import {evolvePath} from "@remotion/paths";
import type {DetailFrame} from "./CraneDetailTypes";
import {connectedMotion,clamp} from "./CraneConnectedMotion";
const amber="#F3C574",mint="#A2E9DD",ink="#102128",white="#F8FAF2";
const pathString=(r:number[][])=>r.map((v,i)=>(i?"L":"M")+v[0].toFixed(2)+" "+v[1].toFixed(2)).join(" ");
const Draw:React.FC<{d:string;progress:number;color?:string;width?:number}>=({d,progress,color=amber,width=3})=>{
 if(progress<=0)return null;
 const v=evolvePath(clamp(progress),d);
 return <><path d={d} {...v} stroke={ink} strokeWidth={width+2.8} strokeOpacity=".78" fill="none" strokeLinecap="round" strokeLinejoin="round"/><path d={d} {...v} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round"/></>;
};
export const DetailOverlay:React.FC<{frame:number;plan:(DetailFrame|null)[]}>=({frame,plan})=>{
 const p=plan[frame];if(!p||p.alpha<=0)return null;
 const b=p.bar,a=p.anchor,r=p.route,m=connectedMotion(p),code=String(p.shot).padStart(2,"0");
 if(!b||r.length<2)throw Error("Missing connected callout");
 const barX=b.edge==="R"?b.x+b.w*(1-m.bar):b.x;
 const barY=b.edge==="B"?b.y+b.h*(1-m.bar):b.y;
 const vertical=b.edge==="B"||b.edge==="T";
 const barW=vertical?b.w:b.w*m.bar,barH=vertical?b.h*m.bar:b.h;
 const titleSize=Math.min(b.placement==="header"?36:33,(b.w-26)/Math.max(1,p.title.length*.64));
 const bodySize=Math.min(25,(b.w-26)/Math.max(1,p.sub.length*.54));
 const ring="M0 -16A16 16 0 1 1 0 16A16 16 0 1 1 0 -16";
 const marker=p.kind==="bracket"?"M-7 -16H-16V-7M7 -16H16V-7M16 7V16H7M-7 16H-16V7":p.kind==="diamond"?"M0 -16L16 0L0 16L-16 0Z":ring;
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" fontFamily="Arial,sans-serif">
   <defs>
    <clipPath id="connected-bar-reveal"><rect x={barX} y={barY} width={barW} height={barH}/></clipPath>
    <clipPath id="connected-title-reveal"><rect x={b.x+13} y={b.y+28} width={(b.w-26)*m.title} height="41"/></clipPath>
    <clipPath id="connected-sub-reveal"><rect x={b.x+13} y={b.y+67} width={(b.w-26)*m.sub} height="28"/></clipPath>
    <linearGradient id="connected-bar-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#19313A" stopOpacity=".96"/><stop offset="100%" stopColor={ink} stopOpacity=".90"/></linearGradient>
   </defs>
   <g opacity={m.opacity}>
    <g transform={`translate(${a[0]} ${a[1]})`}>
     <circle r={16+13*(1-m.lock)} fill="none" stroke={mint} strokeWidth="1.5" opacity={(1-m.lock)*.8}/>
     <Draw d={marker} progress={m.lock} color={mint} width={2.6}/>
     <circle r={4*m.lock} fill={amber} stroke={ink} strokeWidth="1.4"/>
    </g>
    {/* The terminal point is exactly the bar's border dock, not an independent dot. */}
    <Draw d={pathString(r)} progress={m.line} width={3.1}/>
    {m.bar>0&&<g clipPath="url(#connected-bar-reveal)">
     <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="7" fill="url(#connected-bar-fill)" stroke="#63878B" strokeWidth="1.5"/>
     <path d={`M${b.x+7} ${b.y+2}H${b.x+b.w-7}`} stroke={amber} strokeWidth="3" strokeLinecap="round"/>
     <text x={b.x+14} y={b.y+23} fontSize="16" fontWeight="800" letterSpacing="1.4" fill={mint} opacity={m.bar}>{code} / {p.tag}</text>
     <g clipPath="url(#connected-title-reveal)">
      <text x={b.x+13} y={b.y+60+5*(1-m.title)} fontSize={titleSize} fontWeight="850" fill={white} letterSpacing="-.35">{p.title}</text>
     </g>
     <g clipPath="url(#connected-sub-reveal)">
      <text x={b.x+13} y={b.y+87+3*(1-m.sub)} fontSize={bodySize} fontWeight="550" fill="#DAE7E6">{p.sub}</text>
     </g>
    </g>}
    {m.bar>0&&<circle cx={b.dock[0]} cy={b.dock[1]} r="4.2" fill={amber} stroke={ink} strokeWidth="1.4" opacity={m.bar}/>}
   </g>
  </svg>
 </AbsoluteFill>;
};
