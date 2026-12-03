import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import type {Layout} from "./EiffelRepairLayout";
import planJson from "../generated/eiffel-v2-layout.json";
const plan=planJson as unknown as (Layout|null)[];
const accent="#a9eee6";
export const EiffelRepairOverlay:React.FC<{from:number}>=({from})=>{
 const f=useCurrentFrame()+from,p=plan[f];
 return <AbsoluteFill style={{pointerEvents:"none"}}>
  <svg width="100%" height="100%" viewBox="0 0 1080 1920">
   <g fontFamily="Arial, sans-serif" fontWeight={750} stroke="#253b3b" strokeWidth={3} paintOrder="stroke">
    <text x={66} y={115} fontSize={25} fill="#fffdf3" letterSpacing={1.5}>MADEVERSE / EIFFEL</text>
    <text x={66} y={151} fontSize={20} fill="#dbebe6">{f<336?"01 / EMPAT KAKI":"02 / PENYATUAN"}</text>
    <text x={66} y={1745} fontSize={19} fill="#f4f1e5" letterSpacing={1}>REKONSTRUKSI ILUSTRATIF</text>
   </g>
   {p&&<g opacity={p.alpha}>
    {p.anchor&&p.mode!=="text"&&<>
      <polyline points={p.path.map(q=>q.join(",")).join(" ")} stroke="#203c3d" strokeWidth={4.4} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points={p.path.map(q=>q.join(",")).join(" ")} stroke={accent} strokeWidth={2.1} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      {p.mode==="ring"?<circle cx={p.anchor[0]} cy={p.anchor[1]} r={10} fill="none" stroke={accent} strokeWidth={2.4}/>:p.mode==="bracket"?<path d={`M${p.anchor[0]-9} ${p.anchor[1]-6}v12m18 -12v12`} stroke={accent} strokeWidth={2.4} fill="none"/>:<circle cx={p.anchor[0]} cy={p.anchor[1]} r={4.1} fill={accent} stroke="#214043" strokeWidth={1.6}/>}
    </>}
    <text x={p.rect.x} y={p.rect.y+32} fontSize={34} fontWeight={850} fontFamily="Arial, sans-serif" fill="#fffaf0" stroke="#253b3b" strokeWidth={3.1} paintOrder="stroke">{p.main}</text>
    <text x={p.rect.x} y={p.rect.y+65} fontSize={25} fontWeight={600} fontFamily="Arial, sans-serif" fill="#e5f3ef" stroke="#253b3b" strokeWidth={3} paintOrder="stroke">{p.sub}</text>
    {p.mode==="text"&&<path d={`M${p.rect.x} ${p.rect.y+76}h66`} stroke={accent} strokeWidth={2.4}/>}
   </g>}
  </svg>
 </AbsoluteFill>;
};
