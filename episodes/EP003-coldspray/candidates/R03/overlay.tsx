import React from 'react';
import {AbsoluteFill} from 'remotion';
import {State,W,H,Dock,anchor,project,arrowSpec,alpha,ease,titles,subtitles,cardTitles,cardSubs} from './model';
import {BrandHeader} from './BrandHeader';
const C={white:'#F4F6F2',muted:'#C0D3D3',mint:'#9DE5D8',amber:'#E9B949',deep:'#173A41'};
export type Layout={dock:Dock|null;arrow:boolean};
const Mark:React.FC<{s:State;l:Layout}>=({s,l})=>{
 const d=l.dock,a=alpha(s.u);if(!d||a<=0||s.i===13||s.i===14)return null;
 const m=project(anchor(s),s),ex=d.x+d.w*.5,ey=d.edge==='T'?d.y:d.y+d.h;
 const mid=d.edge==='T'?ey-32:ey+32;
 const path='M '+m.x+' '+m.y+' L '+m.x+' '+mid+' L '+ex+' '+mid+' L '+ex+' '+ey;
 const ar=l.arrow?arrowSpec(s):null;
 const p=ar?project(ar.a,s):null,q=ar?project(ar.b,s):null;
 const v=p&&q?Math.atan2(q.y-p.y,q.x-p.x):0;
 const h=q?{x:q.x-21*Math.cos(v),y:q.y-21*Math.sin(v)}:null;
 return <>
 <svg viewBox={'0 0 '+W+' '+H} style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
 <g opacity={a} fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={path} stroke="#193B42" strokeWidth={8}/><path d={path} stroke={C.mint} strokeWidth={3.6}/><circle cx={m.x} cy={m.y} r={12} stroke={C.mint} strokeWidth={3.6} fill={C.deep}/><circle cx={m.x} cy={m.y} r={4.7} fill={C.amber}/></g>
 {p&&q&&h&&<g opacity={a} strokeLinecap="round" strokeLinejoin="round"><line x1={p.x} y1={p.y} x2={h.x} y2={h.y} stroke="#193B42" strokeWidth={13}/><line x1={p.x} y1={p.y} x2={h.x} y2={h.y} stroke={C.amber} strokeWidth={7}/><path d={'M '+q.x+' '+q.y+' L '+(h.x-11*Math.sin(v))+' '+(h.y+11*Math.cos(v))+' L '+(h.x+11*Math.sin(v))+' '+(h.y-11*Math.cos(v))+' Z'} fill={C.amber} stroke="#193B42" strokeWidth={3}/></g>}
 </svg>
 <div style={{position:'absolute',left:d.x,top:d.y,width:d.w,height:d.h,opacity:a,background:C.deep,border:'2px solid #74AEA9',borderRadius:12,display:'flex',boxSizing:'border-box',alignItems:'center',padding:'10px 17px',gap:14,boxShadow:'0 8px 20px rgba(12,32,36,.24)'}}>
 <div style={{width:5,height:49,borderRadius:3,background:C.amber,flexShrink:0}}/>
 <div style={{color:C.white,lineHeight:1.12}}><div style={{fontSize:25,fontWeight:800,letterSpacing:.35}}>{cardTitles[s.i]}</div><div style={{fontSize:20,color:C.muted,marginTop:5}}>{cardSubs[s.i]}</div></div>
 </div>
 </>;
};
const MiniDiagram:React.FC<{s:State}>=({s})=>{
 const kind=s.i===0||s.i===1||s.i===8||s.i===15?'deposit':s.i===2||s.i===3?'flow':s.i===4||s.i===5||s.i===6?'impact':s.i===7?'layers':s.i===9||s.i===10?'oxide':s.i===12?'order':null;
 if(!kind)return null;
 return <svg viewBox="0 0 160 52" width="150" height="49" style={{flexShrink:0}}>
 <g strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.4">
 {kind==='deposit'||kind==='layers'?<><path d="M5 40H155" stroke={C.mint}/><rect x="13" y="32" width="132" height="8" rx="3" fill="#809da2"/>{[0,1,2,3,4,5].map(i=><rect key={i} x={16+i*22} y={24-(i%2)*3} width="18" height={8+(i%2)*3} rx="3" fill={C.amber}/>)}<path d="M78 5V18M70 12L78 20L86 12" stroke={C.mint} fill="none"/></>:null}
 {kind==='flow'?<><path d="M8 6H43L67 19H86L113 6H150M8 46H43L67 33H86L113 46H150" fill="none" stroke={C.mint}/><path d="M18 26H138M129 18L140 26L129 34" stroke={C.amber} fill="none"/>{[30,48,70,94,120].map(x=><circle key={x} cx={x} cy="26" r="3" fill="#F4F6F2"/>)}</>:null}
 {kind==='impact'?<><circle cx="34" cy="26" r="14" fill="#ADC2C2"/><path d="M53 26H78M70 18L79 26L70 34" stroke={C.amber} fill="none"/><ellipse cx="105" cy="26" rx="9" ry="21" fill="#ADC2C2"/><rect x="116" y="5" width="16" height="42" rx="3" fill={C.mint}/></>:null}
 {kind==='oxide'?<><rect x="10" y="6" width="140" height="15" rx="3" fill="#B8CBCA"/><rect x="10" y="31" width="140" height="15" rx="3" fill="#7D9DA2"/>{[32,76,116].map(x=><rect key={x} x={x-9} y="23" width="18" height="6" rx="2" fill={C.amber}/>)}</>:null}
 {kind==='order'?<>{[0,1,2,3,4,5,6,7].map(i=><circle key={i} cx={12+(i%4)*13+Math.sin(i*5)*4} cy={12+Math.floor(i/4)*23+Math.cos(i*3)*4} r="4.7" fill={C.amber}/>)}<path d="M61 26H92M85 19L93 26L85 33" stroke={C.mint} fill="none"/>{[0,1,2,3,4,5,6,7].map(i=><circle key={i} cx={106+(i%4)*13} cy={13+Math.floor(i/4)*23} r="4.7" fill={C.amber}/>)}</>:null}
 </g></svg>;
};
const Compare:React.FC<{s:State}>=({s})=>{
 if(s.i!==13&&s.i!==14)return null;
 const a=s.i===14?1:s.ratio;
 return <div style={{position:'absolute',left:60,right:126,top:1236,display:'flex',gap:18}}>
 <div style={{flex:1,padding:'15px 19px',background:'#203D44',border:'2px solid #78969C',borderRadius:13,color:C.white}}>
 <div style={{fontSize:20,color:C.muted,fontWeight:700}}>TANPA PERLAKUAN</div><div style={{fontSize:44,fontWeight:900,color:C.white,marginTop:5}}>1× <span style={{fontSize:22,fontWeight:650}}>acuan gagal</span></div></div>
 <div style={{flex:1,padding:'15px 19px',background:'#203D44',border:'2px solid #80BDB6',borderRadius:13,color:C.white,opacity:a}}>
 <div style={{fontSize:20,color:C.mint,fontWeight:750}}>DENGAN PERLAKUAN</div><div style={{fontSize:44,fontWeight:900,color:C.amber,marginTop:5}}>≥4× <span style={{fontSize:22,fontWeight:650,color:C.white}}>tegangan acuan</span></div></div>
 </div>;
};
export const Overlay:React.FC<{s:State;l:Layout}>=({s,l})=><AbsoluteFill style={{pointerEvents:'none'}}>
 <AbsoluteFill style={{background:'linear-gradient(180deg,rgba(13,32,37,.88) 0%,rgba(13,32,37,.25) 8%,transparent 17%,transparent 71%,rgba(13,32,37,.55) 82%,rgba(13,32,37,.98) 100%)'}}/>
 <BrandHeader/>
 <Mark s={s} l={l}/>
 <Compare s={s}/>
 <div style={{position:'absolute',left:60,right:126,top:1488,color:C.white}}>
 <div style={{display:'flex',alignItems:'center',gap:11,marginBottom:14}}><div style={{width:42,height:5,borderRadius:3,background:C.amber}}/><span style={{fontSize:20,color:C.mint,fontWeight:800,letterSpacing:1.4}}>{s.i===12?'SKEMA NANOSKALA':s.i>=11&&s.i<=14?'KONDISI EKSPERIMEN':s.i>=4&&s.i<=7?'DETAIL MIKRO':s.i===9||s.i===10?'SKEMA ANTARMUKA':'MEKANISME'}</span></div>
 <div style={{fontWeight:900,fontSize:s.i===15?45:51,lineHeight:1.06,letterSpacing:-.6}}>{titles[s.i]}</div>
 <div style={{marginTop:15,display:'flex',gap:15,alignItems:'center',minHeight:53}}><MiniDiagram s={s}/><div style={{color:C.muted,fontSize:26,lineHeight:1.17,maxWidth:680}}>{subtitles[s.i]}</div></div>
 </div>
 <div style={{position:'absolute',left:60,right:126,bottom:65,fontSize:18,color:'#BED1D0',letterSpacing:.6}}>ILUSTRASI • BUKAN SIMULASI MATERIAL</div>
 </AbsoluteFill>;
