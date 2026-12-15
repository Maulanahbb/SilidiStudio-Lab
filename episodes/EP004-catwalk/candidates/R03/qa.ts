import fs from 'node:fs';
import {Props,total,state,begin,groups,cameraFor,planLayout,project,anchor,alpha,hexPoints,walkY,cableY,Z,TOWER,END,validateProps,heroWorkerX,gait} from './model';
import {auditCamera,Cut} from './camera-qa';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as Props;validateProps(p);
const n=total(p),plans=planLayout(p),samples=Array.from({length:n},(_,frame)=>{const s=state(frame,p),c=cameraFor(s);return {frame,scene:s.group,shot:s.i,pos:c.pos,target:c.target,fov:c.fov}});
const cuts:Cut[]=[];for(let i=1;i<12;i++)if(groups[i]!==groups[i-1])cuts.push({frame:begin(p,i),from:[groups[i-1],i-1],to:[groups[i],i],reason:'Director declared action/scale-space cut'});
const cameraAudit=auditCamera(samples,60,cuts);
if(!cameraAudit.passed)throw Error('Camera '+JSON.stringify(cameraAudit.violations.slice(0,12)));
let heroVisibleFrames=0,gaitMinLift=Infinity;
let marks=0,coverage=Array(12).fill(0),panelGap=Infinity,deckGap=Infinity,haulOrder=0,lastHaul=-Infinity;
for(let f=0;f<n;f++){const s=state(f,p),d=plans[s.i];if(d&&alpha(s.u)>.01){
 const m=project(anchor(s),s);if(m.depth<.30||m.x<45||m.x>1015||m.y<175||m.y>1460||m.x>=d.x&&m.x<=d.x+d.w&&m.y>=d.y&&m.y<=d.y+d.h)throw Error('Callout anchor '+f);marks++;coverage[s.i]++;
 }
 if(s.i<2){const x=heroWorkerX(s),h=project([x,walkY(x)+.22,Z],s);
   if(h.depth<.35||h.x<65||h.x>1015||h.y<180||h.y>1440)throw Error('Opening hero framing '+f+' '+JSON.stringify(h));
   heroVisibleFrames++;for(const j of [0,1])gaitMinLift=Math.min(gaitMinLift,gait(f/60,j).lift);
 }
 if(s.i===4)panelGap=Math.min(panelGap,s.panelY-walkY(0));
 if(s.i===5){if(s.haulX<lastHaul-1e-9)throw Error('Haul reverses');lastHaul=s.haulX;haulOrder++;}
 if(s.i===9)deckGap=Math.min(deckGap,cableY(0)-s.deckY-.12);
}
if(panelGap< -1e-8||deckGap<=0||haulOrder<72)throw Error('Assembly proxy');
for(const [count,spacing,r] of [[127,.175,.080],[374,.148,.068]]){const pts=hexPoints(count,spacing);if(pts.length!==count)throw Error('Macro count');for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++)if(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])<2*r-1e-8)throw Error('Macro overlap');}
if(coverage.filter(x=>x>0).length<8||marks<.30*n)throw Error('Insufficient fixed callouts '+JSON.stringify(coverage));
console.log(JSON.stringify({status:'analytic_pass',totalFrames:n,heroVisibleFrames,gaitMinLift,shotFrames:p.shotFrames,cameraAudit,calloutFrames:marks,coverage,plans,macroCounts:[127,374],panelGap,deckGap,scope:'Projection, count and chronology proxies only; actual decoded motion, source limits, blocking and audio need review.'},null,2));
