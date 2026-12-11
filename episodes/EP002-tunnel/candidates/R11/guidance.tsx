import {stableVisibility} from './temporal-stability';
import React from 'react';
import {State,V,project,clamp,ease,L,HEIGHT,SEA,state,DEFAULT,mouldOpen,wallX,bucketY,detailGap,wallRemoval,dockParkX,grabX,calloutSpan,dismantle,bulkheadFace,pipeX,pipeY} from './model';
const M='#53DEEF',A='#F3C574',F='#F8FAF2',D='#08222D';
type Anchor={a:V;title:string;sub:string;edge:'L'|'R'|'T'|'B'};
export const annotations=(s:State):Anchor=>{
 const x=s.nx,y=s.y;
 switch(s.i){
 case 0:return s.shot===0?{a:[3.1,2.65,.2],title:'JALAN DI BAWAH AIR',sub:'Potongan struktur terowongan',edge:'T'}:{a:[3.1,.39,.77],title:'ELEMEN BETON',sub:'Dirakit, bukan dibor memanjang',edge:'L'};
 case 1:return s.shot===0?{a:[dockParkX(s)+2.1,2.25,2.03+1.05*mouldOpen(s)],title:'CETAKAN DIBUKA',sub:'Beton sudah mengeras di darat',edge:'T'}:{a:[wallX(s)+.18,2.51,0],title:'DINDING PENUTUP',sub:'Dipasang agar air tidak masuk',edge:'T'};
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
   if(i===1){all.push(shot===0?[484,766,'T']:[324,510,'T']);continue;}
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
 const face=s.i===1&&s.shot===1?bulkheadFace(s):null;
 const c:V=face?face.c:s.i===2?(s.shot===0?[grabX(s),bucketY(s)-.30,0]:[.70,.4,.1]):annotations(s).a;
 const e:V=face?face.e:s.i===1?[.45,.35,.17]:s.i===2?(s.shot===0?[.80,.58,.64]:[.65,.38,.58]):s.i===6?[.10,.18,.15]:[.17,.20,.20];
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
// R08 helper graphics: mechanically meaningful world-projected arrows and brackets.
// Pick one route variant per beat in a deterministic prepass. No per-frame layout switches.
type Point={x:number;y:number;z:number};
type Cue={key:string;kind:'arrow'|'bracket';a:V;b:V;alpha:number};
type Mark={key:string;kind:Cue['kind'];a:Point;b:Point;alpha:number};
const envelope=(u:number,lo:number,hi:number)=>ease((u-lo)/.045)*ease((hi-u)/.045);
function cueSpecs(s:State):Cue[]{
 const u=s.u,x=s.nx,y=s.y,out:Cue[]=[];
 function add(key:string,kind:Cue['kind'],a:V,b:V,lo:number,hi:number){
  const alpha=envelope(u,lo,hi);if(alpha>0)out.push({key,kind,a,b,alpha});
 }
 function arrow(key:string,a:V,b:V,lo:number,hi:number){add(key,'arrow',a,b,lo,hi);}
 switch(s.i){
  case 0:arrow('travel-inside',[.7,.58,.77],[2.6,.58,.77],.40,.68);break;
  case 1:{
   const off=1.9+1.05*mouldOpen(s),park=dockParkX(s),wx=wallX(s);
   arrow('retract-form',[park+.9,2.86,off],[park+.9,2.86,off+1.25],.09,.34);
   arrow('wall-approach',[wx+.86,2.93,.66],[wx-.42,2.93,.66],.49,.66);
   const f=bulkheadFace(s);
   add('front-seal','bracket',f.c,[.14,1.09,1.45],.72,.97);break;}
  case 2:{
   const gx=grabX(s),by=bucketY(s),px=pipeX(s),py=pipeY(s);
   arrow('grab-down',[gx+1.12,by+.6,.55],[gx+1.12,by-.42,.55],.065,.225);
   arrow('grab-lift',[gx+1.1,by-.38,.55],[gx+1.1,by+.72,.55],.31,.47);
   arrow('stone-down',[px+.58,py+.02,.36],[px+.58,Math.max(.25,py-.75),.36],.72,.94);break;}
  case 3:arrow('tow-forward',[x+2.8,SEA+1.16,1.0],[x+5.5,SEA+1.16,1.0],.12,.85);break;
  case 4:arrow('lower',[x+3.95,y+2.25,1.36],[x+3.95,y+.66,1.36],.17,.86);break;
  case 5:arrow('align',[x-L/2+1.62,3.78,1.05],[x-L/2+.18,3.78,1.05],.15,.66);break;
  case 6:if(!s.shot)arrow('pump-up',[x-L/2+1.65,1.35,1.85],[x-L/2+1.65,2.45,1.85],.09,.47);
   else arrow('pressure',[detailGap(s)+1.30,2.13,1.72],[detailGap(s)+.15,2.13,1.72],.61,.94);break;
  default:{const vx=-10+7.2*ease((u-.32)/.21)+6*s.fill;arrow('backfill',[vx+.4,4.22,-.45],[vx+.4,3.43,-.45],.67,.94);break;}
 }
 return out;
}
const offsets:V[]=[[0,0,0],[.35,.35,0],[-.35,.35,0],[0,.60,.55],[0,-.35,.55],[.65,.15,-.35],[-.65,.15,-.35],[0,0,-.70]];
function projectCue(s:State,c:Cue,variant:number,card:ReturnType<typeof layout>):Mark|null{
 let a:Point,b:Point;
 if(c.kind==='arrow'){
  const d=offsets[variant],shift=(p:V):V=>[p[0]+d[0],p[1]+d[1],p[2]+d[2]];
  a=project(shift(c.a),s);b=project(shift(c.b),s);
 }else{
  const pts:Point[]=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])pts.push(project([c.a[0]+x*c.b[0],c.a[1]+y*c.b[1],c.a[2]+z*c.b[2]],s));
  if(pts.some(p=>p.z<=-1||p.z>=1))return null;
  a={x:Math.min(...pts.map(p=>p.x))-8,y:Math.min(...pts.map(p=>p.y))-8,z:0};
  b={x:Math.max(...pts.map(p=>p.x))+8,y:Math.max(...pts.map(p=>p.y))+8,z:0};
 }
 if(![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite)||a.z<=-1||a.z>=1||b.z<=-1||b.z>=1)return null;
 const l=Math.min(a.x,b.x)-15,r=Math.max(a.x,b.x)+15,t=Math.min(a.y,b.y)-15,bot=Math.max(a.y,b.y)+15;
 const safe=Math.min(l-48,1024-r,t-235,1495-bot);
 const separation=card.visible?Math.max(card.x-r,l-card.x-card.w,card.y-bot,t-card.y-card.h):100;
 const length=c.kind==='arrow'?Math.hypot(b.x-a.x,b.y-a.y):Math.min(r-l,bot-t);
 const alpha=c.alpha*ease(safe/30)*ease(separation/25)*ease((length-18)/35);
 return alpha>.001?{key:c.key,kind:c.kind,a,b,alpha}:null;
}
function planHelpers(){
 const n=DEFAULT.sceneFrames.reduce((a,b)=>a+b,0),caps:Record<string,number[][]>={};
 for(let f=0;f<n;f++){
  const s=state(f,DEFAULT),card=layout(s);
  for(const cue of cueSpecs(s)){
   const variants=cue.kind==='arrow'&&cue.key!=='align'&&cue.key!=='pump-up'?offsets.length:1;
   const arr=caps[cue.key]??(caps[cue.key]=Array.from({length:variants},()=>Array(n).fill(0)));
   for(let j=0;j<variants;j++){const p=projectCue(s,cue,j,card);if(p)arr[j][f]=p.alpha;}
  }
 }
 return Object.fromEntries(Object.entries(caps).map(([key,variants])=>{
  const tracks=variants.map(a=>stableVisibility(a)),scores=tracks.map((a,j)=>a.reduce((s,x)=>s+x,0)-j*.025);
  const route=scores.reduce((best,x,i)=>x>scores[best]?i:best,0);
  return [key,{route,alpha:tracks[route]}];
 }));
}
const helperPlan=planHelpers();
export function helperMarks(s:State):Mark[]{
 const card=layout(s),out:Mark[]=[];
 for(const c of cueSpecs(s)){
  const p=helperPlan[c.key],alpha=p?.alpha[s.frame]??0;if(!p||alpha<=.001)continue;
  const mark=projectCue(s,c,p.route,card);if(mark)out.push({...mark,alpha:Math.min(alpha,mark.alpha)});
 }
 return out;
}
const HelperLayer:React.FC<{s:State}>=({s})=><g>{helperMarks(s).map(m=>{
 const {a,b,alpha}=m;
 if(m.kind==='bracket'){
  const l=a.x,r=b.x,t=a.y,bot=b.y,k=Math.min(38,(r-l)*.20,(bot-t)*.20);
  const d='M'+(l+k)+' '+t+' H'+l+' V'+(t+k)+' M'+(r-k)+' '+t+' H'+r+' V'+(t+k)+' M'+l+' '+(bot-k)+' V'+bot+' H'+(l+k)+' M'+r+' '+(bot-k)+' V'+bot+' H'+(r-k);
  return <g key={m.key} opacity={alpha*.93} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={D} strokeWidth="8"/><path d={d} stroke={M} strokeWidth="4.4"/></g>;
 }
 const angle=Math.atan2(b.y-a.y,b.x-a.x),h=22,k=10;
 const back={x:b.x-h*Math.cos(angle),y:b.y-h*Math.sin(angle)};
 const lx=back.x-k*Math.sin(angle),ly=back.y+k*Math.cos(angle),rx=back.x+k*Math.sin(angle),ry=back.y-k*Math.cos(angle);
 const d='M'+a.x+' '+a.y+' L'+back.x+' '+back.y,tip='M'+b.x+' '+b.y+' L'+lx+' '+ly+' L'+rx+' '+ry+' Z';
 return <g key={m.key} opacity={alpha} strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={D} strokeWidth="11"/><path d={d} stroke={m.key==='pressure'?A:M} strokeWidth="7.5"/><path d={tip} fill={m.key==='pressure'?A:M} stroke={D} strokeWidth="2.8"/></g>;
})}</g>;
// EP001-inspired connected callout: marker/leader/card. Only the anchor follows the world.
const phase=(n:number,a:number,b:number)=>ease((n-a)/(b-a));
export const Guidance:React.FC<{s:State}>=({s})=>{
 const a=layout(s),x=s.nx,y=s.y,span=calloutSpan(s),fade=span.active?phase(span.age,0,10)*phase(span.remaining,0,13):0;
 const lock=phase(span.age,0,10),line=phase(span.age,4,16),bar=phase(span.age,15,25),title=phase(span.age,21,31),sub=phase(span.age,28,36);
 const titleSize=Math.min(35,(a.w-28)/Math.max(1,a.d.title.length*.65));
 const subSize=Math.min(25,(a.w-28)/Math.max(1,a.d.sub.length*.55));
 const endX=a.p.x+(a.q.x-a.p.x)*line,endY=a.p.y+(a.q.y-a.p.y)*line;
 return <svg width="100%" height="100%" viewBox="0 0 1080 1920" fontFamily="Arial,sans-serif" style={{position:'absolute',inset:0,pointerEvents:'none'}}>
 <defs><linearGradient id="barfill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#19313A" stopOpacity="1"/><stop offset="100%" stopColor={D} stopOpacity="1"/></linearGradient></defs>
 <HelperLayer s={s}/>
 <g opacity={fade}>
 {a.visible&&<g>
  <circle cx={a.p.x} cy={a.p.y} r={17+12*lock} stroke={M} strokeWidth="3" fill="none" opacity={.35*(1-lock)}/>
  <circle cx={a.p.x} cy={a.p.y} r="15" stroke={M} strokeWidth="4" fill="none" opacity={lock}/>
  <circle cx={a.p.x} cy={a.p.y} r="4" fill={A} stroke={D} strokeWidth="1.4" opacity={lock}/>
  <path d={'M'+a.p.x+' '+a.p.y+' L'+endX+' '+endY} stroke={D} strokeOpacity=".78" strokeWidth="5.8" strokeLinecap="round" fill="none"/>
  <path d={'M'+a.p.x+' '+a.p.y+' L'+endX+' '+endY} stroke={M} strokeWidth="4.1" strokeLinecap="round" fill="none"/>
  <g opacity={bar}>
   <rect x={a.x+1.5} y={a.y+1.5} width={a.w-3} height={a.h-3} rx="11" fill="url(#barfill)" stroke={M} strokeWidth="3"/>
   <path d={'M'+(a.x+14)+' '+(a.y+9)+'H'+(a.x+64)} stroke={A} strokeWidth="5" strokeLinecap="round"/>
   <path d={'M'+(a.x+a.w-47)+' '+(a.y+14)+'l-8 12m21-12l-8 12m21-12l-8 12'} stroke={M} strokeWidth="4" strokeLinecap="round"/>
   <text x={a.x+14} y={a.y+30} fontSize="16" fontWeight="800" letterSpacing="1.4" fill={M}>{String(s.i*2+s.shot+1).padStart(2,'0')} / DETAIL</text>
   <text x={a.x+13} y={a.y+62} fontSize={titleSize} fontWeight="850" fill={F} letterSpacing="-.35" opacity={title}>{a.d.title}</text>
   <text x={a.x+13} y={a.y+94} fontSize={subSize} fontWeight="550" fill="#DAE7E6" opacity={sub}>{a.d.sub}</text>
   <circle cx={a.q.x} cy={a.q.y} r="4.2" fill={A} stroke={D} strokeWidth="1.4"/>
  </g>
 </g>}
 </g></svg>;
};
