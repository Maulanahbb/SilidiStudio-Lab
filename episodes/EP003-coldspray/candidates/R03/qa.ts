import fs from 'node:fs';
import {Props,total,state,begin,groups,cameraFor,planLayout,project,anchor,alpha,robotPose,norm,sub,FACE,R,depositParticle,validateProps} from './model';
import {auditCamera,Cut} from './camera-qa';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as Props;validateProps(p);
const n=total(p),plans=planLayout(p),samples=Array.from({length:n},(_,frame)=>{const s=state(frame,p),c=cameraFor(s);return {frame,scene:s.g,shot:s.i,pos:c.pos,target:c.target,fov:c.fov}});
const cuts:Cut[]=[];
for(let i=1;i<16;i++)if(groups[i]!==groups[i-1])cuts.push({frame:begin(p,i),from:[groups[i-1],i-1],to:[groups[i],i],reason:'Director v1: declared shot/scale-space cut'});
const cameraAudit=auditCamera(samples,60,cuts);if(!cameraAudit.passed)throw Error('Camera gate '+JSON.stringify(cameraAudit.violations.slice(0,12)));
let gapMin=Infinity,volumeError=0,robotReachMax=0,robotLinkError=0,depositContactGap=Infinity,markerFrames=0,arrowFrames=0,blockCandidates=0;
const callouts=plans.map((l,i)=>({shot:i+1,dock:l.dock,arrow:l.arrow,frames:0}));
for(let f=0;f<n;f++){
 const s=state(f,p),l=plans[s.i],c=cameraFor(s);
 if(s.i===4||s.i===5){const gap=FACE-s.particle[0]-s.scale[0];gapMin=Math.min(gapMin,gap);volumeError=Math.max(volumeError,Math.abs(s.scale[0]*s.scale[1]*s.scale[2]-R**3));if(gap<-1e-8||(s.deform>0&&Math.abs(gap)>1e-8))throw Error('Contact before deformation '+f);}
 if(s.i<=2||s.i===8||s.i===15){
  const r=robotPose(s);robotReachMax=Math.max(robotReachMax,r.reach);robotLinkError=Math.max(robotLinkError,Math.abs(norm(sub(r.a,r.e))-r.link),Math.abs(norm(sub(r.e,r.b))-r.link));
  if(r.reach>=2*r.link||robotLinkError>1e-6)throw Error('Robot proxy reach '+f);
  // Coarse rod sightline proxy, sampled points on upper and lower arm; not a visibility proof.
  const a=anchor(s),ray=sub(a,c.pos),dd=ray.reduce((z,x)=>z+x*x,0);
  if([ [r.a,r.e],[r.e,r.b] ].some(([a,b])=>Array.from({length:12},(_,k)=>{const v=a.map((x,j)=>x+(b[j]-x)*k/11),d=v.map((x,j)=>x-c.pos[j]),u=d.reduce((z,x,j)=>z+x*ray[j],0)/dd;return u>.05&&u<.96&&Math.hypot(...d.map((x,j)=>x-u*ray[j]))<.29}).some(Boolean)))blockCandidates++;
 }
 if(s.i===7)for(let j=0;j<15;j++){const q=depositParticle(j,s);const gap=q.pos[1]-q.scale[1]-.435;depositContactGap=Math.min(depositContactGap,gap);if(gap<-.00001)throw Error('Deposit particle penetration');}
 if(l.dock&&alpha(s.u)>.01&&s.i!==13&&s.i!==14){const m=project(anchor(s),s),d=l.dock;
  if(!(m.depth>.35&&m.x>=48&&m.x<=1020&&m.y>=180&&m.y<=1480)||m.x>=d.x&&m.x<=d.x+d.w&&m.y>=d.y&&m.y<=d.y+d.h)throw Error('Callout gate '+f);
  markerFrames++;callouts[s.i].frames++;if(l.arrow)arrowFrames++;
 }
}
const required=[0,3,5,7,9,12,15];if(required.some(i=>!plans[i].dock))throw Error('Missing critical fixed callout: '+JSON.stringify(required.filter(i=>!plans[i].dock)));
if(arrowFrames<24)throw Error('Insufficient directional cue coverage');
const report={status:'analytic_pass',totalFrames:n,shotFrames:p.shotFrames,events:p.events,cameraAudit,callouts,markerFrames,arrowFrames,particleGapMin:gapMin,particleVolumeProxyMaxError:volumeError,robotReachMax,robotLinkError,depositContactGap,robotRodSightlineCandidates:blockCandidates,scope:'illustrative geometry/camera/anchor proxies; actual video and audio review required'};
console.log(JSON.stringify(report,null,2));
