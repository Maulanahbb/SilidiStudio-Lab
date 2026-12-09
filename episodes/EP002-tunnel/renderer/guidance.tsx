import React from 'react';
import {State,V,project,clamp,ease,L,HEIGHT,SEA} from './model';
const M='#9de5d8',A='#efbd78',F='#f5f6ef',D='#102c34';
type Anchor={a:V;title:string;sub:string;edge:'L'|'R'|'T'|'B'};
export const annotations=(s:State):Anchor=>{
 const x=s.nx,y=s.y;
 switch(s.i){
 case 0:return {a:[3.1,2.64,1.4],title:'IMMERSED TUBE',sub:'Elemen dirakit di dasar laut',edge:'T'};
 case 1:return {a:[3.37,1.45,1.10],title:'DINDING PENUTUP',sub:'Menahan air saat diapungkan',edge:'L'};
 case 2:return {a:[0,.03,2.0],title:'PARIT DASAR LAUT',sub:'Ruang untuk fondasi elemen',edge:'R'};
 case 3:return {a:[x+3.4,y+.9,.85],title:'PENGANGKUTAN',sub:'Kapal tunda menarik elemen',edge:'B'};
 case 4:return {a:[x+2.8,y+HEIGHT/2+.12,1.02],title:'KABEL PENGENDALI',sub:'Menuntun gerak turun elemen',edge:'L'};
 case 5:return {a:[x-L/2-.04,1.325,1.63],title:'SEGEL KARET',sub:'Mengelilingi bidang sambungan',edge:'R'};
 case 6:return {a:[x-L/2-.04,1.325,1.63],title:'TEKANAN HIDROSTATIK',sub:'Membantu memampatkan segel',edge:'B'};
 default:return {a:[2.0,2.68+s.fill*.45,-.25],title:'TIMBUNAN PELINDUNG',sub:'Melindungi elemen di parit',edge:'T'};
 }
};
export function layout(s:State){
 const d=annotations(s),p=project(d.a,s),w=352,h=104;
 const px=Math.max(75,Math.min(944,p.x)),py=Math.max(340,Math.min(1430,p.y));
 let x=px-w/2,y=py+86;
 if(d.edge==='L'){x=px-w-62;y=py-45;}
 if(d.edge==='R'){x=px+62;y=py-45;}
 if(d.edge==='T'){x=px-w/2;y=py-h-88;}
 x=Math.max(54,Math.min(1020-w,x));y=Math.max(312,Math.min(1460-h,y));
 // Stable side preferred; choose the actual closest card edge, never a detached leader.
 const docks=[{x,y:y+h/2},{x:x+w,y:y+h/2},{x:x+w/2,y},{x:x+w/2,y:y+h}];
 const q=docks.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
 const visible=p.z>-1&&p.z<1&&p.x>35&&p.x<1045&&p.y>230&&p.y<1515;
 return {d,p,x,y,w,h,q,visible};
}
const Arrow:React.FC<{a:V;b:V;s:State;dash?:boolean;col?:string}>=({a,b,s,dash=false,col=A})=>{
 const p=project(a,s),q=project(b,s);const angle=Math.atan2(q.y-p.y,q.x-p.x),h=17;
 const tip=[q.x,q.y],l=[q.x-h*Math.cos(angle-.48),q.y-h*Math.sin(angle-.48)],r=[q.x-h*Math.cos(angle+.48),q.y-h*Math.sin(angle+.48)];
 if([p,q].some(k=>k.z>1||k.z< -1))return null;
 return <g><path d={'M'+p.x+' '+p.y+' L'+q.x+' '+q.y} fill="none" stroke={col} strokeWidth="4.5" opacity=".86" strokeDasharray={dash?'15 12':undefined} strokeDashoffset={dash?-(s.frame%54)*.7:undefined} strokeLinecap="round"/><path d={'M'+l.join(' ')+' L'+tip.join(' ')+' L'+r.join(' ')} fill="none" stroke={col} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/></g>;
};
const Ring:React.FC<{a:V;s:State;radius?:number}>=({a,s,radius=31})=>{const p=project(a,s),r=radius+8*Math.sin(s.frame*.055);return <g><circle cx={p.x} cy={p.y} r={r} fill="none" stroke={M} strokeWidth="2.4" opacity=".8"/><circle cx={p.x} cy={p.y} r={r+13} fill="none" stroke={M} strokeWidth="1.4" opacity=".32" strokeDasharray="8 7"/></g>};
const Bracket:React.FC<{a:V;b:V;s:State}>=({a,b,s})=>{const p=project(a,s),q=project(b,s),dx=q.x-p.x,dy=q.y-p.y,n=Math.hypot(dx,dy)||1,vx=-dy/n*13,vy=dx/n*13;return <g stroke={M} fill="none" strokeWidth="2.6"><path d={'M'+(p.x-vx)+' '+(p.y-vy)+' L'+(p.x+vx)+' '+(p.y+vy)+' M'+p.x+' '+p.y+' L'+q.x+' '+q.y+' M'+(q.x-vx)+' '+(q.y-vy)+' L'+(q.x+vx)+' '+(q.y+vy)} strokeDasharray="8 5"/></g>};
export const Guidance:React.FC<{s:State}>=({s})=>{
 const a=layout(s),x=s.nx,y=s.y,opacity=ease(s.u/.09)*ease((1-s.u)/.07);
 const label=a.d.title.length>19?22:25;
 return <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position:'absolute',inset:0,pointerEvents:'none',overflow:'hidden'}}>
 <defs><clipPath id="guidanceSafe"><rect x="30" y="237" width="1020" height="1280"/></clipPath></defs>
 <g opacity={opacity} clipPath="url(#guidanceSafe)">
 {s.i===0&&<><Arrow s={s} a={[-5.5,3.0,-.3]} b={[4.7,3.0,-.3]} dash col={M}/><Ring s={s} a={[0,2.66,1.56]} radius={27}/></>}
 {s.i===1&&<Bracket s={s} a={[3.6,.25,-1.4]} b={[3.6,2.6,-1.4]}/>}
 {s.i===2&&<><Bracket s={s} a={[-4,.08,-2.05]} b={[-4,.08,2.05]}/><Arrow s={s} a={[-5,.13,0]} b={[5,.13,0]} dash col={M}/></>}
 {s.i===3&&<Arrow s={s} a={[x-1,SEA+.55,-1.2]} b={[x+4.0,SEA+.55,-1.2]} dash/>}
 {s.i===4&&<><Arrow s={s} a={[x-2.8,y+2.55,1.9]} b={[x-2.8,y+.7,1.9]}/><Bracket s={s} a={[x+2.5,SEA,2.2]} b={[x+2.5,.06,2.2]}/></>}
 {s.i===5&&<><Arrow s={s} a={[x+.6,3.05,1.5]} b={[.22,3.05,1.5]}/><Ring s={s} a={a.d.a} radius={32}/></>}
 {s.i===6&&<><Arrow s={s} a={[1.95,2.4,1.82]} b={[.24,2.4,1.82]}/><Arrow s={s} a={[.15,1.8,1.5]} b={[.15,3.24,1.5]} dash col={M}/><Ring s={s} a={a.d.a} radius={29}/></>}
 {s.i===7&&<><Arrow s={s} a={[2.1,4.1,-.2]} b={[2.1,2.9+s.fill*.3,-.2]}/><Arrow s={s} a={[-5.6,.6,.7]} b={[5.7,.6,.7]} dash col={M}/></>}
 {a.visible&&<g>
 <path d={'M'+a.p.x+' '+a.p.y+' L'+a.q.x+' '+a.q.y} stroke={M} strokeWidth="2.8" fill="none"/>
 <circle cx={a.p.x} cy={a.p.y} r="8.5" fill="none" stroke={M} strokeWidth="2.8"/><circle cx={a.p.x} cy={a.p.y} r="2.5" fill={F}/>
 <rect x={a.x} y={a.y} width={a.w} height={a.h} rx="10" fill={D} opacity=".96" stroke="#42676c" strokeWidth="1.5"/>
 <rect x={a.x+14} y={a.y+16} width="4" height="70" rx="2" fill={A}/>
 <text x={a.x+29} y={a.y+38} fill={F} fontSize={label} fontWeight="800" letterSpacing=".3">{a.d.title}</text>
 <text x={a.x+29} y={a.y+67} fill="#ccdedc" fontSize="19" fontWeight="500">{a.d.sub}</text>
 </g>}
 </g>
 </svg>;
};
