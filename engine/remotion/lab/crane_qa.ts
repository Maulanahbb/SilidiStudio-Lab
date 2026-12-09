import {readFileSync,writeFileSync} from "node:fs";
import {cuts,state,total,cameraAudit,cameraAt,mechanics,H,HEIGHT,type CraneProps} from "../src/episodes/CraneModel";
const p=JSON.parse(readFileSync(process.argv[2],"utf8")) as CraneProps;
const cache=JSON.parse(readFileSync(process.argv[3],"utf8")).offsets as number[];
const r=cuts(p),N=total(p);if(p.sceneFrames.length!==6||N<2700||N>4680||r.length!==13||cache.length!==241)throw Error("invalid timeline");
let badFrame=0,badCut=0,badContact=0,badCollision=0,maxCameraStep=0,maxLoadStep=0;
for(let f=0;f<N;f++){
 const s=mechanics(f,p,cache);
 if(f%3===0){for(const q of cameraAudit(f,p))if(q.x<48||q.x>990||q.y<295||q.y>1518||q.z<-1||q.z>1)badFrame++;}
 // Authored mast envelope, open-front cage and guaranteed clearance.
 if(s.loadX<1.75&&s.loadY<H-.003)badCollision++;
 if(s.loadX<1.75&&s.loadY+HEIGHT>s.head+.004)badCollision++;
 if(s.loadPlaced&&(Math.abs(s.loadX)>.000001||Math.abs(s.loadY-H)>.000001||Math.abs(s.head-(H+HEIGHT))>.000001))badContact++;
 if(f>0){const a=mechanics(f-1,p,cache);maxLoadStep=Math.max(maxLoadStep,Math.hypot(s.loadX-a.loadX,s.loadY-a.loadY));const ca=cameraAt(f-1,p),cb=cameraAt(f,p);if(ca.shot===cb.shot)maxCameraStep=Math.max(maxCameraStep,Math.hypot(...ca.p.map((v,j)=>v-cb.p[j])));}
}
for(let i=1;i<r.length;i++){const last=state(r[i]-1,p),hold=state(r[i]-17,p);if(last.motion!==1||hold.motion!==1||last.len<150)badCut++;}
if(badFrame||badCut||badContact||badCollision)throw Error(JSON.stringify({badFrame,badCut,badContact,badCollision}));
const result={variant:p.variant,frames:N,fps:60,shots:12,minimum_hold_frames:21,framing_proxy_violations:badFrame,scheduled_cut_violations:badCut,contact_violations:badContact,proxy_collision_violations:badCollision,maxCameraStep,maxLoadStep,final:mechanics(N-1,p,cache),note:"Analytic envelope/contact and framing checks, not full mesh collision or structural assessment."};
writeFileSync(process.argv[4],JSON.stringify(result,null,2));console.log(JSON.stringify(result));
