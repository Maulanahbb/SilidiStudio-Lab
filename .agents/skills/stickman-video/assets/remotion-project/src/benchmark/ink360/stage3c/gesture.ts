import * as T from 'three';
import {solve,roundedArm,type MotionActor} from '../acting.ts';
import {auditCollisionFrame} from '../collision.ts';
import {applyBend,bendAmount,FPS,FRAMES} from '../stage3b-hinge/bend.ts';
export {FPS,FRAMES};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
// One-arm explanatory gesture; no finger or palm semantics claimed.
export function applyGesture(scene:T.Scene,a:MotionActor,f:number){
 const t=Math.min(FRAMES-1,Math.max(0,f))/FPS,g=bendAmount(t);
 const result=applyBend(scene,a,0),row=result.row;
 const socket=v(.151,1.098,0),shoulder=v(.179,1.098,0);
 const target=v(.245,.625,.035).lerp(v(.55,1.06,.22),g);
 const arm=solve(shoulder,target,.255,.265,v(.8,-.24,-.25));
 a.arms[1].hand.rotation.set(-.20*g,0,.05+.22*g);
 roundedArm(a.arms[1],socket,shoulder,arm.b,arm.end);
 scene.updateMatrixWorld(true);
 const j=row.joints[1];j.shoulder=a.root.localToWorld(shoulder.clone()).toArray();j.elbow=a.root.localToWorld(arm.b.clone()).toArray();j.wrist=a.arms[1].hand.getWorldPosition(v()).toArray();j.armResidualM=arm.error;
 row.f=f;row.collision=auditCollisionFrame(a,[],0);
 return {...result,row,expression:{shock:0,focus:.18,smile:.09,glance:0,blink:Math.max(0,1-Math.abs(t-3.85)/.075)}};
}
