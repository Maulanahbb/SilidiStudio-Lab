# Ink360 minute motion verification

Run `npm ci` in this folder, then `node check_motion.cjs`. It checks the measured 1800-frame episode source at `../../src/benchmark/ink360-minute`.

It measures IK contacts, foot anchors, conservative cart/van footprint checks, selected solid-camera volume checks, static target-ray intersections, and random-seek determinism including face pixels and label identity. Outputs are regenerated locally. A numerical pass does not certify all mesh collisions or artistic approval.
