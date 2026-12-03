import React from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from "remotion";
import {cameraState,project,movingAnchor,activeHeight,ease,type V} from "./EiffelRepairModel";
const accent="#8ce9df";
const safe=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
type Point={x:number;y:number;visible:boolean};
const Text:React.FC<{x:number;y:number;main:string;sub?:string;align?:"start"|"end"|"middle";size?:number}>=({x,y,main,sub,align="start",size=42})=><g textAnchor={align} fontFamily="Arial, sans-serif" stroke="#283737" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
 <text x={x} y={y} fontSize={size} fill="#fffaf0" fontWeight={900}>{main}</text>
 {sub&&<text x={x} y={y+37} fontSize={27} fill="#dcefe9" fontWeight={650} strokeWidth={4}>{sub}</text>}
 </g>;
const Leader:React.FC<{p:Point;w:number;h:number;main:string;sub:string;circle?:boolean}>=({p,w,h,main,sub,circle=false})=>{
 if(!p.visible)return null;
 const left=p.x>w*.51,x=left?w*.08:w*.54,y=safe(p.y-126,h*.15,h*.74),elbow=left?Math.min(p.x-32,x+285):Math.max(p.x+32,x-18);
 return <g>
  {circle?<circle cx={p.x} cy={p.y} r={33} fill="none" stroke={accent} strokeWidth={4} strokeDasharray="9 5"/>:<circle cx={p.x} cy={p.y} r={7} fill={accent} stroke="#1d4a47" strokeWidth={3}/>}
  <path d={"M "+p.x+" "+p.y+" L "+elbow+" "+(y+14)+" L "+(left?x+8:x)+" "+(y+14)} fill="none" stroke="#213536" strokeWidth={8} strokeLinejoin="round"/>
  <path d={"M "+p.x+" "+p.y+" L "+elbow+" "+(y+14)+" L "+(left?x+8:x)+" "+(y+14)} fill="none" stroke={accent} strokeWidth={3} strokeLinejoin="round"/>
  <Text x={x} y={y} main={main} sub={sub} size={main.length>17?32:39}/>
 </g>;
};
export const EiffelRepairOverlay:React.FC<{from:number}>=({from})=>{
 const frame=useCurrentFrame()+from,{width:w,height:h}=useVideoConfig(),s=cameraState(frame),i=s.index;
 const a=Math.min(1,(frame-s.shot.start)/9,(s.shot.end-frame)/9);
 const point=(p:V)=>project(frame,p,w,h);
 const hgt=activeHeight(frame);
 const start=point([3.8,5.68,3.6]),end=point([1.6,Math.min(11.48,hgt),1.6]);
 const progress=frame<336?0:frame<726?1:2;
 const caption=frame<336?"EMPAT KAKI":frame<726?"PENYATUAN":"MENARA NAIK";
 return <AbsoluteFill style={{pointerEvents:"none"}}>
 <svg width="100%" height="100%" viewBox={"0 0 "+w+" "+h}>
  <g fontFamily="Arial,sans-serif" fontWeight={800}>
   <text x={w*.07} y={h*.075} fill="#fff" stroke="#324747" strokeWidth={4} paintOrder="stroke" fontSize={24} letterSpacing={2}>MADEVERSE / EIFFEL</text>
   {[0,1,2].map(n=><rect key={n} x={w*.07+n*100} y={h*.088} width={88} height={6} rx={3} fill={n<=progress?accent:"#83908c"} opacity={.96}/>)}
   <text x={w*.07} y={h*.113} fill="#e8f2ee" stroke="#324747" strokeWidth={4} paintOrder="stroke" fontSize={24} letterSpacing={1.4}>{caption}</text>
  </g>
  <g opacity={Math.max(0,a)}>
   {i===0&&<g><Text x={w*.08} y={h*.20} main="4 TUMPUAN" sub="Susunan kaki terpisah" size={57}/>{([[-5,.3,-5],[5,.3,-5],[5,.3,5],[-5,.3,5]] as V[]).map((p,j)=>{const q=point(p);return q.visible?<g key={j}><circle cx={q.x} cy={q.y} r={23} fill="#1e4549" stroke={accent} strokeWidth={3}/><text x={q.x} y={q.y+9} textAnchor="middle" fontFamily="Arial" fontWeight={900} fontSize={24} fill="white">{j+1}</text></g>:null;})}</g>}
   {i===1&&<Leader p={point(movingAnchor(frame))} w={w} h={h} main="RANGKA BESI" sub="Modul dipasang bertahap"/>}
   {i===2&&<Leader p={point([1.78,Math.min(4.6,hgt),1.78])} w={w} h={h} main="PERANCAH" sub="Penyangga sementara" circle/>}
   {i===3&&<Leader p={point([6.52,.89,5])} w={w} h={h} main="DONGKRAK" sub="Penyesuaian posisi" circle/>}
   {i===4&&frame<505&&<g>
      {[-1,1].map(n=>{const p=point([n*3.54,5.68,3.54]),q=point([n*2.55,5.68,3.20]);return p.visible&&q.visible?<g key={n}><line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={accent} strokeWidth={6}/><circle cx={q.x} cy={q.y} r={8} fill={accent}/></g>:null;})}
      <Text x={w*.08} y={h*.23} main="SEJAJARKAN" sub="Koreksi sudut kaki" size={48}/>
    </g>}
   {i===4&&frame>=505&&<Leader p={point([0,5.70,3.60])} w={w} h={h} main="BALOK PENGIKAT" sub="Keempat kaki disatukan"/>}
   {i===5&&<g><Leader p={point([2.9,5.925,2.9])} w={w} h={h} main="LANTAI PERTAMA" sub="Balok dan panel terpasang"/><text x={w*.08} y={h*.79} fontSize={62} fill="#fff5de" fontWeight={900} fontFamily="Arial" stroke="#283737" strokeWidth={6} paintOrder="stroke">1 APRIL 1888</text></g>}
   {i===6&&<g><Text x={w*.08} y={h*.19} main="LAPIS DEMI LAPIS" sub="Penyusunan rangka lanjutan" size={42}/><rect x={w*.07} y={h*.31} width={10} height={h*.30} rx={5} fill="#345458"/><rect x={w*.07} y={h*.61-h*.30*ease((frame-726)/280)} width={10} height={h*.30*ease((frame-726)/280)} rx={5} fill={accent}/></g>}
   {i===7&&start.visible&&end.visible&&<g><path d={"M "+start.x+" "+start.y+" L "+(w*.82)+" "+start.y+" L "+(w*.82)+" "+end.y+" L "+end.x+" "+end.y} fill="none" stroke={accent} strokeWidth={4}/><line x1={w*.80} y1={start.y} x2={w*.84} y2={start.y} stroke={accent} strokeWidth={5}/><line x1={w*.80} y1={end.y} x2={w*.84} y2={end.y} stroke={accent} strokeWidth={5}/></g>}
   {i===7&&<Text x={w*.08} y={h*.76} main="115 m" sub="Elevasi lantai kedua" size={96}/>}
  </g>
  <text x={w*.07} y={h*.90} fill="#f7f7eb" stroke="#364542" strokeWidth={4} paintOrder="stroke" fontFamily="Arial" fontWeight={700} fontSize={20} letterSpacing={1}>REKONSTRUKSI ILUSTRATIF</text>
 </svg>
 </AbsoluteFill>;
};
