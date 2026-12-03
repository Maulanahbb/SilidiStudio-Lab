import {writeFileSync} from "node:fs";
import {makePlan,PILOT_FRAMES} from "../src/episodes/EiffelRepairLayout";
const p=makePlan();
writeFileSync("src/generated/eiffel-v2-layout.json",JSON.stringify(p.frames));
writeFileSync("output/annotation-audit.json",JSON.stringify({frames:PILOT_FRAMES,...p.stats,note:"Shot-wide stable anchor, docking and route topology; frame-by-frame projected geometry proxy checks. Short unsafe gaps fade line only; not pixel-exact occlusion or human approval."},null,2));
console.log("Annotation V3",JSON.stringify(p.stats));
