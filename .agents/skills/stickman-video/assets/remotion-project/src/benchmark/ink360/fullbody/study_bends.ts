import fs from "node:fs";
import path from "node:path";
import * as T from "three";
import {BVHLoader} from "three/addons/loaders/BVHLoader.js";
const bank=process.argv[2]??"body-out/reference-bank",out=process.argv[3]??"public/ink360";
fs.mkdirSync(out,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(path.join(bank,"reference-manifest.json"),"utf8"));
const ids=["115_01","115_06"];
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const median=(a:number[])=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const deg=(a:number)=>a*180/Math.PI;
function jointAngle(a:T.Vector3,b:T.Vector3,c:T.Vector3){return deg(a.clone().sub(b).angleTo(c.clone().sub(b)))}
function sample(id:string){
 const asset=manifest.assets.find((x:any)=>x.id===id&&x.verified);if(!asset)throw Error("Missing verified bend "+id);
 const bvh=new BVHLoader().parse(fs.readFileSync(path.join(bank,"raw",id+".bvh"),"utf8"));
 const root=bvh.skeleton.bones[0],helper=new T.SkeletonHelper(root);(helper as any).skeleton=bvh.skeleton;
 const mixer=new T.AnimationMixer(helper),action=mixer.clipAction(bvh.clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 const get=(name:string)=>{const b=bvh.skeleton.getBoneByName(name);if(!b)throw Error("Missing "+name);return b.getWorldPosition(vec())};
 const rows:any[]=[];
 // Skip frame zero (synthetic calibration pose). Decimate to ~30 Hz.
 for(let i=1;i<asset.frames-1;i+=4){
  mixer.setTime(i*asset.frameTime);root.updateMatrixWorld(true);
  const hip=get("Hips"),neck=get("Neck1"),head=get("Head"),leftHip=get("LeftUpLeg"),rightHip=get("RightUpLeg"),leftKnee=get("LeftLeg"),rightKnee=get("RightLeg"),leftFoot=get("LeftFoot"),rightFoot=get("RightFoot");
  const trunk=neck.clone().sub(hip),lean=deg(Math.atan2(Math.hypot(trunk.x,trunk.z),trunk.y)),headTilt=deg(Math.atan2(Math.hypot(head.x-neck.x,head.z-neck.z),head.y-neck.y));
  const legLength=leftHip.distanceTo(leftKnee)+leftKnee.distanceTo(leftFoot);
  rows.push({sourceFrame:i,seconds:i*asset.frameTime,hipHeight:(hip.y-(leftFoot.y+rightFoot.y)/2)/legLength,trunkLeanDeg:lean,neckLeanDeg:headTilt,leftKneeDeg:jointAngle(leftHip,leftKnee,leftFoot),rightKneeDeg:jointAngle(rightHip,rightKnee,rightFoot)});
 }
 if(rows.length<10||rows.some(r=>Object.values(r).some(x=>!Number.isFinite(x))))throw Error("Invalid source pose samples "+id);
 const n=Math.min(6,rows.length),baseLean=median(rows.slice(0,n).map(r=>r.trunkLeanDeg)),baseHip=median(rows.slice(0,n).map(r=>r.hipHeight));
 const maxLean=Math.max(...rows.map(r=>r.trunkLeanDeg)),minHip=Math.min(...rows.map(r=>r.hipHeight));
 const maxDrop=baseHip-minHip,leanRange=maxLean-baseLean;
 // Extract empirical motion envelope. The proportions and amplitude will be
 // adapted to Ink360; do not copy human angles directly onto the large head.
 const score=rows.map(r=>Math.max(0,.65*(r.trunkLeanDeg-baseLean)/Math.max(8,leanRange)+.35*(baseHip-r.hipHeight)/Math.max(.04,maxDrop)));
 const max=Math.max(...score);if(max<.3)throw Error("No usable bend movement "+id);
 const smooth=score.map((_,i)=>{let s=0,w=0;for(let j=-2;j<=2;j++){let k=Math.max(0,Math.min(score.length-1,i+j));let a=3-Math.abs(j);s+=score[k]*a;w+=a}return s/w});
 const top=Math.max(...smooth),p=smooth.indexOf(top);
 let l=p,r=p;while(l>0&&smooth[l]>.08*top)l--;while(r<smooth.length-1&&smooth[r]>.08*top)r++;
 const envelope=Array.from({length:61},(_,i)=>{const x=l+(r-l)*i/60,k=Math.floor(x),a=x-k;return Math.min(1,Math.max(0,(smooth[k]*(1-a)+smooth[Math.min(k+1,smooth.length-1)]*a)/top))});
 // Pin neutral endpoints, preserving the interior timing from the source.
 envelope[0]=0;envelope[60]=0;
 return {id,sourceSha256:asset.sha256,sourceSampleCount:rows.length,sourceFrameRange:[rows[l].sourceFrame,rows[r].sourceFrame],maxTrunkLeanDeg:maxLean,minRelativeHipHeight:minHip,minKneeDeg:Math.min(...rows.flatMap(x=>[x.leftKneeDeg,x.rightKneeDeg])),envelope,rows};
}
const studies=ids.map(sample);
const report={schema:1,description:"Measured reference trajectories; stylized amplitude is authored separately.",studies};
fs.writeFileSync(path.join(bank,"bend-study.json"),JSON.stringify(report,null,2));
fs.writeFileSync(path.join(out,"bend-reference.json"),JSON.stringify({hinge:studies[0].envelope,squat:studies[1].envelope,source:ids}));
console.log("BEND_STUDY",JSON.stringify(studies.map(({rows,envelope,...m})=>m)));
