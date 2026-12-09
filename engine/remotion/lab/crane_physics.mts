import RAPIER from "@dimforge/rapier3d-compat";
import {writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
const out=process.argv[2];
await RAPIER.init();
const run=()=>{
 const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=1/120;
 const floor=world.createCollider(RAPIER.ColliderDesc.cuboid(.96,.1,.96).setTranslation(0,-.1,0).setFriction(.85));
 const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,1.28,0).lockRotations().setLinearDamping(5).setGravityScale(.15).setCanSleep(false).setCcdEnabled(true));
 world.createCollider(RAPIER.ColliderDesc.cuboid(.86,1.2,.86).setFriction(.8).setRestitution(0),body);
 const result:{y:number;x:number;z:number;vy:number}[]=[];
 for(let n=0;n<=240;n++){
  const t=body.translation(),v=body.linvel();result.push({y:t.y-1.2,x:t.x,z:t.z,vy:v.y});
  if(n<240)world.step();
 }
 const handle=floor.handle;world.free();if(!Number.isFinite(handle))throw Error("invalid collider");
 return result;
};
const a=run(),b=run(),sha=(x:unknown)=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const maxDrift=Math.max(...a.map(v=>Math.hypot(v.x,v.z))),minY=Math.min(...a.map(v=>v.y)),last=a.at(-1)!;
if(sha(a)!==sha(b)||maxDrift>.004||minY<-.015||Math.abs(last.y)>.01||Math.abs(last.vy)>.02)throw Error(JSON.stringify({maxDrift,minY,last,deterministic:sha(a)===sha(b)}));
const offsets=a.map(v=>Math.max(0,v.y));offsets[0]=.08;offsets[offsets.length-1]=0;
writeFileSync(out+"/settle.json",JSON.stringify({hz:120,offsets}));
writeFileSync(out+"/physics-audit.json",JSON.stringify({engine:"Rapier 0.19.3",hz:120,steps:240,deterministic_repeat:true,cache_sha256:sha(offsets),maxDrift,minY,final: last,note:"Visual proxy contact only, not structural or operational simulation; tiny solver penetration clipped to zero for rendering."},null,2));
console.log("Rapier fixed-step",JSON.stringify({maxDrift,minY,last,sha:sha(a)}));
