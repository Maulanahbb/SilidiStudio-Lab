import {state,DEFAULT,total} from './model';
import {layout} from './guidance';
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as typeof DEFAULT;
if(p.sceneFrames.length!==8||p.sceneFrames.some(x=>!Number.isInteger(x)||x<180))throw Error('Measured scene frames invalid');
const rows=[];
for(let i=0;i<8;i++){let visible=0,maxLine=0,inside=0;const start=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0);
for(let j=0;j<p.sceneFrames[i];j++){const l=layout(state(start+j,p));if(l.visible){visible++;maxLine=Math.max(maxLine,Math.hypot(l.p.x-l.q.x,l.p.y-l.q.y));if(l.p.x>=l.x&&l.p.x<=l.x+l.w&&l.p.y>=l.y&&l.p.y<=l.y+l.h)inside++;}if(!Number.isFinite(l.p.x+l.p.y+l.p.z))throw Error('Invalid projection');}
rows.push({scene:i+1,frames:p.sceneFrames[i],visible,maxLine,anchorInsideCard:inside});
}
console.log(JSON.stringify({totalFrames:total(p),scenes:rows,note:'Analytic projection screening; visual review required'},null,2));
if(rows.some(r=>r.visible<.60*r.frames||r.anchorInsideCard>0||r.maxLine>360.01))throw Error('Callout gate failed: visible coverage, anchor-card clearance or line length');
