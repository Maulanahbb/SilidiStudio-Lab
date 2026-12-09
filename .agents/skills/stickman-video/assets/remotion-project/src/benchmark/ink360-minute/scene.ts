import * as T from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {v,box,mesh,sphere,basic,solid as baseSolid,canvas,texture,sign,Materials} from "./core";

// Static geometry has shared materials and is batched without changing its UVs/normals.
const solidCache=new Map<string,T.MeshStandardMaterial>();
function solid(color:string,roughness=.85,metalness=0){const k=`${color}|${roughness}|${metalness}`;if(!solidCache.has(k))solidCache.set(k,baseSolid(color,roughness,metalness));return solidCache.get(k)!;}
const glassCache=new Map<string,T.MeshStandardMaterial>(),brickCache=new Map<string,T.MeshStandardMaterial>(),awningCache=new Map<string,T.MeshStandardMaterial>();
function atlasStaticSigns(root:T.Group){
 const signs:T.Mesh[]=[];root.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material)||!(o.material instanceof T.MeshBasicMaterial))return;const im=o.material.map?.image;if(im?.width===1024&&im?.height===256)signs.push(o);});
 if(signs.length<4)return;
 const cols=4,rows=Math.ceil(signs.length/cols),height=2**Math.ceil(Math.log2(rows*256)),atlas=canvas(4096,height),g=atlas.getContext("2d")!;
 const mat=new T.MeshBasicMaterial({map:texture(atlas),toneMapped:false});
 signs.forEach((o,i)=>{const old=o.material as T.MeshBasicMaterial,x=(i%cols)*1024,y=Math.floor(i/cols)*256;g.drawImage(old.map!.image,x+4,y+4,1016,248);const uv=o.geometry.attributes.uv;for(let j=0;j<uv.count;j++){uv.setXY(j,(x+4+uv.getX(j)*1016)/4096,1-(y+4+(1-uv.getY(j))*248)/height);}uv.needsUpdate=true;o.material=mat;old.map!.dispose();old.dispose();});
 mat.map!.needsUpdate=true;
}
export function batchStatic(root:T.Group){
 atlasStaticSigns(root);
 root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert();
 const bins=new Map<string,{mat:T.Material;cast:boolean;receive:boolean;parts:T.BufferGeometry[]}>();let original=0;
 root.traverse(o=>{if(!(o instanceof T.Mesh))return;if(Array.isArray(o.material))throw Error("Static batching requires one material per mesh");
  original++;let g=o.geometry.clone();if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
  for(const k of Object.keys(g.attributes))if(!["position","normal","uv"].includes(k))g.deleteAttribute(k);
  if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));g.clearGroups();
  const key=`${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;if(!bins.has(key))bins.set(key,{mat:o.material,cast:o.castShadow,receive:o.receiveShadow,parts:[]});bins.get(key)!.parts.push(g);
 });
 root.clear();for(const b of bins.values()){const g=mergeGeometries(b.parts,false);if(!g)throw Error("Static geometry merge failed");g.computeBoundingSphere();g.computeBoundingBox();const o=new T.Mesh(g,b.mat);o.castShadow=b.cast;o.receiveShadow=b.receive;root.add(o);for(const p of b.parts)p.dispose();}
 root.userData.batch={originalMeshes:original,mergedMeshes:root.children.length};return root.userData.batch;
}
function grainMap(base:string,seed:number,amount=16){
 const c=canvas(512,512),g=c.getContext("2d")!;g.fillStyle=base;g.fillRect(0,0,512,512);let n=seed>>>0;
 for(let i=0;i<22000;i++){n=(1664525*n+1013904223)>>>0;const x=n%512;n=(1664525*n+1013904223)>>>0;const y=n%512;n=(1664525*n+1013904223)>>>0;const z=n%amount;g.fillStyle=`rgba(${z%2?255:0},${z%2?255:0},${z%2?255:0},${.025+z/300})`;g.fillRect(x,y,1+(n%2),1);}
 const t=texture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
export function makeEnvironment(renderer:T.WebGLRenderer){
 const c=canvas(1024,512),g=c.getContext("2d")!,grad=g.createLinearGradient(0,0,0,512);grad.addColorStop(0,"#619fd9");grad.addColorStop(.48,"#d3e8f2");grad.addColorStop(.52,"#8b9194");grad.addColorStop(1,"#63584d");g.fillStyle=grad;g.fillRect(0,0,1024,512);
 for(let i=0;i<24;i++){const h=44+(i%4)*19;g.fillStyle=i%3===0?"#ac8b70":"#4e5d65";g.fillRect(i*44,256-h,42,h+30);g.fillStyle="#b4d1df";for(let j=0;j<3;j++)g.fillRect(i*44+6+j*11,226-h,5,h-10);}
 g.fillStyle="#fff4d5";g.beginPath();g.arc(760,126,26,0,Math.PI*2);g.fill();
 const t=texture(c);t.mapping=T.EquirectangularReflectionMapping;const generator=new T.PMREMGenerator(renderer),target=generator.fromEquirectangular(t);t.dispose();generator.dispose();return target.texture;
}
function streetGlass(seed:number,shop=false){
 const cacheKey=`${seed%3}|${shop}`;if(glassCache.has(cacheKey))return glassCache.get(cacheKey)!;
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
 const result=new T.MeshStandardMaterial({map:texture(c),roughness:.32,metalness:.16});glassCache.set(cacheKey,result);return result;
}
function sizedBrick(source:T.MeshStandardMaterial,w:number,h:number,tint:string){
 const cacheKey=`${w}|${h}|${tint}`;if(brickCache.has(cacheKey))return brickCache.get(cacheKey)!;
 const m=source.clone();m.color.set(tint);
 for(const key of ["map","normalMap","roughnessMap"] as const){const t=source[key];if(t){m[key]=t.clone();m[key]!.repeat.set(w*1.10,h*1.10);m[key]!.needsUpdate=true;}}
 m.normalScale.set(.38,.38);brickCache.set(cacheKey,m);return m;
}
function awning(p:T.Object3D,x:number,z:number,w:number,color:string){
 if(!awningCache.has(color)){const c=canvas(512,128),g=c.getContext("2d")!;g.fillStyle="#ede9db";g.fillRect(0,0,512,128);g.fillStyle=color;for(let i=0;i<8;i+=2)g.fillRect(i*64,0,64,128);awningCache.set(color,new T.MeshStandardMaterial({map:texture(c),side:T.DoubleSide,roughness:.9}));}
 const mat=awningCache.get(color)!;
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

function vanWithCargo(scene:T.Scene){
 const van=new T.Group();van.name="delivery-van";van.position.set(-3.2,0,3.4);scene.add(van);const body=new T.Group();van.add(body);
 const paint=new T.MeshPhysicalMaterial({color:"#35828c",roughness:.26,metalness:.24,clearcoat:.8,clearcoatRoughness:.20}),cream=solid("#dedac6",.42,.08),rubber=solid("#20282a",.96),chrome=solid("#adbec1",.22,.75),glass=streetGlass(4),dark=solid("#2b393e",.55);
 curvedVehiclePanel(body,[[-1.42,.37],[-1.42,.80],[-1.14,.80],[1.40,.80],[1.43,.39]],1.26,paint);
 // Hollow cargo compartment: floor, far side, back, bulkhead and roof. Near side is a real opening.
 box(body,.48,.80,0,1.90,.08,1.20,solid("#aaa48a"));box(body,.48,1.73,0,1.93,.08,1.25,cream);
 box(body,.48,1.29,.60,1.92,.88,.065,cream);box(body,1.40,1.28,0,.065,.91,1.22,cream);box(body,-.45,1.28,0,.065,.91,1.22,cream);
 for(const x of [-.40,1.34])box(body,x,1.28,-.62,.06,.90,.06,chrome);box(body,.47,1.72,-.62,1.80,.06,.06,chrome);
 curvedVehiclePanel(body,[[-1.38,.88],[-1.15,1.47],[-.54,1.49],[-.43,.89]],1.19,paint);
 for(const s of [-1,1]){
  const win=mesh(body,new T.PlaneGeometry(.53,.37),glass,-.85,1.24,s*.624);if(s<0)win.rotation.y=Math.PI;
  box(body,-.59,.91,s*.66,.16,.028,.025,chrome);box(body,.45,.61,s*.654,1.82,.035,.025,cream);box(body,-1.30,1.05,s*.72,.10,.11,.16,dark);
  if(s>0){const logo=sign(body,.49,1.26,s*.645,1.34,.30,"WEST QUAY","#2b5d65");logo.rotation.y=0;}
 }
 const windGeo=new T.BufferGeometry();windGeo.setAttribute("position",new T.Float32BufferAttribute([-1.33,.98,-.52,-1.33,.98,.52,-1.14,1.43,.52,-1.14,1.43,-.52],3));windGeo.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));windGeo.setIndex([0,1,2,0,2,3]);windGeo.computeVertexNormals();const windMat=glass.clone();windMat.side=T.DoubleSide;mesh(body,windGeo,windMat);
 box(body,-1.48,.47,0,.10,.10,1.38,chrome);box(body,-1.477,.67,0,.015,.16,.51,dark);for(let j=0;j<3;j++)box(body,-1.488,.62+j*.045,0,.015,.009,.46,chrome);
 for(const s of [-1,1]){box(body,-1.48,.73,s*.44,.03,.16,.22,solid("#efe8bd",.2,.1));box(body,1.45,.70,s*.45,.03,.20,.11,solid("#a74632",.35));}
 for(const xx of [-.95,.94])for(const s of [-1,1]){
  const z=s*.66;mesh(body,new T.CylinderGeometry(.325,.325,.17,40),rubber,xx,.325,z).rotation.x=Math.PI/2;
  mesh(body,new T.CylinderGeometry(.207,.207,.022,40),chrome,xx,.325,z+s*.10).rotation.x=Math.PI/2;mesh(body,new T.CylinderGeometry(.15,.15,.026,32),dark,xx,.325,z+s*.115).rotation.x=Math.PI/2;
  mesh(body,new T.CylinderGeometry(.052,.052,.031,24),chrome,xx,.325,z+s*.132).rotation.x=Math.PI/2;
  for(let j=0;j<5;j++)mesh(body,new T.SphereGeometry(.013,8,6),chrome,xx+Math.sin(j*Math.PI*.4)*.102,.325+Math.cos(j*Math.PI*.4)*.102,z+s*.136);
 }
 const cargoDoor=new T.Group();cargoDoor.name="cargo-door-hinge";cargoDoor.position.set(-.35,.84,-.65);van.add(cargoDoor);
 box(cargoDoor,.825,.415,0,1.65,.83,.05,cream);const logo=sign(cargoDoor,.825,.45,-.032,1.30,.27,"WEST QUAY","#2b5d65");logo.rotation.y=Math.PI;
 box(cargoDoor,1.5,.40,-.05,.065,.11,.055,chrome);
 batchStatic(body);batchStatic(cargoDoor);
 return {van,cargoDoor};
}
function dispatchOffice(root:T.Group,m:Materials,scene:T.Scene){
 const plaster=solid("#c8c5b1"),trim=solid("#d9d3bd"),frame=solid("#304549"),dark=solid("#455b5b"),wood=solid("#806348"),metal=solid("#a69b75",.3,.7),glass=streetGlass(0);
 // The front has an actual opening; no hidden solid wall spans the threshold.
 box(root,-1.27,1.175,-4.45,1.37,2.35,.30,plaster);box(root,1.27,1.175,-4.45,1.37,2.35,.30,plaster);
 box(root,0,4.37,-4.6,3.91,4.04,.60,sizedBrick(m.brick,3.91,4.04,"#c7b39d"));
 box(root,0,2.38,-4.33,3.95,.16,.32,trim);box(root,0,6.42,-4.40,4.04,.20,.26,trim);
 for(const x of [-1.25,0,1.25])for(const y of [3.1,4.3,5.5]){box(root,x,y,-4.26,.69,.95,.1,trim);box(root,x,y,-4.20,.55,.80,.025,glass);box(root,x,y,-4.18,.027,.80,.02,frame);box(root,x,y,-4.17,.55,.03,.02,frame);}
 for(const x of [-.61,.61])box(root,x,1.17,-4.25,.085,2.34,.15,frame);box(root,0,2.36,-4.25,1.31,.09,.15,frame);
 sign(root,0,2.68,-4.18,3.32,.36,"WEST QUAY DISPATCH");
 // Connected interior, open front, full floor; door and camera can move through x0.
 box(root,0,-.025,-6.45,3.9,.05,4.3,solid("#b6ac95"));
 box(root,-1.95,1.46,-6.45,.12,2.92,4.3,plaster);box(root,1.95,1.46,-6.45,.12,2.92,4.3,plaster);box(root,0,1.46,-8.58,4.0,2.92,.12,plaster);
 box(root,0,2.95,-6.5,3.9,.10,4.2,solid("#e6e0cb"));
 for(let z=-4.4;z>-8.5;z-=.46)box(root,0,.004,z,3.87,.003,.012,solid("#9c9484"));
 for(const x of [-1.87,1.87])box(root,x,.13,-6.5,.04,.23,4.0,wood);
 const shelf=solid("#6b5641"),book=[solid("#a77f53"),solid("#64858a"),solid("#8b786f")];
 for(const x of [-1.56,1.55]){box(root,x,1.1,-8.27,.64,2.16,.30,shelf);for(let y=.32;y<2.15;y+=.43){box(root,x,y,-8.06,.62,.04,.20,wood);for(let j=0;j<4;j++)box(root,x-.21+j*.14,y+.17,-8.06,.095,.29,.17,book[j%3]);}}
 box(root,1.18,.89,-6.65,1.13,.09,.67,wood);for(const x of [.72,1.63])for(const z of [-6.91,-6.39])box(root,x,.43,z,.055,.86,.055,frame);
 const door=new T.Group();door.name="office-door-hinge";door.position.set(-.54,0,-4.28);scene.add(door);
 box(door,.54,1.115,0,1.08,2.23,.055,frame);box(door,.54,1.36,.031,.86,1.37,.015,glass);box(door,.54,.33,.034,.86,.46,.012,dark);box(door,.95,1.02,.072,.04,.25,.05,metal);batchStatic(door);
 const clockCanvas=canvas(512,512),g=clockCanvas.getContext("2d")!;g.fillStyle="#f6efdb";g.fillRect(0,0,512,512);g.strokeStyle="#304247";g.lineWidth=20;g.beginPath();g.arc(256,256,225,0,Math.PI*2);g.stroke();g.fillStyle="#26373b";g.font="bold 44px sans-serif";g.textAlign="center";g.textBaseline="middle";
 for(let i=1;i<=12;i++){const a=i*Math.PI/6;g.fillText(String(i),256+Math.sin(a)*177,256-Math.cos(a)*177);}
 function hand(angle:number,length:number,width:number){g.strokeStyle="#26373b";g.lineWidth=width;g.lineCap="round";g.beginPath();g.moveTo(256,256);g.lineTo(256+Math.sin(angle)*length,256-Math.cos(angle)*length);g.stroke();}hand(59*Math.PI/30,160,10);hand((4+59/60)*Math.PI/6,106,16);
 const clock=mesh(scene,new T.CircleGeometry(.23,48),new T.MeshBasicMaterial({map:texture(clockCanvas),toneMapped:false}),.95,2.12,-4.265);
 const ledgerCanvas=canvas(1024,768),lg=ledgerCanvas.getContext("2d")!;lg.fillStyle="#f7efd8";lg.fillRect(0,0,1024,768);lg.strokeStyle="#6f695a";lg.lineWidth=6;lg.strokeRect(24,24,976,720);lg.fillStyle="#293b3c";lg.font="bold 70px sans-serif";lg.fillText("DISPATCH RECORD",70,120);lg.font="bold 88px monospace";lg.fillText("17  >  NORTH",85,332);lg.fillText("42  >  SOUTH",85,530);lg.strokeStyle="#a89c82";lg.lineWidth=3;for(const y of [180,390,590]){lg.beginPath();lg.moveTo(65,y);lg.lineTo(959,y);lg.stroke();}
 const stand=box(root,1.18,1.25,-6.878,.76,.58,.028,wood);stand.rotation.x=-.35;box(root,1.18,.962,-6.85,.78,.04,.26,wood);
 const ledger=mesh(scene,new T.PlaneGeometry(.72,.54),new T.MeshBasicMaterial({map:texture(ledgerCanvas),toneMapped:false,side:T.DoubleSide}),1.18,1.25,-6.86);ledger.rotation.x=-.35;
 const keys=new T.Group();keys.name="van-keys";scene.add(keys);keys.position.set(.83,.98,-6.57);const keyMat=solid("#b9a16b",.23,.80);mesh(keys,new T.TorusGeometry(.033,.005,6,20),keyMat);box(keys,.034,-.046,0,.018,.071,.009,keyMat);box(keys,.046,-.072,0,.026,.012,.009,keyMat);box(keys,.045,-.053,0,.023,.012,.009,keyMat);batchStatic(keys);
 return {door,ledger,keys,clock};
}
export type Parcel={group:T.Group;label:T.Mesh;number:T.Mesh;numbers:T.Mesh[];fastener:T.Group;home:T.Vector3;labelHome:T.Vector3;gripLocal:T.Vector3;id:string;destination:string};
function parcel(scene:T.Scene,x:number,id:string,destination:string):Parcel{
 const group=new T.Group();group.name=`parcel-${id}`;scene.add(group);const home=v(x,.77,.3);group.position.copy(home);
 const cardboardMap=grainMap("#b58e5d",Number(id)*91,13);const cardboard=new T.MeshStandardMaterial({map:cardboardMap,roughness:.94});
 box(group,0,.13,0,.44,.26,.36,cardboard);const tape=solid("#d6bb87",.8);box(group,0,.261,0,.055,.002,.36,tape);box(group,0,.13,.181,.055,.26,.002,tape);box(group,0,.13,-.181,.055,.26,.002,tape);
 const c=canvas(512,256),g=c.getContext("2d")!;g.fillStyle="#f8f4e5";g.fillRect(0,0,512,256);g.fillStyle="#253a3c";g.font="bold 88px sans-serif";g.textAlign="center";g.fillText(destination,256,112);for(let i=0;i<22;i++)g.fillRect(48+i*18,151,3+(i%3)*2,66);
 const label=mesh(group,new T.PlaneGeometry(.30,.15),new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide,toneMapped:false}),0,.17,.188);label.name=`loose-label-${destination}`;
 const makeNumber=(z:number)=>{const n=sign(group,0,.13,z,.21,.11,id,"#364d50");if(z<0)n.rotation.y=Math.PI;return n;};
 const number=makeNumber(.184),rear=makeNumber(-.184),bottom=sign(group,0,-.002,0,.21,.11,id,"#364d50");number.scale.setScalar(.65);number.position.y=.042;bottom.rotation.x=Math.PI/2;
 const fastener=new T.Group();group.add(fastener);fastener.name="parcel-tie";const twine=solid("#e8dcbb",.9);
 for(const y of [-.003,.267]){box(fastener,0,y,0,.006,.004,.366,twine);box(fastener,0,y,0,.446,.004,.006,twine);}
 for(const x of [-.223,.223])box(fastener,x,.13,0,.004,.27,.006,twine);for(const z of [-.183,.183])box(fastener,0,.13,z,.006,.27,.004,twine);
 mesh(fastener,new T.TorusGeometry(.023,.003,5,14),twine,-.018,.274,0).rotation.x=Math.PI/2;mesh(fastener,new T.TorusGeometry(.023,.003,5,14),twine,.018,.274,0).rotation.x=Math.PI/2;
 batchStatic(fastener);fastener.visible=false;
 return {group,label,number,numbers:[number,rear,bottom],fastener,home,labelHome:v(0,.17,.188),gripLocal:v(.22,.12,0),id,destination};
}
export function createWorld(scene:T.Scene,m:Materials){
 const staticGroup=new T.Group();staticGroup.name="static-city-batched";scene.add(staticGroup);
 const paving=m.paving.clone();for(const k of ["map","normalMap","roughnessMap"] as const)if(m.paving[k]){paving[k]=m.paving[k]!.clone();paving[k]!.repeat.set(20,3.3);paving[k]!.needsUpdate=true;}
 const asphaltMap=grainMap("#62686a",738291,24);asphaltMap.repeat.set(22,18);const road=new T.MeshStandardMaterial({map:asphaltMap,roughness:.98});
 const ground=mesh(staticGroup,new T.PlaneGeometry(70,48),road,0,-.075,5);ground.rotation.x=-Math.PI/2;
 const walk=mesh(staticGroup,new T.PlaneGeometry(50,6.6),paving,0,.004,-.9);walk.rotation.x=-Math.PI/2;
 const stone=solid("#bdbbaa"),stripe=solid("#e0dcc5"),iron=solid("#304147",.5,.25);
 for(let i=-25;i<25;i++)box(staticGroup,i+.5,-.01,2.45,.985,.13,.21,stone);
 for(let x=-30;x<=30;x+=3)box(staticGroup,x,-.064,6.25,1.35,.007,.065,stripe);
 for(let x=-23;x<=23;x+=3.5)box(staticGroup,x,-.063,3.52,.05,.008,1.60,stripe);
 box(staticGroup,-7,-.056,2.7,.48,.02,.31,iron);for(let i=0;i<8;i++)box(staticGroup,-7.2+i*.055,-.042,2.7,.022,.01,.28,road);
 const shops=["BOOKS","TEA ROOM","REPAIRS","BAKERY","DISPATCH","MARKET","STUDIO","COFFEE","MUSIC"];
 for(let i=-4;i<=4;i++)if(i!==0)facade(staticGroup,i*4,-4.8,3.91,6.1+(i%2===0?.25:0),m.brick,shops[i+4],i+4);
 const opposite=new T.Group();opposite.position.z=11.1;opposite.rotation.y=Math.PI;staticGroup.add(opposite);
 for(let i=-4;i<=4;i++)facade(opposite,i*4,0,3.91,5.95+(i%2===0?.25:0),m.brick,shops[(i+6)%shops.length],i+9);
 // End blocks close off the far horizon for tracking views in both directions.
 for(const side of [-1,1]){const end=new T.Group();end.position.set(side*27,0,4);end.rotation.y=-side*Math.PI/2;staticGroup.add(end);for(let i=-1;i<=1;i++)facade(end,i*4,0,3.91,5.95,m.brick,["TAILOR","FLOWERS","ARCADE"][i+1],i+3);}
 const wood=solid("#73563a"),leaf=[solid("#619445"),solid("#79a549"),solid("#4c7e3d")];
 for(const x of [-12,-7,7,13]){mesh(staticGroup,new T.CylinderGeometry(.065,.12,2.37,10),wood,x,1.185,1.77);for(let i=0;i<21;i++){const a=i*2.399;const o=mesh(staticGroup,new T.IcosahedronGeometry(.31+(i%3)*.065,1),leaf[i%3],x+Math.sin(a)*.58,2.4+(i%5)*.16,1.77+Math.cos(a)*.53);o.scale.y=.9;}box(staticGroup,x,.03,1.77,.73,.06,.73,stone);}
 for(const x of [-10,10]){mesh(staticGroup,new T.CylinderGeometry(.025,.047,2.9,10),iron,x,1.45,1.98);box(staticGroup,x,2.91,1.98,.24,.28,.24,solid("#e1dec3"));box(staticGroup,x,3.08,1.98,.31,.055,.31,iron);}
 const office=dispatchOffice(staticGroup,m,scene);
 const car=new T.Group();car.position.set(8.8,0,3.4);staticGroup.add(car);const red=new T.MeshPhysicalMaterial({color:"#aa4e43",roughness:.28,metalness:.2,clearcoat:.7});
 curvedVehiclePanel(car,[[-1.3,.3],[-1.3,.68],[1.3,.68],[1.3,.3]],1.12,red);curvedVehiclePanel(car,[[-.75,.66],[-.4,1.13],[.55,1.13],[.88,.66]],1.02,streetGlass(7));for(const x of [-.86,.86])for(const z of [-.58,.58]){mesh(car,new T.CylinderGeometry(.28,.28,.14,24),solid("#273033"),x,.28,z).rotation.x=Math.PI/2;mesh(car,new T.CylinderGeometry(.15,.15,.015,20),solid("#bac5c4",.3,.7),x,.28,z+Math.sign(z)*.079).rotation.x=Math.PI/2;}
 const cart=new T.Group();cart.name="parcel-cart";cart.position.set(0,0,.3);scene.add(cart);const oakMap=grainMap("#95724b",9981,12),oak=new T.MeshStandardMaterial({map:oakMap,roughness:.82}),steel=solid("#425259",.6,.25),rubber=solid("#27282c");
 box(cart,0,.72,0,1.35,.10,.73,oak);for(const dx of [-.56,.56])for(const dz of [-.29,.29]){box(cart,dx,.35,dz,.05,.63,.05,steel);mesh(cart,new T.CylinderGeometry(.075,.075,.055,20),rubber,dx,.09,dz).rotation.x=Math.PI/2;}batchStatic(cart);
 const parcels=[parcel(scene,-.31,"17","NORTH"),parcel(scene,.31,"42","SOUTH")];
 const vanParts=vanWithCargo(scene);
 const batchStats=batchStatic(staticGroup);
 const landmarks={cart:v(0,0,.3),cartTopY:.77,officeDoor:v(0,0,-4.3),doorOpenAngle:1.5,officeEntry:v(0,0,-3.6),officeInside:v(0,0,-5.2),officeBack:v(0,0,-7.3),supervisor:v(.45,0,-6.4),ledger:v(1.18,1.25,-6.86),deskParcels:[v(.88,.935,-6.48),v(1.43,.935,-6.48)],clock:v(.95,2.12,-4.265),vanApproach:v(-2.75,0,2.25),cargo:[v(-3.32,.84,2.95),v(-2.78,.84,2.95)],curbZ:2.45,orbitCentre:v(0,1.05,.3),orbitClearRadius:3};
 return {staticGroup,cart,parcels,...office,...vanParts,landmarks,batchStats};
}
export type EpisodeWorld=ReturnType<typeof createWorld>;
