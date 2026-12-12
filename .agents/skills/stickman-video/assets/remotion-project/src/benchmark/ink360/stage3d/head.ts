import * as T from 'three';
import {type MotionActor} from '../acting.ts';
import {auditCollisionFrame} from '../collision.ts';
import {applyBend,bendAmount,FPS,FRAMES} from '../stage3b-hinge/bend.ts';
export {FPS,FRAMES};
export function headAngles(f:number){
 const g=bendAmount(Math.min(FRAMES-1,Math.max(0,f))/FPS);
 return [.10*g,.55*g,-.04*g] as const;
}
// D1: orientation about the existing head center only. Eyes/expression
// remain constant to isolate this motion; no new rig, camera or assets.
export function applyHead(scene:T.Scene,a:MotionActor,f:number){
 const result=applyBend(scene,a,0);
 a.head.rotation.set(...headAngles(f),'XYZ');
 scene.updateMatrixWorld(true);
 const row={...result.row,f,collision:auditCollisionFrame(a,[],0),
  headQuaternion:a.head.getWorldQuaternion(new T.Quaternion()).toArray(),
  headForward:a.head.localToWorld(new T.Vector3(0,0,.288)).toArray()};
 return {...result,row,expression:{shock:0,focus:.18,smile:.09,glance:0,blink:0}};
}
