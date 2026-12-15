import fs from 'node:fs';
import {Props,total,state,projection,cameraFor} from './model';
const p:Props=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(p.shotFrames.length!==12||p.shotFrames.some(v=>!Number.isInteger(v)||v<72||v>900))throw Error('invalid measured timeline');
let bad=0,behind=0;
for(let f=0;f<total(p);f++){const s=state(f,p),v=projection(s),c=cameraFor(s);if(![v.x,v.y,v.z,...c.pos].every(Number.isFinite)||v.x<25||v.x>1055||v.y<145||v.y>1740)bad++;if(v.z<-1||v.z>1)behind++}
console.log(JSON.stringify({frames:total(p),anchor_outside_safe:bad,anchor_behind:behind,declared_shot_cuts:11,note:'Analytic projection only, actual visual/temporal review required'}));
if(bad||behind)throw Error('anchor projection gate');
