# ToonStory — Reference Study / 2026-12-14

Status: observation and design requirements, not approval of S03. No renderer, workflow, source geometry or original video is changed by this note. Same S03 engine and branch remain the production path.

## Material actually inspected
- User reference A: YTSave.to_Shorts_Media_7dGWuCeZ8Ic_The-Prisoner-Who-Tunneled-Into-a-Bank_001_1080p.mp4, 55.36 s, 1080x1920, 30 fps.
- User reference B: rickclips.mp4, 59.12 s, 1080x1920, 30 fps.
- Earlier user reference: The Driver Who Wiped Chalk Off His Own Tire, approximately 64.55 s.
- Comparison: ToonStory-S03-Pilot.mp4, 6 s, 180 frames, 1080x1920 encoded from 540x960 native.
Reviewed time-sampled images across all reference videos and closely spaced frames during the opening six seconds, plus decoded frame differences and audio signal measurements. No assertion about the creators' software, rig implementation, or audio performance by listening. Uploaded reference media are not committed.

## Common visual DNA
1. Graphic cartoon characters in spatially coherent, stylized 3D worlds. Large pale facial area with dark contour, readable asymmetrical hair silhouettes, thin dark rounded line limbs, compact bodies with role-specific clothing. Faces retain slight volume/shadow but read like drawings. Do not equate this with a primitive 3D doll or a perfectly flat paper disk.
2. Clothing is a strong character identifier: patterned textiles, shaped panels, seams, buttons, accessories and layered headwear. Body and clothes form one coherent silhouette. Supporting characters vary in height, body width, hair and costume.
3. Expression grammar: asymmetric eyelids, brows, curved smiles, open mouths with interior/teeth, changed pupils, sweat marks. Match emotion to the event; use anticipation, hold, recoil, settle, blinking and gaze. Facial acting is more than switching an eye/mouth shape.
4. Character acting and object choreography drive shots. Root and torso travel/lean, hands visibly meet props, head and gaze follow them; believable contact and reaction are visible in framing. Background characters also respond. Avoid posing a stationary character while camera alone moves.
5. World has depth and narrative identity: furnished interiors, exterior streets, large architecture, natural environments, foreground objects, lighting motivated by windows/sun/fire, cast shadows and changing day/night color. Props support the story and establish scale.
6. Cinematic explanation uses wide establishing shots, full/medium acting, readable prop inserts, perspective tracking, illustrative overview/cutaway and smooth intentional transitions. Camera can change scale drastically to explain an idea; do not crop the main object or have a face dominate an insert.
7. Hook and captions: action is already happening in the opening fraction of a second; visual changes accompany the spoken beat. Bold white captions with strong black edge, usually one or two words, near lower-center, not the tiny text of S03. Typography must remain readable on a phone and not cover the object.
8. Detailed environments plus restrained, graphic characters: avoid chasing realism or adding unnecessary facial depth. Preserve original character designs, stories and assets rather than tracing another creator's exact work.

## Time-coded evidence
- A 0.0–2.5 s: clear physical acting in a detailed interior; head, hands, prop and environmental reaction change during the same action. A 2.8–4.0 s: explanatory wide/cutaway presentation. A 4.4–6.0 s: a dramatically different richly decorated setting and visible reaction. A 24–27 s: expressive character posing, strong warm/cool lighting. A 39 s: distinct supporting character costume, prop and environment.
- B 0.0–0.5 s: full-body acting immediately. B 0.8–3.7 s: camera tracks a story object through a nighttime environment with background characters and motivated light. B 4.8–6.0 s: wide view of the environment and scale. B 10.9–15 s: two-character blocking and reaction acting in detailed interior. B 25–40 s: layered group staging, differentiated costumes and lighting.
- S03 0.2–2.1 s: same framing and nearly stationary torso/feet; main prop is largely hidden by the housing. 2.5–3.5 s: display is legible but the head intrudes into the upper part of the insert and the shot barely changes. 3.9–5.7 s: repeated shock face fills most of the screen with little new action. The story has a technical contact solution but not enough visual storytelling.

## Comparable measurements
All frames decoded to 64x112 grayscale; excluded rows 78–93 (approximate caption band), computed mean absolute luma difference between adjacent frames. This is a proxy for visual activity, affected by camera moves, cuts, shading and scene composition. It is NOT a measure of animation quality by itself. No normalization for number of cuts.

First six seconds, each exactly 180 frames:
| Clip | Median frame delta (0–255) | Adjacent transitions with delta <0.15 |
|---|---:|---:|
| S03 | 0.81 | 18.4% |
| Reference A | 5.06 | 0.0% |
| Reference B | 4.79 | 0.0% |
| Previous driver reference | 2.53 | 0.0% |

Whole clips: median delta S03 0.81; A 6.28; B 3.54; previous driver 1.74. Near-static runs of at least 15 adjacent transitions: S03 2; all three references 0, at this threshold. Full-mix integrated loudness: S03 -14.11 LUFS; A -14.16; B -14.10; driver -14.00. Full-mix true peak respectively -1.49, -1.90, -1.97, -2.05 dBTP. No full-mix silence >=0.8 s at -45 dB in these four files. These are full-mix measurements, not isolated narration or proof of natural voice and SFX.

## Priorities for the existing S03 engine
- Keep the validated manifold face geometry and deterministic pose/contact/visibility QA, but refine its graphic silhouette, body/clothing detail, mouth shapes and rig controls.
- Rework existing attendance scene blocking and timing: first frame already communicates intent; show the character and the actual card action from a readable angle; make the terminal reveal visually clean, then let a full/medium body reaction communicate the payoff. Avoid a frozen extreme close-up. No new engine or branch.
- Plan each beat as subject + action + emotion + prop + camera purpose + sound cue. Use actual measured contact and full object silhouette/visibility, not center-point QA alone. Track staging of both the character and prop; verify no head intrusion into the important insert area.
- Add natural coordinated torso/head/limb motion, anticipation, recoil and settle, and readable hand shapes. Preserve grounded foot contact. Do not manufacture motion metrics with random jitter, flicker or arbitrary camera movement.
- Increase caption readability and check timed captions against actual encoded frame and word timings; preserve loudness target, review narration and sound continuity.
- Match environment detail and lighting to narrative, not just decorative asset count. Use purposeful camera choices and perspective changes.
- Before committing to a longer episode, compare actual next pilot with S03 and reference openings at equal duration. Review representative frames AND playback; record remaining flaws. Technical green does not mean creative approval.
