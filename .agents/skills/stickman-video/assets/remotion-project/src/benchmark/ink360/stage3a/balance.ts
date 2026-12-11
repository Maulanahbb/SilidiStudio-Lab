// R8: isolated lateral-root trajectory for the existing 144-frame proof.
// Degree-five clamped spline, three zero coefficients at each endpoint (C2 join).
// Fitted offline to R7 measured joints with assumed segment masses and a
// constant-height inverted-pendulum-style lateral support proxy. Not a solver
// for arbitrary gait, actual CoM, force plates, or physical dynamic balance.
const start=.12,end=3.88,degree=5;
const coefficients=[0,0,0,0.004140286110894092,0.019635239584585042,0.05014951655453796,0.07380908424822748,0.07946756686544103,0.0657693336938781,0.026527453227084764,-0.026332552793106152,-0.05806890427383968,-0.05774058351591982,-0.02478327365205387,0.02526580631773701,0.05399312843293121,0.04849184090914216,0.010730058571580646,-0.03806323888494357,-0.06178882063421145,-0.051984462563107875,-0.01160434791486398,0.04169243586989149,0.07403778801764947,0.07997201994717716,0.064292312795646,0.028171012280977327,0.006365580611309584,0,0,0];
const knots=[...Array(6).fill(start),...Array.from({length:25},(_,i)=>start+(end-start)*(i+1)/26),...Array(6).fill(end)];
export function lateralRoot(t:number){
 if(t<=start||t>=end)return 0;
 let span=degree;while(span<coefficients.length-1&&t>=knots[span+1])span++;
 const d=coefficients.slice(span-degree,span+1);
 for(let r=1;r<=degree;r++)for(let j=degree;j>=r;j--){
  const k=span-degree+j,a=(t-knots[k])/(knots[k+degree-r+1]-knots[k]);
  d[j]=(1-a)*d[j-1]+a*d[j];
 }
 return d[degree];
}
// Assumed stylized mass fractions sum to 1: torso .40, head .20,
// each thigh .10, shank/foot .05, upper arm .035, forearm/hand .015.
// Center estimates use actual measured world-space joint coordinates.
function estimatedCenter(r:any){
 const c=r.hipWorld.map((v:number,k:number)=>.4*(v+.37*(r.headWorld[k]-v))+.2*r.headWorld[k]);
 for(const j of r.joints)for(let k=0;k<3;k++){
  c[k]+=.10*(j.hip[k]+j.knee[k])/2+.05*(j.knee[k]+j.ankle[k])/2
       +.035*(j.shoulder[k]+j.elbow[k])/2+.015*(j.elbow[k]+j.wrist[k])/2;
 }
 return c;
}
export function lateralSupportProxy(rows:any[],fps:number,control:'normal'|'frozen'|'mirror'='normal'){
 const c=rows.map(estimatedCenter);
 if(control!=='normal')for(const p of c)p[0]=control==='frozen'?0:-p[0];
 const errors:number[]=[];
 for(let f=1;f<rows.length-1;f++){
  const r=rows[f];if(r.feet[0].planted===r.feet[1].planted)continue;
  const i=r.feet[0].planted?0:1;
  const ax=(c[f+1][0]-2*c[f][0]+c[f-1][0])*fps*fps;
  const p=c[f][0]-(c[f][1]-.004)*ax/9.81;
  errors.push(Math.abs(p-r.footWorld[i][0]));
 }
 const samples=errors.length,meanM=errors.reduce((s,x)=>s+x,0)/Math.max(1,samples),maxM=Math.max(...errors);
 return {samples,meanM,maxM,within75mm:errors.filter(x=>x<=.075).length,pass:samples>=50&&Number.isFinite(meanM)&&meanM<=.075&&maxM<=.125};
}
