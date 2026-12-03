import React from "react";
import {AbsoluteFill,useCurrentFrame} from "remotion";
import {eiffelBeat} from "./EiffelData";
import type {BuiltScene} from "../types/scene";
export const EiffelOverlay:React.FC<{scene:BuiltScene}>=({scene})=>{
 const frame=useCurrentFrame(),{info,shot,u}=eiffelBeat(scene.id,frame,scene.durationInFrames);
 const [,style,kicker,title,sub]=shot,accent=info.variant==="a"?"#e9c28e":"#7de0d6";
 const a=Math.max(0,Math.min(1,u*10,(1-u)*14));
 const shift=(1-Math.min(1,u*9))*16;
 const strong={fontWeight:900,color:"#fffaf2",textShadow:"0 2px 10px rgba(0,0,0,.68)"};
 const tiny={fontSize:24,fontWeight:800,letterSpacing:3,color:accent,textShadow:"0 1px 5px #18262e"};
 const body={fontSize:28,fontWeight:650,lineHeight:1.2,color:"#e2ebea"};
 return <AbsoluteFill style={{pointerEvents:"none",fontFamily:"Arial,sans-serif"}}>
 <div style={{position:"absolute",top:"6.4%",left:"7%",color:"#fff",fontWeight:800,fontSize:23,letterSpacing:2.5,textShadow:"0 2px 7px #253039"}}>MADEVERSE <span style={{color:accent}}> / 1887–1889</span></div>
 {style==="date"&&<div style={{position:"absolute",left:"7%",top:"14%",right:"18%",opacity:a,transform:"translateY("+shift+"px)"}}>
   <div style={tiny}>{kicker}</div><div style={{...strong,fontSize:112,lineHeight:.97,letterSpacing:-4}}>{title}</div><div style={{...body,marginTop:12,textShadow:"0 2px 6px #17232a"}}>{sub}</div><div style={{height:5,width:130,marginTop:14,background:accent}}/>
 </div>}
 {style==="number"&&<div style={{position:"absolute",left:"7%",right:"16%",bottom:"16.8%",opacity:a,transform:"translateY("+shift+"px)"}}><div style={{...tiny,background:"rgba(15,27,35,.82)",padding:"10px 15px",display:"inline-block"}}>{kicker}</div><div style={{...strong,fontSize:title.length>10?79:107,lineHeight:1.04}}>{title}</div><div style={{...body,textShadow:"0 2px 6px #18262e"}}>{sub}</div></div>}
 {style==="steps"&&<div style={{position:"absolute",left:"7%",right:"16%",top:"14%",opacity:a,transform:"translateX("+shift+"px)"}}><div style={{display:"flex",alignItems:"center",gap:14}}><div style={{background:accent,color:"#22313a",padding:"9px 15px",fontWeight:900,fontSize:24,borderRadius:4}}>{kicker}</div><div style={{height:3,width:115,background:accent}}/></div><div style={{...strong,fontSize:58,marginTop:9,lineHeight:1.05}}>{title}</div><div style={{...body,textShadow:"0 2px 6px #18262e"}}>{sub}</div></div>}
 {style==="technical"&&<div style={{position:"absolute",left:"7%",right:"16%",bottom:"17%",opacity:a}}><div style={{display:"inline-block",border:"1px solid "+accent,background:"rgba(13,28,36,.89)",borderLeft:"7px solid "+accent,padding:"15px 21px",maxWidth:"100%",borderRadius:3}}><div style={{...tiny,fontSize:21}}>{kicker}</div><div style={{...strong,fontSize:title.length>17?40:53,lineHeight:1.08,marginTop:5}}>{title}</div><div style={{...body,fontSize:27,marginTop:7}}>{sub}</div></div></div>}
 {style==="line"&&<div style={{position:"absolute",left:"7%",top:"14.8%",right:"16%",opacity:a}}><div style={{...tiny,letterSpacing:2}}>{kicker}</div><div style={{...strong,fontSize:55,lineHeight:1.06}}>{title}</div><div style={{width:Math.round(150+100*Math.min(1,u*3)),height:4,background:accent,marginTop:11}}/><div style={{...body,fontSize:26,marginTop:8,textShadow:"0 2px 5px #18262e"}}>{sub}</div></div>}
 {style==="diagram"&&<div style={{position:"absolute",left:"7%",right:"17%",bottom:"16.8%",opacity:a}}><div style={{background:"rgba(14,31,38,.86)",padding:"18px 22px",borderTop:"4px solid "+accent}}><div style={{display:"flex",gap:12,alignItems:"center"}}><span style={{border:"2px solid "+accent,width:20,height:20,transform:"rotate(45deg)"}}/><span style={tiny}>{kicker}</span></div><div style={{...strong,fontSize:55,lineHeight:1.04,marginTop:7}}>{title}</div><div style={body}>{sub}</div></div></div>}
 {style==="hero"&&<div style={{position:"absolute",left:"7%",right:"16%",bottom:"17%",opacity:a}}><div style={tiny}>{kicker}</div><div style={{...strong,fontSize:116,lineHeight:.99,letterSpacing:4}}>{title}</div><div style={{...body,textShadow:"0 2px 6px #18262e"}}>{sub}</div></div>}
 <div style={{position:"absolute",left:"7%",bottom:"10.2%",fontSize:19,letterSpacing:1.1,fontWeight:700,color:"#f5f5f2",textShadow:"0 2px 6px #18262e"}}>REKONSTRUKSI ILUSTRATIF</div>
 </AbsoluteFill>;
};