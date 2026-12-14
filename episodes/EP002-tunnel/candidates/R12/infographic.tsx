import React from 'react';
import {State,ease} from './model';
import {beatAt,Icon} from './editorial-beats';
import {Diagram} from './diagram';
const cyan='#53DEEF', gold='#F3C574', ink='#08222D', white='#F7FBFA';
const paths:Record<Icon,string>={
 water:'M12 2C9 8 5 11 5 16a7 7 0 0014 0c0-5-4-8-7-14Z M8 17q1 3 4 3',
 blocks:'M2 7 7 4 12 7 7 10 2 7Zm0 0v7l5 3 5-3V7m-5 3v7M13 9l4-2 5 3v7l-5 3-5-3v-5m5 1v7',
 shield:'M12 2 21 6v7c0 4-4 8-9 10-5-2-9-6-9-10V6l9-4ZM8 12l3 3 5-6',
 tool:'M4 5h13v4H4zM7 9v12m7-12v12M3 21h15M17 7h4v8',
 arrow:'M3 12h17m-6-6 6 6-6 6M3 6h6M3 18h6',
 depth:'M12 2v17m-6-6 6 6 6-6M3 22h18M4 4h3m-3 5h3',
 pressure:'M2 8h7m-3-3 3 3-3 3m16-3h-7m3-3-3 3 3 3M10 2v20m4-20v20',
 layers:'M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
};
export const TechIcon:React.FC<{name:Icon;color?:string;size?:number}>=({name,color=cyan,size=36})=><svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
export const Sticker:React.FC<{icon:Icon;text:string;accent?:string}>=({icon,text,accent=cyan})=><div style={{display:'flex',alignItems:'center',gap:9,padding:'7px 12px',border:'2px solid '+accent,borderRadius:11,background:'rgba(8,34,45,.91)',color:white,fontSize:17,fontWeight:850,letterSpacing:.45,whiteSpace:'nowrap'}}><TechIcon name={icon} color={accent} size={24}/>{text}</div>;
export const StickerStrip:React.FC<{s:State}>=({s})=>{const {beat,badgeOpacity}=beatAt(s);return <div style={{position:'absolute',left:58,right:126,top:153,height:63,display:'flex',alignItems:'center',gap:12,opacity:badgeOpacity,pointerEvents:'none'}}><Sticker icon={beat.icon} text={beat.tag}/><Sticker icon={s.i===5||s.i===6?'shield':'layers'} text={beat.second} accent={s.i===5||s.i===6?gold:cyan}/></div>};
const HookDiagram:React.FC<{s:State}>=({s})=>{const a=beatAt(s),assembly=a.beat.from>0,shift=18*(1-ease((a.local-a.beat.from)/72));return <div style={{display:'flex',alignItems:'center',gap:16}}><svg width="154" height="62" viewBox="0 0 154 62" fill="none">{assembly?<><g transform={'translate('+(-shift)+' 0)'}><rect x="20" y="18" width="50" height="28" rx="4" fill="#486874" stroke={cyan} strokeWidth="3"/><path d="M27 26h36v12H27z" stroke={white} strokeWidth="2"/></g><g transform={'translate('+shift+' 0)'}><rect x="82" y="18" width="50" height="28" rx="4" fill="#27565C" stroke={cyan} strokeWidth="3"/><path d="M89 26h36v12H89z" stroke={white} strokeWidth="2"/></g><path d="M77 19v26" stroke={gold} strokeWidth="5" opacity={a.progress}/></>:<><path d="M8 10q12-8 24 0t24 0t24 0t24 0t24 0t24 0" stroke={cyan} strokeWidth="3"/><rect x="25" y="23" width="104" height="31" rx="4" fill="#486874" stroke={white} strokeWidth="3"/><rect x="34" y="31" width="86" height="15" rx="3" fill={ink} stroke={cyan} strokeWidth="2"/><path d="M76 26v25" stroke={gold} strokeWidth="3"/></>}</svg><div><div style={{fontSize:23,fontWeight:900,color:white}}>{assembly?'ELEMEN + ELEMEN':'AIR DI LUAR • JALAN DI DALAM'}</div><div style={{fontSize:18,color:'#CEE4E9'}}>{assembly?'Skema perakitan immersed tube':'Ilustrasi potongan struktur'}</div></div></div>};
export const NarrativeBar:React.FC<{s:State}>=({s})=>{const {beat,progress}=beatAt(s);const alpha=.85+.15*progress;return <div style={{position:'absolute',left:58,right:126,top:1514,height:304,color:white,opacity:alpha,pointerEvents:'none'}}>
 <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:8}}><span style={{fontSize:19,fontWeight:900,background:cyan,color:ink,borderRadius:7,padding:'7px 13px',letterSpacing:1}}>{'TAHAP '+String(s.i+1).padStart(2,'0')+' / 08'}</span><div style={{height:3,background:cyan,opacity:.7,flex:1}}/><span style={{color:cyan,fontSize:21,fontWeight:800}}>///</span></div>
 <div style={{borderLeft:'7px solid '+cyan,paddingLeft:16}}><div style={{fontSize:beat.headline.length>25?43:49,fontWeight:900,letterSpacing:-.6,lineHeight:1.06}}>{beat.headline}</div><div style={{fontSize:25,color:'#DAEEF0',lineHeight:1.15,marginTop:8}}>{beat.sub}</div></div>
 <div style={{marginTop:13,padding:'10px 14px',minHeight:72,border:'2px solid rgba(83,222,239,.75)',borderRadius:12,background:'linear-gradient(110deg,rgba(7,34,45,.95),rgba(10,55,66,.90))'}}>{s.i===0?<HookDiagram s={s}/>:<Diagram s={s}/>}</div></div>};
