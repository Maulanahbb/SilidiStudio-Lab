import * as T from 'three';
import {type MotionActor} from '../acting.ts';
import {applyHead,FPS,FRAMES} from '../stage3d/head.ts';
export {FPS,FRAMES};
const ease=(u:number)=>{const q=Math.max(0,Math.min(1,u));return q*q*q*(10-15*q+6*q*q)};
export function expressionAmount(f:number){return .58*ease((f-42)/18)*(1-ease((f-78)/18));}
// Isolate original painter's shock channel; no change to head/body or blink.
export function applyExpression(scene:T.Scene,a:MotionActor,f:number){
 const result=applyHead(scene,a,61),shock=expressionAmount(f);
 return {...result,row:{...result.row,f,shock},expression:{...result.expression,shock}};
}
