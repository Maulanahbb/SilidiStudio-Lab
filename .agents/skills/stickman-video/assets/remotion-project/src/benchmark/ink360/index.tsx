import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from "remotion";
import * as T from "three";
type V=T.Vector3;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
const smooth=(a:number)=>{const q=clamp(a);return q*q*(3-2*q)};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const INK="#29222a", IVORY="#fffaf0";
const basic=(color:string)=>new T.MeshBasicMaterial({color,toneMapped:false});
const ink=basic(INK);
const solid=(color:string,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const ivory=basic(IVORY);
function canvas(w:number,h:number){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
function texture(c:HTMLCanvasElement){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
function box(p:T.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material){return mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z)}
function sphere(p:T.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material){const o=mesh(p,new T.SphereGeometry(1,40,24),m,x,y,z);o.scale.set(a,b,c);return o}
const outlineMat=new T.MeshBasicMaterial({color:INK,side:T.BackSide,toneMapped:false});
function hull(o:T.Mesh,scale=1.045){const h=new T.Mesh(o.geometry,outlineMat);h.scale.setScalar(scale);h.castShadow=false;h.receiveShadow=false;o.add(h);return h}
function stroke(ctx:CanvasRenderingContext2D,width:number,fn:(c:CanvasRenderingContext2D)=>void,color=INK){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.beginPath();fn(ctx);ctx.stroke()}
function fill(ctx:CanvasRenderingContext2D,color:string,fn:(c:CanvasRenderingContext2D)=>void){ctx.fillStyle=color;ctx.beginPath();fn(ctx);ctx.fill()}
function paintFace(c:HTMLCanvasElement,shock:number,focus:number,smile:number,glance:number,blink:number){
 const g=c.getContext("2d")!,W=c.width,H=c.height;g.clearRect(0,0,W,H);g.fillStyle="#50382e";g.fillRect(0,0,W,H);
 // SphereGeometry front +Z is u=.25. The painted front region curves into the temples.
 const cx=W*.25,cy=H*.51;g.save();g.translate(cx,cy);
 fill(g,INK,p=>{p.moveTo(-365,-196);p.bezierCurveTo(-343,-380,-153,-430,0,-425);p.bezierCurveTo(205,-430,370,-320,377,-130);p.bezierCurveTo(389,137,293,384,4,432);p.bezierCurveTo(-270,409,-390,174,-365,-196)});
 fill(g,IVORY,p=>{p.moveTo(-343,-176);p.bezierCurveTo(-333,-331,-187,-364,-145,-342);p.bezierCurveTo(-54,-327,20,-402,84,-367);p.bezierCurveTo(169,-337,316,-310,350,-131);p.bezierCurveTo(371,137,265,373,4,416);p.bezierCurveTo(-259,385,-369,158,-343,-176)});
 // asymmetrical original forelock, never a billboard.
 fill(g,"#50382e",p=>{p.moveTo(-332,-202);p.bezierCurveTo(-350,-340,-208,-398,-53,-363);p.bezierCurveTo(-75,-324,-129,-297,-203,-298);p.bezierCurveTo(-241,-276,-273,-240,-332,-202)});
 const eyeY=-32,browY=-116-62*shock+20*focus;
 for(const side of [-1,1]){
  const x=side*132,skew=side*focus*32;
  stroke(g,24,p=>{p.moveTo(x-61,browY-skew);p.quadraticCurveTo(x-6,browY-18-17*shock,x+65,browY+skew)});
  const opening=(1-blink)*(22+42*shock-9*focus);
  if(blink>.85)stroke(g,21,p=>{p.moveTo(x-43,eyeY);p.quadraticCurveTo(x,eyeY+12,x+45,eyeY)});
  else{
   fill(g,INK,p=>p.ellipse(x+22*glance,eyeY+5,22+9*shock,Math.max(3,opening),0,0,Math.PI*2));
   if(shock>.15){fill(g,IVORY,p=>p.ellipse(x+22*glance+6,eyeY-8,7,10,0,0,Math.PI*2));}
   else stroke(g,17,p=>{p.moveTo(x-44,eyeY-22+side*focus*12);p.quadraticCurveTo(x+1,eyeY-32,x+46,eyeY-19-side*focus*10)});
  }
 }
 if(shock>.52){fill(g,INK,p=>p.ellipse(12,153,43,23+44*shock,0,0,Math.PI*2));fill(g,"#d2807c",p=>p.ellipse(14,174+20*shock,23,10,0,0,Math.PI*2));}
 else stroke(g,19,p=>{p.moveTo(-55,144+15*smile);p.quadraticCurveTo(0,148+73*smile-34*focus,62,144-10*smile)});
 if(shock>.72){fill(g,"#83bdcf",p=>{p.moveTo(270,-53);p.quadraticCurveTo(311,3,273,26);p.quadraticCurveTo(238,7,270,-53)})}
 g.restore();
 // painted rear hair strokes on the volume, away from the face UV island.
 for(let i=0;i<7;i++){const x=W*(.55+i*.052);stroke(g,8,p=>{p.moveTo(x,H*.12);p.bezierCurveTo(x-30,H*.32,x+25,H*.67,x-15,H*.83)},"#725142")}
}
function torsoTexture(){
 const c=canvas(1024,1024),g=c.getContext("2d")!;
 g.fillStyle="#d4e1cc";g.fillRect(0,0,1024,1024);
 // A tailored wrap design, drawn as one surface, not intersecting collar meshes.
 fill(g,"#a15046",p=>{p.moveTo(0,470);p.lineTo(280,455);p.lineTo(342,230);p.lineTo(408,230);p.lineTo(435,450);p.lineTo(590,450);p.lineTo(620,230);p.lineTo(688,230);p.lineTo(740,455);p.lineTo(1024,470);p.lineTo(1024,1024);p.lineTo(0,1024)});
 stroke(g,13,p=>{p.moveTo(0,470);p.lineTo(280,455);p.lineTo(342,230);p.lineTo(408,230);p.lineTo(435,450);p.lineTo(590,450);p.lineTo(620,230);p.lineTo(688,230);p.lineTo(740,455);p.lineTo(1024,470)});
 fill(g,"#fcf5df",p=>{p.moveTo(408,30);p.lineTo(506,115);p.lineTo(438,259);p.lineTo(371,135);p.closePath()});
 fill(g,"#fcf5df",p=>{p.moveTo(615,30);p.lineTo(514,115);p.lineTo(582,259);p.lineTo(651,135);p.closePath()});
 stroke(g,10,p=>{p.moveTo(408,30);p.lineTo(506,115);p.lineTo(438,259);p.lineTo(371,135);p.closePath()});
 stroke(g,10,p=>{p.moveTo(615,30);p.lineTo(514,115);p.lineTo(582,259);p.lineTo(651,135);p.closePath()});
 fill(g,"#263f4b",p=>{p.moveTo(490,118);p.lineTo(531,118);p.lineTo(548,247);p.lineTo(512,306);p.lineTo(476,247);p.closePath()});
 fill(g,"#bd7460",p=>{p.roundRect(376,600,274,223,24)});stroke(g,12,p=>{p.roundRect(376,600,274,223,24)});
 stroke(g,8,p=>{p.moveTo(393,636);p.lineTo(632,636)},"#e0a58a");
 g.fillStyle="#f8e8c2";g.fillRect(608,319,100,55);g.fillStyle="#33444c";g.font="bold 29px sans-serif";g.fillText("WQ",625,356);
 return texture(c);
}
function loft(rings:number[][],segments=64){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 for(const [y,rx,rz] of rings){for(let i=0;i<=segments;i++){const u=i/segments,a=(u-.5)*Math.PI*2;pos.push(rx*Math.sin(a),y,rz*Math.cos(a));uv.push(u,y/.47);}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
type Limb={mesh:T.Mesh;radius:number;hand:T.Group};
function makeLimb(p:T.Object3D,radius:number,hand:boolean):Limb{
 const m=mesh(p,new T.BufferGeometry(),ink);m.frustumCulled=false;
 const group=new T.Group();p.add(group);
 if(hand){
  const palm=sphere(group,0,0,0,.064,.080,.049,ivory);hull(palm,1.13);
  const thumb=sphere(group,.052,-.005,.013,.028,.043,.028,ivory);hull(thumb,1.15);
  for(let j=0;j<2;j++){const line=mesh(group,new T.CapsuleGeometry(.004,.037,3,8),ink,-.02+j*.034,.009,.047);line.rotation.z=-.13}
 }else{
  const shoe=sphere(group,0,-.005,.050,.047,.029,.105,ink);shoe.castShadow=true;
  sphere(group,0,.015,.074,.037,.013,.062,basic("#52463e"));
 }
 return {mesh:m,radius,hand:group}
}
function bend(l:Limb,a:V,b:V,c:V){
 const curve=new T.CatmullRomCurve3([a,a.clone().lerp(b,.58),b,b.clone().lerp(c,.6),c],false,"centripetal");
 const geom=new T.TubeGeometry(curve,18,l.radius,10,false);
 l.mesh.geometry.dispose();l.mesh.geometry=geom;
 l.hand.position.copy(c);
}
function solve(a:V,target:V,len1:number,len2:number,pole:V){
 const delta=target.clone().sub(a),d=delta.length(),n=delta.normalize(),r=Math.min(len1+len2-.001,Math.max(Math.abs(len1-len2)+.001,d));
 const end=a.clone().addScaledVector(n,r),side=pole.clone().addScaledVector(n,-pole.dot(n)).normalize();
 const along=(len1*len1-len2*len2+r*r)/(2*r);
 return {b:a.clone().addScaledVector(n,along).addScaledVector(side,Math.sqrt(Math.max(0,len1*len1-along*along))),end,error:Math.abs(d-r)}
}
type Actor={root:T.Group;torso:T.Group;head:T.Group;face:HTMLCanvasElement;map:T.CanvasTexture;arms:Limb[];legs:Limb[];sleeves:T.Mesh[]}
function actor(scene:T.Scene):Actor{
 const root=new T.Group();scene.add(root);const torso=new T.Group();root.add(torso);
 const cloth=new T.MeshBasicMaterial({map:torsoTexture(),toneMapped:false});
 const body=mesh(torso,loft([[0,.103,.078],[.015,.145,.108],[.09,.167,.115],[.29,.168,.109],[.39,.153,.095],[.45,.104,.067],[.47,.05,.044]]),cloth);
 // outline open ends are capped by cuffs/neck and lower hem.
 const bodyOutline=mesh(torso,loft([[0,.116,.09],[.015,.157,.119],[.09,.179,.127],[.29,.180,.121],[.39,.165,.107],[.45,.116,.079],[.47,.061,.055]]),outlineMat);bodyOutline.castShadow=false;
 sphere(torso,0,.48,0,.056,.075,.052,ivory);
 const head=new T.Group();head.position.set(0,.765,.016);torso.add(head);
 const face=canvas(2048,1024);paintFace(face,0,0,0,0,0);const map=texture(face);
 const skull=mesh(head,new T.SphereGeometry(1,64,48),new T.MeshBasicMaterial({map,toneMapped:false}));
 skull.scale.set(.345,.355,.318);hull(skull,1.045);
 // Small original hair tuft as a curved volumetric lock on the rear crown.
 const tuft=sphere(head,-.12,.305,-.065,.13,.069,.123,basic("#50382e"));tuft.rotation.z=.34;hull(tuft,1.04);
 const sleeves=[-1,1].map(s=>{const m=sphere(root,0,0,0,.061,.094,.064,basic("#d4e1cc"));hull(m,1.10);return m});
 const arms=[makeLimb(root,.022,true),makeLimb(root,.022,true)],legs=[makeLimb(root,.019,false),makeLimb(root,.019,false)];
 return {root,torso,head,face,map,arms,legs,sleeves}
}
type Materials={paving:T.MeshStandardMaterial;brick:T.MeshStandardMaterial};
function sign(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,txt:string,bg="#243b40"){
 const c=canvas(1024,256),g=c.getContext("2d")!;g.fillStyle=bg;g.fillRect(0,0,1024,256);g.strokeStyle="#d6b887";g.lineWidth=12;g.strokeRect(14,14,996,228);g.fillStyle="#f7e7bf";g.textAlign="center";g.textBaseline="middle";g.font="bold 99px Georgia";g.fillText(txt,512,128,925);
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c),toneMapped:false}),x,y,z);
}
function facade(scene:T.Scene,x:number,z:number,w:number,h:number,brick:T.Material,shop:string){
 const plaster=solid("#bfb39e"),frame=solid("#39484c",.52),window=solid("#789cae",.24,.24),stone=solid("#d5c7ad"),dark=solid("#344044");
 box(scene,x,h/2,z,w,h,.62,brick);
 box(scene,x,1.20,z+.33,w,2.40,.10,plaster);
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const xx=x-w*.32+i*w*.32,yy=3.07+j*1.12;
  box(scene,xx,yy,z+.36,.67,.94,.13,stone);
  box(scene,xx,yy,z+.44,.54,.79,.055,window);
  box(scene,xx,yy,z+.475,.032,.79,.025,frame);box(scene,xx,yy,z+.48,.54,.035,.025,frame);
  box(scene,xx,yy-.49,z+.48,.79,.085,.25,stone);
  box(scene,xx,yy+.49,z+.41,.78,.105,.21,stone);
 }
 for(const dx of [-w*.46,w*.46])box(scene,x+dx,1.22,z+.45,.25,2.42,.28,stone);
 box(scene,x,2.47,z+.46,w,.20,.28,stone);
 box(scene,x,h-.12,z+.38,w+.13,.24,.27,stone);
 for(const dx of [-w*.29,w*.29]){
  box(scene,x+dx,1.12,z+.42,w*.33,1.78,.11,frame);
  box(scene,x+dx,1.20,z+.49,w*.29,1.52,.03,window);
  for(let i=0;i<2;i++)box(scene,x+dx+(i-.5)*w*.14,1.20,z+.52,.045,1.54,.025,frame);
  box(scene,x+dx,.91,z+.52,w*.30,.038,.035,frame);
 }
 box(scene,x,1.04,z+.43,.86,2.0,.10,dark);box(scene,x,1.30,z+.49,.62,1.18,.03,window);
 box(scene,x+.32,.90,z+.51,.05,.14,.045,solid("#bc965a",.45,.52));
 sign(scene,x,2.22,z+.54,w*.76,.37,shop);
}
function world(scene:T.Scene,m:Materials){
 const stone=solid("#bdb6a8"),road=solid("#53585d",.95),stripe=solid("#dfd0aa"),iron=solid("#394449"),wood=solid("#855735"),leaf=solid("#537b40"),leaf2=solid("#72944b");
 const ground=mesh(scene,new T.PlaneGeometry(36,30),road,0,-.07,3);ground.rotation.x=-Math.PI/2;
 const sidewalk=mesh(scene,new T.PlaneGeometry(32,4.8),m.paving,0,.004,0);sidewalk.rotation.x=-Math.PI/2;
 box(scene,0,-.035,2.45,32,.08,.18,stone);
 for(let x=-14;x<=14;x+=3)box(scene,x,-.059,5.2,1.4,.01,.09,stripe);
 for(let i=-3;i<=3;i++)facade(scene,i*4.0,-2.65,3.91,6.25,m.brick,["BOOKS","TEA ROOM","REPAIRS","WEST QUAY","BAKERY","MARKET","STUDIO"][i+3]);
 // opposite side forms a continuous urban street rather than an empty backdrop.
 for(let i=-3;i<=3;i++){box(scene,i*4,3.1,11,3.94,6.2,.8,m.brick);for(let j=0;j<3;j++)for(let k=0;k<3;k++)box(scene,i*4+(k-1)*1.02,1.5+j*1.5,10.55,.62,.93,.12,solid("#597482",.4,.2))}
 for(const x of [-5.4,5.2,10.4]){
  const trunk=mesh(scene,new T.CylinderGeometry(.065,.14,2.5,12),wood,x,1.25,1.8);trunk.castShadow=true;
  for(let i=0;i<9;i++){const a=i*2.399;const o=mesh(scene,new T.IcosahedronGeometry(.68+(i%3)*.11,2),i%2?leaf:leaf2,x+Math.sin(a)*.52,2.4+(i%4)*.23,1.8+Math.cos(a)*.5);o.scale.set(1,.9,1)}
  box(scene,x,.035,1.8,.75,.07,.75,stone)
 }
 for(const x of [-3.6,3.9]){mesh(scene,new T.CylinderGeometry(.034,.057,2.72,14),iron,x,1.36,1.94);box(scene,x,2.73,1.94,.27,.26,.27,solid("#dfd4af"));box(scene,x,2.9,1.94,.35,.08,.35,iron)}
 // parked delivery van, original stylized geometry, behind the main staging zone.
 const van=new T.Group();scene.add(van);van.position.set(3.6,0,3.65);van.rotation.y=-.10;
 const paint=solid("#557e88",.52,.16),rubber=solid("#28282b"),hub=solid("#b6b7b1",.46,.45);
 box(van,0,.65,0,2.7,.85,1.25,paint);box(van,.35,1.37,0,1.94,.82,1.25,solid("#e1d2b4"));
 box(van,-.95,1.25,0,.66,.57,1.20,paint);box(van,-.95,1.35,.63,.47,.37,.028,solid("#85aebd",.23,.22));
 for(const x of [-.88,.88])for(const z of [-.65,.65]){mesh(van,new T.CylinderGeometry(.34,.34,.16,32),rubber,x,.34,z).rotation.x=Math.PI/2;mesh(van,new T.CylinderGeometry(.17,.17,.018,24),hub,x,.34,z+Math.sign(z)*.09).rotation.x=Math.PI/2}
 sign(van,.38,1.35,.635,1.6,.36,"WEST QUAY","#45626b");
}
function parcelCart(scene:T.Scene){
 const oak=solid("#8e6745"),steel=solid("#425259",.6,.25),card=solid("#b59064"),tape=solid("#debf89"),rubber=solid("#27282c");
 const x=.48,z=.29;
 box(scene,x,.69,z,.94,.095,.63,oak);
 for(const dx of [-.39,.39])for(const dz of [-.245,.245]){box(scene,x+dx,.34,z+dz,.055,.60,.055,steel);mesh(scene,new T.CylinderGeometry(.075,.075,.06,18),rubber,x+dx,.09,z+dz).rotation.x=Math.PI/2}
 box(scene,x,.85,z,.48,.24,.39,card);box(scene,x,.973,z,.07,.006,.39,tape);
 const label=sign(scene,x+.005,.982,z+.02,.26,.15,"NORTH","#f3ebd7");label.rotation.x=-Math.PI/2;
 // dark readable lettering on real paper, independent of the package identity.
 const c=canvas(512,256),g=c.getContext("2d")!;g.fillStyle="#fbf6e6";g.fillRect(0,0,512,256);g.fillStyle="#293b3d";g.font="bold 90px Arial";g.textAlign="center";g.fillText("NORTH",256,113);for(let i=0;i<22;i++){g.fillRect(45+i*18,145,3+(i%4)*2,70)}
 (label.material as T.MeshBasicMaterial).map=texture(c);
 const proof=sign(scene,x,.835,z+.199,.29,.082,"D-104","#394c50");
 return {label,proof,base:v(x+.005,.982,z+.02)}
}
type Runtime={r:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera;a:Actor;cart:ReturnType<typeof parcelCart>}
async function materials(){
 const entries=await (await fetch(staticFile("ink360/manifest.json"))).json() as {asset:string;type:string;file:string}[];
 const loader=new T.TextureLoader();
 async function make(id:string,repeatX:number,repeatY:number){
  const get=async(kind:string)=>{const e=entries.find(x=>x.asset===id&&x.type===kind);if(!e)throw Error("Missing licensed texture "+id+"/"+kind);const t=await loader.loadAsync(staticFile("ink360/"+e.file));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=8;if(kind==="diff")t.colorSpace=T.SRGBColorSpace;return t};
  const [map,normalMap,roughnessMap]=await Promise.all([get("diff"),get("nor_gl"),get("rough")]);return new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.95,normalScale:new T.Vector2(.7,.7)});
 }
 return {paving:await make("brick_pavement",16,2.4),brick:await make("brick_wall_001",1.4,2.0)};
}
function pose(rt:Runtime,f:number){
 const a=rt.a,t=f/30;
 // One authored action: brisk reach, inspect, recoil, pivot, confident recovery.
 const reach=smooth((t-.10)/.24)*(1-smooth((t-1.06)/.23));
 const squat=smooth((t-.04)/.23)*(1-smooth((t-1.19)/.24));
 const shock=smooth((t-.79)/.11)*(1-smooth((t-1.40)/.29));
 const turn=smooth((t-1.50)/.38),turnBack=smooth((t-2.14)/.45);
 const focus=reach*(1-shock),smile=smooth((t-2.29)/.20),yaw=.24+.94*turn-.94*turnBack;
 a.root.position.set(-.12-.065*shock,0,.015-.10*shock);a.root.rotation.y=yaw;
 a.torso.position.set(0,.67-.11*squat,0);a.torso.rotation.x=.36*squat-.13*shock;
 a.head.rotation.set(-.20*squat+.07*shock,-.12*focus-.40*turn+.40*turnBack,-.08*shock);
 a.root.updateMatrixWorld(true);
 const blink=Math.max(0,1-Math.abs(t-.33)/.045);
 paintFace(a.face,shock,focus,smile,.8*focus-.6*shock,blink);a.map.needsUpdate=true;
 const target=rt.cart.base.clone();target.y+=.056;
 const labelLift=.09*smooth((t-.39)/.17)*(1-smooth((t-.98)/.14));
 rt.cart.label.position.copy(rt.cart.base);rt.cart.label.position.y+=labelLift;rt.cart.label.rotation.set(-Math.PI/2,.04*reach,.14*reach);
 target.y+=labelLift;
 let error=0;
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.158,.37,0))),rest=v(s*.21,.69-.08*squat,.025+.10*shock);
  const want=i===1?rest.clone().lerp(a.root.worldToLocal(target.clone()),reach):rest.clone().add(v(-.045*focus,.15*shock,.03));
  const sol=solve(shoulder,want,.235,.245,v(s*.86,-.42,-.22));
  bend(a.arms[i],shoulder,sol.b,sol.end);a.arms[i].hand.rotation.set(.18+1.1*reach*(i===1?1:0),0,s*.12);
  a.sleeves[i].position.copy(shoulder.clone().lerp(sol.b,.19));a.sleeves[i].quaternion.setFromUnitVectors(v(0,1,0),sol.b.clone().sub(shoulder).normalize());
  if(i===1&&reach>.98)error=sol.error;
  const hip=v(s*.092,.67-.11*squat,0),foot=v(s*.108,.052,.025+(i===0?-.04:.04));
  const k=solve(hip,foot,.318,.318,v(s*.12,0,1));
  bend(a.legs[i],hip,k.b,k.end);a.legs[i].hand.rotation.y=s*.08;
 }
 // Deliberate contrast: fixed action shot, proof insert, then 3/4 reaction.
 let p:V,q:V,fov:number;
 if(t<1.10){p=v(1.38,1.55,3.55);q=v(.04,.96,.10);fov=39;}
 else if(t<1.45){p=v(.70,1.58,1.68);q=v(.48,.91,.29);fov=34;}
 else{const u=smooth((t-1.45)/1.55);p=v(lerp(-1.58,-.88,u),1.48,lerp(2.88,2.65,u));q=v(-.04,1.16,.04);fov=39;}
 rt.camera.position.copy(p);rt.camera.lookAt(q);rt.camera.fov=fov;rt.camera.updateProjectionMatrix();rt.camera.updateMatrixWorld(true);
 rt.scene.updateMatrixWorld(true);
 if(f%6===0)console.log("INK360_POSE",JSON.stringify({f,reach,shock,yaw,palmReachError:error}));
}
const Gate:React.FC=()=>{
 const f=useCurrentFrame(),{width,height}=useVideoConfig(),ref=useRef<HTMLCanvasElement>(null),[handle]=useState(()=>delayRender("Ink360 real WebGL and licensed textures")),[rt,setRt]=useState<Runtime|null>(null),released=useRef(false);
 useEffect(()=>{let alive=true,r:T.WebGLRenderer|undefined;(async()=>{
  const m=await materials();if(!alive)return;if(!ref.current)throw Error("No canvas");
  r=new T.WebGLRenderer({canvas:ref.current,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(width,height,false);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color("#89bce6");scene.fog=new T.Fog("#a1c1dc",18,45);
  const sun=new T.DirectionalLight("#fff1db",3.0);sun.position.set(-5,8,5);sun.target.position.set(0,.7,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:32});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;scene.add(sun,sun.target,new T.HemisphereLight("#deedff","#9c7d66",1.15));
  world(scene,m);const cart=parcelCart(scene),a=actor(scene);scene.updateMatrixWorld(true);
  setRt({r,scene,camera:new T.PerspectiveCamera(39,width/height,.04,70),a,cart});
 })().catch(e=>{if(alive)cancelRender(e instanceof Error?e:new Error(String(e)))});return()=>{alive=false;r?.dispose()}},[width,height]);
 useLayoutEffect(()=>{if(!rt)return;try{pose(rt,f);rt.r.render(rt.scene,rt.camera);if(!released.current||f%15===0){const gl=rt.r.getContext(),b=new Uint8Array(width*height*4),bins=new Set<number>();gl.finish();gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,b);for(let i=0;i<b.length;i+=44)bins.add((b[i]>>4)*256+(b[i+1]>>4)*16+(b[i+2]>>4));if(bins.size<40||rt.r.info.render.triangles<5000)throw Error("Empty render");console.log("INK360_FRAME_OK",f,bins.size,rt.r.info.render.triangles)}if(!released.current){released.current=true;continueRender(handle)}}catch(e){cancelRender(e instanceof Error?e:new Error(String(e)))}},[rt,f,width,height,handle]);
 return <AbsoluteFill><canvas ref={ref} width={width} height={height} style={{display:"block",width:"100%",height:"100%"}}/></AbsoluteFill>
};
const Root:React.FC=()=> <Composition id="Ink360ArtReset" component={Gate} width={1080} height={1920} fps={30} durationInFrames={90}/>;
registerRoot(Root);
