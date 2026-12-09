import * as T from "three";
import {v,mesh,box,solid,sign} from "../ink360-minute/core";
import {batchStatic,EpisodeWorld} from "../ink360-minute/scene";
export type Detail={traffic:T.Group;flags:T.Group[]};
export function createDetails(scene:T.Scene,w:EpisodeWorld):Detail{
 const g=new T.Group();scene.add(g);g.name="director-original-set-dressing";
 const wood=solid("#896648",.88),iron=solid("#35464a",.54,.24),cream=solid("#ddd0b5"),paper=solid("#b7a17c"),blue=solid("#487982",.62),rubber=solid("#242a2d"),chrome=solid("#b5c5c5",.38,.62);
 // Work site history: shipping crates, slats, handles, weathered corner guards and dock signage.
 for(const [x,z,h] of [[-3.0,-3.55,.58],[-2.44,-3.52,.38],[2.50,-3.6,.46],[2.99,-3.65,.73]]){
  box(g,x,h/2,z,.48,h,.44,wood);
  for(const y of [.045,h-.05])box(g,x,y,z+.229,.50,.07,.023,paper);
  for(const dx of [-.20,.20])box(g,x+dx,h/2,z+.244,.045,h,.025,iron);
  for(let j=1;j<4;j++)box(g,x,j*h/4,z+.224,.42,.013,.005,iron);
  sign(g,x,h*.59,z+.251,.28,.10,"FRAGILE","#594e3c");
 }
 for(const x of [-3.9,3.9]){mesh(g,new T.CylinderGeometry(.045,.065,.72,12),iron,x,.36,1.93);mesh(g,new T.SphereGeometry(.07,12,8),iron,x,.73,1.93);box(g,x,.10,1.93,.22,.04,.22,cream);}
 // Parked cargo bicycle: independent small silhouette behind the working zone.
 const bike=new T.Group();g.add(bike);bike.position.set(3.0,0,-2.75);bike.rotation.y=-.15;
 for(const x of [-.45,.45]){const wheel=mesh(bike,new T.TorusGeometry(.24,.025,8,36),rubber,x,.26,0);mesh(bike,new T.TorusGeometry(.205,.007,6,32),chrome,x,.26,0);for(let j=0;j<12;j++){const a=j*Math.PI/6;const s=mesh(bike,new T.CylinderGeometry(.0025,.0025,.405,5),chrome,x,.26,0);s.rotation.z=a;}}
 const rod=(a:T.Vector3,b:T.Vector3,r=.017)=>{const d=b.clone().sub(a),o=mesh(bike,new T.CylinderGeometry(r,r,d.length(),10),blue,...a.clone().lerp(b,.5).toArray() as [number,number,number]);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize())};
 rod(v(-.45,.26,0),v(-.15,.64,0));rod(v(-.15,.64,0),v(.12,.28,0));rod(v(.12,.28,0),v(-.45,.26,0));rod(v(-.15,.64,0),v(.30,.65,0));rod(v(.30,.65,0),v(.12,.28,0));rod(v(.30,.65,0),v(.45,.26,0));rod(v(.30,.65,0),v(.30,.80,0));box(bike,-.16,.68,0,.20,.035,.09,rubber);box(bike,.30,.81,0,.035,.025,.26,chrome);box(bike,.46,.55,0,.30,.18,.30,wood);
 // Drain details, numbered paving and a pair of street boards outside the action corridor.
 for(const x of [-4.4,4.4]){box(g,x,.009,2.23,.46,.014,.29,iron);for(let i=0;i<7;i++)box(g,x-.18+i*.06,.020,2.23,.015,.012,.26,rubber);}
 for(const x of [-2.2,2.4]){const board=new T.Group();g.add(board);board.position.set(x,0,-3.15);box(board,0,.63,0,.56,.75,.045,wood);sign(board,0,.66,.031,.46,.46,x<0?"PICKUP":"DELIVERY","#2c5558");for(const dx of [-.25,.25])box(board,dx,.31,0,.037,.62,.10,iron);}

 // Original dock dressing: actual modeled parcels on a rack, wall utility boxes,
 // segmented shutters, rain drain pipe and lamp at different depths.
 const dark=solid("#2e393c",.75),bronze=solid("#8d7656",.6,.25),cardboard=solid("#b28b5e",.91),tape=solid("#dbc9a2",.87),chalk=solid("#d5d1bd",.94);
 for(const x of [-2.84,2.84]){
  for(const dx of [-.37,.37])for(const dz of [-.18,.18])box(g,x+dx,.52,-3.78+dz,.035,1.04,.035,dark);
  for(const y of [.13,.57,1.02])box(g,x,y,-3.78,.81,.055,.44,wood);
  for(let j=0;j<3;j++){const h=.18+j*.028,px=x-.24+j*.24;box(g,px,.60+h/2,-3.78,.20,h,.27,cardboard);box(g,px,.601+h,-3.78,.045,.004,.27,tape);box(g,px,.65,-3.638,.12,.055,.003,cream);}
  // Notice board and weathered delivery tag in its own depth plane.
  box(g,x,1.39,-4.22,.51,.32,.055,bronze);box(g,x,1.39,-4.186,.45,.26,.009,cream);
  for(let j=0;j<4;j++)box(g,x-.025,1.46-j*.043,-4.177,.29-j*.02,.008,.004,dark);
 }
 for(const x of [-1.93,1.93]){
  mesh(g,new T.CylinderGeometry(.026,.026,2.55,10),dark,x,1.275,-4.16);
  for(const y of [.39,1.45,2.45])mesh(g,new T.TorusGeometry(.036,.006,6,16),bronze,x,y,-4.16).rotation.x=Math.PI/2;
  box(g,x,.09,-4.11,.13,.18,.16,dark);
 }
 const planter=new T.Group();g.add(planter);planter.position.set(3.75,0,-1.95);
 box(planter,0,.20,0,.63,.40,.50,wood);box(planter,0,.415,0,.67,.075,.54,dark);
 const leaf=solid("#587a4d",.85);for(let i=0;i<13;i++){const a=i*2.399;const o=mesh(planter,new T.IcosahedronGeometry(.12+(i%3)*.025,1),leaf,Math.cos(a)*.21,.51+(i%4)*.10,Math.sin(a)*.15);o.scale.set(1.1,.86,.83)}
 // Small curb markers deliberately outside the foreground action zone.
 for(const x of [-4.8,4.8])for(let j=0;j<3;j++)box(g,x+j*.18,.008,1.95,.14,.009,.036,chalk);
 batchStatic(g);
 const flags:T.Group[]=[];
 for(const x of [-4.1,4.2]){const fl=new T.Group();scene.add(fl);fl.position.set(x,2.54,-4.30);const pole=mesh(fl,new T.CylinderGeometry(.012,.012,.80,8),iron,.40,0,0);pole.rotation.z=Math.PI/2;const flag=mesh(fl,new T.PlaneGeometry(.60,.33,10,4),new T.MeshStandardMaterial({color:x<0?"#b25943":"#50808a",side:T.DoubleSide,roughness:.85}),.38,-.18,.02);flag.castShadow=false;flags.push(fl);}
 const traffic=w.van.clone(true);scene.add(traffic);traffic.name="background-road-traffic";traffic.scale.setScalar(.88);traffic.position.set(-14,0,7.7);traffic.rotation.y=Math.PI;const cargo=traffic.getObjectByName("cargo-door-hinge");if(cargo)cargo.rotation.y=0;
 return {traffic,flags};
}
export function setDetailFrame(d:Detail,f:number){const t=f/30;d.traffic.position.x=-14+1.65*t;d.flags.forEach((flag,i)=>{flag.rotation.x=.055*Math.sin(t*2.8+i);flag.rotation.y=.10*Math.sin(t*1.8+i*.7)})}
