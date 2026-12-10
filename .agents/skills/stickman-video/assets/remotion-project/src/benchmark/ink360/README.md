# Ink360 refinement candidate — 9 Dec 2026

Separate experimental branch `experiment/ink360-art-reset-20261208`. Maul has not approved reference similarity. Locked V5 and other project baselines remain separate.

## This revision

- Smaller volumetric skull, continuous dark hair cap with side/rear strands, gentle painted edge shading, compact eyes/mouth, outlined open eyes for shock.
- Small dark mitten hands, thinner flexible limbs, continuous garment shoulders; original teal delivery apron and badge retained as an independent design.
- The street is turned into the actual camera view: storefront depth, appropriately scaled bricks, windows and awnings, curb details, original teal delivery van, saturated sky.
- Pickup uses a mesh-local hand grip and matching paper anchor. Label release precedes recoil; label falls after release. Shoes use constant world anchors. The late reaction is a head/torso glance instead of rotating both feet in place.
- Four-second / 120-frame silent visual test, three purposeful shots. Explicit Three.js WebGL, native 1080x1920 / 30 fps. No reference video pixels, audio, or character mesh included.
- Every frame logs world-space grip, reach residual and foot support. `validate_contact.py` checks observed measurements, coverage, determinism and continuity. The decode gate explicitly selects the rawvideo encoder supported by the bundled media tools.

## Reproduce

Use the repository's exact existing package-lock and `npm ci`. Run `python3 src/benchmark/ink360/fetch_textures.py public/ink360`, then:

```bash
npx --no-install remotion render src/benchmark/ink360/index.tsx Ink360ArtReset ink-out/raw.mp4 --gl=swangle --concurrency=1 --codec=h264 --crf=18 --pixel-format=yuv420p --log=verbose 2>&1 | tee ink-out/render.log
python3 src/benchmark/ink360/validate_contact.py ink-out/render.log --frames 120 --out ink-out/contact-QA.json
```

The workflow records the full command output in `render.log` and applies BT.709 bitstream/container tags before delivery. Bundled FFmpeg contact-sheet filters may be unavailable; original shot PNGs remain authoritative.

## Sources and limits

Two CC0 Poly Haven material sets: `brick_pavement` and `brick_wall_001`; API-returned MD5 and downloaded byte sizes are verified, SHA256 and URLs are recorded in the asset manifest. Store window reflections are authored texture illustrations, not ray-traced reflections. Character, street, vehicle and props are original procedural geometry. The user-provided reference is used only for visual study.

This is a procedural art/action candidate, not a full skinned production rig, physics simulation or complete narrated episode. Numerical grip attachment does not prove collision-free fingers, acting quality, reference parity, or human playback approval. No automatic artistic approval or publication. No new paid service used; GitHub Actions quota/cost is unknown unless separately measured.

## Framing correction after Run4 inspection

Run4 rendered technically, but the opposite block lay outside the visible sightline and the actor foot overlapped a caster. This revision rotates the street to -2.35 radians, moves the near facade behind the camera, moves the van into frame, separates the cart from the planted feet, and adds a stronger torso lean/head counter-tilt before recovery. A soft fill lights the painted vehicle side; the head rim shading is more visible. The actual hand/foot gates are rerun after staging changes.

## Collision correction — Maul review, 9 Dec 2026

Maul accepts the improved art direction as a better candidate, but identified hand/parcel penetration in the actual render. This is not final artistic sign-off. The previous QA only verified contact-anchor coincidence, not the entire geometry.

- Preserve the current character, wardrobe, textures, street and camera. Approach the paper from above with a world-space side waypoint, a forward elbow pole, and an actor-side rest pose. The palm underside touches the label's upper surface; contact and release are explicit, not an exemption for penetration.
- **Mandatory delivery gate for this independent engine:** declare all relevant interaction solids and moving body parts, test the actual posed geometry on every native frame, and reject missing diagnostics or penetration over 0.5 mm. No intentional overlap except declared assembly seams and nonpenetrating contact. Check geometry, not only IK residual. Inspect flagged frames and human playback before acceptance.
- `collision.ts` checks conservative per-tube-section world bounds, hand/shoe mesh bounds, cart and paper geometry, sidewalk, nonadjacent limb pairs, triangle/ellipsoid head intersection and sampled torso hull intersections outside the attached joint seams. `validate_contact.py` now fails the workflow on any reported intersection beyond the tolerance or missing coverage.
- Scope: the registered interaction in this shot, not a universal guarantee about unregistered world props or arbitrary mesh-mesh contacts. Future scenes must register their interaction colliders, use suitable narrow-phase tests for new shapes, and retain the hard gate and visual QA. No publication authorization. Keep V5 and other engines unchanged.

## Acting polish — 10 Dec 2026

Maul's second review identified unnatural arm shapes and weak acting, even after the carton/table collision was removed. The preceding native render failed the strict collision gate on frames 6, 7, 28, 29 and 30 (arm/torso, maximum 7.19 mm). This candidate keeps the accepted original character art and street. The cart shifts 9 cm outward for real staging clearance; no new reference pixels, visual assets or renderer substitution.

- Shared pure Three.js `acting.ts`: exact shoulder/arm/leg/hand and cart geometry used by both preflight and actual renderer. A small garment socket leads into an outward shoulder, smoothly filleted elbow, and wrist. Two-bone lengths are fixed; the elbow uses a planned pole, not random per-frame optimization.
- Quintic anticipation, approach, contact, lift, read, release, recoil, recovery and independent head/gaze. A counter-arm reacts on surprise rather than locking to the waist. Facial features interpolate through the expression instead of snapping between modes. Native 120-frame sequence and three editorial shots preserved, with a modest first-shot camera move.
- `preflight.ts` evaluates a bounded set of authored profiles on the actual posed Three.js geometry for all 120 frames; only a complete passing profile can proceed to textures/render. It records its choice, actual contact and collision measurements, elbow ranges, bone lengths and frame-to-frame joint continuity. Runtime uses the recorded profile and reruns identical gates. No numerical threshold loosening or collision exemption.
- The gate does not certify artistic naturalness, full physics, general collision coverage or all intermediate times between 30-fps samples. Human playback remains necessary. The paper uses the existing surface-contact approximation, not a fully simulated finger pinch.
- Reproduce: after npm ci, run `node --experimental-strip-types src/benchmark/ink360/preflight.ts ink-out public/ink360`, then `python3 src/benchmark/ink360/validate_contact.py ink-out/preflight.log --frames 120 --out ink-out/preflight-QA.json` before the previous texture and Remotion commands. Preserve the profile and both QA reports. Baseline V5 and all other channel engines untouched.

### Global swivel correction (real preflight evidence)

Run 48442825211: all six static-pole profiles had zero geometric collision hits on all 120 native-time samples, but every profile failed right-elbow continuity at frames 13–14. A-rounded's measured largest elbow jump was 0.2521799 m. The cause is the changing hand direction approaching the fixed pole, causing the projected bend direction to swing through a near-singular region.

The new `preflight.ts` samples 72 swivel candidates on the actual IK circle per frame, rejects candidate collisions/invalid poses on the actual shared Three.js rig, and finds a global minimum-cost path with a hanging-elbow preference and bounded transitions. Optional temporal smoothing is accepted only if the complete re-evaluation passes unchanged collision/contact/pose gates and the new acceleration gate. The selected 120 direction samples are frozen in the profile JSON before rendering; the renderer uses this exact track. No collision threshold is relaxed, no random frame selection, no image interpolation. The global method plans this clip offline; it is not proof of unconstrained general-purpose animation or physical naturalness.
