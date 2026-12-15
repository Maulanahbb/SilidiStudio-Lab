import React from 'react';
import {Img,staticFile} from 'remotion';
// Candidate-only. Stage mark.webp into public/madeverse-brand/mark.webp.
// Fixed screen-space layout: no episode number, progress indicator, title or technical badge.
export const BrandHeader:React.FC=()=> <div style={{position:'absolute',left:58,top:64,height:56,display:'flex',alignItems:'center',gap:14,pointerEvents:'none',whiteSpace:'nowrap'}}><Img src={staticFile('madeverse-brand/mark.webp')} style={{width:48,height:48,objectFit:'contain',borderRadius:8,flexShrink:0}}/><span style={{fontFamily:'Arial,sans-serif',fontSize:30,fontWeight:850,letterSpacing:2,color:'#F5F6EF',lineHeight:'40px'}}>Ternyata gini</span></div>;
