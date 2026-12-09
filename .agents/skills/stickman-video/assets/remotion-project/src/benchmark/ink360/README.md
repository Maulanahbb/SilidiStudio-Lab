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
