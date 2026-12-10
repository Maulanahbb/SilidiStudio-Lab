# ToonStory — isolated cloud render

Branch: studio/toonstory. Workflow: .github/workflows/toonstory-render.yml.
This workflow does not reuse any MADEVERSE, Raka, Ink360, or other studio engine.

## First run
Upload the **original** toonstory.zip to the repository root on this branch, then commit.
The branch-specific push trigger starts a check automatically. The archive is verified using SHA-256 before extraction; engine files, bundled fonts, script, and format are unchanged.

The original ZIP SHA-256 is 63a07f0cfe15d68404a332bae0162dc2ebbdd7b75b3504b171d21448c2ef885e.

## Choose the next render
Create or edit toonstory-ci/render-config.json (example provided) and commit to this branch.
Modes:
- check: 540x960 test stills, scene.blend, estimated word timing; no real narration and no MP4.
- preview: 540x960 rendered frames, upscaled to 1080x1920 by the original compositor, Indonesian Edge TTS audio.
- final: native 1080x1920 frames, Indonesian Edge TTS audio, 30 fps H.264 MP4.

A new commit to the ZIP, ToonStory CI adapter, or dedicated workflow triggers the isolated workflow.
The manual workflow_dispatch interface requires registration of the workflow on the default branch; the branch push trigger does not. No change to the default branch is required for push-triggered runs.

Each run uses its own runner workspace, official Blender 4.3.2 CLI (SHA-256 checked against the Blender release manifest), a bmesh geometry preflight, a CPU Cycles render, and a dedicated ToonStory artifact (7-day retention). Check the Actions tab for logs, PNGs, video, timing and qa.json. GitHub-hosted runner time and storage quotas apply. Long CPU renders may exceed the run timeout; no guarantee of final render until tested on the runner. Edge TTS is an online dependency; if it fails, the preview/final fails rather than silently using fake audio.

The source ZIP stays unchanged. Future source revisions require a reviewed new ZIP and SHA-256 in render-config.json. The check .blend is a diagnostic file; image texture paths may require relinking to the accompanying tex/ directory.
