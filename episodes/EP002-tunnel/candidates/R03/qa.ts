import {state,DEFAULT,total} from './model';
import {layout} from './guidance';
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')) as typeof DEFAULT;
const expected=[522,422,308,307,283,460,496,529];
if(JSON.stringify(p.sceneFrames)!==JSON.stringify(expected))throw Error('R03 frozen measured timeline mismatch');
const rows=[];
for(let i=0;i<8;i++){let visible=0,maxLine=0,inside=0,minGap=Infinity,barMovement=0;
const start=p.sceneFrames.slice(0,i).reduce((a,b)=>a+b,0);let last:ReturnType<typeof layout>|null=null,lastShot=-1;
for(let j=0;j<p.sceneFrames[i];j++){const s=state(start+j,p),l=layout(s);
 if(!Number.isFinite(l.p.x+l.p.y+l.p.z))throw Error('Invalid projection');
 if(l.visible){visible++;maxLine=Math.max(maxLine,Math.hypot(l.p.x-l.q.x,l.p.y-l.q.y));minGap=Math.min(minGap,l.distance);}
 if(l.p.x>=l.x&&l.p.x<=l.x+l.w&&l.p.y>=l.y&&l.p.y<=l.y+l.h)inside++;
 if(last&&lastShot===s.shot)barMovement=Math.max(barMovement,Math.hypot(l.x-last.x,l.y-last.y),Math.hypot(l.q.x-last.q.x,l.q.y-last.q.y));
 last=l;lastShot=s.shot;
}
 rows.push({scene:i+1,frames:p.sceneFrames[i],visible,maxLine,anchorInsideCard:inside,minGap,barMovement});
}
console.log(JSON.stringify({totalFrames:total(p),scenes:rows,note:'All-frame analytic geometry check. Pixel and editorial review still required.'},null,2));
if(rows.some(r=>r.visible!==r.frames||r.anchorInsideCard>0||r.maxLine>360.01||r.barMovement!==0||r.minGap<25))throw Error('Frozen callout gate failed');
