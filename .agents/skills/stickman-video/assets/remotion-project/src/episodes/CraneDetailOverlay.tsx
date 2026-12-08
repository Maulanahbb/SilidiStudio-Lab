import React from "react";
import {AbsoluteFill} from "remotion";
import {evolvePath} from "@remotion/paths";
import type {DetailFrame} from "./CraneDetailTypes";
const accent="#F3C574",mint="#A2E9DD",ink="#102128",white="#F8FAF2";
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
const window=(f:number,start:number,end:number)=>ease((f-start)/(end-start));
const pathString=(r:number[][])=>r.map((p,i)=>(i?"L":"M")+p[0].toFixed(2)+" "+p[1].toFixed(2)).join(" ");
const Draw:React.FC<{d:string;progress:number;color?:string;width?:number;shadow?:boolean}>=({d,progress,color=accent,width=2.8,shadow=true})=>{
 const v=evolvePath(clamp(progress),d);
 return <>{shadow&&<path d={d} {...v} stroke={ink} strokeWidth={width+3} strokeOpacity=".83" fill="none" strokeLinecap="round" strokeLinejoin="round"/>}<path d={d} {...v} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round"/></>;
};
export const DetailOverlay:React.FC<{frame:number;plan:(DetailFrame|null)[]}>=({frame,plan})=>{
 const p=plan[frame];if(!p||p.alpha<=0)return null;
 const {anchor:a,route:r,badge:b,slot}=p,code=String(p.shot).padStart(2,"0");
 const age=p.age,exit=window(p.remaining,0,18),entry=window(age,0,16);
 const lock=window(age,0,24),trace=window(age,10,35),text=window(age,24,47),sub=window(age,35,54);
 const leaderAge=p.leaderAge??0,line=window(leaderAge,8,31),leaderText=window(leaderAge,25,45),leaderOut=window(p.leaderRemaining??0,0,17);
 const leaderOpacity=clamp(p.leaderAlpha*leaderOut),localMix=slot?leaderOpacity*leaderText:0;
 const radius=12+12*(1-lock),scale=1+0.26*(1-lock),ringPath="M0 -18A18 18 0 1 1 0 18A18 18 0 1 1 0 -18";
 const markerPath=p.kind==="bracket"?"M-7 -18H-18V-7M7 -18H18V-7M18 7V18H7M-7 18H-18V7":p.kind==="diamond"?"M0 -18L18 0L0 18L-18 0Z":ringPath;
 const endpoint=r.length?r[r.length-1]:a;
 const titleSize=slot?Math.min(33,(slot.w-12)/(p.title.length*.57)):34;
 const descSize=slot?Math.min(23,(slot.w-12)/(p.sub.length*.52)):23;
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" fontFamily="Arial,sans-serif">
   <defs>
    <clipPath id="kinetic-title-rail"><rect x="108" y="177" width={844*text} height="35"/></clipPath>
    <clipPath id="kinetic-sub-rail"><rect x="108" y="211" width={844*sub} height="28"/></clipPath>
    {slot&&<clipPath id="kinetic-local-reveal"><rect x={slot.side==="R"?slot.x+slot.w*(1-leaderText):slot.x} y={slot.y} width={slot.w*leaderText} height={slot.h}/></clipPath>}
   </defs>
   <g opacity={entry*exit}>
    {/* A numbered chapter rail stays in the established upper graphics zone. */}
    <g transform={`translate(60 155)`}>
     <Draw d="M0 70V0H36" progress={trace} color={accent} width={3}/>
     <rect x="6" y="14" width="32" height="34" rx="7" fill={ink} fillOpacity=".88" stroke={mint} strokeWidth="1.5" opacity={lock}/>
     <text x="22" y="37" fontSize="18" fontWeight="850" fill={white} textAnchor="middle" opacity={lock}>{code}</text>
    </g>
    <text x="108" y="170" fill={mint} fontSize="17" fontWeight="800" letterSpacing="2.2" opacity={trace}>DETAIL / {p.tag}</text>
    <g opacity={1-localMix}>
     <g clipPath="url(#kinetic-title-rail)"><text x="108" y={204+9*(1-text)} fontSize="34" fontWeight="850" letterSpacing="-.3" fill={white} stroke={ink} strokeWidth="1" paintOrder="stroke">{p.title}</text></g>
     <g clipPath="url(#kinetic-sub-rail)"><text x="108" y={232+5*(1-sub)} fill="#D8E5E5" fontSize="23" fontWeight="550">{p.sub}</text></g>
    </g>
    <g opacity={localMix}><text x="108" y="204" fontSize="30" fontWeight="800" fill={white}>FOKUS KOMPONEN {code}</text></g>
    {/* Real surface-tracked marker, with a contracting acquisition halo. */}
    <g transform={`translate(${a[0]} ${a[1]})`}>
     <circle r={radius+10} stroke={mint} strokeWidth="1.5" fill="none" opacity={(1-lock)*.8}/>
     <g transform={`scale(${scale})`}><Draw d={markerPath} progress={lock} color={mint} width={2.6}/></g>
     <circle r={4.1*entry} fill={accent} stroke={ink} strokeWidth="1.5"/>
     <path d="M-26 0H-22M22 0H26M0 -26V-22M0 22V26" stroke={accent} strokeWidth="2.2" strokeLinecap="round" opacity={trace}/>
    </g>
    {r.length>=2&&<g opacity={leaderOpacity}>
     <Draw d={pathString(r)} progress={line} width={3.1}/>
     <g opacity={window(leaderAge,29,39)} transform={`translate(${endpoint[0]} ${endpoint[1]})`}><circle r="3.7" fill={mint} stroke={ink} strokeWidth="1.6"/></g>
     {b&&<g transform={`translate(${b[0]} ${b[1]})`} opacity={leaderText}>
      <circle r="16" fill={ink} fillOpacity=".87" stroke={accent} strokeWidth="1.7"/>
      <text y="5.5" textAnchor="middle" fill={white} fontSize="16" fontWeight="850">{code}</text>
     </g>}
     {slot&&<g clipPath="url(#kinetic-local-reveal)">
      <g transform={`translate(${slot.x} ${slot.y})`}>
       <path d={`M0 0H${slot.w}`} stroke={accent} strokeWidth="2.6"/>
       <text x="3" y="21" fontSize="15" fontWeight="850" fill={mint} stroke={ink} strokeWidth="1.5" paintOrder="stroke">{code} / {p.tag}</text>
       <text x="3" y="49" fontSize={titleSize} fontWeight="850" fill={white} stroke={ink} strokeWidth="3" paintOrder="stroke" strokeLinejoin="round">{p.title}</text>
       <text x="3" y="74" fontSize={descSize} fontWeight="650" fill="#E0EBEB" stroke={ink} strokeWidth="2" paintOrder="stroke" strokeLinejoin="round">{p.sub}</text>
      </g>
     </g>}
    </g>}
   </g>
  </svg>
 </AbsoluteFill>;
};
