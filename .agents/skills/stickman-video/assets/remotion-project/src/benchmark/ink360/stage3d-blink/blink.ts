import * as T from 'three';
import {type MotionActor} from '../acting.ts';
import {applyHead,FPS,FRAMES} from '../stage3d/head.ts';
export {FPS,FRAMES};
const ease=(u:number)=>{const q=Math.max(0,Math.min(1,u));return q*q*q*(10-15*q+6*q*q)};
export function blinkAmount(f:number){return ease((f-54)/6)*(1-ease((f-61)/6));}
// D2: fix the D1 head orientation at its hold, isolate a single blink.
// Both the original head geometry and the original facial painter are reused.
export function applyBlink(scene:T.Scene,a:MotionActor,f:number){
 const result=applyHead(scene,a,61),blink=blinkAmount(f);
 return {...result,row:{...result.row,f,blink},expression:{...result.expression,blink}};
}
