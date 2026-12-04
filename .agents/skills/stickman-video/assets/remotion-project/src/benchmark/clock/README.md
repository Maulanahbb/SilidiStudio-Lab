# Clock cinematic benchmark — experimental, not a release

Original fictional story, derived from the editorial structure of the reference, not its assets or creator identity. Existing repository Stickman3D, face rig, ThreeCanvas and post-effects are reused. New set, clock, scanner, receipt, camera paths and deterministic reach solver. The 360 composition is a normal directed MP4, not interactive VR.

## Verification order

1. `npm ci` from the existing Remotion project.
2. `npx tsx --test src/benchmark/clock/director.test.ts`
3. `npx remotion still src/benchmark/clock/index.tsx ClockCinematicPilot clock-test.png --frame=35 --gl=swangle`
4. `npx remotion render src/benchmark/clock/index.tsx ClockCinematicPilot clock-preview.mp4 --gl=swangle --concurrency=1 --codec=h264`
5. Review all five shot classes, hand contact, character scale, lighting, camera paths, receipt readability, and compare to the reference. The default props are a 300-frame silent benchmark with estimated captions. Audio is not inferred from this preview.

The orbit path, swept collision proxies, shot selection and analytic arm target are deterministic. Collision tests cover declared static volumes only, NOT complete mesh occlusion or physics. Camera focus is tracked metadata; physical depth of field, autonomous shot choice, full character IK/gait and rich GLB assets remain separate experiments. No claim of 100% likeness. No changes to original V5 baseline or production entry point. No publication or paid runner.

Workflow is branch-scoped, intended only for software validation using a standard public-repository runner. Artifacts require repository variable CLOCK_BENCHMARK_ARTIFACT=1 after checking storage allowance and public visibility. The reference MP4 is not committed.