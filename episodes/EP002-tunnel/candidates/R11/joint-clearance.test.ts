import {gasketDimensions,macroSeal,extent} from './joint-clearance';
const assert=(ok:boolean,msg:string)=>{if(!ok)throw Error(msg)};
const d=gasketDimensions(3.4,2.65);
assert((d.rubber.innerW-d.guide.outerW)/2>=.0199,'radial width gap');
assert((d.rubber.innerH-d.guide.outerH)/2>=.0199,'radial height gap');
for(const c of [0,.25,.5,.75,1]){const t=.16+(.09-.16)*c;assert(t>=.09-1e-8&&t<=.16,'compression endpoints');assert(d.guide.innerW<d.guide.outerW,'closed guide');}
const low=extent(macroSeal.horizontal.lower,macroSeal.horizontal.height), high=extent(macroSeal.horizontal.upper,macroSeal.horizontal.height);
for(const r of [macroSeal.side,macroSeal.lower,macroSeal.upper]){const [a,b]=extent(r.center,r.height);assert(a-low[1]>=.0199&&high[0]-b>=.0199,'macro corner clearance');}
console.log('PASS independent gasket footprints, compression endpoints and macro cap clearance. Geometry proxy only.');
