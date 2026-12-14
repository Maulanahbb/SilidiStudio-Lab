// Deterministic single-interval visibility bounded by the geometric safety cap.
export const ALPHA_STEP=.085;
export function stableVisibility(caps:readonly number[],step=ALPHA_STEP){
 if(!Number.isFinite(step)||step<=0||step>1||caps.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Invalid visibility caps');
 const a=Array.from(caps);let prev=0;
 for(let i=0;i<a.length;i++){a[i]=Math.min(a[i],prev+step);prev=a[i];}
 prev=0;for(let i=a.length-1;i>=0;i--){a[i]=Math.min(a[i],prev+step);prev=a[i];}
 let bestStart=0,bestEnd=0,bestEnergy=-1,start=0,energy=0;
 for(let i=0;i<=a.length;i++){
  if(i<a.length&&a[i]>.001){energy+=a[i];continue;}
  if(i>start&&energy>bestEnergy){bestStart=start;bestEnd=i;bestEnergy=energy;}
  start=i+1;energy=0;
 }
 return a.map((x,i)=>i>=bestStart&&i<bestEnd?x:0);
}
export function auditVisibility(a:readonly number[],step=ALPHA_STEP){
 let maxStep=0,intervals=0,prev=0;
 for(let i=0;i<=a.length;i++){const v=i<a.length?a[i]:0;
  if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid opacity');
  if(prev<=.001&&v>.001)intervals++;
  maxStep=Math.max(maxStep,Math.abs(v-prev));prev=v;
 }
 return {maxStep,intervals,passed:maxStep<=step+.001001&&intervals<=1};
}
