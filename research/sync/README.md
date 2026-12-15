# MADEVERSE Knowledge & Production Sync

Approved coordination scope: 14 December 2026. Shared branch: studio/madeverse. This is a documentation/data handoff, not an engine upgrade or render trigger.

## Read latest, then pin
Before a new production candidate or revision, resolve latest branch HEAD and read START_HERE.md, AGENTS.md, ENGINE_LOCK.json, production/STATUS.json, relevant episode manifest, research/radar/README.md, ideas.json, assets.json, and this directory's references.json and feedback.json. Record the knowledge commit SHA in the candidate plan; select relevant reference IDs and explain what will be tested. Refresh before starting the next candidate. A running job keeps its pinned source; no hot reload. Chat histories are not synchronized and another room is not automatically invoked by a commit.

## Ownership and workflow
- R&D: research/radar/README.md, ideas.json, assets.json; research/sync/references.json. Archive eligible ideas, editing, camera, VFX, audio, technology and QA suggestions with provenance, constraints, validation and explicit proposal status. No private information or copied unlicensed images in public repo.
- Production: research/sync/feedback.json (add or update observed issues, source commit, episode/revision, evidence, question, status); engine and episode candidates remain within existing production rules.
- R&D reads feedback, investigates and adds linked proposals to references.json. Production tests relevant suggestions and records measured outcomes. No automatic adoption or baseline promotion.
- Both read latest HEAD, merge existing records, use non-force expected-head commits, preserve concurrent edits. Validate unique IDs and all cross references. Do not erase historical records. On conflict reread and merge; if not resolvable stop/report.
- New topic/asset/reference is a candidate, not approval. Approved baseline, frozen inputs, render workflows, other channels and publishing permissions stay unchanged. Assets in the radar catalog are planned, not GLBs ready to render.
- Scheduled Radar may write only its four catalog files (three radar files plus references.json). Read feedback, don't overwrite it. No renders or publication.
- Verify actual commit and read-back before claiming archived. If access is unavailable, report pending; no invented commit.

## Catalogs
- [Radar ideas](../radar/ideas.json)
- [Planned reusable assets](../radar/assets.json)
- [Production references](references.json)
- [Production feedback](feedback.json)
Categories: research, asset, editing, cinematography, visual-effects, audio, technology, quality. The eight logical banks need not be eight separate physical files; categories and IDs keep the data maintainable.

## Opt-in Asset Factory (15 Dec 2026)
Manual asset-building requests authorized by Maul use [asset-factory/README.md](../../asset-factory/README.md) and the isolated madeverse-asset-factory workflow. Radar schedule retains its existing four-file write scope and must not trigger builds. The factory consumes stable catalog IDs and pins knowledge SHA; outputs are candidate-only, with GLB, reproducible Blender source, anchors, rig, QA and actual preview evidence. Read durable candidate directory and QA before reuse. Do not mark planned radar records as built from a request alone. No automatic use in episode/engine, no changes to approved masters, no publication. Production remains owner of episode and feedback status.
