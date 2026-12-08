import type {DetailFrame} from "./CraneDetailTypes";
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const smooth=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
const phase=(f:number,a:number,b:number)=>smooth((f-a)/(b-a));
// A label can only become visible after the leader has arrived at its dock.
// Exit fades the marker, line, bar, and text together.
export function connectedMotion(p:DetailFrame){
 const age=p.age,exit=phase(p.remaining,0,17);
 return {opacity:phase(age,0,10)*exit,lock:phase(age,0,15),line:phase(age,4,25),bar:phase(age,25,39),title:phase(age,33,49),sub:phase(age,43,57)};
}
