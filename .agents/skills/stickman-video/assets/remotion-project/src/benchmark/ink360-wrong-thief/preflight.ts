import fs from "node:fs";
import * as T from "three";
// Numeric preflight uses original geometry, not a surrogate renderer.
// Canvas API is a no-op only for texture painting; geometry and matrices remain exact.
const gradient={addColorStop(){}};
const ctx=new Proxy({}, {get(o,k){if(k==="createLinearGradient"||k==="createRadialGradient")return ()=>gradient;if(k==="measureText")return ()=>({width:100});return ()=>{};},set(){return true;}});
(globalThis as any).document={createElement(tag:string){if(tag!=="canvas")throw Error(tag);return {width:1,height:1,getContext(){return ctx}};}};
async function main(){
 const [D,C,W]=await Promise.all([import("./rig"),import("./core"),import("./world")]);
 const timeline=JSON.parse(fs.readFileSync("src/benchmark/ink360-wrong-thief/timeline.json","utf8"));
 const scene=new T.Scene(),material=()=>new T.MeshStandardMaterial({color:"#b0a49c"}),world=W.createCafe(scene,{paving:material(),brick:material()});
 const runtime={scene,world,courier:C.actor(scene,"courier"),supervisor:C.actor(scene,"supervisor"),barista:C.actor(scene,"barista"),timeline,camera:new T.PerspectiveCamera(43,9/16,.055,80)};
 scene.updateMatrixWorld(true);const plan=D.exportPlan(runtime);fs.writeFileSync("public/ink360-wrong-thief/motion-plan.json",JSON.stringify(plan));
 const rows=[];for(let f=0;f<timeline.frames;f++){rows.push(D.frameState(runtime,f,timeline));if(f%100===0)console.log("PREFLIGHT",f);}
 fs.writeFileSync("thief-render/pose-frames.json",JSON.stringify(rows));console.log("PREFLIGHT_COMPLETE",rows.length);
}
main().catch(e=>{console.error(e);process.exitCode=1});
