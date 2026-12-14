import React from 'react';
import {State,ease} from './model';
const mint='#9de5d8',gold='#e5b56d',fg='#f5f6ef',sub='#c5d2d3';
const labels=['ELEMEN + ELEMEN','UJUNG DITUTUP','FONDASI PENOPANG','DITARIK KE LOKASI','TURUN PERLAHAN','SAMBUNGAN KARET','AIR KELUAR • SEGEL RAPAT','STRUKTUR TERLINDUNGI'];
const desc=['Metode immersed tube','Menjaga bagian dalam tetap kering','Parit disiapkan di dasar laut','Elemen tetap terapung','Kabel mengendalikan posisi','Karet berada di bidang sambungan','Beda tekanan membantu penyegelan','Timbunan melindungi terowongan'];
export const Diagram:React.FC<{s:State}>=({s})=>{
 const b=ease(s.u),i=s.i;
 return <svg width="100%" height="103" viewBox="0 0 900 103">
 <g transform="translate(10 11)" fill="none" stroke={mint} strokeWidth="2.7" strokeLinejoin="round">
 {i===0||i===5||i===6||i===7?<><rect x="5" y="26" width="59" height="35" rx="3"/><path d="M34 26V61"/><g transform={'translate('+(84+(1-b)*42)+' 0)'}><rect y="26" width="59" height="35" rx="3"/><path d="M29 26V61"/></g><path d="M80 43H66 M73 36L66 43L73 50" stroke={gold}/>{i===6&&<path d="M72 60V77 M65 70L72 77L79 70" stroke={gold}/>}</>:i===1?<><rect x="9" y="22" width="120" height="43" rx="3"/><path d="M20 22V65 M118 22V65" stroke={gold} strokeWidth="5"/><path d="M33 43H105"/></>:i===2?<><path d="M0 14H28L48 66H105L125 14H153" stroke={mint}/><path d="M48 66H105" stroke={gold} strokeWidth="5"/><path d="M75 12V52M67 44L75 52L83 44" stroke={gold}/></>:i===3?<><path d="M0 29H150" stroke={mint} opacity=".7"/><rect x="8" y="22" width="68" height="37" rx="3"/><path d="M76 37L104 25H130L141 32H99Z" stroke={gold}/><path d="M103 9H149 M141 1L149 9L141 17" stroke={gold}/></>:<><path d="M0 18H150 M20 18V66 M130 18V66" stroke={mint}/><g transform={'translate(0 '+(b*25)+')'}><rect x="34" y="21" width="82" height="26" rx="3"/><path d="M75 1V21"/></g><path d="M145 25V65 M138 57L145 65L152 57" stroke={gold}/></>}
 </g>
 <text x="192" y="36" fill={fg} fontSize="25" fontWeight="750">{labels[i]}</text>
 <text x="192" y="68" fill={sub} fontSize="19">{desc[i]}</text>
 </svg>;
};
