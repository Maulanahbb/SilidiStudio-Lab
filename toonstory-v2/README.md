# ToonStory V2 C01 — original creative rebuild

**Candidate only, never an approved engine.** Branch experiment/toonstory-v2 is based on the successful V1.1 commit 7a19d7b709579d7f654cea72f4d72673b48b0bb1. The frozen source ZIP and studio/toonstory branch are unchanged. This new workflow does not touch MADEVERSE, Raka or Ink360.

## Reference-derived direction (G0)
Comparison of the actual user-supplied V1.1 and street parking reference frames showed very different design/staging: sculpted hair silhouettes, graphic facial marks, layered clothing, grounded world and object-centered action versus primitive body and bright empty backgrounds. Use those general qualities, not the reference's characters or story. Our new original office street, Budi's rust jacket and teal tie, supervisor and clock remain separate creative work.

## G1 / G2 / G3 / G4 candidate
- 8-view turnaround and 4 expression proofs, original face geometry, asymmetric hair and garment details.
- Procedural brick facades, recessed glass, storefronts, pavement, car, tree, signage and office clock. Warm directional light, sky fill, controlled exposure.
- Analytic two-segment IK, joint articulation, walk cycle, watch gesture, pointing, reactions, eye direction and blinking. This is a procedural rig, not a full skeletal deformation or validated hand-contact solver; visually evaluate ground sliding and physical contacts.
- Twelve-second original Indonesian office pilot, three shots, 360 actual Blender frames; native 432x768 diagnostic preview upscaled to 1080x1920 at 30 fps. Six independent render shards. Six high-quality 540x960 keyframe proofs. Real Edge TTS word timings, no fake timing fallback, synthetic original ambience and Foley; no music.
- Gate on complete frame set, valid dimensions, no flat frames, camera angular continuity excluding two intentional cuts, IK target reach, real voice and captions, H.264/AAC frame count and duration, measured audio. Near-freeze and large inter-frame changes are diagnostic flags requiring review, not conclusive acting grades.

## G5 release rule
Review turnaround, contact sheet, and actual MP4 visually and aurally before further quality promotion. Verify framing, poses, finger contacts, foot sliding, hair/face shape, lighting, sound continuity and narrative. No claim of reference parity, no full episode render or promotion based merely on green CI. Re-run all jobs when retrying an attempt. Rendering CPU-only on GitHub can take significant runner time and storage; voice depends on Edge TTS. Keep source and QA proof reproducible. Later improvements should be made on a new candidate commit or branch, with explicit comparisons against the frozen baseline.
