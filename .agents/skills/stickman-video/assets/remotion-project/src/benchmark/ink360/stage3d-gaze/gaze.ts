import * as T from 'three';
import {type MotionActor} from '../acting.ts';
import {applyExpression,FPS,FRAMES} from '../stage3d-expression/expression.ts';
export {FPS,FRAMES};
const ease=(u:number)=>{const q=Math.max(0,Math.min(1,u));return q*q*q*(10-15*q+6*q*q)};
export function gazeAmount(f:number){return -1.2*ease((f-20)/18)+2.4*ease((f-50)/30)-1.2*ease((f-95)/18)}
// Fixed D4 held face, D1 held head; only the original pupil painter's glance channel changes.
export function applyGaze(scene:T.Scene,a:MotionActor,f:number){
 const result=applyExpression(scene,a,60),glance=gazeAmount(f);
 return {...result,row:{...result.row,f,glance},expression:{...result.expression,glance}};
}
