import React from 'react';
import {AbsoluteFill} from 'remotion';
import {State,Dock,W,H,alpha,anchor,project,walkY,Z,heroWorkerX,ease} from './model';
import {BrandHeader} from './BrandHeader';
const C={white:'#F4F6F2',muted:'#C0D3D3',mint:'#9DE5D8',gold:'#E9B949',deep:'#173A41'};
const titles=['JALAN SEBELUM JEMBATAN?','LEBAR 6,26 METER','CATWALK SEMENTARA','KABEL PENOPANG','PANEL JARING','PENARIKAN BUNDEL','127 KAWAT BAJA','374 BUNDEL','BLOK JANGKAR','DEK DIANGKAT','JALUR BEBAN','DARI CATWALK KE JEMBATAN'];
const subs=['Dek permanen belum terpasang','Satu jalur kerja • laporan proyek','Shiziyang • catwalk selesai 13 Des 2026','Kabel sementara membentang lewat menara','Lantai kerja ditopang kabel','Strand ditarik ke posisi kabel utama','Dalam satu bundel menurut laporan','Diameter rencana sekitar 1,5 m','Menahan tarikan kabel utama','Kabel vertikal menghubungkan dek','Arah transfer beban secara konseptual','Hasil masa depan, bukan kondisi saat ini'];
const labels=['CATWALK','JALUR KERJA','CATWALK','TALI PENOPANG','PANEL JARING','BUNDEL KAWAT','KAWAT BAJA','BUNDEL STRAND','TERMINAL JANGKAR','MODUL DEK','KABEL UTAMA','DEK PERMANEN'];
const detail=['Platform sementara','Lebar 6,26 m dilaporkan','Tempat pemasangan kabel','Menopang lantai kerja','Dipasang di atas penopang','Ditarik sepanjang jalur','Penampang skematik','Penampang skematik','Menahan ujung kabel','Naik ke posisi akhir','Meneruskan beban','Dua tingkat ilustratif'];
const stage=(i:number)=>i<3?'MILESTONE • 13 DES 2026':i<5?'SKEMA TAHAP AWAL':i===6||i===7?'SKEMA PENAMPANG': 'ILUSTRASI TAHAP BERIKUTNYA';
const Callout:React.FC<{s:State;d:Dock|null}>=({s,d})=>{
 const a=alpha(s.u);if(!d||a<=0)return null;
 const m=project(anchor(s),s),ex=d.x+d.w/2,ey=d.edge==='T'?d.y:d.y+d.h,mid=d.edge==='T'?ey-28:ey+28;
 const path='M '+m.x+' '+m.y+' L '+m.x+' '+mid+' L '+ex+' '+mid+' L '+ex+' '+ey;
 return <>
 <svg viewBox={'0 0 '+W+' '+H} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
 <g opacity={a} fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={path} stroke="#193B42" strokeWidth={8}/><path d={path} stroke={C.mint} strokeWidth={3.8}/><circle cx={m.x} cy={m.y} r={11} stroke={C.mint} strokeWidth={3.6} fill={C.deep}/><circle cx={m.x} cy={m.y} r={4.4} fill={C.gold}/></g></svg>
 <div style={{position:'absolute',left:d.x,top:d.y,width:d.w,height:d.h,opacity:a,background:C.deep,border:'2px solid #74AEA9',borderRadius:12,display:'flex',boxSizing:'border-box',alignItems:'center',gap:13,padding:'10px 16px',boxShadow:'0 8px 20px rgba(12,32,36,.24)'}}><div style={{width:5,height:51,borderRadius:3,background:C.gold,flexShrink:0}}/><div style={{color:C.white,lineHeight:1.12}}><div style={{fontSize:25,fontWeight:800,letterSpacing:.35}}>{labels[s.i]}</div><div style={{fontSize:20,color:C.muted,marginTop:5}}>{detail[s.i]}</div></div></div>
 </>;
};
const WidthBracket:React.FC<{s:State}>=({s})=>{
 if(s.i!==1)return null;
 const x=heroWorkerX(s)+.63, y=walkY(x)+.08;
 const a=project([x,y,Z-.44],s),b=project([x,y,Z+.44],s);
 if(a.depth<.35||b.depth<.35||Math.min(a.x,b.x)<45||Math.max(a.x,b.x)>1015||Math.min(a.y,b.y)<180||Math.max(a.y,b.y)>1460)return null;
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy),nx=-dy/l*12,ny=dx/l*12;
 return <svg viewBox={'0 0 '+W+' '+H} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}><g opacity={alpha(s.u)*ease((s.local-s.event+6)/18)} stroke={C.gold} strokeWidth="5" strokeLinecap="round"><line x1={a.x} y1={a.y} x2={b.x} y2={b.y}/><line x1={a.x-nx} y1={a.y-ny} x2={a.x+nx} y2={a.y+ny}/><line x1={b.x-nx} y1={b.y-ny} x2={b.x+nx} y2={b.y+ny}/></g></svg>;
};
const Mini:React.FC<{i:number}>=({i})=><svg viewBox="0 0 156 58" width="145" height="54" style={{flexShrink:0}}><g strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
 {i===6||i===7?<>{Array.from({length:12},(_,j)=><circle key={j} cx={20+(j%4)*18+(Math.floor(j/4)%2)*7} cy={14+Math.floor(j/4)*15} r="6" fill="#A9C1C3" stroke={C.mint}/>)}<path d="M103 29h37m-9-8 9 8-9 8" stroke={C.gold}/></>:<><path d="M12 49V9m132 40V9M12 12Q78 68 144 12" stroke={C.mint}/>{i>=9?<><path d="M12 46H144" stroke={C.gold}/>{[34,56,78,100,122].map(x=><path key={x} d={'M'+x+' '+(40-((x-78)/44)**2*15)+'V46'} stroke="#A7C3C6"/>)}</>:<path d="M12 22Q78 78 144 22" stroke={C.gold} strokeDasharray="7 5"/>}</>}
 </g></svg>;
export const Overlay:React.FC<{s:State;dock:Dock|null}>=({s,dock})=><AbsoluteFill style={{pointerEvents:'none'}}>
 <AbsoluteFill style={{background:'linear-gradient(180deg,rgba(13,32,37,.87) 0%,rgba(13,32,37,.24) 8%,transparent 17%,transparent 70%,rgba(13,32,37,.60) 83%,rgba(13,32,37,.98) 100%)'}}/>
 <BrandHeader/><WidthBracket s={s}/><Callout s={s} d={dock}/>
 <div style={{position:'absolute',left:60,right:126,top:1484,color:C.white}}>
 <div style={{display:'flex',alignItems:'center',gap:11,marginBottom:14}}><div style={{width:42,height:5,borderRadius:3,background:C.gold}}/><span style={{fontSize:20,color:C.mint,fontWeight:800,letterSpacing:1.2}}>{stage(s.i)}</span></div>
 <div style={{fontWeight:900,fontSize:s.i===11?46:53,lineHeight:1.05,letterSpacing:-.55}}>{titles[s.i]}</div>
 <div style={{marginTop:14,display:'flex',alignItems:'center',gap:15,minHeight:57}}><Mini i={s.i}/><div style={{color:C.muted,fontSize:25,lineHeight:1.18,maxWidth:670}}>{subs[s.i]}</div></div></div>
 <div style={{position:'absolute',left:60,right:126,bottom:65,fontSize:18,color:'#BED1D0',letterSpacing:.4}}>ILUSTRASI • BUKAN PANDUAN KONSTRUKSI</div>
 </AbsoluteFill>;
