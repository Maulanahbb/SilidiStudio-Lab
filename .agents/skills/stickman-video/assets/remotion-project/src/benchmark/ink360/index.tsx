import React,{useEffect,useLayoutEffect,useRef,useState} from "react";
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender,staticFile} from "remotion";
import * as T from "three";
import {auditCollisionFrame, type SolidCollider} from "./collision";
type V=T.Vector3;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(a:number)=>Math.max(0,Math.min(1,a));
const smooth=(a:number)=>{const q=clamp(a);return q*q*(3-2*q)};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const INK="#261722", IVORY="#fffefa";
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
 const g=c.getContext("2d")!,W=c.width,H=c.height;
 const hair=g.createLinearGradient(0,0,0,H);hair.addColorStop(0,"#34231d");hair.addColorStop(.5,"#30201b");hair.addColorStop(1,"#251a20");g.fillStyle=hair;g.fillRect(0,0,W,H);
 // The cap is a continuous UV surface. Fine strands cover side, crown and rear.
 for(let i=-2;i<40;i++){const x=i*W/36;stroke(g,2.4,p=>{p.moveTo(x+32,58);p.bezierCurveTo(x-38,240,x+48,570,x-24,938)},"#564032")}
 const cx=W*.25,cy=H*.515;g.save();g.translate(cx,cy);
 fill(g,INK,p=>{p.moveTo(-361,-192);p.bezierCurveTo(-349,-333,-209,-390,-78,-372);p.bezierCurveTo(55,-390,235,-370,344,-229);p.bezierCurveTo(409,-80,365,209,194,345);p.bezierCurveTo(64,448,-154,407,-276,282);p.bezierCurveTo(-362,181,-384,-34,-361,-192)});
 const skin=g.createRadialGradient(-15,-75,45,-15,-75,400);skin.addColorStop(0,"#fffefa");skin.addColorStop(.45,"#fffefa");skin.addColorStop(.70,"#f8f4f7");skin.addColorStop(.88,"#e3d3e7");skin.addColorStop(1,"#d3bcd9");
 g.fillStyle=skin;g.beginPath();g.moveTo(-338,-178);g.bezierCurveTo(-323,-263,-265,-312,-197,-333);g.bezierCurveTo(-127,-307,-70,-344,15,-337);g.bezierCurveTo(128,-347,237,-322,322,-216);g.bezierCurveTo(386,-72,344,191,179,329);g.bezierCurveTo(58,421,-140,386,-259,267);g.bezierCurveTo(-343,171,-361,-26,-338,-178);g.fill();
 // Compact facial feature cluster leaves a broad forehead, with independent lids/brows.
 for(const s of [-1,1]){
  const x=s*103,eyeY=-13,browY=-120-58*shock+s*focus*11;
  stroke(g,23,p=>{p.moveTo(x-32,browY-s*focus*8);p.quadraticCurveTo(x-3,browY-10-14*shock,x+33,browY+s*focus*7)});
  if(blink>.7 && shock<.4)stroke(g,14,p=>{p.moveTo(x-37,eyeY-10);p.quadraticCurveTo(x,eyeY+1,x+36,eyeY-8)});
  else if(shock>.36){
   const rx=37+13*shock,ry=37+17*shock;
   fill(g,"#fffefa",p=>p.ellipse(x,eyeY,rx,ry,0,0,Math.PI*2));stroke(g,11,p=>p.ellipse(x,eyeY,rx,ry,0,0,Math.PI*2));
   fill(g,INK,p=>p.ellipse(x+10*glance,eyeY+5,10,13,0,0,Math.PI*2));
  }else{
   fill(g,INK,p=>p.ellipse(x+10*glance,eyeY+7,21,34-5*focus,s*.05,0,Math.PI*2));
   stroke(g,14,p=>{p.moveTo(x-37,eyeY-25-s*focus*7);p.quadraticCurveTo(x,eyeY-23,x+37,eyeY-25+s*focus*7)});
  }
 }
 if(shock>.52)stroke(g,12,p=>{p.moveTo(-64,101);for(let i=0;i<7;i++)p.lineTo(-48+i*18,101+(i%2===0?14:-9))});
 else stroke(g,14,p=>{p.moveTo(-36,99);p.quadraticCurveTo(0,84-14*focus+51*smile,42,93-12*smile)});
 if(shock>.78){fill(g,"#91c7dc",p=>{p.moveTo(261,-92);p.bezierCurveTo(277,-62,302,-33,275,-19);p.bezierCurveTo(242,-8,241,-49,261,-92)});stroke(g,5,p=>{p.moveTo(261,-92);p.bezierCurveTo(277,-62,302,-33,275,-19);p.bezierCurveTo(242,-8,241,-49,261,-92)})}
 g.restore();
}
function torsoTexture(){
 const c=canvas(1024,1024),g=c.getContext("2d")!;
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
function loft(rings:number[][],segments=64){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 for(const [y,rx,rz] of rings){for(let i=0;i<=segments;i++){const u=i/segments,a=(u-.5)*Math.PI*2;pos.push(rx*Math.sin(a),y,rz*Math.cos(a));uv.push(u,y/rings[rings.length-1][0]);}}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
type Limb={mesh:T.Mesh;radius:number;hand:T.Group};
function makeLimb(p:T.Object3D,radius:number,hand:boolean):Limb{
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
 const body=mesh(torso,loft([[0,.100,.077],[.02,.144,.104],[.13,.165,.113],[.32,.157,.106],[.40,.149,.093],[.48,.082,.057],[.51,.048,.041]]),cloth);
 const bodyOutline=mesh(torso,loft([[0,.112,.089],[.02,.156,.116],[.13,.177,.125],[.32,.169,.118],[.40,.161,.105],[.48,.094,.069],[.51,.060,.053]]),outlineMat);bodyOutline.castShadow=false;
 sphere(torso,0,.515,0,.047,.050,.042,ivory);
 const head=new T.Group();head.position.set(0,.805,.012);torso.add(head);
 const face=canvas(2048,1024);paintFace(face,0,0,0,0,0);const map=texture(face);
 const skull=mesh(head,new T.SphereGeometry(1,64,48),new T.MeshBasicMaterial({map,toneMapped:false}));
 skull.scale.set(.292,.309,.288);hull(skull,1.047);
 const sleeves:T.Mesh[]=[];
 const arms=[makeLimb(root,.016,true),makeLimb(root,.016,true)],legs=[makeLimb(root,.0125,false),makeLimb(root,.0125,false)];
 return {root,torso,head,face,map,arms,legs,sleeves}
}
type Materials={paving:T.MeshStandardMaterial;brick:T.MeshStandardMaterial};
function sign(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,txt:string,bg="#243b40"){
 const c=canvas(1024,256),g=c.getContext("2d")!;g.fillStyle=bg;g.fillRect(0,0,1024,256);g.strokeStyle="#d6b887";g.lineWidth=12;g.strokeRect(14,14,996,228);g.fillStyle="#f7e7bf";g.textAlign="center";g.textBaseline="middle";g.font="bold 99px Georgia";g.fillText(txt,512,128,925);
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(c),toneMapped:false}),x,y,z);
}
// Ink360 street art pass. Deterministic original geometry and authored reflection maps.
// Existing CC0 brick maps retain their original source and hashes in manifest.json.
function streetGlass(seed:number,shop=false){
 const c=canvas(512,512),g=c.getContext("2d")!;
 const sky=g.createLinearGradient(0,0,0,512);sky.addColorStop(0,"#8eacc0");sky.addColorStop(.53,"#496878");sky.addColorStop(1,"#283e45");g.fillStyle=sky;g.fillRect(0,0,512,512);
 if(shop){
  g.fillStyle="#22383c";g.fillRect(24,57,464,435);
  for(let row=0;row<4;row++){
   g.fillStyle="#9c805c";g.fillRect(35,144+row*92,442,9);
   for(let j=0;j<7;j++){const k=(seed*7+j*3+row*5)%7;g.fillStyle=["#c4ac87","#6d8c8e","#a37f67","#b6ba9d","#506f89","#b3a59b","#698278"][k];g.fillRect(42+j*62,82+row*92+(j%2)*13,37+(j%3)*4,61-(j%2)*13);}
  }
 }
 g.globalAlpha=.26;g.fillStyle="#d5e8ec";g.beginPath();g.moveTo(0,0);g.lineTo(300,0);g.lineTo(0,390);g.closePath();g.fill();g.beginPath();g.moveTo(326,0);g.lineTo(405,0);g.lineTo(12,512);g.lineTo(0,512);g.lineTo(0,462);g.closePath();g.fill();
 g.globalAlpha=.15;g.fillStyle="#153d56";g.fillRect(351,0,83,512);g.globalAlpha=1;
 return new T.MeshStandardMaterial({map:texture(c),roughness:.32,metalness:.16});
}
function sizedBrick(source:T.MeshStandardMaterial,w:number,h:number,tint:string){
 const m=source.clone();m.color.set(tint);
 for(const key of ["map","normalMap","roughnessMap"] as const){const t=source[key];if(t){m[key]=t.clone();m[key]!.repeat.set(w*1.10,h*1.10);m[key]!.needsUpdate=true;}}
 m.normalScale.set(.38,.38);return m;
}
function awning(p:T.Object3D,x:number,z:number,w:number,color:string){
 const c=canvas(512,128),g=c.getContext("2d")!;g.fillStyle="#ede9db";g.fillRect(0,0,512,128);g.fillStyle=color;for(let i=0;i<8;i+=2)g.fillRect(i*64,0,64,128);
 const mat=new T.MeshStandardMaterial({map:texture(c),side:T.DoubleSide,roughness:.9});
 const roof=mesh(p,new T.PlaneGeometry(w,.82),mat,x,2.17,z+.93);roof.rotation.x=-.79;
 mesh(p,new T.PlaneGeometry(w,.14),mat,x,1.81,z+1.22);
 const support=solid("#293d40",.55);for(const s of [-1,1]){const bar=mesh(p,new T.CylinderGeometry(.014,.014,.75,8),support,x+s*w*.46,2.00,z+.90);bar.rotation.x=.82;}
}
function facade(scene:T.Object3D,x:number,z:number,w:number,h:number,brick:T.MeshStandardMaterial,shop:string,seed=0){
 const tint=["#c7b39d","#c5bfaf","#bd9d8b","#c8b4a7"][seed%4],plaster=solid(["#ceceba","#c0bda9","#c9bba1"][seed%3]),frame=solid("#273d40",.5),stone=solid("#c8c2ad"),dark=solid("#273536");
 const glass=streetGlass(seed),display=streetGlass(seed,true);
 box(scene,x,h/2,z,w,h,.62,sizedBrick(brick,w,h,tint));
 box(scene,x,1.20,z+.33,w,2.40,.10,plaster);
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const xx=x-w*.32+i*w*.32,yy=3.05+j*1.13;
  box(scene,xx,yy,z+.36,.69,.96,.10,stone);box(scene,xx,yy,z+.43,.55,.80,.025,glass);
  box(scene,xx,yy,z+.455,.03,.80,.018,frame);box(scene,xx,yy-.035,z+.46,.55,.032,.022,frame);
  box(scene,xx,yy-.51,z+.45,.80,.08,.25,stone);
 }
 for(const dx of [-w*.47,w*.47])box(scene,x+dx,1.22,z+.45,.19,2.42,.20,stone);
 box(scene,x,2.47,z+.46,w,.16,.28,stone);box(scene,x,h-.10,z+.39,w+.10,.20,.23,stone);
 for(const dx of [-w*.29,w*.29]){
  box(scene,x+dx,1.11,z+.42,w*.33,1.79,.08,frame);box(scene,x+dx,1.19,z+.472,w*.29,1.54,.016,display);
  box(scene,x+dx,1.18,z+.49,.035,1.56,.022,frame);box(scene,x+dx,.91,z+.49,w*.30,.036,.022,frame);
 }
 box(scene,x,1.04,z+.43,.84,2.0,.08,dark);box(scene,x,1.28,z+.483,.64,1.27,.018,glass);
 box(scene,x+.29,.87,z+.515,.027,.29,.035,solid("#bca377",.35,.7));box(scene,x,.06,z+.66,1.03,.12,.48,stone);
 sign(scene,x,2.22,z+.54,w*.78,.35,shop,["#233c3d","#354849","#3c3c36"][seed%3]);
 if(seed%2===0)awning(scene,x,z,w*.86,["#536959","#79534e","#4c6877"][seed%3]);
}
function curvedVehiclePanel(p:T.Object3D,points:number[][],depth:number,mat:T.Material){
 const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.025});g.translate(0,0,-depth/2);return mesh(p,g,mat);
}
function deliveryVan(p:T.Object3D,x:number,z:number){
 const van=new T.Group();p.add(van);van.position.set(x,0,z);van.rotation.y=Math.PI;
 const paint=new T.MeshPhysicalMaterial({color:"#35828c",roughness:.31,metalness:.23,clearcoat:.65,clearcoatRoughness:.26}),cream=solid("#dedac6",.42,.08),rubber=solid("#20282a",.96),chrome=solid("#adbec1",.25,.75),glass=streetGlass(4),dark=solid("#2b393e",.55);
 curvedVehiclePanel(van,[[-1.42,.37],[-1.42,.82],[-1.14,.96],[1.40,.96],[1.43,.39]],1.26,paint);
 curvedVehiclePanel(van,[[-.43,.89],[-.43,1.64],[1.30,1.64],[1.42,1.50],[1.42,.89]],1.20,cream);
 curvedVehiclePanel(van,[[-1.38,.88],[-1.15,1.47],[-.54,1.49],[-.43,.89]],1.19,paint);
 for(const s of [-1,1]){
  const win=mesh(van,new T.PlaneGeometry(.53,.37),glass,-.85,1.24,s*.624);if(s<0)win.rotation.y=Math.PI;
  box(van,-.59,.91,s*.66,.16,.028,.025,chrome);box(van,.45,.61,s*.654,1.82,.035,.025,cream);
  const logo=sign(van,.49,1.26,s*.635,1.34,.30,"WEST QUAY","#2b5d65");if(s<0)logo.rotation.y=Math.PI;
  box(van,-1.30,1.05,s*.72,.10,.11,.16,dark);
 }
 // Sloped front windshield and grille are actual geometry, with authored reflections.
 const windGeo=new T.BufferGeometry();windGeo.setAttribute("position",new T.Float32BufferAttribute([-1.33,.98,-.52,-1.33,.98,.52,-1.14,1.43,.52,-1.14,1.43,-.52],3));windGeo.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));windGeo.setIndex([0,1,2,0,2,3]);windGeo.computeVertexNormals();const windshield=mesh(van,windGeo,glass);(windshield.material as T.MeshStandardMaterial).side=T.DoubleSide;
 box(van,-1.48,.47,0,.10,.10,1.38,chrome);box(van,-1.477,.67,0,.015,.16,.51,dark);
 for(let j=0;j<3;j++)box(van,-1.488,.62+j*.045,0,.015,.009,.46,chrome);
 for(const s of [-1,1]){box(van,-1.48,.73,s*.44,.03,.16,.22,solid("#efe8bd",.2,.1));box(van,1.48,.70,s*.45,.03,.20,.11,solid("#a74632",.35));}
 for(const xx of [-.95,.94])for(const s of [-1,1]){
  const z=s*.66;
  mesh(van,new T.CylinderGeometry(.325,.325,.17,40),rubber,xx,.325,z).rotation.x=Math.PI/2;
  mesh(van,new T.CylinderGeometry(.207,.207,.022,40),chrome,xx,.325,z+s*.10).rotation.x=Math.PI/2;
  mesh(van,new T.CylinderGeometry(.15,.15,.026,32),dark,xx,.325,z+s*.115).rotation.x=Math.PI/2;
  mesh(van,new T.CylinderGeometry(.052,.052,.031,24),chrome,xx,.325,z+s*.132).rotation.x=Math.PI/2;
  for(let j=0;j<5;j++)mesh(van,new T.SphereGeometry(.013,8,6),chrome,xx+Math.sin(j*Math.PI*.4)*.102,.325+Math.cos(j*Math.PI*.4)*.102,z+s*.136);
 }
}
function world(scene:T.Scene,m:Materials){
 // Rotate the street so a camera at positive X/Z sees along/across it, not into the shop wall.
 const street=new T.Group();street.rotation.y=-2.35;scene.add(street);
 const stone=solid("#bbb9aa"),road=solid("#555f66",.98),stripe=solid("#dddcc3"),iron=solid("#2d3e42",.5,.23),wood=solid("#73563a"),leaf=[solid("#619445"),solid("#79a549"),solid("#4c7e3d")];
 const ground=mesh(street,new T.PlaneGeometry(44,25),road,0,-.075,5);ground.rotation.x=-Math.PI/2;
 const walk=mesh(street,new T.PlaneGeometry(38,6.6),m.paving,0,.004,-.9);walk.rotation.x=-Math.PI/2;
 for(let i=-19;i<19;i++)box(street,i+.5,-.01,2.45,.985,.13,.21,stone);
 // Asphalt lane lines, parking bays, and a small drain establish scale.
 for(let x=-18;x<=18;x+=3)box(street,x,-.064,6.25,1.35,.007,.065,stripe);
 for(let x=-16;x<=16;x+=3.5)box(street,x,-.063,3.52,.05,.008,1.60,stripe);
 box(street,-2.9,-.056,2.7,.48,.02,.31,iron);for(let i=0;i<8;i++)box(street,-3.1+i*.055,-.042,2.7,.022,.01,.28,road);
 const shops=["NORTH BOOKS","TEA ROOM","REPAIRS","WEST QUAY","BAKERY","MARKET","STUDIO"];
 for(let i=-3;i<=3;i++)facade(street,i*4,-4.8,3.91,6.08+(i%2===0?.28:0),m.brick,shops[i+3],i+3);
 // The opposite block uses the same street language and materials, facing inward.
 const opposite=new T.Group();opposite.position.z=11.1;opposite.rotation.y=Math.PI;street.add(opposite);
 for(let i=-2;i<=2;i++)facade(opposite,i*4,0,3.91,5.85+(i%2===0?.35:0),m.brick,["LANTERN","GENERAL STORE","COFFEE","POST ROOM","MUSIC"][i+2],i+8);
 for(const x of [-6.0,4.6,11.2]){
  mesh(street,new T.CylinderGeometry(.065,.12,2.37,10),wood,x,1.185,1.77);
  for(const s of [-1,1]){const branch=mesh(street,new T.CylinderGeometry(.034,.062,.85,8),wood,x+s*.19,2.1,1.77);branch.rotation.z=-s*.46;}
  for(let i=0;i<9;i++){const a=i*2.399;const o=mesh(street,new T.IcosahedronGeometry(.57+(i%3)*.09,1),leaf[i%3],x+Math.sin(a)*.52,2.45+(i%4)*.19,1.77+Math.cos(a)*.48);o.scale.set(1,.90,1);}
  box(street,x,.031,1.77,.73,.06,.73,stone);
 }
 for(const x of [-9.7,7.8]){mesh(street,new T.CylinderGeometry(.025,.047,2.9,10),iron,x,1.45,1.98);box(street,x,2.91,1.98,.24,.28,.24,solid("#e1dec3"));box(street,x,3.08,1.98,.31,.055,.31,iron);}
 deliveryVan(street,-2.5,3.24);
 // Original compact parked car provides color/scale further down the road.
 const car=new T.Group();car.position.set(-10.4,0,8.9);street.add(car);const red=new T.MeshPhysicalMaterial({color:"#a74b40",roughness:.32,metalness:.25,clearcoat:.6}),carGlass=streetGlass(7);
 curvedVehiclePanel(car,[[-1.30,.28],[-1.30,.66],[1.32,.66],[1.32,.30]],1.12,red);curvedVehiclePanel(car,[[-.75,.65],[-.43,1.13],[.56,1.13],[.88,.65]],1.02,carGlass);
 for(const x of [-.86,.86])for(const z of [-.58,.58]){mesh(car,new T.CylinderGeometry(.28,.28,.14,24),solid("#273033"),x,.28,z).rotation.x=Math.PI/2;mesh(car,new T.CylinderGeometry(.15,.15,.015,20),solid("#bac5c4",.3,.7),x,.28,z+Math.sign(z)*.079).rotation.x=Math.PI/2;}
}

function parcelCart(scene:T.Scene){
 const oak=solid("#8e6745"),steel=solid("#425259",.6,.25),card=solid("#b59064"),tape=solid("#debf89"),rubber=solid("#27282c");
 const x=.70,z=.06;
 const colliders:SolidCollider[]=[];
 const register=(name:string,o:T.Mesh,thickness=0)=>{colliders.push({name,object:o,thickness});return o};
 register("cart.top",box(scene,x,.69,z,.94,.095,.63,oak));
 for(const dx of [-.39,.39])for(const dz of [-.245,.245]){
  register("cart.leg."+dx+"."+dz,box(scene,x+dx,.34,z+dz,.055,.60,.055,steel));
  const wheel=mesh(scene,new T.CylinderGeometry(.075,.075,.06,18),rubber,x+dx,.09,z+dz);wheel.rotation.x=Math.PI/2;register("cart.wheel."+dx+"."+dz,wheel);
 }
 register("parcel.body",box(scene,x,.85,z,.48,.24,.39,card));
 register("parcel.tape",box(scene,x,.973,z,.07,.006,.39,tape));
 const label=sign(scene,x+.005,.982,z+.02,.26,.15,"NORTH","#f3ebd7");label.rotation.x=-Math.PI/2;
 // dark readable lettering on real paper, independent of the package identity.
 const c=canvas(512,256),g=c.getContext("2d")!;g.fillStyle="#fbf6e6";g.fillRect(0,0,512,256);g.fillStyle="#293b3d";g.font="bold 90px Arial";g.textAlign="center";g.fillText("NORTH",256,113);for(let i=0;i<22;i++){g.fillRect(45+i*18,145,3+(i%4)*2,70)}
 (label.material as T.MeshBasicMaterial).map=texture(c);
 const proof=sign(scene,x,.835,z+.199,.29,.082,"D-104","#394c50");
 register("parcel.paper",label,.0015);
 return {label,proof,base:v(x+.005,.982,z+.02),colliders};
}
type Runtime={r:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera;a:Actor;cart:ReturnType<typeof parcelCart>}
async function materials(){
 const entries=await (await fetch(staticFile("ink360/manifest.json"))).json() as {asset:string;type:string;file:string}[];
 const loader=new T.TextureLoader();
 async function make(id:string,repeatX:number,repeatY:number){
  const get=async(kind:string)=>{const e=entries.find(x=>x.asset===id&&x.type===kind);if(!e)throw Error("Missing licensed texture "+id+"/"+kind);const t=await loader.loadAsync(staticFile("ink360/"+e.file));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=8;if(kind==="diff")t.colorSpace=T.SRGBColorSpace;return t};
  const [map,normalMap,roughnessMap]=await Promise.all([get("diff"),get("nor_gl"),get("rough")]);return new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.95,normalScale:new T.Vector2(.7,.7)});
 }
 return {paving:await make("brick_pavement",16,3.3),brick:await make("brick_wall_001",1.4,2.0)};
}
function pose(rt:Runtime,f:number){
 const a=rt.a,t=f/30;
 const acquire=smooth((t-.03)/.37),returnHome=smooth((t-.76)/.50);
 const reach=acquire*(1-returnHome),contactActive=t>=.40&&t<=.76;
 const shock=smooth((t-.80)/.12)*(1-smooth((t-1.60)/.29));
 const glance=smooth((t-2.03)/.28)*(1-smooth((t-2.62)/.29));
 const smile=smooth((t-2.76)/.27),focus=(1-shock)*(1-.85*smile);
 const base=v(-.02,0,.015),yaw=.28;
 a.root.position.copy(base).add(v(-.035*shock,0,-.040*shock));a.root.rotation.y=yaw;
 a.torso.position.set(0,.69-.075*reach+.014*shock+.003*Math.sin(t*5),0);
 a.torso.rotation.set(.30*reach-.11*shock,.08*glance,-.34*reach-.035*smile);
 a.head.rotation.set(-.21*reach+.045*shock,.46*glance-.08*focus,.21*reach-.06*shock+.045*smile);
 a.root.updateMatrixWorld(true);
 const blink=Math.max(0,1-Math.abs(t-3.19)/.065);
 paintFace(a.face,shock,focus,smile,.50*focus+.65*glance,blink);a.map.needsUpdate=true;
 // Authored pickup, physical release, then gravity. Recoil begins after detachment.
 const lift=t<=.76?.075*smooth((t-.40)/.19):Math.max(0,.075-4.905*(t-.76)*(t-.76));
 rt.cart.label.position.copy(rt.cart.base).add(v(0,lift,0));rt.cart.label.rotation.set(-Math.PI/2,0,0);rt.cart.label.updateMatrixWorld(true);
 // Contact is at the underside tangent of the actual dark palm, not inside the paper.
 const grabLocal=v(-.105,.018,0),gripLocal=v(0,-.047,0);
 const propGrip=rt.cart.label.localToWorld(grabLocal.clone());
 const releaseGrip=rt.cart.base.clone().add(v(-.105,.075,-.018));
 const footAnchors:V[]=[],footActual:V[]=[];
 let rightResidual=0;
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,hand=a.arms[i].hand;
  hand.rotation.set(0,0,i===1?0:s*.06);
  const shoulder=a.root.worldToLocal(a.torso.localToWorld(v(s*.151,.39,0)));
  let rest=v(s*.219,.69-.035*reach+.15*shock,.052+.04*shock);
  let want:V;
  if(i===1){
   // Wrist starts on the actor side of the tabletop, rises outside the parcel,
   // reaches across ABOVE the lid, then retracts above the parcel before lowering.
   // All waypoints are world-space to preserve clearance during torso recoil.
   rest=v(.135,.69-.035*reach+.15*shock,.16+.04*shock);
   const approach=v(.405,1.075,.135);
   const onProp=propGrip.clone().sub(gripLocal);
   const released=releaseGrip.clone().sub(gripLocal);
   if(t<=.20)want=rest.clone().lerp(a.root.worldToLocal(approach.clone()),smooth(t/.20));
   else if(t<=.40)want=a.root.worldToLocal(approach.clone().lerp(onProp,smooth((t-.20)/.20)));
   else if(t<=.76)want=a.root.worldToLocal(onProp);
   else if(t<=.96)want=a.root.worldToLocal(released.lerp(approach,smooth((t-.76)/.20)));
   else want=a.root.worldToLocal(approach.clone()).lerp(rest,smooth((t-.96)/.30));
  }else want=rest.clone().add(v(-.018*focus,.055*shock,-.01));
  // Positive-Z elbow pole makes the complete arm stay in front of the carton.
  const sol=solve(shoulder,want,.255,.265,i===1?v(.12,.28,1):v(s*.82,-.32,-.12));
  bend(a.arms[i],shoulder,sol.b,sol.end);if(i===1)rightResidual=sol.error;
  // Root/torso can recoil while the planted shoe centres stay fixed in world space.
  const anchor=v(s*.112,.025,.035+s*.025).applyAxisAngle(v(0,1,0),yaw).add(base);footAnchors.push(anchor);
  const hip=a.root.worldToLocal(a.torso.localToWorld(v(s*.088,0,0))),foot=a.root.worldToLocal(anchor.clone());
  const leg=solve(hip,foot,.355,.355,v(s*.12,0,1));bend(a.legs[i],hip,leg.b,leg.end);a.legs[i].hand.rotation.y=s*.08;
 }
 // Three purposeful shots: pickup, label evidence, expression and a glance down the street.
 let p:V,q:V,fov:number;
 if(t<1.40){p=v(1.45,1.55,3.55);q=v(.23,.93,.10);fov=38;}
 else if(t<1.85){p=v(1.08,1.32,1.32);q=v(.70,.875,.10);fov=36;}
 else{p=v(1.23,1.58,2.83);q=v(-.015,1.16,.025);fov=37;}
 rt.camera.position.copy(p);rt.camera.lookAt(q);rt.camera.fov=fov;rt.camera.updateProjectionMatrix();rt.camera.updateMatrixWorld(true);
 rt.scene.updateMatrixWorld(true);
 for(const leg of a.legs)footActual.push(leg.hand.getWorldPosition(v()));
 const gripWorld=a.arms[1].hand.localToWorld(gripLocal.clone());
 const collision=auditCollisionFrame(a,rt.cart.colliders);
 console.log("INK360_CONTACT",JSON.stringify({f,contactActive,gripWorld:gripWorld.toArray(),propGripWorld:propGrip.toArray(),palmReachError:rightResidual,footWorld:footActual.map(x=>x.toArray()),footAnchorWorld:footAnchors.map(x=>x.toArray()),collision}));
}
const Gate:React.FC=()=>{
 const f=useCurrentFrame(),{width,height}=useVideoConfig(),ref=useRef<HTMLCanvasElement>(null),[handle]=useState(()=>delayRender("Ink360 real WebGL and licensed textures")),[rt,setRt]=useState<Runtime|null>(null),released=useRef(false);
 useEffect(()=>{let alive=true,r:T.WebGLRenderer|undefined;(async()=>{
  const m=await materials();if(!alive)return;if(!ref.current)throw Error("No canvas");
  r=new T.WebGLRenderer({canvas:ref.current,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(width,height,false);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.0;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color("#3879d5");scene.fog=new T.Fog("#81b4e0",45,100);
  const sun=new T.DirectionalLight("#fff1db",3.1);sun.position.set(-5,8,5);sun.target.position.set(0,.7,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:32});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;scene.add(sun,sun.target,new T.HemisphereLight("#dceaff","#82705d",.85));
  const fillLight=new T.DirectionalLight("#d9eaff",.90);fillLight.position.set(5,4,6);scene.add(fillLight);
  world(scene,m);const cart=parcelCart(scene),a=actor(scene);scene.updateMatrixWorld(true);
  setRt({r,scene,camera:new T.PerspectiveCamera(39,width/height,.04,70),a,cart});
 })().catch(e=>{if(alive)cancelRender(e instanceof Error?e:new Error(String(e)))});return()=>{alive=false;r?.dispose()}},[width,height]);
 useLayoutEffect(()=>{if(!rt)return;try{pose(rt,f);rt.r.render(rt.scene,rt.camera);if(!released.current||f%15===0){const gl=rt.r.getContext(),b=new Uint8Array(width*height*4),bins=new Set<number>();gl.finish();gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,b);for(let i=0;i<b.length;i+=44)bins.add((b[i]>>4)*256+(b[i+1]>>4)*16+(b[i+2]>>4));if(bins.size<40||rt.r.info.render.triangles<5000)throw Error("Empty render");console.log("INK360_FRAME_OK",f,bins.size,rt.r.info.render.triangles)}if(!released.current){released.current=true;continueRender(handle)}}catch(e){cancelRender(e instanceof Error?e:new Error(String(e)))}},[rt,f,width,height,handle]);
 return <AbsoluteFill><canvas ref={ref} width={width} height={height} style={{display:"block",width:"100%",height:"100%"}}/></AbsoluteFill>
};
const Root:React.FC=()=> <Composition id="Ink360ArtReset" component={Gate} width={1080} height={1920} fps={30} durationInFrames={120}/>;
registerRoot(Root);
