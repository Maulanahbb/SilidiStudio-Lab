import {writeFileSync} from "node:fs";
import {makePlan,PILOT_FRAMES} from "../src/episodes/EiffelRepairLayout";
const p=makePlan();
writeFileSync("src/generated/eiffel-v2-layout.json",JSON.stringify(p.frames));
writeFileSync("output/annotation-audit.json",JSON.stringify({frames:PILOT_FRAMES,...p.stats,note:"Projected member envelopes plus conservative footing/panel/jack bounds; no validated full pixel mask or solid collision proof. Ambiguous targets and blocked routes hidden; human review needed."},null,2));
console.log("Annotation plan",p.stats);
