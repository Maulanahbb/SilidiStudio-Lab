import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {monasBeat} from "./MonasTriptychData";
import type {BuiltScene} from "../types/scene";
const COLORS={a:"#e6c583",b:"#83e1db",c:"#ff9d8b"};
export const MonasInfoOverlay:React.FC<{scene:BuiltScene}>=({scene})=>{
 const frame=useCurrentFrame(),{info,label,beatT}=monasBeat(scene.id,frame,scene.durationInFrames);
 const opacity=Math.max(0,Math.min(1,beatT*11,(1-beatT)*13));
 const shift=(1-Math.min(1,beatT*9))*14;
 return <AbsoluteFill style={{pointerEvents:"none",fontFamily:"Arial, sans-serif"}}>
   <div style={{position:"absolute",left:"7%",top:"7.8%",right:"14%",display:"flex",alignItems:"center",gap:10,fontSize:22,fontWeight:800,letterSpacing:3,color:"#ffffff",textShadow:"0 2px 8px #15232a"}}><span style={{background:COLORS[info.variant],width:12,height:12,borderRadius:3}}/> MADEVERSE <span style={{fontSize:18,opacity:.8}}> / MONAS</span></div>
   <div style={{position:"absolute",left:"7%",right:"15%",top:"13.3%",opacity,transform:"translateY("+shift+"px)",display:"flex",flexDirection:"column",alignItems:"flex-start"}}>
     <div style={{display:"inline-flex",fontSize:23,letterSpacing:2.7,fontWeight:800,color:"#14282e",background:COLORS[info.variant],padding:"8px 13px",borderRadius:5}}>{label[0]}</div>
     <div style={{background:"rgba(17,30,37,.88)",borderLeft:"7px solid "+COLORS[info.variant],borderRadius:"0 9px 9px 0",padding:"14px 21px 16px",marginTop:7,maxWidth:"100%",boxSizing:"border-box",boxShadow:"0 6px 24px rgba(0,0,0,.17)"}}>
      <div style={{fontSize:label[1].length>19?47:label[1].length>14?54:68,fontWeight:900,lineHeight:1.06,color:"#f8f7ef",letterSpacing:-1.1,overflowWrap:"anywhere"}}>{label[1]}</div>
      <div style={{fontSize:29,lineHeight:1.18,marginTop:9,color:"#d7e3e5",fontWeight:600}}>{label[2]}</div>
     </div>
   </div>
   <div style={{position:"absolute",left:"7%",bottom:"10.5%",color:"rgba(255,255,255,.91)",fontSize:20,fontWeight:600,letterSpacing:1.2,textShadow:"0 2px 6px #1d2931"}}>REKONSTRUKSI ILUSTRATIF</div>
 </AbsoluteFill>;
};
