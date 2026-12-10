# MADEVERSE — Room governance v1.0 (isolated workspace)
Effective: 2026-12-10. Maul approved separation of responsibilities, not automatic integration.
Production reference: studio/madeverse. Snapshot base: 4f3d21c1c09e3ab616c2703bc1b35a590954a7d5.
Executive producer / final decision: Maul.

## Ownership
- HQ / Production: studio/madeverse; sole coordinator of production changes, episode reservations, official registry and render requests, with Maul's scoped approval. Do not assume a room has access to another room's conversation.
- Independent QA: qa/madeverse; audits, reproductions, test proposals and candidate patches. Production reference is read-only unless a separate explicit integration decision is given.
- R&D / Engineering Radar: research/madeverse; research, source ledgers, topic proposals and experimental prototypes. No official episode reservation, shared engine mutation or production render by default.
- Branding: advisory; proposals only. No production mutation.
- All roles: no automatic sync, merge, rebase, promotion, version update, render dispatch or publication. A scheduled brief does not authorize repository edits or rendering.

## Change control
1. Read current production HEAD, ENGINE_LOCK.json, production/STATUS.json, episodes/registry.json and relevant manifest read-only; record exact source SHA and input hashes. Work only on own branch and separate checkout. Never silently sync a branch to latest production.
2. One active owner per episode / task; report conflict to Maul or HQ. Record proposed ownership and base SHA. Do not claim official reservation from a sandbox.
3. Keep approved EP001 and frozen inputs unchanged. Keep new candidates and QA evidence scoped; record tests actually executed and limitations. Use local tests by default. A GitHub Actions run or paid service needs specific authorization; no automatic production run from these workspaces.
4. Submit proposal with exact base, diff, scope, tests, risks, expected workflows and rollback. Approval to experiment is not approval to integrate; technical pass is not editorial approval.
5. Only after Maul explicitly approves a specific patch, destination and side effects may HQ integrate: recheck HEAD, reject stale scope or conflicts, verify frozen hashes, use a reviewable PR or exact scoped commit, no force push. Reapproval for material changes. Preserve earlier candidates. No branch-wide merge of sandbox governance files or unrelated edits.
6. After approved integration, HQ records actual evidence and status. Do not auto-update sandbox snapshots; obtain explicit approval for sync/rebase. No publication without specific approval.

## Limits
These are process instructions and branch isolation, not separate account permissions or enforced GitHub branch protection. Existing production workflows and permissions are unchanged. Shared repository, quotas and credentials remain shared. Other rooms must receive and adopt the rule explicitly; no cross-chat mutation or automatic memory propagation is implied. This document is not private user data; keep all private notes and credentials outside this public repository.
