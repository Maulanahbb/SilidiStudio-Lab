// R07-only source-level camera audit. No renderer, timeline or audio mutation.
export type Vec = [number, number, number];
export type CameraSample = {frame:number; scene:number; shot:number; pos:Vec; target:Vec; fov:number};
export type Cut = {frame:number; from:[number,number]; to:[number,number]; reason:string};
// Frozen 0-based destination frame; scene/shot also 0-based. No chunk exemption.
export const R07_CUTS: readonly Cut[] = [
  {frame:522,from:[0,1],to:[1,0],reason:'scene 1 -> 2'},
  {frame:944,from:[1,1],to:[2,0],reason:'scene 2 -> 3'},
  {frame:1252,from:[2,1],to:[3,0],reason:'scene 3 -> 4'},
  {frame:1559,from:[3,1],to:[4,0],reason:'scene 4 -> 5'},
  {frame:1842,from:[4,1],to:[5,0],reason:'scene 5 -> 6'},
  {frame:2302,from:[5,1],to:[6,0],reason:'scene 6 -> 7'},
  {frame:2560,from:[6,0],to:[6,1],reason:'labeled magnified joint schematic'},
  {frame:2798,from:[6,1],to:[7,0],reason:'scene 7 -> 8'},
];
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a:Vec,k:number):Vec=>[a[0]*k,a[1]*k,a[2]*k];
const norm=(a:Vec)=>Math.hypot(...a);
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const radToDeg=180/Math.PI;
// World-space shortest-arc rotation vector, degrees; atan2 is stable for tiny angles.
function rotation(a:Vec,b:Vec):Vec {
  const c=cross(a,b), n=norm(c), d=dot(a,b), angle=Math.atan2(n,d)*radToDeg;
  if(n>1e-12)return scale(c,angle/n);
  if(d>=0)return [0,0,0];
  // Antiparallel: axis ambiguous, but the 180-degree step must not disappear.
  const axis=cross(a,Math.abs(a[0])<.9?[1,0,0]:[0,1,0]);
  return scale(axis,angle/norm(axis));
}
// R07 vertical FOV design envelope, intentionally wider than current 36-42 deg.
export const FOV_RANGE = {min:30,max:50} as const;
function direction(s:CameraSample):Vec {
  if(s.pos.length!==3||s.target.length!==3||![...s.pos,...s.target,s.fov].every(Number.isFinite)||s.fov<FOV_RANGE.min||s.fov>FOV_RANGE.max)
    throw Error(`Invalid camera/FOV at frame ${s.frame}`);
  const v=sub(s.target,s.pos), n=norm(v);
  if(!Number.isFinite(n)||n<=1e-8)throw Error(`Degenerate look direction at frame ${s.frame}`);
  const unit=scale(v,1/n);
  // Renderer uses the default Y-up lookAt. A pole makes its basis ambiguous.
  if(Math.hypot(unit[0],unit[2])<=1e-6)throw Error(`Look direction at up-vector pole at frame ${s.frame}`);
  return unit;
}
// Provisional engineering guardrails for R07, not universal perceptual thresholds.
export const LIMITS = {
  positionStep: .30, // world units per frame; preserve existing cap
  linearSpeed: 18, // world units/s (equivalent cap at 60 fps)
  angularStep: .75, // degrees/frame
  angularSpeed: 45, // degrees/s
  fovStep: .20, // vertical degrees/frame
  fovSpeed: 12, // vertical degrees/s
  linearAcceleration: 35, // world units/s^2, vector delta
  angularAcceleration: 200, // degrees/s^2, rotation-vector delta
  fovAcceleration: 60, // vertical degrees/s^2, signed rate delta
} as const;
type Metric=keyof typeof LIMITS;
type Peak={value:number; frame:number};
type Step={velocity:Vec; omega:Vec; zoomRate:number};
export function auditCamera(samples:readonly CameraSample[],fps:number,cuts:readonly Cut[]=R07_CUTS) {
  if(!Number.isFinite(fps)||fps<=0||samples.length<3)throw Error('Invalid camera audit input');
  const cutMap=new Map<number,Cut>();
  for(const cut of cuts){
    if(!Number.isInteger(cut.frame)||cut.frame<=0||cut.frame>=samples.length||cutMap.has(cut.frame))throw Error(`Invalid/duplicate cut ${cut.frame}`);
    cutMap.set(cut.frame,cut);
  }
  const keys=Object.keys(LIMITS) as Metric[];
  const peaks=Object.fromEntries(keys.map(k=>[k,{value:0,frame:-1}])) as Record<Metric,Peak>;
  const violations:{metric:Metric;frame:number;value:number;limit:number}[]=[];
  const editorialCuts:(Cut & {positionStep:number;angularStep:number;fovStep:number})[]=[];
  const beatBoundaries:{frame:number;positionStep:number;angularStep:number;fovStep:number}[]=[];
  let checkedPairs=0,checkedTriples=0,previous:Step|undefined,prevDirection:Vec|undefined;
  const record=(k:Metric,value:number,frame:number)=>{
    if(!Number.isFinite(value))throw Error(`Nonfinite ${k} at frame ${frame}`);
    if(peaks[k].frame<0||value>peaks[k].value)peaks[k]={value,frame};
    if(value>LIMITS[k]+1e-9)violations.push({metric:k,frame,value,limit:LIMITS[k]});
  };
  for(let f=0;f<samples.length;f++){
    const b=samples[f];
    if(b.frame!==f||!Number.isInteger(b.scene)||!Number.isInteger(b.shot))throw Error(`Missing/invalid frame ${f}`);
    const dir=direction(b);
    if(f===0){prevDirection=dir;continue;}
    const a=samples[f-1],delta=sub(b.pos,a.pos),turn=rotation(prevDirection!,dir),zoom=b.fov-a.fov;
    prevDirection=dir;
    const positionStep=norm(delta),angularStep=norm(turn),fovStep=Math.abs(zoom);
    if(![positionStep,angularStep,fovStep].every(Number.isFinite))throw Error(`Invalid camera delta at frame ${f}`);
    const cut=cutMap.get(f);
    if(cut){
      if(a.scene!==cut.from[0]||a.shot!==cut.from[1]||b.scene!==cut.to[0]||b.shot!==cut.to[1])throw Error(`Editorial cut metadata mismatch at frame ${f}`);
      editorialCuts.push({...cut,positionStep,angularStep,fovStep});
      previous=undefined; // only derivatives straddling this cut are excluded
      continue;
    }
    checkedPairs++;
    const step={velocity:scale(delta,fps),omega:scale(turn,fps),zoomRate:zoom*fps};
    record('positionStep',positionStep,f);record('linearSpeed',norm(step.velocity),f);
    record('angularStep',angularStep,f);record('angularSpeed',norm(step.omega),f);
    record('fovStep',fovStep,f);record('fovSpeed',Math.abs(step.zoomRate),f);
    if(a.shot!==b.shot||a.scene!==b.scene)beatBoundaries.push({frame:f,positionStep,angularStep,fovStep});
    if(previous){
      checkedTriples++;
      record('linearAcceleration',norm(sub(step.velocity,previous.velocity))*fps,f);
      record('angularAcceleration',norm(sub(step.omega,previous.omega))*fps,f);
      record('fovAcceleration',Math.abs(step.zoomRate-previous.zoomRate)*fps,f);
    }
    previous=step;
  }
  return {passed:violations.length===0,frames:samples.length,fps,checkedPairs,checkedTriples,limits:LIMITS,fovRange:FOV_RANGE,peaks,editorialCuts,beatBoundaries,violations};
}
