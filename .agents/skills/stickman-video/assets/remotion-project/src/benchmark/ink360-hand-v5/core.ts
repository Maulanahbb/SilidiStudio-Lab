import * as T from "three";
export type V=T.Vector3;
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(a:number)=>Math.max(0,Math.min(1,a));
export const smooth=(a:number)=>{const q=clamp(a);return q*q*(3-2*q)};
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const INK="#261722", IVORY="#fffefa";
export type ActorRole="courier"|"supervisor";
export type FaceState={shock:number;focus:number;smile:number;glance:number;blink:number;gazeY?:number;anger?:number;worry?:number};
export type FacePaintOptions={role?:ActorRole;gazeY?:number;anger?:number;worry?:number};
export const FACE_QUANTIZATION=96;
const facePaintVersions=new WeakMap<HTMLCanvasElement,number>();
export const basic=(color:string)=>new T.MeshBasicMaterial({color,toneMapped:false});
export const ink=basic(INK);
export const solid=(color:string,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export const ivory=basic(IVORY);
export function canvas(w:number,h:number){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
export function texture(c:HTMLCanvasElement){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
export function box(p:T.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material){return mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z)}
export function sphere(p:T.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material){const o=mesh(p,new T.SphereGeometry(1,40,24),m,x,y,z);o.scale.set(a,b,c);return o}
export const outlineMat=new T.MeshBasicMaterial({color:INK,side:T.BackSide,toneMapped:false});
export function hull(o:T.Mesh,scale=1.045){const h=new T.Mesh(o.geometry,outlineMat);h.scale.setScalar(scale);h.castShadow=false;h.receiveShadow=false;o.add(h);return h}
export function stroke(ctx:CanvasRenderingContext2D,width:number,fn:(c:CanvasRenderingContext2D)=>void,color=INK){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.beginPath();fn(ctx);ctx.stroke()}
export function fill(ctx:CanvasRenderingContext2D,color:string,fn:(c:CanvasRenderingContext2D)=>void){ctx.fillStyle=color;ctx.beginPath();fn(ctx);ctx.fill()}
export function paintFace(c:HTMLCanvasElement,shock:number,focus:number,smile:number,glance:number,blink:number,options:FacePaintOptions={}){
 const g=c.getContext("2d")!,W=c.width,H=c.height;
 const supervisor=options.role==="supervisor",gazeY=Math.max(-1,Math.min(1,options.gazeY??0)),anger=clamp(options.anger??0),worry=clamp(options.worry??0);
 const hair=g.createLinearGradient(0,0,0,H);hair.addColorStop(0,supervisor?"#665e6d":"#34231d");hair.addColorStop(.5,supervisor?"#514c60":"#30201b");hair.addColorStop(1,supervisor?"#33283d":"#251a20");g.fillStyle=hair;g.fillRect(0,0,W,H);
 // The cap is a continuous UV surface. Fine strands cover side, crown and rear.
 for(let i=-2;i<40;i++){const x=i*W/36;stroke(g,2.4,p=>{p.moveTo(x+32,58);p.bezierCurveTo(x-38,240,x+48,570,x-24,938)},supervisor?"#918594":"#564032")}
 const cx=W*.25,cy=H*.515;g.save();g.translate(cx,cy);
 fill(g,INK,p=>{p.moveTo(-361,-192);p.bezierCurveTo(-349,-333,-209,-390,-78,-372);p.bezierCurveTo(55,-390,235,-370,344,-229);p.bezierCurveTo(409,-80,365,209,194,345);p.bezierCurveTo(64,448,-154,407,-276,282);p.bezierCurveTo(-362,181,-384,-34,-361,-192)});
 const skin=g.createRadialGradient(-15,-75,45,-15,-75,400);skin.addColorStop(0,"#fffefa");skin.addColorStop(.45,"#fffefa");skin.addColorStop(.70,"#f8f4f7");skin.addColorStop(.88,"#e3d3e7");skin.addColorStop(1,"#d3bcd9");
 g.fillStyle=skin;g.beginPath();g.moveTo(-338,-178);g.bezierCurveTo(-323,-263,-265,-312,-197,-333);g.bezierCurveTo(-127,-307,-70,-344,15,-337);g.bezierCurveTo(128,-347,237,-322,322,-216);g.bezierCurveTo(386,-72,344,191,179,329);g.bezierCurveTo(58,421,-140,386,-259,267);g.bezierCurveTo(-343,171,-361,-26,-338,-178);g.fill();
 // Compact facial feature cluster leaves a broad forehead, with independent lids/brows.
 for(const s of [-1,1]){
  const x=s*103,eyeY=-13,browY=-120-58*shock+s*focus*11+12*anger-12*worry;
  const emotionTilt=s*(-22*anger+18*worry);
  stroke(g,23,p=>{p.moveTo(x-32,browY-s*focus*8-emotionTilt);p.quadraticCurveTo(x-3,browY-10-14*shock-5*worry,x+33,browY+s*focus*7+emotionTilt)});
  // A single continuous eye shape, with surprise and blink mixed geometrically.
  const surprise=smooth((shock-.23)/.43),close=clamp(blink)*(1-.80*surprise),opening=Math.max(.06,1-.94*close);
  const rx=lerp(37,37+13*shock,surprise),ry=lerp(34,37+17*shock,surprise)*opening;
  g.save();g.globalAlpha=surprise;
  fill(g,"#fffefa",p=>p.ellipse(x,eyeY,rx,ry,0,0,Math.PI*2));stroke(g,11,p=>p.ellipse(x,eyeY,rx,ry,0,0,Math.PI*2));g.restore();
  const lidDown=12*anger+22*close,lidTilt=s*(7*focus-9*anger+4*worry)*(1-surprise);
  g.save();g.beginPath();g.ellipse(x,eyeY,rx+4,Math.max(2,ry),0,0,Math.PI*2);g.clip();
  fill(g,INK,p=>p.ellipse(x+18*glance,eyeY+lerp(7,5,surprise)-15*gazeY,lerp(21,10,surprise),Math.max(1.2,lerp(34-5*focus-7*anger,13,surprise)*opening),s*.05,0,Math.PI*2));g.restore();
  g.save();g.globalAlpha=1-surprise;
  stroke(g,14,p=>{p.moveTo(x-37,eyeY-25*(1-close)-lidTilt+lidDown*.20);p.quadraticCurveTo(x,eyeY-23*(1-close)+lidDown*.20,x+37,eyeY-25*(1-close)+lidTilt+lidDown*.20)});g.restore();
 }
 // Mouth transitions use matching point counts instead of switching drawings at one frame.
 const mouthShock=smooth((shock-.34)/.38),left=-36-6*worry,right=42+7*anger,ly=99+7*worry-3*anger,ry=93-12*smile+13*worry+3*anger,controlX=7*worry-6*anger,controlY=84-14*focus+51*smile-29*worry-10*anger;
 stroke(g,lerp(14,12,mouthShock),p=>{for(let i=0;i<=8;i++){const u=i/8,a=1-u;const mx=lerp(a*a*left+2*a*u*controlX+u*u*right,-64+128*u,mouthShock),my=lerp(a*a*ly+2*a*u*controlY+u*u*ry,101+(i%2===0?9:-9),mouthShock);if(i===0)p.moveTo(mx,my);else p.lineTo(mx,my);}});
 const sweat=smooth((shock-.68)/.23);if(sweat>0){g.save();g.globalAlpha=sweat;fill(g,"#91c7dc",p=>{p.moveTo(261,-92);p.bezierCurveTo(277,-62,302,-33,275,-19);p.bezierCurveTo(242,-8,241,-49,261,-92)});stroke(g,5,p=>{p.moveTo(261,-92);p.bezierCurveTo(277,-62,302,-33,275,-19);p.bezierCurveTo(242,-8,241,-49,261,-92)});g.restore();}
 g.restore();
 facePaintVersions.set(c,(facePaintVersions.get(c)??0)+1);
}
export function torsoTexture(role:ActorRole="courier"){
 const c=canvas(1024,1024),g=c.getContext("2d")!;
 if(role==="supervisor"){
  const jacket=g.createLinearGradient(0,0,1024,0);jacket.addColorStop(0,"#1e2d47");jacket.addColorStop(.35,"#3c5472");jacket.addColorStop(.62,"#46617e");jacket.addColorStop(1,"#263751");g.fillStyle=jacket;g.fillRect(0,0,1024,1024);
  fill(g,"#e8e4e0",p=>{p.moveTo(422,0);p.lineTo(602,0);p.lineTo(582,190);p.lineTo(512,357);p.lineTo(442,190);p.closePath()});
  for(const s of [-1,1]){
   fill(g,"#f9f4e9",p=>{p.moveTo(512+s*83,33);p.lineTo(512,112);p.lineTo(512+s*52,213);p.lineTo(512+s*131,118);p.closePath()});
   stroke(g,8,p=>{p.moveTo(512+s*83,33);p.lineTo(512,112);p.lineTo(512+s*52,213);p.lineTo(512+s*131,118);p.closePath()});
   fill(g,"#30445f",p=>{p.moveTo(512+s*139,90);p.lineTo(512+s*190,171);p.lineTo(512+s*143,244);p.lineTo(512+s*165,264);p.lineTo(512,483);p.lineTo(512+s*80,209);p.closePath()});
   stroke(g,8,p=>{p.moveTo(512+s*139,90);p.lineTo(512+s*190,171);p.lineTo(512+s*143,244);p.lineTo(512+s*165,264);p.lineTo(512,483)},"#1f2336");
   stroke(g,6,p=>{p.moveTo(512+s*225,435);p.quadraticCurveTo(512+s*218,680,512+s*244,920)},"#26334c");
  }
  fill(g,"#74495e",p=>{p.moveTo(495,114);p.lineTo(529,114);p.lineTo(538,258);p.lineTo(512,298);p.lineTo(486,258);p.closePath()});
  stroke(g,6,p=>{p.moveTo(495,114);p.lineTo(529,114);p.lineTo(538,258);p.lineTo(512,298);p.lineTo(486,258);p.closePath()});
  for(const x of [346,558]){
   fill(g,"#344b69",p=>p.roundRect(x,621,144,158,12));stroke(g,8,p=>p.roundRect(x,621,144,158,12));
   stroke(g,5,p=>{p.moveTo(x+12,649);p.lineTo(x+132,649)},"#72849b");
  }
  stroke(g,7,p=>{p.moveTo(512,468);p.lineTo(512,940)},"#1f2336");
  for(const y of [505,610,714,818]){fill(g,"#c5a16a",p=>p.arc(512,y,11,0,Math.PI*2));stroke(g,3,p=>p.arc(512,y,11,0,Math.PI*2))}
  fill(g,"#d6bd8e",p=>p.roundRect(601,346,104,50,5));stroke(g,4,p=>p.roundRect(601,346,104,50,5));g.fillStyle=INK;g.font="bold 24px sans-serif";g.fillText("SUP",615,381);
  g.fillStyle="#25334c";g.fillRect(0,940,1024,84);stroke(g,10,p=>{p.moveTo(0,940);p.lineTo(1024,940)});
  return texture(c);
 }
 const cloth=g.createLinearGradient(0,0,1024,0);cloth.addColorStop(0,"#d0d1ca");cloth.addColorStop(.35,"#f4f1e6");cloth.addColorStop(.62,"#fffaf0");cloth.addColorStop(1,"#c4c9c5");g.fillStyle=cloth;g.fillRect(0,0,1024,1024);
 // An original delivery apron is printed on the continuous body volume.
 fill(g,"#42686b",p=>{p.moveTo(0,692);p.lineTo(310,670);p.lineTo(351,237);p.lineTo(397,232);p.lineTo(430,445);p.lineTo(598,445);p.lineTo(631,232);p.lineTo(677,237);p.lineTo(721,670);p.lineTo(1024,692);p.lineTo(1024,1024);p.lineTo(0,1024)});
 stroke(g,10,p=>{p.moveTo(0,692);p.lineTo(310,670);p.lineTo(351,237);p.lineTo(397,232);p.lineTo(430,445);p.lineTo(598,445);p.lineTo(631,232);p.lineTo(677,237);p.lineTo(721,670);p.lineTo(1024,692)});
 for(const s of [-1,1]){const x=512+s*83;fill(g,"#fffbef",p=>{p.moveTo(x,33);p.lineTo(512,112);p.lineTo(512+s*59,229);p.lineTo(512+s*138,121);p.closePath()});stroke(g,8,p=>{p.moveTo(x,33);p.lineTo(512,112);p.lineTo(512+s*59,229);p.lineTo(512+s*138,121);p.closePath()})}
 fill(g,"#b57e48",p=>{p.moveTo(493,113);p.lineTo(531,113);p.lineTo(544,266);p.lineTo(512,315);p.lineTo(480,266);p.closePath()});
 stroke(g,6,p=>{p.moveTo(493,113);p.lineTo(531,113);p.lineTo(544,266);p.lineTo(512,315);p.lineTo(480,266);p.closePath()});
 fill(g,"#638387",p=>p.roundRect(404,665,225,176,15));stroke(g,10,p=>p.roundRect(404,665,225,176,15));stroke(g,5,p=>{p.moveTo(421,694);p.lineTo(611,694)},"#abc3bf");
 for(const x of [260,291,743,773])stroke(g,3,p=>{p.moveTo(x,424);p.quadraticCurveTo(x-12,512,x-8,610)},"#b6bab2");
 g.fillStyle="#f1d6a1";g.fillRect(597,330,97,45);g.fillStyle=INK;g.font="bold 24px sans-serif";g.fillText("WQ",615,361);
 g.fillStyle="#665043";g.fillRect(0,922,1024,102);stroke(g,11,p=>{p.moveTo(0,922);p.lineTo(1024,922)});
 return texture(c);
}
export function loft(rings:number[][],segments=64){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 for(const [y,rx,rz] of rings){for(let i=0;i<=segments;i++){const u=i/segments,a=(u-.5)*Math.PI*2;pos.push(rx*Math.sin(a),y,rz*Math.cos(a));uv.push(u,y/rings[rings.length-1][0]);}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export type Limb={mesh:T.Mesh;radius:number;hand:T.Group};
export function makeLimb(p:T.Object3D,radius:number,hand:boolean):Limb{
 const m=mesh(p,new T.BufferGeometry(),ink);m.frustumCulled=false;
 const group=new T.Group();p.add(group);
 if(hand){
  sphere(group,0,0,0,.039,.047,.031,ink);
  sphere(group,.030,-.011,.008,.023,.027,.021,ink);
 }else{
  const shoe=sphere(group,0,-.005,.025,.022,.016,.058,ink);shoe.castShadow=true;
 }
 return {mesh:m,radius,hand:group}
}
export function bend(l:Limb,a:V,b:V,c:V){
 const curve=new T.CatmullRomCurve3([a,a.clone().lerp(b,.58),b,b.clone().lerp(c,.6),c],false,"centripetal");
 const geom=new T.TubeGeometry(curve,18,l.radius,10,false);
 l.mesh.geometry.dispose();l.mesh.geometry=geom;
 l.hand.position.copy(c);
}
export function solve(a:V,target:V,len1:number,len2:number,pole:V){
 const delta=target.clone().sub(a),d=delta.length(),n=delta.normalize(),r=Math.min(len1+len2-.001,Math.max(Math.abs(len1-len2)+.001,d));
 const end=a.clone().addScaledVector(n,r),side=pole.clone().addScaledVector(n,-pole.dot(n)).normalize();
 const along=(len1*len1-len2*len2+r*r)/(2*r);
 return {b:a.clone().addScaledVector(n,along).addScaledVector(side,Math.sqrt(Math.max(0,len1*len1-along*along))),end,error:Math.abs(d-r)}
}
export type Actor={role:ActorRole;root:T.Group;torso:T.Group;head:T.Group;face:HTMLCanvasElement;map:T.CanvasTexture;arms:Limb[];legs:Limb[];sleeves:T.Mesh[]}
type FaceCacheEntry={key:string;paintVersion:number};
const faceCache=new WeakMap<Actor,FaceCacheEntry>();
function quantizedFaceValue(value:number|undefined,signed=false){
 const n=Number.isFinite(value)?value!:0,limit=Math.max(signed?-1:0,Math.min(1,n));
 return Math.round(limit*FACE_QUANTIZATION)/FACE_QUANTIZATION;
}
/** Repaints only at an expression change. Quantized paint makes random frame order deterministic. */
export function updateFace(a:Actor,state:FaceState):boolean{
 const shock=quantizedFaceValue(state.shock),focus=quantizedFaceValue(state.focus),smile=quantizedFaceValue(state.smile),glance=quantizedFaceValue(state.glance,true),blink=quantizedFaceValue(state.blink),gazeY=quantizedFaceValue(state.gazeY,true),anger=quantizedFaceValue(state.anger),worry=quantizedFaceValue(state.worry);
 const key=[a.role,shock,focus,smile,glance,blink,gazeY,anger,worry].join("|"),cached=faceCache.get(a);
 if(cached?.key===key&&cached.paintVersion===(facePaintVersions.get(a.face)??0))return false;
 paintFace(a.face,shock,focus,smile,glance,blink,{role:a.role,gazeY,anger,worry});
 a.map.needsUpdate=true;faceCache.set(a,{key,paintVersion:facePaintVersions.get(a.face)!});
 return true;
}
export function actor(scene:T.Scene,role:ActorRole="courier"):Actor{
 const root=new T.Group();scene.add(root);const torso=new T.Group();root.add(torso);
 const cloth=new T.MeshBasicMaterial({map:torsoTexture(role),toneMapped:false});
 const body=mesh(torso,loft([[0,.100,.077],[.02,.144,.104],[.13,.165,.113],[.32,.157,.106],[.40,.149,.093],[.48,.082,.057],[.51,.048,.041]]),cloth);
 const bodyOutline=mesh(torso,loft([[0,.112,.089],[.02,.156,.116],[.13,.177,.125],[.32,.169,.118],[.40,.161,.105],[.48,.094,.069],[.51,.060,.053]]),outlineMat);bodyOutline.castShadow=false;
 sphere(torso,0,.515,0,.047,.050,.042,ivory);
 const head=new T.Group();head.position.set(0,.805,.012);torso.add(head);
 const face=canvas(2048,1024);paintFace(face,0,0,0,0,0,{role});const map=texture(face);
 const skull=mesh(head,new T.SphereGeometry(1,64,48),new T.MeshBasicMaterial({map,toneMapped:false}));
 skull.scale.set(.292,.309,.288);hull(skull,1.047);
 const sleeves:T.Mesh[]=[];
 const arms=[makeLimb(root,.016,true),makeLimb(root,.016,true)],legs=[makeLimb(root,.0125,false),makeLimb(root,.0125,false)];
 return {role,root,torso,head,face,map,arms,legs,sleeves}
}
export type Materials={paving:T.MeshStandardMaterial;brick:T.MeshStandardMaterial};
export function sign(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,txt:string,bg="#243b40"){
 const c=canvas(1024,256),g=c.getContext("2d")!;g.fillStyle=bg;g.fillRect(0,0,1024,256);g.strokeStyle="#d6b887";g.lineWidth=12;g.strokeRect(14,14,996,228);g.fillStyle="#f7e7bf";g.textAlign="center";g.textBaseline="middle";g.font="bold 99px Georgia";g.fillText(txt,512,128,925);
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c),toneMapped:false}),x,y,z);
}
// Ink360 street art pass. Deterministic original geometry and authored reflection maps.
// Existing CC0 brick maps retain their original source and hashes in manifest.json.
