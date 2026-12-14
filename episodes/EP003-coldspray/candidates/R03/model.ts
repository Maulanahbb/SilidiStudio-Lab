// R03 scoped scene state. All units illustrative; not structural/material simulation.
export type V=[number,number,number];
export const W=1080,H=1920,FPS=60,PAD=3,FACE=.80,R=.59,ARC_START=.18,ARC_END=2.96;
export type Props={shotFrames:number[];events:{impact:number;deformEnd:number;oxideCrack:number;transformStart:number;transformEnd:number;ratioReveal:number}};
const nominal=[138,192,174,246,150,180,150,240,210,222,198,210,240,300,180,300];
const startNom=(i:number)=>nominal.slice(0,i).reduce((a,b)=>a+b,0);
export const DEFAULT:Props={shotFrames:nominal,events:{impact:startNom(4)+58,deformEnd:startNom(5)+87,oxideCrack:startNom(5)+135,transformStart:startNom(12)+45,transformEnd:startNom(12)+185,ratioReveal:startNom(13)+130}};
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const ease=(x:number)=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mul=(a:V,n:number):V=>[a[0]*n,a[1]*n,a[2]*n];
export const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const norm=(a:V)=>Math.hypot(...a);
export const unit=(a:V):V=>mul(a,1/norm(a));
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const total=(p:Props)=>p.shotFrames.reduce((a,b)=>a+b,0);
export const begin=(p:Props,i:number)=>p.shotFrames.slice(0,i).reduce((a,b)=>a+b,0);
export function validateProps(p:Props){
 if(p.shotFrames.length!==16||p.shotFrames.some(n=>!Number.isInteger(n)||n<36))throw Error('Need 16 measured shot lengths');
 const e=p.events;if(!(e.impact>=begin(p,4)&&e.impact<begin(p,5)&&e.deformEnd>=begin(p,5)&&e.deformEnd<begin(p,6)&&e.oxideCrack>=begin(p,5)&&e.oxideCrack<begin(p,6)&&e.transformStart>=begin(p,12)&&e.transformEnd>e.transformStart&&e.transformEnd<begin(p,13)&&e.ratioReveal>=begin(p,13)&&e.ratioReveal<begin(p,14)))throw Error('Event chronology');
}
export const groups=[0,0,1,2,3,3,4,5,6,7,8,9,10,11,11,12];
export const spaces=['shop','shop','shop','nozzle','micro','micro','interface','deposit','shop','interface','compare','lab','nano','result','result','shop'];
export type State={frame:number;i:number;u:number;g:number;gu:number;p:Props;progress:number;finish:number;spray:number;nozzle:V;deform:number;particle:V;scale:V;crack:number;transform:number;ratio:number};
export function state(frame:number,p:Props):State{
 const f=Math.max(0,Math.min(total(p)-1,frame));let i=0;
 while(i<15&&f>=begin(p,i+1))i++;
 const u=(f-begin(p,i))/Math.max(1,p.shotFrames[i]-1),g=groups[i];
 const lo=groups.indexOf(g),hi=groups.lastIndexOf(g),gu=(f-begin(p,lo))/Math.max(1,begin(p,hi+1)-begin(p,lo)-1);
 let progress=i<=1?mix(.055,.48,ease(gu)):i===2?mix(.48,.57,ease(u)):i<8?.57:i===8?mix(.57,1,ease(u/.66)):1;
 const finish=i===8?ease((u-.70)/.28):i===15?1:0;
 const spray=i<=2?1:i===8?1-ease((u-.60)/.08):0;
 const a=mix(ARC_END,ARC_START,progress);
 const nozzle:V=[1.34*Math.cos(a),1.64+1.4*ease(finish),1.34*Math.sin(a)];
 const deform=ease((f-p.events.impact)/Math.max(1,p.events.deformEnd-p.events.impact));
 const sx=mix(1,.36,deform),sy=1/Math.sqrt(sx);
 const flight=ease((f-begin(p,4))/Math.max(1,p.events.impact-begin(p,4)));
 const particle:V=[mix(-2.35,FACE-R,flight)+R*(1-sx),0,0];
 return {frame:f,i,u,g,gu,p,progress,finish,spray,nozzle,deform,particle,scale:[R*sx,R*sy,R*sy],crack:ease((f-p.events.oxideCrack)/18),transform:ease((f-p.events.transformStart)/Math.max(1,p.events.transformEnd-p.events.transformStart)),ratio:ease((f-p.events.ratioReveal)/20)};
}
function orbit(target:V,r:number,angle:number,h:number,fov:number){const a=angle*Math.PI/180;return {target,pos:[target[0]+r*Math.sin(a),target[1]+h,target[2]+r*Math.cos(a)] as V,fov};}
export function cameraFor(s:State){
 const u=ease(s.gu),i=s.i;
 switch(s.g){
 case 0:return orbit(lerp([-.50,1.20,.50],[.20,1.24,.40],u),mix(8.7,10.0,u),mix(-27,29,u),mix(4.2,4.8,u),mix(40,39,u));
 case 1:return orbit([0,2.2,-.55],mix(15.6,15.0,u),mix(20,31,u),mix(5.2,4.8,u),42);
 case 2:return orbit(lerp([-.6,0,0],[.60,0,0],u),mix(12.9,12.4,u),mix(38,46,u),mix(3.4,3.1,u),40);
 case 3:return orbit(lerp([-.48,0,0],[.12,0,0],u),mix(8.4,7.9,u),mix(-19,-25,u),mix(1.6,1.2,u),38);
 case 4:return orbit([.3,0,0],mix(7.8,7.5,u),mix(-26,-18,u),1.45,37);
 case 5:return orbit([0,.65,0],mix(9.8,10.3,u),mix(-18,4,u),mix(4.6,4.9,u),39);
 case 6:return orbit([0,1.35,.32],mix(10.3,10.7,u),mix(32,55,u),mix(4.7,4.2,u),39);
 case 7:return orbit([0,0,0],mix(7.2,6.9,u),mix(-13,-5,u),1.8,37);
 case 8:return orbit([0,.1,0],10.9,mix(-3,4,u),2.0,41);
 case 9:return orbit([0,1.35,0],mix(11.4,10.8,u),mix(-12,8,u),3.4,40);
 case 10:return orbit([0,0,0],8.4,mix(-5,5,u),1.3,38);
 case 11:return orbit([0,.4,0],11.6,0,2.7,40);
 default:return orbit([0,1.20,.28],mix(10.4,9.4,u),mix(48,-14,u),mix(4.8,4.0,u),39);
 }
}
export function project(p:V,s:State){
 const c=cameraFor(s),fw=unit(sub(c.target,c.pos)),rt=unit(cross(fw,[0,1,0])),up=cross(rt,fw),d=sub(p,c.pos),depth=dot(d,fw),k=H/2/Math.tan(c.fov*Math.PI/360);
 return {x:W/2+k*dot(d,rt)/depth,y:H/2-k*dot(d,up)/depth,depth};
}
export function robotPose(s:State){
 const a:V=[0,2.15,-3.0],b:V=[s.nozzle[0],s.nozzle[1]+1.14,s.nozzle[2]],v=sub(b,a),d=norm(v),l=2.75,dir=unit(v),perp=unit(sub([0,1,0],mul(dir,dir[1]))),h=Math.sqrt(Math.max(0,l*l-d*d/4));
 const e=add(lerp(a,b,.5),mul(perp,h));
 return {a,b,e,reach:d,link:l};
}
export function depositParticle(j:number,s:State){
 const row=Math.floor(j/5),col=j%5,x=(col-2)*.70,z=(row-1)*.70;
 const t=j<3?1:clamp((s.u-(.04+.052*(j-3)))/.25),contact=ease(t/.60),flat=ease((t-.60)/.40),r=.24,sx=1/Math.sqrt(mix(1,.52,flat)),ry=r*mix(1,.52,flat);
 return {pos:[x,.435+ry+mix(3.9+.16*j,0,contact),z] as V,scale:[r*sx,ry,r*sx] as V,contact:t>=.60,flat};
}
export const titles=['LOGAM AUS DIPERBAIKI','TANPA DILELEHKAN','COLD SPRAY','GAS MEMPERCEPAT SERBUK','SATU PARTIKEL MELAJU','TUMBUKAN MEMIPIH','LOGAM MEMBENTUK IKATAN','LAPISAN BARU TUMBUH','ISI DAN RAPIKAN','OKSIDA TERPERANGKAP','KONTAK DAPAT MELEMAH','EKSPERIMEN ALUMINIUM','STRUKTUR OKSIDA BERUBAH','HASIL UJI ANTARMUKA','BATAS HASIL EKSPERIMEN','SATU TUMBUKAN DEMI SATU TUMBUKAN'];
export const subtitles=['Serbuk padat menambah material','Partikel tetap padat','Gas + serbuk logam','Nosel mempercepat aliran','Detail mikro • gerak diperlambat','Deformasi plastis saat kontak','Oksida pecah, logam terbuka','Tumbukan berulang membentuk deposit','Finishing adalah tahap terpisah','Sisa oksida di antara partikel','Skema dua kondisi kontak','Riset Cornell • bukan proses wajib','Amorf menjadi kristalin • skema','Perbandingan tegangan uji aluminium','Bukan kekuatan semua komponen','Dari serbuk padat menjadi lapisan'];
export const cardTitles=['BAGIAN AUS','DEPOSIT PADAT','SERBUK LOGAM','BAGIAN MENYEMPIT','PARTIKEL ALUMINIUM','DEFORMASI PLASTIS','KONTAK LOGAM','LAPISAN BARU','PROFIL PERBAIKAN','FRAGMEN OKSIDA','KONTAK TERHALANG','KUPON ALUMINIUM','OKSIDA','UJI ANTARMUKA','KONDISI UJI','HASIL PERBAIKAN'];
export const cardSubs=['Material ditambah di alur','Tanpa peleburan massal','Dibawa oleh aliran gas','Aliran dipercepat','Gerak ilustratif diperlambat','Kontak lalu memipih','Bagian logam bersentuhan','Deposit bertambah bertahap','Dirapikan setelah deposisi','Sisa pada antarmuka','Ikatan dapat melemah','Eksperimen terkontrol','Representasi konseptual','Tegangan tarik dibandingkan','Bukan klaim universal','Komponen ilustratif'];
export function anchor(s:State):V{
 switch(s.i){
 case 0:case 1:case 8:case 15:{const a=mix(ARC_END,ARC_START,s.i===15?.62:Math.max(.08,s.progress-.07));return [1.34*Math.cos(a),1.23,1.34*Math.sin(a)];}
 case 2:return [-2.75,2.7,-.6];
 case 3:return [0,.35,.10];
 case 4:case 5:return [s.particle[0],.10,s.scale[2]*.80];
 case 6:return [.31,.025,.85];
 case 7:return [0,.62,.1];
 case 9:return [-.13,.055,.84];
 case 10:return [1.456,.035,.59];
 case 11:return [-.95,1.45,.55];
 case 12:return [0,.1,.4];
 case 13:case 14:return [1.35,.6,.4];
 default:return [0,0,0];
 }
}
export function arrowSpec(s:State):{a:V;b:V}|null{
 switch(s.i){
 case 0:case 1:{const a=s.nozzle;return {a:[a[0]+.36,a[1]-.02,a[2]+.18],b:[a[0]+.36,1.22,a[2]+.18]};}
 case 3:return {a:[-2.05,1.12,0],b:[.65,1.12,0]};
 case 4:return {a:[s.particle[0]-.5,1.18,0],b:[s.particle[0]+.70,1.18,0]};
 case 7:return {a:[1.9,1.92,.65],b:[1.9,.62,.65]};
 default:return null;
 }
}
export type Dock={x:number;y:number;w:number;h:number;edge:'T'|'B'};
export const DOCKS:Dock[]=[{x:58,y:1270,w:470,h:94,edge:'T'},{x:518,y:1270,w:470,h:94,edge:'T'},{x:58,y:250,w:470,h:94,edge:'B'},{x:518,y:250,w:470,h:94,edge:'B'},{x:58,y:1130,w:470,h:94,edge:'T'},{x:518,y:1130,w:470,h:94,edge:'T'}];
export const alpha=(u:number)=>ease((u-.09)/.14)*ease((.93-u)/.13);
function separation(m:{x:number;y:number},d:Dock){return Math.max(d.x-m.x,m.x-d.x-d.w,d.y-m.y,m.y-d.y-d.h);}
export function planLayout(p:Props){
 validateProps(p);return p.shotFrames.map((n,i)=>{
  const frames=Array.from({length:n},(_,j)=>state(begin(p,i)+j,p)).filter(s=>alpha(s.u)>.01);
  const options=DOCKS.map((d,k)=>{let valid=true,score=0;
    for(const s of frames){const m=project(anchor(s),s),sep=separation(m,d),end={x:d.x+d.w/2,y:d.edge==='T'?d.y:d.y+d.h},len=Math.hypot(m.x-end.x,m.y-end.y);
      if(!Number.isFinite(len)||m.depth<.35||m.x<48||m.x>1020||m.y<180||m.y>1480||sep<62||len>850)valid=false;score+=len;
    }return {k,valid,score:score/Math.max(1,frames.length)};
  }).filter(x=>x.valid).sort((a,b)=>a.score-b.score);
  const dock=options.length?DOCKS[options[0].k]:null;
  // Fixed arrow visibility per shot, never a frame-by-frame reroute; omitted if unsafe.
  const arrow=Boolean(dock&&frames.length&&frames.every(s=>{const a=arrowSpec(s);if(!a)return false;const x=project(a.a,s),y=project(a.b,s),l=Math.min(x.x,y.x)-18,r=Math.max(x.x,y.x)+18,t=Math.min(x.y,y.y)-18,b=Math.max(x.y,y.y)+18;
    return x.depth>.35&&y.depth>.35&&l>45&&r<1020&&t>190&&b<1460&&Math.hypot(x.x-y.x,x.y-y.y)>35&&Math.max(dock.x-r,l-dock.x-dock.w,dock.y-b,t-dock.y-dock.h)>20;
  }));
  return {dock,arrow};
 });
}
