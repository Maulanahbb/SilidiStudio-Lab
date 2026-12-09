import * as T from "three";
import {v,box,mesh,sphere,solid,basic,canvas,texture,sign,Materials,Actor,ActorRole,actor,loft} from "./core";
import {batchStatic} from "../ink360-minute/scene";
export type Bounds={id:string,lo:T.Vector3,hi:T.Vector3,origin?:T.Vector3,inverse?:T.Quaternion};
export type Phone={group:T.Group;id:string;screen:T.Mesh;glass:T.Mesh;scratch:T.Mesh};
export function phonePose(p:Phone,position:T.Vector3,rotation:T.Quaternion){p.group.position.copy(position);p.group.quaternion.copy(rotation);p.group.updateMatrixWorld(true)}
export const placePhone=phonePose;
export function phoneBounds(p:Phone):Bounds{return {id:p.id,lo:v(-.044,-.079,-.010),hi:v(.044,.079,.010),origin:p.group.position.clone(),inverse:p.group.quaternion.clone().invert()}}
function phone(scene:T.Scene,id:string,color:string,corner:number,photo:boolean):Phone{
 const g=new T.Group();g.name=id;scene.add(g);
 const body=box(g,0,0,0,.087,.158,.018,solid(color,.32,.2));body.name=id+"-case";
 box(g,0,0,.0105,.078,.145,.005,solid("#171e24",.27,.2));
 const c=canvas(256,512),ctx=c.getContext("2d")!,grad=ctx.createLinearGradient(0,0,256,512);grad.addColorStop(0,"#284858");grad.addColorStop(1,"#122431");ctx.fillStyle=grad;ctx.fillRect(0,0,256,512);
 if(photo){ctx.fillStyle="#e3c799";ctx.fillRect(16,143,224,282);ctx.fillStyle="#84a9b6";ctx.fillRect(20,147,216,274);ctx.fillStyle="#567361";ctx.beginPath();ctx.ellipse(128,358,87,75,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e7b88b";ctx.beginPath();ctx.ellipse(127,241,50,58,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#4b322a";ctx.beginPath();ctx.ellipse(126,212,55,31,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#3c2c26";ctx.fillRect(107,242,7,5);ctx.fillRect(141,242,7,5);ctx.strokeStyle="#783e3b";ctx.lineWidth=4;ctx.beginPath();ctx.arc(128,255,15,.2,Math.PI-.2);ctx.stroke();}
 ctx.fillStyle="#f1f3ec";ctx.font="bold 47px sans-serif";ctx.textAlign="center";ctx.fillText("10:42",128,83);ctx.font="19px sans-serif";ctx.fillText(photo?"TUESDAY":"CALL",128,115);
 const screen=mesh(g,new T.PlaneGeometry(.074,.139),new T.MeshBasicMaterial({map:texture(c),toneMapped:false}),0,0,.014);screen.castShadow=false;screen.receiveShadow=false;
 const glass=box(g,0,.069,.015,.025,.004,.002,basic("#14212b"));glass.castShadow=false;
 const scratch=mesh(g,new T.BoxGeometry(.024,.002,.002),basic("#e8e6d5"),corner*.026,.067,.016);scratch.rotation.z=corner*.70;scratch.castShadow=false;
 box(g,.043,.024,0,.004,.021,.011,solid("#394d60",.35,.3));
 return {group:g,id,screen,glass,scratch};
}
export function createCafe(scene:T.Scene,m:Materials):CafeWorld{
 const g=new T.Group();scene.add(g);g.name="cafe-connected-set";
 const cache=new Map<string,T.MeshStandardMaterial>();const mat=(color:string,rough=.82,metal=0)=>{const key=[color,rough,metal].join("|");if(!cache.has(key))cache.set(key,solid(color,rough,metal));return cache.get(key)!;};
 const wood=mat("#806042",.73),dark=mat("#45382e"),trim=mat("#2a4548",.66),cream=mat("#e5d6bd"),stone=mat("#b8b3a4"),steel=mat("#6d8185",.32,.65),black=mat("#20282a"),green=mat("#587b59"),brass=mat("#af9460",.38,.5),cloth=mat("#93694b");
 const obstacles:Bounds[]=[],blockers:T.Object3D[]=[];
 const obstacle=(id:string,x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material,parent=g)=>{const ob=box(parent,x,y,z,w,h,d,material);ob.name=id;obstacles.push({id,lo:v(x-w/2,y-h/2,z-d/2),hi:v(x+w/2,y+h/2,z+d/2)});return ob};
 // Floorboards have a deterministic, non-coplanar grain and seams.
 const fc=canvas(1024,1024),fg=fc.getContext("2d")!;for(let i=0;i<12;i++){fg.fillStyle=["#9b7851","#a78762","#b08e67","#8d7153"][i%4];fg.fillRect(i*86,0,85,1024);fg.fillStyle="#654d3b";fg.fillRect(i*86+84,0,2,1024);for(let j=0;j<34;j++){fg.strokeStyle="rgba(70,45,25,.10)";fg.beginPath();fg.moveTo(i*86+(j*23)%80,0);fg.bezierCurveTo(i*86+(j*37)%78,300,i*86+(j*13)%80,720,i*86+(j*27)%80,1024);fg.stroke();}}
 const ft=texture(fc);ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(3,2);const floor=mat("#fff4e4");floor.map=ft;
 box(g,0,-.05,-.50,7.8,.1,7.8,floor);
 box(g,0,-.06,4.9,12,.1,3.0,m.paving);box(g,0,-.075,8.2,15,.1,3.6,mat("#646769"));
 for(let x=-7;x<=7;x+=2)box(g,x,.003,8.15,.86,.006,.06,cream);
 const brick=m.brick.clone();brick.color.set("#d5bda4");for(const k of ["map","normalMap","roughnessMap"] as const){if(brick[k]){brick[k]=brick[k]!.clone();brick[k]!.repeat.set(6,2);}}
 box(g,0,1.55,-4.15,7.8,3.1,.18,brick);
 box(g,0,.13,-4.045,7.75,.24,.08,dark);box(g,0,2.9,-4.02,7.75,.18,.12,trim);
 // Side window and layered street seen through it. Front left is an open entry.
 for(const x of [-3.89,3.89]){
  box(g,x,.38,-.65,.17,.76,6.95,cream);box(g,x,2.83,-.65,.17,.54,6.95,cream);
  for(const z of [-3.86,-2.55,-1.22,.10,1.43,2.72])box(g,x,1.63,z,.19,1.78,.09,trim);
  for(const y of [.79,1.55,2.50])box(g,x,y,-.65,.19,.06,6.95,trim);
  const glass=new T.MeshStandardMaterial({color:"#a3c6d7",roughness:.19,metalness:.06,transparent:true,opacity:.14,depthWrite:false});
  for(const z of [-3.20,-1.88,-.56,.76,2.08]){const p=box(g,x,1.65,z,.015,1.68,1.19,glass);p.castShadow=false;p.receiveShadow=false;}
 }
 for(const x of [-6.6,6.6])for(let z=-6;z<9;z+=3.1){
  box(g,x,1.9,z,2.4,3.8,2.95,brick);box(g,x+(x<0?1.21:-1.21),2.15,z,.025,1.10,1.20,mat("#496c80",.3,.18));
  for(const dz of [-.65,.65])box(g,x+(x<0?1.24:-1.24),2.15,z+dz,.07,1.27,.055,cream);
 }
 // Door frame, cafe name, street awning, glass held open.
 box(g,-2.65,2.72,3.08,1.62,.17,.16,trim);
 for(const x of [-3.47,-1.83])box(g,x,1.37,3.08,.105,2.74,.18,trim);
 sign(g,-2.65,2.97,3.19,1.7,.34,"THE COPPER CUP","#28484b");
 const door=new T.Group();scene.add(door);door.position.set(-3.42,0,3.09);door.rotation.y=-Math.PI*.47;
 for(const x of [.05,1.42])box(door,x,1.31,0,.075,2.62,.07,trim);for(const y of [.04,.55,2.58])box(door,.735,y,0,1.4,.075,.07,trim);
 const pane=box(door,.735,1.57,0,1.30,1.93,.015,new T.MeshStandardMaterial({color:"#adcbd8",transparent:true,opacity:.15,roughness:.16,depthWrite:false}));pane.castShadow=false;box(door,1.29,1.19,.07,.045,.20,.055,brass);
 // Working table, not a delivery cart. Keep action corridor and exact proxy bounds.
 const table=new T.Group();scene.add(table);table.name="customer-table";
 obstacle("tabletop",0,.725,.10,1.18,.09,.64,wood,table);
 for(const x of [-.49,.49])for(const z of [-.15,.35])obstacle("table-leg",x,.36,z,.065,.72,.065,dark,table);
 box(table,0,.42,.10,.94,.045,.045,dark);blockers.push(table);
 // Coffee and plate stay outside the phone's contact lane.
 const mug=(parent:T.Object3D,x:number,y:number,z:number,color:string)=>{const cup=mesh(parent,new T.CylinderGeometry(.055,.045,.10,24),mat(color),x,y+.05,z);mesh(parent,new T.TorusGeometry(.055,.008,8,24),mat(color),x+.07,y+.05,z);mesh(parent,new T.CylinderGeometry(.048,.048,.005,24),dark,x,y+.103,z);return cup};
 mug(table,-.39,.77,.25,"#ded9c5");mesh(table,new T.CylinderGeometry(.10,.10,.018,32),cream,-.39,.779,.25);
 // Counter, display and working shelves.
 const counter=new T.Group();scene.add(counter);counter.name="coffee-counter";
 obstacle("counter-body",2.38,.46,-1.82,1.66,.92,.78,trim,counter);
 obstacle("countertop",2.38,.965,-1.82,1.78,.09,.88,wood,counter);
 for(let j=0;j<12;j++)box(counter,1.61+j*.14,.43,-1.42,.035,.82,.025,dark);
 box(counter,2.42,1.17,-2.02,.62,.40,.34,steel);box(counter,2.42,1.34,-1.83,.58,.07,.04,black);
 for(const x of [2.23,2.59]){box(counter,x,1.04,-1.84,.10,.05,.15,black);mesh(counter,new T.CylinderGeometry(.025,.025,.09,16),brass,x,1.19,-1.83);}
 for(let j=0;j<3;j++)mug(counter,2.00+j*.18,1.02,-1.49,"#f1e4c9");
 box(counter,3.00,1.11,-1.55,.27,.20,.18,black);const term=box(counter,3.00,1.23,-1.53,.23,.12,.026,mat("#436170",.35));term.rotation.x=-.38;
 blockers.push(counter);
 for(const y of [1.21,1.83,2.42]){box(g,2.18,y,-3.86,2.46,.065,.42,wood);
 for(let j=0;j<8;j++){const x=1.10+j*.30,h=.16+(j%3)*.055;mesh(g,new T.CylinderGeometry(.080,.076,h,16),mat(["#d3c0a4","#947955","#b37c52","#7a9785"][j%4]),x,y+.035+h/2,-3.79);mesh(g,new T.CylinderGeometry(.084,.084,.035,16),dark,x,y+.052+h,-3.79);box(g,x,y+.035+h*.46,-3.706,.10,.061,.007,cream);}}
 sign(g,.65,2.48,-4.025,1.38,.50,"ESPRESSO  /  3.50","#203d3b");
 sign(g,-.94,2.48,-4.025,1.38,.50,"COFFEE  /  4.00","#203d3b");
 // Pendant fixtures and wall clock.
 for(const x of [-1.95,0,1.95]){mesh(g,new T.CylinderGeometry(.012,.012,.38,10),black,x,2.92,-.45);mesh(g,new T.ConeGeometry(.23,.18,32),trim,x,2.67,-.45);sphere(g,x,2.57,-.45,.10,.045,.10,basic("#fff2ce"));}
 mesh(g,new T.CylinderGeometry(.24,.24,.055,40),dark,-.1,2.42,-4.02).rotation.x=Math.PI/2;
 mesh(g,new T.CylinderGeometry(.21,.21,.058,40),cream,-.1,2.42,-4.00).rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(g,-.1+Math.sin(a)*.175,2.42+Math.cos(a)*.175,-3.967,.019,.019,.004,dark);}
 const minute=box(g,-.1,2.47,-3.962,.015,.11,.006,dark);minute.rotation.z=-.9;const hour=box(g,-.14,2.42,-3.96,.09,.018,.007,dark);hour.rotation.z=.4;
 // Secondary seating and plants create readable foreground/midground depth.
 for(const [x,z] of [[-2.46,.8],[2.58,.92],[-1.5,-3.23]]){
  const p=new T.Group();g.add(p);p.position.set(x,0,z);mesh(p,new T.CylinderGeometry(.38,.38,.07,32),wood,0,.72,0);mesh(p,new T.CylinderGeometry(.045,.09,.66,16),dark,0,.35,0);mesh(p,new T.CylinderGeometry(.22,.22,.055,20),dark,0,.035,0);
  for(const dx of [-.50,.5]){box(p,dx,.43,0,.35,.07,.35,wood);for(const lx of [-.13,.13])for(const lz of [-.13,.13])box(p,dx+lx,.20,lz,.035,.40,.035,dark);box(p,dx,.66,-.15,.35,.40,.045,trim);}
  mug(p,-.12,.76,.08,"#c6d0bc");
 }
 for(const [x,z] of [[3.4,-3.4],[-3.39,-3.45],[-3.5,2.35]]){mesh(g,new T.CylinderGeometry(.19,.15,.31,20),cloth,x,.16,z);for(let j=0;j<12;j++){const a=j*2.399;const leaf=sphere(g,x+.19*Math.cos(a),.40+(j%5)*.11,z+.18*Math.sin(a),.09,.15,.045,green);leaf.rotation.set(.4*Math.cos(a),a,.35*Math.sin(a));}}
 // Coat rack and garment remain independent objects.
 const rack=new T.Group();scene.add(rack);rack.name="coat-rack";
 const rackX=-2.58,rackZ=-2.24;
 mesh(rack,new T.CylinderGeometry(.034,.050,1.72,16),dark,rackX,.86,rackZ);
 for(const a of [0,2.094,4.189]){const o=box(rack,rackX+.18*Math.cos(a),.05,rackZ+.18*Math.sin(a),.40,.055,.045,dark);o.rotation.y=-a;}
 mesh(rack,new T.SphereGeometry(.062,16,12),brass,rackX,1.73,rackZ);
 box(rack,rackX,1.62,rackZ+.12,.28,.045,.035,brass);
 obstacles.push({id:"rack-pole",lo:v(rackX-.05,0,rackZ-.05),hi:v(rackX+.05,1.72,rackZ+.05)});
 blockers.push(rack);
 const coat=new T.Group();scene.add(coat);coat.name="hanging-coat";
 const cm=mat("#765748",.94),cm2=mat("#5b4239",.9);
 const body=mesh(coat,loft([[0,.22,.07],[.10,.24,.09],[.46,.22,.095],[.68,.15,.06],[.73,.07,.04]],36),cm,0,-.73,0);
 for(const s of [-1,1]){const sleeve=mesh(coat,new T.CapsuleGeometry(.075,.44,8,16),cm,s*.235,-.36,0);sleeve.rotation.z=s*.16;box(coat,s*.11,-.38,.098,.12,.15,.02,cm2);}
 box(coat,.10,-.42,.121,.13,.103,.017,cm);for(const y of [-.15,-.30,-.45,-.60])sphere(coat,0,y,.104,.013,.013,.008,brass);
 blockers.push(coat);
 // Street sign and shop-front detail behind the open door.
 const board=new T.Group();g.add(board);board.position.set(-.8,0,3.85);box(board,0,.53,0,.47,.76,.055,dark);sign(board,0,.55,.031,.40,.60,"OPEN","#355452");for(const x of [-.22,.22])box(board,x,.23,0,.045,.46,.14,dark);
 for(const x of [-3.0,3.0]){mesh(g,new T.CylinderGeometry(.047,.06,.62,16),steel,x,.31,5.75);sphere(g,x,.65,5.75,.07,.07,.07,steel);}
 // batch only static geometry; dynamic and QA-critical meshes retain their identities.
 batchStatic(g);
 const A=phone(scene,"stranger-phone","#355e99",1,true),B=phone(scene,"customer-phone","#355e99",-1,false),C=phone(scene,"barista-phone","#253038",1,false);
 return {static:g,table,counter,rack,coat,door,phones:[A,B,C],obstacles,blockers};
}
export type CafeWorld={static:T.Group;table:T.Group;counter:T.Group;rack:T.Group;coat:T.Group;door:T.Group;phones:Phone[];obstacles:Bounds[];blockers:T.Object3D[]};
