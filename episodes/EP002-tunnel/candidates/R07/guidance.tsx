import React from 'react';
import {State,V,project,clamp,ease,L,HEIGHT,SEA,state,DEFAULT,mouldOpen,wallX,bucketY,detailGap,wallRemoval,dockParkX,grabX,calloutSpan,dismantle} from './model';
const M='#A2E9DD',A='#F3C574',F='#F8FAF2',D='#102128';
type Anchor={a:V;title:string;sub:string;edge:'L'|'R'|'T'|'B'};
export const annotations=(s:State):Anchor=>{
 const x=s.nx,y=s.y;
 switch(s.i){
 case 0:return s.shot===0?{a:[3.1,2.65,.2],title:'IMMERSED TUBE',sub:'Elemen dirakit di dasar laut',edge:'T'}:{a:[3.1,.39,.77],title:'RUANG JALAN',sub:'Di dalam sel beton terpisah',edge:'L'};
 case 1:return s.shot===0?{a:[dockParkX(s)+2.1,2.25,2.03+1.05*mouldOpen(s)],title:'CETAKAN DIBUKA',sub:'Beton sudah mengeras di darat',edge:'T'}:{a:[wallX(s),1.45,.93],title:'DINDING PENUTUP',sub:'Dipasang agar air tidak masuk',edge:'R'};
 case 2:return s.shot===0?{a:[grabX(s),bucketY(s)-.25,.38],title:'PENGERUKAN',sub:'Parit dibentuk di dasar laut',edge:'R'}:{a:[.65,.14,.22],title:'LAPIS FONDASI',sub:'Dasar diratakan untuk elemen',edge:'L'};
 case 3:return s.shot===0?{a:[x+3.42,y+.60,.85],title:'ELEMEN TERAPUNG',sub:'Kedua ujung masih tertutup',edge:'B'}:{a:[x+4.9,SEA,.15],title:'TARIKAN KAPAL',sub:'Tali menarik elemen ke lokasi',edge:'T'};
 case 4:return {a:[x+2.8,y+HEIGHT/2+.12,1.02],title:'KABEL PENGENDALI',sub:'Menuntun gerak turun elemen',edge:'L'};
 case 5:return {a:[x-L/2-.08,1.325,1.60],title:'SEGEL KARET',sub:'Mengelilingi bidang sambungan',edge:'R'};
 case 6:return s.shot===0?{a:[x-L/2+.25,2.85,1.17],title:'AIR DIPOMPA',sub:'Ruang sambungan dikeringkan',edge:'R'}:{a:[detailGap(s)/2,2.36,1.54],title:'SEGEL TERTEKAN',sub:'Beda tekanan merapatkannya',edge:'T'};
 default:return s.shot===0?{a:dismantle(s,-1,2).p,title:'PENUTUP DILEPAS',sub:'Sambungan telah diamankan',edge:'T'}:{a:[2,2.68+s.fill*.45,-.25],title:'TIMBUNAN PELINDUNG',sub:'Melindungi elemen di parit',edge:'T'};
 }
};
// Plan exactly once over the frozen measured timeline. An integer dock is held for an entire shot.
// No per-frame route selection or moving text. Bounds include every analytic anchor in the shot.
type Edge='L'|'R'|'T'|'B';type Dock=[number,number,Edge];
const w=424,h=112;
const docking=(x:number,y:number,edge:Edge)=>edge==='L'?{x:x+w,y:y+h/2}:edge==='R'?{x,y:y+h/2}:edge==='T'?{x:x+w/2,y:y+h}:{x:x+w/2,y};
const rectGap=(p:{x:number;y:number},x:number,y:number)=>Math.hypot(Math.max(x-p.x,0,p.x-x-w),Math.max(y-p.y,0,p.y-y-h));
function buildSlots():Dock[]{
 const all:Dock[]=[];let start=0;
 for(let i=0;i<DEFAULT.sceneFrames.length;i++){
  const n=DEFAULT.sceneFrames[i],split=Math.round(n*.52);
  for(let shot=0;shot<2;shot++){
   const from=shot?split:0,to=shot?n:split;
   // Integer-pixel docks preflighted over each active interval and hero box.
   if(i===1){all.push(shot===0?[388,782,'T']:[244,734,'T']);continue;}
   if(i===2){all.push(shot===0?[292,1198,'B']:[324,1246,'B']);continue;}
   const active=Array.from({length:to-from},(_,j)=>state(start+from+j,DEFAULT)).filter(s=>calloutSpan(s).active);
   if(!active.length)throw Error('No active callout interval');
   const samples=active.map(s=>project(annotations(s).a,s));
   const x0=Math.min(...samples.map(p=>p.x)),x1=Math.max(...samples.map(p=>p.x)),y0=Math.min(...samples.map(p=>p.y)),y1=Math.max(...samples.map(p=>p.y));
   const corners=[{x:x0,y:y0},{x:x1,y:y0},{x:x0,y:y1},{x:x1,y:y1}];
   const center={x:(x0+x1)/2,y:(y0+y1)/2};
   const pref=annotations(active[Math.floor(active.length/2)]).edge;
   const boxes=active.map(protectedBox).filter((b):b is NonNullable<ReturnType<typeof protectedBox>>=>b!==null);
   const union=boxes.length?{l:Math.min(...boxes.map(b=>b.l)),r:Math.max(...boxes.map(b=>b.r)),t:Math.min(...boxes.map(b=>b.t)),b:Math.max(...boxes.map(b=>b.b))}:null;
   let best:Dock|null=null,bestScore=Infinity;
   for(let y=270;y<=1420-h;y+=16)for(let x=52;x<=1028-w;x+=16){
    const boxGap=Math.hypot(Math.max(x-x1,0,x0-x-w),Math.max(y-y1,0,y0-y-h));if(boxGap<30)continue;
    if(union&&Math.min(x+w,union.r)>Math.max(x,union.l)&&Math.min(y+h,union.b)>Math.max(y,union.t))continue;
    for(const edge of ['L','R','T','B'] as Edge[]){
     const q=docking(x,y,edge);
     if(edge==='L'&&center.x<q.x||edge==='R'&&center.x>q.x||edge==='T'&&center.y<q.y||edge==='B'&&center.y>q.y)continue;
     const maxLine=Math.max(...corners.map(p=>Math.hypot(p.x-q.x,p.y-q.y)));
     if(maxLine>360)continue;
     const overlap=Math.max(0,Math.min(x+w,830)-Math.max(x,250))*Math.max(0,Math.min(y+h,1150)-Math.max(y,700))/(w*h);
     const score=maxLine+(edge===pref?0:55)+overlap*120+Math.abs(y+h/2-900)*.015;
     if(score<bestScore){bestScore=score;best=[x,y,edge];}
    }
   }
   if(!best)throw Error('No fixed callout dock for scene '+i+' shot '+shot);
   all.push(best);
  }start+=n;
 }return all;
}
const slots=buildSlots();
// Project a conservative critical-action box, not the entire supporting world.
export function protectedBox(s:State){
 const c:V=s.i===2?(s.shot===0?[grabX(s),bucketY(s)-.30,0]:[.70,.4,.1]):annotations(s).a;
 const e:V=s.i===1?(s.shot===0?[.45,.35,.17]:[.16,.65,.50]):s.i===2?(s.shot===0?[.80,.58,.64]:[.65,.38,.58]):s.i===6?[.10,.18,.15]:[.17,.20,.20];
 const pts=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])pts.push(project([c[0]+e[0]*x,c[1]+e[1]*y,c[2]+e[2]*z],s));
 return {l:Math.min(...pts.map(p=>p.x)),r:Math.max(...pts.map(p=>p.x)),t:Math.min(...pts.map(p=>p.y)),b:Math.max(...pts.map(p=>p.y))};
}
export function layout(s:State){
 const d=annotations(s),p=project(d.a,s),[x,y,edge]=slots[s.i*2+s.shot],q=docking(x,y,edge);
 const distance=rectGap(p,x,y),line=Math.hypot(p.x-q.x,p.y-q.y);
 const active=calloutSpan(s).active,box=protectedBox(s);
 const protectedOverlap=active&&box?Math.max(0,Math.min(x+w,box.r)-Math.max(x,box.l))*Math.max(0,Math.min(y+h,box.b)-Math.max(y,box.t))/(w*h):0;
 const visible=active&&distance>=25&&line<=360&&p.z>-1&&p.z<1&&p.x>35&&p.x<1045&&p.y>230&&p.y<1515;
 return {d,p,x,y,w,h,q,visible,edge,distance,active,protectedOverlap};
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
 const a=layout(s),x=s.nx,y=s.y,span=calloutSpan(s),fade=span.active?phase(span.age,0,10)*phase(span.remaining,0,13):0;
 const lock=phase(span.age,0,10),line=phase(span.age,4,16),bar=phase(span.age,15,25),title=phase(span.age,21,31),sub=phase(span.age,28,36);
 const titleSize=Math.min(33,(a.w-28)/Math.max(1,a.d.title.length*.65));
 const subSize=Math.min(25,(a.w-28)/Math.max(1,a.d.sub.length*.55));
 const endX=a.p.x+(a.q.x-a.p.x)*line,endY=a.p.y+(a.q.y-a.p.y)*line;
 return <svg width="100%" height="100%" viewBox="0 0 1080 1920" fontFamily="Arial,sans-serif" style={{position:'absolute',inset:0,pointerEvents:'none'}}>
 <defs><linearGradient id="barfill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#19313A" stopOpacity="1"/><stop offset="100%" stopColor={D} stopOpacity="1"/></linearGradient></defs>
 <g opacity={fade}>
 {/* Only intentional directional cues for movement. No looping pulsing ring, no animated label tracking. */}
 {s.i===3&&s.shot===0&&<Arrow s={s} a={[x-1,SEA+.55,-1.2]} b={[x+4,SEA+.55,-1.2]} col={A}/>}
 {s.i===4&&s.shot===0&&<Arrow s={s} a={[x-2.8,y+2.55,1.9]} b={[x-2.8,y+.7,1.9]} col={A}/>}
 {s.i===6&&s.shot===0&&<Arrow s={s} a={[x+3.6,3.2,.8]} b={[x+1.7,3.2,.8]} col={A}/>}
 {s.i===6&&s.shot===1&&<Arrow s={s} a={[detailGap(s)+1.18,2.25,1.65]} b={[detailGap(s)+.16,2.25,1.65]} col={A}/>}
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
   <text x={a.x+13} y={a.y+62} fontSize={titleSize} fontWeight="850" fill={F} letterSpacing="-.35" opacity={title}>{a.d.title}</text>
   <text x={a.x+13} y={a.y+94} fontSize={subSize} fontWeight="550" fill="#DAE7E6" opacity={sub}>{a.d.sub}</text>
   <circle cx={a.q.x} cy={a.q.y} r="4.2" fill={A} stroke={D} strokeWidth="1.4"/>
  </g>
 </g>}
 </g></svg>;
};
