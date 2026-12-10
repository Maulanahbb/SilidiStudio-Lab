# ToonStory independent production v1.1

Baseline: the successful smoke test at commit d9fcb50dd1aef21a72c8664eb90d43f465705a05 (run 48606113621). Original ZIP SHA-256 remains frozen. No other branches or workflows are used.

## Modes
Edit toonstory-ci/render-config.json on studio/toonstory. check = stills; preview = native 540x960, encoded 1080x1920; final = native 1080x1920. All modes preserve 30 fps. The production preview uses 4 Cycles samples (known-good smoke-test settings), 6 parallel CPU shards. Increase samples only after reviewing motion and image quality. The original voice, story, visual style and fonts are not changed.

## Quality gates
1. Source checksum and Python compilation.
2. Unit tests before real narration. One TTS and timeline frozen across render jobs; verify SHA-256 of story, audio, word timing and textures.
3. Official Blender 4.3.2 with geometry preflight. Render explicit frame ranges without changing original scene code.
4. Require exact, nonoverlapping frame coverage, correct PNG dimensions, manifest and source checksums before composing. Measure format, 30 fps, A/V duration, word/caption order and overlap, real audio, integrated loudness and true peak.
5. Generate contact sheet and motion review (near-freezes, extreme intra-shot frame deltas, flat frames). Editorial cuts and scripted punch-ins excluded. These are review flags, not proof of good acting or camera quality.
6. Preview and final require creative approval after playback. A green Actions badge is technical evidence, not an automatic quality approval.

Artifacts: plan and individual shards retained 7 days; assembled review artifact 14 days. Re-run ALL jobs when retrying a failed production attempt, because each attempt has a separately frozen plan and shard set. GitHub-hosted runner time, storage and concurrency quotas apply. TTS depends on an external online service; failure blocks the render instead of silently substituting fake audio.

## Upgrade discipline
Keep the source ZIP and this successful smoke-test commit intact. Review the full preview and contact sheet before making a creative candidate. Change character pose, camera, lighting, and sound design in small auditable revisions; compare against frozen baseline; never silently promote an unreviewed final. Do not merge to main or other studio branches.
