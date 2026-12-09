from pathlib import Path
import hashlib
p=Path(__file__).resolve().parent
v7=p.parent/'ink360-fidelity-v7'
src=(v7/'director.ts').read_text()
core=(v7/'core.ts').read_text()
# Keep V7's tested two-bone IK, continuous face painting and temporal arm/knee optimizer.
core=core.replace('export type ActorRole="courier"|"supervisor";','export type ActorRole="courier"|"supervisor"|"barista";')
core=core.replace('const supervisor=options.role==="supervisor",','const supervisor=options.role==="supervisor",')
core=core.replace('supervisor?"#665e6d":"#34231d"','supervisor?"#665e6d":options.role==="barista"?"#6b3324":"#34231d"')
core=core.replace('supervisor?"#514c60":"#30201b"','supervisor?"#514c60":options.role==="barista"?"#51261d":"#30201b"')
core=core.replace('supervisor?"#33283d":"#251a20"','supervisor?"#33283d":options.role==="barista"?"#3b2021":"#251a20"')
a=core.index('export function torsoTexture(');b=core.index('export function loft(',a)
core=core[:a]+'''export function torsoTexture(role:ActorRole="courier"){
 const c=canvas(1024,1024),g=c.getContext("2d")!;
 const colors=role==="courier"?["#625039","#a1824f","#b69960","#6a573c"]:role==="supervisor"?["#213047","#48637b","#506e89","#28394b"]:["#24453b","#477862","#5b8b72","#294d43"];
 const grad=g.createLinearGradient(0,0,1024,0);colors.forEach((color,i)=>grad.addColorStop([0,.32,.67,1][i],color));g.fillStyle=grad;g.fillRect(0,0,1024,1024);
 fill(g,"#ece3d2",p=>{p.moveTo(405,0);p.lineTo(619,0);p.lineTo(512,260);p.closePath()});
 for(const s of [-1,1]){fill(g,colors[0],p=>{p.moveTo(512+s*108,45);p.lineTo(512+s*163,123);p.lineTo(512+s*97,232);p.lineTo(512+s*54,158);p.closePath()});stroke(g,8,p=>{p.moveTo(512+s*108,45);p.lineTo(512+s*163,123);p.lineTo(512+s*97,232)});}
 stroke(g,10,p=>{p.moveTo(512,263);p.lineTo(512,1010)},colors[0]);
 for(const x of [320,604]){fill(g,colors[1],p=>p.roundRect(x,572,116,164,14));stroke(g,7,p=>p.roundRect(x,572,116,164,14),colors[0]);}
 for(const y of [302,433,565,697,829]){fill(g,"#a59a80",p=>p.arc(512,y,9,0,Math.PI*2));}
 if(role==="barista"){fill(g,"#28534c",p=>{p.moveTo(278,442);p.lineTo(746,442);p.lineTo(834,1024);p.lineTo(190,1024);p.closePath()});stroke(g,9,p=>{p.moveTo(278,442);p.lineTo(746,442);p.lineTo(834,1024);p.lineTo(190,1024);p.closePath()});g.fillStyle="#e0d5ba";g.fillRect(590,469,114,52);g.fillStyle="#293b39";g.font="bold 25px sans-serif";g.fillText("MIA",615,505);}
 return texture(c);
}
'''+core[b:]
(p/'core.ts').write_text(core)
# Extract tested solver helpers and only replace story/world-specific dispatch.
header=src[:src.index('function carry(')]
header=header.replace('import {EpisodeWorld,Parcel} from "../ink360-minute/scene";','import {CafeWorld,Phone,phoneBounds,placePhone,phonePose} from "./world";').replace('import {setDetailFrame,Detail} from "./details";','')
header=header.replace('courier:Actor;supervisor:Actor;world:EpisodeWorld','courier:Actor;supervisor:Actor;barista:Actor;world:CafeWorld;timeline:Timeline')
rig=src[src.index('const POLE_STATES='):src.index('export const START=')]
a=rig.index('function obstaclesFor(');b=rig.index('// Independent temporal knee solve.',a)
rig=rig[:a]+'''function obstaclesFor(rt:DRuntime){
 return {obstacles:[...rt.world.obstacles,...rt.world.phones.filter(p=>p.group.visible).map(phoneBounds)]};
}
'''+rig[b:]
rig=rig.replace('const local=frame-LEAD;const dodge=a.role==="courier"?S(local,61,67)*(1-S(local,80,86)):0;','const dodge=0;')
a=rig.index('function wheelObstacles()');b=rig.index('export function buildMotionPlan',a)
rig=rig[:a]+'function wheelObstacles():Obstacle[]{return [];}\\n\\n'+rig[b:]
rig=rig.replace('for(let f=0;f<COUNT;f++)','for(let f=0;f<rt.timeline.frames;f++)').replace('const {c,s}=actionState(rt,f)','const {c,s,m}=actionState(rt,f)').replace('[[rt.courier,c],[rt.supervisor,s]]','[[rt.courier,c],[rt.supervisor,s],[rt.barista,m]]').replace('(f-LEAD)/30','f/30').replace('frames:COUNT,poleStates','frames:rt.timeline.frames,poleStates')
# Hard flashback cut does not impose artificial smoothing over distinct story time.
rig=rig.replace('function solveTrack(frames:ArmOption[][],isLeg=false):ArmOption[]{','function solveTrack(frames:ArmOption[][],isLeg=false,cuts:number[]=[]):ArmOption[]{')
rig=rig.replace('const transition=65*delta*delta+8*worldDelta*worldDelta+460*Math.max(0,delta-.045)**2;','const transition=cuts.includes(f)?0:65*delta*delta+8*worldDelta*worldDelta+460*Math.max(0,delta-.045)**2;')
rig=rig.replace('solveTrack(frames,key.includes(":leg:"))','solveTrack(frames,key.includes(":leg:"),[rt.timeline.shots[1].startFrame])')
helper=src[src.index('type Obstacle='):src.index('function boxObstacle(')]
(p/'rig.ts').write_text(header+rig+'\\ntype DRuntime=Runtime;\\n'+helper+'\\n'+(p/'performance.part').read_text())
print('DERIVED_FROM_V7',hashlib.sha256(src.encode()).hexdigest(),hashlib.sha256(core.encode()).hexdigest())
