# Ink360 minute motion verification

Run `npm ci` in this folder, then `node check_motion.cjs`. It checks the measured 1800-frame episode source at `../../src/benchmark/ink360-minute`.

It measures IK contacts, foot anchors, conservative cart/van footprint checks, selected solid-camera volume checks, static target-ray intersections, and random-seek determinism including face pixels and label identity. Outputs are regenerated locally. A numerical pass does not certify all mesh collisions or artistic approval.


## Bounded retreat polish

The final candidate incorporates the isolated supervisor-retreat correction at frames 1631–1644. Frame 1645 was included in the 15-frame native replacement and is identical to the baseline end pose.

After `npm ci` in this tools directory, compare the downloaded preview source with the final candidate source:

```sh
node check_polish.cjs /path/to/preview/source /path/to/final/source /path/to/polish-QA.json
```

The baseline native film and the 15-frame native correction can be conformed with `conform_retreat_polish.py --base BASE.mp4 --polish retreat-polish.mp4 --out FINAL.mp4`. This preserves all 1,800 authored frames and copies the AAC stream; video is encoded from native 1080×1920 source frames. The final exported MP4 is then checked with `qa_video.py`.
