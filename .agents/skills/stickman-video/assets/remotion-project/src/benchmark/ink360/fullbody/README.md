# Ink360 Full-body Motion Library — candidate 2026-12-10

Baseline: `1ccfde494e37b6c115538f701950074dfc546bf3` (Acting Upgrade, 120-frame visual sample). This branch never overwrites it. The candidate maintains the original spherical face, apron, ink limbs, world materials and existing composition. Not an engine release or publish authorization.

## Reference study
- Maul's Driver reference: user-supplied exact SHA256 7bb91a33cadf88f8277603ec85c528e1e5ed670525743fb3f67ce67d4aa0fd7c. Observed motion windows: running 2.9–3.5 s; lean/inspect/return 24.5–25.3 s; lean/work/recover 30.5–32.25 s. No reference pixels are reused in the renderer.
- CMU source inventory at pinned mirror commit `09a07f54f3bbb58797325f009282d0b2048a2871`: 2548 BVH paths; 98 prioritized source records for verified retrieval. Original rights and conversion credit in SOURCE-RIGHTS.txt. All source entries are references, not Ink360-approved clips.
- Study actual source trials 115_01 (waist bend) and 115_06 (knee bend) via Three.js BVHLoader. Exclude added calibration T-pose. Capture torso lean, pelvis height normalized by leg length, knee flexion, neck angle and motion envelope. Adapt that timing to stylized proportions; raw human rig is not imposed on Ink360.
- Supplementary animation principles: Animation Mentor Body Mechanics Breakdown, Believable Weight, Emotion Through Body Language, Pushing/Pulling, Character Turnaround. Observe support, momentum, gaze, anticipation, overlap and recovery. Adobe Mixamo is an optional future reference source; no assets downloaded from it in this candidate.

## Director contract
- Query reference-catalog.json by id, description, category. Source references can be requested on demand: `python3 .../fetch_reference_bank.py .../reference-catalog.json reference-bank 115_01 115_06`.
- Query `motions.ts` for the 32 authored executable presets, then `motion-library-QA.json` for the tested status. Director may use only passing IDs, and still needs visual approval. Source records are not silently substituted for actual clips. The first native reel uses six passing action IDs, explicitly recorded in `fullbody-plan.json`.
- Bend: hip hinge with pelvis moving backward, hip height changes, independent neck gaze, knee flex and anchored feet. Distinguish inspection, deep hinge, shallow/deep squat, duck and bow.
- Gait: deterministic world-space stance/swing anchors, step-to-stop and alternating arm counter-motion. Initial grounded gait only, not flight/running/climbing or physics simulation. No claim of full dynamic balance.
- Gestures/posture/reaction are independently parameterized. Future additions: true run, sprint, turn with replanted foot, jumping/landing, stair climbing, kneel, floor recover, object grips and carrying, push/pull/door, two-actor actions. All require colliders, contact, support, motion transition gates.
- QA includes exact Three.js posed geometry against the registered empty-space stage/self/ground, head clearance, 2-bone reach, knee/elbow range, stance anchor, foot-slip and joint-step checks. No relaxation of previous 0.5 mm collision tolerance. Native rendering checks pose data against preflight. This is not a general mesh solver, center-of-mass simulation or artistic approval. Object interaction needs separate scene registrations. The reel is silent and tests independent motions separated by intentional cuts.

## Run
Use new branch only. The existing workflow runs reference ingest, exact-rig preflight, native render (if enough motions pass) and final QA; preserve failed rows and block unavailable actions. The raw BVH files are not redistributed in the output archive; use the pinned URLs and hashes to retrieve them. No purchase or publication.
