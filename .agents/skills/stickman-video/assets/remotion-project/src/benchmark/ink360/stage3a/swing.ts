// R9: C2 shoe-ground clearance at liftoff and touchdown. Same 70 mm apex,
// step timing and horizontal/roll trajectory. The factor (1-x)^3 gives
// a triple zero at either endpoint; the polynomial shapes the interior.
export function swingClearance(u:number){
 if(u<=0||u>=1)return 0;
 const x=(2*u-1)**2;
 return .070*(1-x)**3*(1+.60*x-1.07*x*x+2.73*x*x*x);
}
export type Step={a:number;b:number;side:number;z:number};
// Validate the continuous law separately from the sampled actual mesh trace.
export function profileQA(fn:(u:number)=>number){
 const h=1e-5,ends=[0,1].map(x=>{
  const s=x===0?1:-1,y0=fn(x),y1=fn(x+s*h),y2=fn(x+s*2*h);
  return {heightM:y0,speedPerPhase:(-3*y0+4*y1-y2)/(2*h),accelerationPerPhase2:(y2-2*y1+y0)/(h*h)};
 });
 const y=Array.from({length:1001},(_,i)=>fn(i/1000));
 const peakM=Math.max(...y),minM=Math.min(...y),symmetryM=Math.max(...y.map((v,i)=>Math.abs(v-y[1000-i])));
 const monotone=y.slice(1,501).every((v,i)=>v>=y[i]-1e-9)&&y.slice(501).every((v,i)=>v<=y[500+i]+1e-9);
 return {ends,peakM,minM,symmetryM,monotone,pass:ends.every(e=>Math.abs(e.heightM)<1e-10&&Math.abs(e.speedPerPhase)<1e-5&&Math.abs(e.accelerationPerPhase2)<.01)&&Math.abs(peakM-.070)<1e-8&&minM>=-1e-9&&symmetryM<1e-9&&monotone};
}
export function swingTraceQA(rows:any[],steps:Step[],fps:number){
 let maxErrorM=0,maxSpeedMps=0,maxAccelerationMps2=0,maxJerkMps3=0,swingSamples=0,modeErrors=0;
 for(let i=0;i<2;i++){
  const y=rows.map(r=>r.footWorld[i][1]+r.feet[i].contactOffset[1]-.004);
  for(let f=0;f<rows.length;f++){
   const t=rows[f].f/fps,event=steps.find(e=>e.side===i&&t>=e.a&&t<e.b);
   const expected=event?swingClearance((t-event.a)/(event.b-event.a)):0;
   if(event)swingSamples++;
   if(Boolean(event)===rows[f].feet[i].planted)modeErrors++;
   maxErrorM=Math.max(maxErrorM,Math.abs(y[f]-expected));
   if(f>=1)maxSpeedMps=Math.max(maxSpeedMps,Math.abs(y[f]-y[f-1])*fps);
   if(f>=2)maxAccelerationMps2=Math.max(maxAccelerationMps2,Math.abs(y[f]-2*y[f-1]+y[f-2])*fps**2);
   if(f>=3)maxJerkMps3=Math.max(maxJerkMps3,Math.abs(y[f]-3*y[f-1]+3*y[f-2]-y[f-3])*fps**3);
  }
 }
 return {swingSamples,modeErrors,maxErrorM,maxSpeedMps,maxAccelerationMps2,maxJerkMps3,pass:swingSamples>=50&&modeErrors===0&&maxErrorM<.0005&&maxSpeedMps<=.57&&maxAccelerationMps2<=8.05&&maxJerkMps3<=175};
}
