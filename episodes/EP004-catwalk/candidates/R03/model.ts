export type V=[number,number,number];
export const W=1080,H=1920,FPS=60,PAD=3;
export type Props={shotFrames:number[];events:Record<string,number>};
export const DEFAULT:Props={shotFrames:Array(12).fill(288),events:{"1":110,"4":110,"5":100,"7":100,"9":110}};
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const norm=(v:V)=>Math.hypot(...v);
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=(v:V):V=>v.map(x=>x/norm(v)) as V;
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const total=(p:Props)=>p.shotFrames.reduce((a,b)=>a+b,0);
export const begin=(p:Props,i:number)=>p.shotFrames.slice(0,i).reduce((a,b)=>a+b,0);
export const groups=[0,1,2,3,4,5,6,7,8,9,10,11];
// Exaggerated illustrative proportions, never engineering dimensions.
export const TOWER=13,END=23.5,Z=1.8;
export function cableY(x:number){const a=Math.abs(x);return a<=TOWER?4.65+5.15*(a/TOWER)**2:mix(9.8,1.65,(a-TOWER)/(END-TOWER));}
export const walkY=(x:number)=>cableY(x)-.70;
export function validateProps(p:Props){
 if(p.shotFrames.length!==12||p.shotFrames.some(n=>!Number.isInteger(n)||n<72))throw Error('Invalid measured shots');
 for(const k of ['4','5','7','9'])if(!Number.isInteger(p.events[k])||p.events[k]<12||p.events[k]>=p.shotFrames[Number(k)]-12)throw Error('Invalid cue '+k);
}
export type State={frame:number;i:number;u:number;gu:number;local:number;p:Props;event:number;action:number;haulX:number;panelY:number;deckY:number;compact:number;group:number};
export function state(frame:number,p:Props):State{
 const f=Math.max(0,Math.min(total(p)-1,frame));let i=0;while(i<11&&f>=begin(p,i+1))i++;
 const local=f-begin(p,i),u=local/(p.shotFrames[i]-1),group=groups[i],lo=groups.indexOf(group),hi=groups.lastIndexOf(group);
 const gu=(f-begin(p,lo))/Math.max(1,begin(p,hi+1)-begin(p,lo)-1);
 const event=p.events[String(i)]??Math.round(p.shotFrames[i]*.34);
 // Measured cue starts motion; bounded eased travel. Hero panel/strand/deck retain a terminal hold.
 const action=ease((local-Math.max(0,event-12))/Math.max(24,(p.shotFrames[i]-event)*.82));
 return {frame:f,i,u,gu,local,p,event,action,haulX:mix(-4.8,1.4,action),panelY:walkY(0)+mix(.95,0,action),deckY:mix(.72,2.28,action),compact:mix(.175,.148,action),group};
}
// Shared gait parameters drive world pose, camera and sound contacts.
export const WALK_HZ=1.35,WALK_STRIDE=.108,WALK_STANCE=.62,WALK_SPEED=WALK_STRIDE*WALK_HZ/WALK_STANCE;
export const heroWorkerX=(s:State)=>-1.4+s.frame/60*WALK_SPEED;
export function gait(seconds:number,side:number){
 const p=((seconds*WALK_HZ+side*.5)%1+1)%1;
 if(p<WALK_STANCE)return {dx:WALK_STRIDE*(.5-p/WALK_STANCE),lift:0,phase:p};
 const u=(p-WALK_STANCE)/(1-WALK_STANCE);
 return {dx:mix(-WALK_STRIDE*.5,WALK_STRIDE*.5,ease(u)),lift:.048*Math.sin(Math.PI*u),phase:p};
}
export function cameraFor(s:State){
 const u=ease(s.gu),a=s.action;
 // Each cut changes illustrative scale deliberately. Same first two shots share an orbit.
 const cam=(pos:V,target:V,fov:number)=>({pos,target,fov});
 switch(s.i){
 case 0:{
  const x=heroWorkerX(s),y=walkY(x),k=Math.min(1,s.p.shotFrames[0]/150);
  return cam([x-2.65+1.00*k*u,y+1.9+.45*k*u,Z+2.7+.62*k*u],[x+.52,y+.14,Z-.08],40);
 }
 case 1:{
  const x=heroWorkerX(s),y=walkY(x),k=Math.min(1,s.p.shotFrames[1]/210);
  const angle=mix(-.58,-.58+1.08*k,u),r=6.6;
  return cam([x+r*Math.sin(angle),y+2.75+.30*u,Z+r*Math.cos(angle)],[x+.52,y-.10,Z-.65],42);
 }
 case 2:return cam(lerp([30,24,30],[27,24.8,32],u),[0,5.1,0],48);
 case 3:return cam(lerp([15.2,12.9,9.7],[14.2,12.4,10.7],u),[10,7.6,Z],42);
 case 4:return cam(lerp([-3.8,6.2,5.5],[-3.0,6.2,5.9],u),[0,4.45,Z],39);
 case 5:return cam(lerp([-9,7.5,7.7],[-6.8,7.1,8.4],u),lerp([-2.8,4.65,Z],[.8,4.75,Z],u),41);
 case 6:return cam(lerp([8.5,2.1,2.9],[8.5,1.8,3.4],u),[.45,0,0],36);
 case 7:return cam(lerp([9.5,2.2,3.4],[9.2,1.9,3.8],u),[.45,0,0],39);
 case 8:return cam(lerp([7.1,4.3,6.9],[7.6,4.4,6.3],u),[0,1,0],41);
 case 9:return cam(lerp([-7.5,6.6,7.9],[-6.9,6.8,8.5],u),[0,2.9,0],43);
 case 10:return cam(lerp([-9,8,12],[-8.5,8.2,12.2],u),[-1.4,4,0],42);
 default:return cam(lerp([43,24,17],[42,24,19],u),[0,5.0,0],48);
 }
}
export function project(v:V,s:State){const c=cameraFor(s),f=unit(sub(c.target,c.pos)),rt=unit(cross(f,[0,1,0])),up=cross(rt,f),d=sub(v,c.pos),z=dot(d,f),k=H/2/Math.tan(c.fov*Math.PI/360);return {x:W/2+k*dot(d,rt)/z,y:H/2-k*dot(d,up)/z,depth:z};}
export function anchor(s:State):V{
 switch(s.i){
 case 0:case 1:{const x=heroWorkerX(s)+.36;return [x,walkY(x)+.035,Z+.44];}
 case 2:return [3,walkY(3),Z];
 case 3:return [9.3,walkY(9.3)-.09,Z+.31];
 case 4:return [0,s.panelY+.06,Z+.40];
 case 5:return [s.haulX,cableY(s.haulX),Z];
 case 6:return [1.15,.25,.56];
 case 7:return [1.15,.36,.67];
 case 8:return [1.24,1.2,.58];
 case 9:return [0,s.deckY,.92];
 case 10:return [-2.5,cableY(-2.5)-.08,Z];
 default:return [0,2.28,Z];
 }
}
export function hexPoints(count:number,spacing:number):[number,number][]{
 const out:[number,number][]=[];const n=12;
 for(let q=-n;q<=n;q++)for(let r=-n;r<=n;r++){if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))>n)continue;out.push([spacing*(q+r*.5),spacing*Math.sqrt(3)*r/2]);}
 return out.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)||a[0]-b[0]||a[1]-b[1]).slice(0,count);
}
export type Dock={x:number;y:number;w:number;h:number;edge:'T'|'B'};
const docks:Dock[]=[{x:54,y:1230,w:470,h:100,edge:'T'},{x:488,y:1230,w:470,h:100,edge:'T'},{x:54,y:225,w:470,h:100,edge:'B'},{x:488,y:225,w:470,h:100,edge:'B'}];
export const alpha=(u:number)=>ease((u-.10)/.14)*ease((.94-u)/.13);
export function planLayout(p:Props){
 return p.shotFrames.map((n,i)=>{
 const frames=Array.from({length:n},(_,j)=>state(begin(p,i)+j,p)).filter(s=>alpha(s.u)>.01);
 const choices=docks.map((d,k)=>{let valid=true,score=0;for(const s of frames){const m=project(anchor(s),s),sep=Math.max(d.x-m.x,m.x-d.x-d.w,d.y-m.y,m.y-d.y-d.h),dist=Math.hypot(m.x-(d.x+d.w/2),m.y-(d.edge==='T'?d.y:d.y+d.h));if(!Number.isFinite(dist)||m.depth<.30||m.x<45||m.x>1015||m.y<175||m.y>1460||sep<38||dist>900)valid=false;score+=dist;}return {k,valid,score};}).filter(x=>x.valid).sort((a,b)=>a.score-b.score);return choices.length?docks[choices[0].k]:null;
 });
}
