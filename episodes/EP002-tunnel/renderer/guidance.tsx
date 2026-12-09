import React from 'react';
import {State,V,project,clamp,ease,L,HEIGHT,SEA} from './model';
const M='#A2E9DD',A='#F3C574',F='#F8FAF2',D='#102128';
type Anchor={a:V;title:string;sub:string;edge:'L'|'R'|'T'|'B'};
export const annotations=(s:State):Anchor=>{
 const x=s.nx,y=s.y;
 switch(s.i){
 case 0:return {a:[3.1,2.65,.33],title:'IMMERSED TUBE',sub:'Elemen dirakit di dasar laut',edge:'T'};
 case 1:return {a:[3.37,1.45,1.10],title:'DINDING PENUTUP',sub:'Menahan air saat diapungkan',edge:'L'};
 case 2:return {a:[0,.03,2.0],title:'PARIT DASAR LAUT',sub:'Ruang untuk fondasi elemen',edge:'R'};
 case 3:return {a:[x+3.42,y+.6,.85],title:'PENGANGKUTAN',sub:'Kapal tunda menarik elemen',edge:'B'};
 case 4:return {a:[x+2.8,y+HEIGHT/2+.12,1.02],title:'KABEL PENGENDALI',sub:'Menuntun gerak turun elemen',edge:'L'};
 case 5:return {a:[x-L/2-.04,1.325,1.63],title:'SEGEL KARET',sub:'Mengelilingi bidang sambungan',edge:'R'};
 case 6:return {a:[x-L/2-.04,1.325,1.63],title:'TEKANAN AIR LAUT',sub:'Membantu merapatkan segel',edge:'R'};
 default:return {a:[2.0,2.68+s.fill*.45,-.25],title:'TIMBUNAN PELINDUNG',sub:'Melindungi elemen di parit',edge:'T'};
 }
};
// Frozen integer pixel docks, one per shot, fitted to the 3327-frame measured timeline.
type Dock=[number,number,'L'|'R'|'T'|'B'];
const slots:Dock[]=[
 [562,838,'T'],[276,618,'L'],[430,1102,'L'],[298,1146,'B'],
 [188,1080,'B'],[56,1146,'B'],[452,948,'B'],[474,948,'B'],
 [408,948,'L'],[452,926,'L'],[144,926,'T'],[166,926,'T'],
 [166,1102,'B'],[364,1014,'R'],[408,750,'L'],[496,772,'T']
];
export function layout(s:State){
 const d=annotations(s),p=project(d.a,s),w=380,h=104;
 const [x,y,edge]=slots[s.i*2+s.shot];
 const q=edge==='L'?{x:x+w,y:y+h/2}:edge==='R'?{x,y:y+h/2}:edge==='T'?{x:x+w/2,y:y+h}:{x:x+w/2,y};
 const distance=Math.hypot(Math.max(x-p.x,0,p.x-x-w),Math.max(y-p.y,0,p.y-y-h));
 const line=Math.hypot(p.x-q.x,p.y-q.y);
 const visible=distance>=25&&line<=360&&p.z>-1&&p.z<1&&p.x>35&&p.x<1045&&p.y>230&&p.y<1515;
 return {d,p,x,y,w,h,q,visible,edge,distance};
}
const Arrow:React.FC<{a:V;b:V;s:State;dash?:boolean;col?:string}>=({a,b,s,dash=false,col=A})=>{
 const p=project(a,s),q=project(b,s);const angle=Math.atan2(q.y-p.y,q.x-p.x),h=17;
 const tip=[q.x,q.y],l=[q.x-h*Math.cos(angle-.48),q.y-h*Math.sin(angle-.48)],r=[q.x-h*Math.cos(angle+.48),q.y-h*Math.sin(angle+.48)];
 if([p,q].some(k=>k.z>1||k.z< -1))return null;
 return <g><path d={'M'+p.x+' '+p.y+' L'+q.x+' '+q.y} fill="none" stroke={col} strokeWidth="4.5" opacity=".86" strokeDasharray={dash?'15 12':undefined} strokeDashoffset={dash?-(s.frame%54)*.7:undefined} strokeLinecap="round"/><path d={'M'+l.join(' ')+' L'+tip.join(' ')+' L'+r.join(' ')} fill="none" stroke={col} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/></g>;
};
// EP001-inspired connected callout: marker/leader/card. Only the anchor follows the world.
const phase=(n:number,a:number,b:number)=>ease((n-a)/(b-a));
export const Guidance:React.FC<{s:State}>=({s})=>{
 const a=layout(s),x=s.nx,y=s.y,fade=phase(s.age,0,10)*phase(s.remaining,0,13);
 const lock=phase(s.age,0,15),line=phase(s.age,7,24),bar=phase(s.age,24,38),title=phase(s.age,33,46),sub=phase(s.age,43,54);
 const titleSize=Math.min(32,(a.w-28)/Math.max(1,a.d.title.length*.65));
 const subSize=Math.min(24,(a.w-28)/Math.max(1,a.d.sub.length*.55));
 const endX=a.p.x+(a.q.x-a.p.x)*line,endY=a.p.y+(a.q.y-a.p.y)*line;
 return <svg width="100%" height="100%" viewBox="0 0 1080 1920" fontFamily="Arial,sans-serif" style={{position:'absolute',inset:0,pointerEvents:'none'}}>
 <defs><linearGradient id="barfill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#19313A" stopOpacity=".97"/><stop offset="100%" stopColor={D} stopOpacity=".94"/></linearGradient></defs>
 <g opacity={fade}>
 {/* Only intentional directional cues for movement. No looping pulsing ring, no animated label tracking. */}
 {s.i===3&&s.shot===0&&<Arrow s={s} a={[x-1,SEA+.55,-1.2]} b={[x+4,SEA+.55,-1.2]} col={A}/>}
 {s.i===4&&s.shot===0&&<Arrow s={s} a={[x-2.8,y+2.55,1.9]} b={[x-2.8,y+.7,1.9]} col={A}/>}
 {s.i===6&&s.shot===1&&<Arrow s={s} a={[1.3,2.2,1.72]} b={[.22,2.2,1.72]} col={A}/>}
 {a.visible&&<g>
  <circle cx={a.p.x} cy={a.p.y} r={16+10*(1-lock)} stroke={M} strokeWidth="1.5" fill="none" opacity={1-lock}/>
  <circle cx={a.p.x} cy={a.p.y} r="15" stroke={M} strokeWidth="2.6" fill="none" opacity={lock}/>
  <circle cx={a.p.x} cy={a.p.y} r="4" fill={A} stroke={D} strokeWidth="1.4" opacity={lock}/>
  <path d={'M'+a.p.x+' '+a.p.y+' L'+endX+' '+endY} stroke={D} strokeOpacity=".78" strokeWidth="5.8" strokeLinecap="round" fill="none"/>
  <path d={'M'+a.p.x+' '+a.p.y+' L'+endX+' '+endY} stroke={A} strokeWidth="3.1" strokeLinecap="round" fill="none"/>
  <g opacity={bar}>
   <rect x={a.x} y={a.y} width={a.w} height={a.h} rx="7" fill="url(#barfill)" stroke="#63878B" strokeWidth="1.5"/>
   <path d={'M'+(a.x+7)+' '+(a.y+2)+'H'+(a.x+a.w-7)} stroke={A} strokeWidth="3" strokeLinecap="round"/>
   <text x={a.x+14} y={a.y+23} fontSize="16" fontWeight="800" letterSpacing="1.4" fill={M}>{String(s.i*2+s.shot+1).padStart(2,'0')} / DETAIL</text>
   <text x={a.x+13} y={a.y+60} fontSize={titleSize} fontWeight="850" fill={F} letterSpacing="-.35" opacity={title}>{a.d.title}</text>
   <text x={a.x+13} y={a.y+87} fontSize={subSize} fontWeight="550" fill="#DAE7E6" opacity={sub}>{a.d.sub}</text>
   <circle cx={a.q.x} cy={a.q.y} r="4.2" fill={A} stroke={D} strokeWidth="1.4"/>
  </g>
 </g>}
 </g></svg>;
};
