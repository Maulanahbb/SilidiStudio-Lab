import {writeFileSync} from "node:fs";
import {makePlan,PILOT_FRAMES} from "../src/episodes/EiffelRepairLayout";
const p=makePlan();
writeFileSync("src/generated/eiffel-v2-layout.json",JSON.stringify(p.frames));
writeFileSync("output/annotation-audit.json",JSON.stringify({frames:PILOT_FRAMES,...p.stats,note:"Surface feature points from actual section dimensions or prop faces, conservative projected ownership and safe route masks, one stable leader span per beat. Historical statistics deliberately have no pointer. Safe-zone proxy is not pixel-perfect occlusion; human playback required."},null,2));
console.log("Surface-aware annotation",JSON.stringify(p.stats));
