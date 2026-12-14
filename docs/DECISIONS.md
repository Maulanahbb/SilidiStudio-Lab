# Keputusan MADEVERSE

## 2026-12-09 — Episode 01 dan isolasi produksi

**Disetujui Maul:** video crane dengan varied local connected callout sudah benar, menjadi Episode 01 MADEVERSE, dan dikembangkan bertahap. Produksi serta engine dipisahkan dari video/channel lain; kontinuitas disediakan lewat ruang GitHub dan skill khusus.

- Nama brand tetap MADEVERSE; tidak ada keputusan rename ke Madverse.
- Identitas resmi episode: MADEVERSE-001 / nomor 1. Identitas sumber historis EP.004 dan header 04 / CRANE dipertahankan sebagai provenance master yang diterima.
- Source yang diterima: `24e79e917dd23550ef59bdeea6ace2f6c5298be5`, run [48200544148](https://github.com/Maulanahbb/SilidiStudio-Lab/actions/runs/48200544148).
- SHA256 MP4 master: `9d36a5cfcfd863e47d7b28f0f412b678553d878b28d0e47399e77cbee7bf8fa9`.
- Engine baseline MADEVERSE Hybrid 1.0.0: source visual persis dari versi yang diterima. Pemindahan folder tidak mengubah pixel source.
- Ruang GitHub: cabang studio/madeverse dengan root yang khusus. Masih satu repository, sehingga permissions dan kuota Actions belum terpisah.
- Skill personal: madeverse-production, dengan source of truth pada cabang ini.
- Tidak ada persetujuan upload/publish ke YouTube/IG/TikTok. channel_id dan video_id belum terverifikasi.

## Kontrak callout yang dikunci

10 local callout pada Episode 01; bar selalu terhubung ke anchor melalui garis utuh. Posisi bisa di sisi mana pun yang mendukung komposisi. Blocking sebagian struktur diperbolehkan. Shot 02 memakai posisi/teks/route referensi yang disukai Maul. Keterangan menambah penjelasan sesuai naskah.

## Status bukti lama

File timeline/audit lama bertuliskan human_approved=false atau candidate/pending adalah snapshot produksi sebelum persetujuan 9 Desember. Approval baru ada pada episode.json dan APPROVAL.md. Jangan mengubah file historis hanya untuk membuat flag terlihat baru.

## Pengembangan bertahap

Candidate improvement, belum menjadi baseline: generalisasi adapter topik lain; pemisahan primitives Box/Beam dari modul MonasWorld; metadata nomor episode yang tidak hardcoded; penambahan sound design bila berguna; kualitas material dan kamera yang lebih tinggi dengan benchmark biaya. Evaluasi pada preview episode berikutnya, ubah satu komponen utama per perbandingan. Baseline baru hanya setelah diterima.

## 2026-12-09 — EP002 underwater tunnel
Maul memilih immersed tube tunnel dan mengizinkan produksi preview, dengan arrow, path, bracket, sticker, focus marker serta FX penuntun di samping connected callout. Visual Guidance System v1 adalah kandidat episode, belum baseline baru. F1 Indonesian mengikuti master; target final native 1080x1920/60. Preview 540x960/60 untuk hemat iterasi, geometri prosedural Three.js; hasil harus diperiksa sebelum approval. Pressure/joint causality diverifikasi ITA-AITES dan Femern. EP001 tidak berubah. Tidak ada izin publikasi.

## 2026-12-09 — EP002 revision requested by Maul
Previous preview is NOT approved. Maul requested the earlier EP001 format, cleaner graphics, better construction illustrations, richer camera direction, better detail and removal of shaking (especially text inside bars). Keep EP001 master/engine files untouched. R02 candidate: brighter C Hybrid visual hierarchy and lower explanatory diagram, shot-level camera direction, construction material/detail and stable integer-pixel connected callouts. Reuse frozen EP002 narration/timeline from prior run. No automatic approval, final or publication. Technical and full-motion review required.

## 2026-12-09 — continue EP002 quality development
Maul requested continued quality improvement. R02 prepare passed all 3327 analytic callout projections (zero dock displacement); 5-frame repeat sample decoded pixels identical. Actual R02 partial clips reviewed: brighter and steadier but wide views crop too much, foundation looks like a flat slab, surface geometry/hardware is sparse and lacks the visual depth of EP001. R03 is a separate episode candidate for cutaway terrain, detailed equipment and varied framing; not an approved engine version. R02 run 48272547902 remains independently recoverable. R03 proof is targeted real video samples, not a full render. Keep the approved EP001 engine and master untouched. No publication.

## 2026-12-09 — first-frame defect
Actual decoded R02 frames show missing 3D world on the first frame of each of five inspected chunks. Keep R02 as comparison only; no final approval. R03 render-support introduces candidate pre-roll, exact discard and first-frame visibility gate. Test first logical frame, scene boundary, and macro shot before using this in a full render. No changes to EP001.

## 2026-12-09 — action-first visual correction
R02 full preview completed 3327 frames, verified SHA, full decode and audio packet hash; comparison only. R03 16 actual clips verified and reviewed: sparse context, mostly already-built objects and weak cause-and-effect. Maul feedback: world/detail unconvincing, visuals do not show work. Preroll proof passed 3 sampled 12-frame windows (0,522,2550), not whole-video clearance. R04 isolated episode adapter introduces coherent sea/port/dock world and explicit changing construction states. Test actual action sequences before full render. Do not promote engine or publish.

## 2026-12-09 — migrate hero geometry to authored Blender GLBs
R04 dredging clip (308 frames) decoded, SHA and first-frame gate verified. Actual visuals still look like blocks and a soil slab; action is visible but insufficient visual quality. Keep R04 as comparison, do not promote. R05 adds original hollow clamshell jaw, articulated crosshead and marine crane vessel GLBs plus continuous excavation surface and a closer action-oriented camera. Test actual motion before expanding asset approach. No new paid tools, no change to approved EP001 or publication. Other R04 clips pending at this check.

R05 first attempt run 48288168371 failed at Blender 4.0.2 GLTF export: distro Python lacked numpy. Targeted dependency fix adds python3-numpy and explicit Python path/preflight; enables Auto Smooth for weighted normals where supported. No GLB or MP4 from first run. R04 dry-dock 422 frames verified; forms/bulkheads move, material requires refinement. A 730-frame narrated R04 comparison excerpt is archived separately.

## 2026-12-09 — R06 blocking and continuous camera
Maul says R04 much better, with remaining object overlap; requests continuous perspective. R05 recovery succeeded, verified 3 exact GLB hashes, 308-frame actual clip full decode and first-frame gate. R04 seal render cancelled, no completed clip. Preserve assets/timing and approved EP001. R06 stages actual movement of formwork, bulkhead, grab and separate stone delivery equipment instead of cut-dependent visibility switches, continuous same-world camera in dry-dock/dredging, and fixed docks over planned callout intervals with projected hero-box/clearance checks. Offline projection preflight found zero protected-box overlap in four active intervals. Validate in CI and real video; no full-motion, zero-flicker or editorial claim yet. Other scene cuts retained, no publication.

## 2026-12-09 — quality-first native candidate
Maul requests continuing and explicitly prioritizes detail/quality over render time. R06 success: verified 520 actual frames across two clips (hash, full decode and head gate). Dredging handoff clearer; dry-dock foreground column occludes bulkhead despite analytic card pass. R07 rear-supported runway, sightline ray proxies, cleaner concrete, finer edges/shadows, continuous camera blends across same-world beats, deliberate labeled macro cut retained. Native candidate targets all 3327 frames at 1080x1920/60fps, no upscale, CRF15 after exact preroll, frozen original AAC, technical gates and full-motion review. Not approved final, no publication or new purchase. EP001 untouched.

## 2026-12-10 — native R07 verified; R08 orbit reveal
R07 native 3327-frame actual MP4 SHA and full decode/audio packet hash verified; temporal screen no blank or unplanned large luma transitions, 8 intentional cuts. No editorial approval. Maul requested side-to-frontal orbit and restoration of helper graphics. Concurrent R07 cinematography QA patch c3586b8a detected by HEAD lease; preserved, R08 builds on it with identical camera audit thresholds/test cases. R08 68° to 2° yaw, whole bulkhead framing and support proxy rays, fixed callouts, safe deterministic action arrow and bracket placement, front detail and corrected tow direction. Numeric dock preflight predicted full face x167–912/y675–1247. Native proof scope: whole dry-dock scene + seven chosen helper clips. Actual visual verification pending. EP001 and other channels untouched; no publication.

## 2026-12-10 — R09 temporal stabilization
Maul reports residual flicker. R08 prepare passed; seven 48-frame native proofs succeeded, dry dock failed before render at Chrome Headless Shell download ETIMEDOUT. Four R08 native clips SHA verified and decoded (192 frames). Motion-compensated local triplet screen flags thin winch/rail/arrow edges; not definitive z-fighting. R09 removes overlapping roof strips, separates road markings, improves depth precision, rope/material detail, fades particle wraps and gravel growth, plans one safe opacity interval per cue, spatial supersampling 1.5x with composer MSAA4. No temporal blur/interpolation. Keep R08 camera gates, original audio/timeline and GLB bytes. Ten actual native proof windows; compare seven matching R08 clips. EP001 and concurrent EP003 work preserved; no publication/purchase. R09 pending render and editorial review.

## 2026-12-10 — R09 proof status
Run 48443858727 rendered 504 native output frames; 9/10 clips (432 frames) passed all job gates. Dry-dock orbit 72-frame file complete and independently decoded, but head MAD 10.265 exceeds existing limit 10. Sampled frames show geometry and continuous reveal; not grounds to bypass gate. Four downloaded clips, 216 frames, SHA and full decode verified. All 13 helper opacity tracks passed; nine frozen input hashes matched. Six of seven comparable local mean reversal indicators decreased; joining increased 1.9%, pressure p95 increased 14.4%. No claim zero visible flicker. Frontal view clears foreground pillar. R09 remains unapproved; no renderer edits or new render in this status check. EP001 and EP003 untouched.

## 2026-12-10 — R10 focused orbit and joint clarity
User requests continued quality improvements after R09 review, not approval of full episode. Independently rechecked R09 orbit, joining and pressure MP4 hashes/full decode and nine frozen inputs. Actual native hotspot triplets: joining arrow crosses roof lifting detail; pump arrow overlaps gasket edge; possible aliasing/flow confound, not proven flicker cause. R10 uses C2 speed plateau in original orbit windows, same endpoints; analytic peak speed 12.674 -> 10.333 units/s, angular 39.211 -> 30.910 deg/s, existing dock card positions retain zero projected action overlap. Strict new speed caps, original visibility/MAD thresholds unchanged. Fix two helper routes away from detail; replace overlapping gasket strips with single extruded ring per material. Six native proof windows including macro compression, five matched R09 comparisons. No change to R09, EP001, EP003, frozen voice, timeline or GLB. R10 not approved.

## 2026-12-11 — R10 full candidate request
Six R10 proof jobs passed, 312 independently verified native frames. Nine frozen input hashes verified. Orbit head MAD 8.423 vs R09 10.265, unchanged limit 10. Reviewed 18 decoded samples. Mean local reversal pressure -26.0%, joining -8.0%, side -3.4%, front unchanged, orbit +4.0%. Proof reel delivered in chat, 5.2s silent. Request full native R10 with unchanged renderer, 24 chunks and 3327 frames, original AAC packet hash, whole-video and local temporal screening. No approval, publication or engine promotion. EP001 and EP003 preserved.

## 2026-12-11 — R10 full candidate verified
Run 48699753684 succeeded: prepare, 24/24 render chunks and assembly. Artifact 16488524680 downloaded; MP4 SHA dc854faa5eabf906401427b6f9079183064609c8de81f7cd6d46882ddb0fbbe4 independently matched. 3327 frames, native 1080x1920/60fps, 55.45s video, 55.5s container; full video/audio decode and original audio packet hash matched. 13 helper opacity tracks passed; no blank or unplanned global luma candidates; eight intentional cuts. Local reversal screen covered 3309 triplets; inspected actual contact sheet and selected hotspot triplets. Fine transient striped edge visible at gasket frames 2248 and 2747; investigate geometry/material/depth, not definitive z-fighting. No final approval, no new render, no publication, no engine changes. Full-motion/audio editorial review remains open. EP001 preserved.

## 2026-12-14 — Knowledge & Production Sync activated in Production
Maul explicitly approves permanent cross-room protocol. Read all seven named files and radar README at pinned HEAD 5c2b3dc3578bc0e25d4fec12fc2943910fe15985. Catalog audit: 29 research candidates, 138 planned/unverified assets, nine proposals, one existing feedback; all IDs and forward/reverse links valid. 31 source-lock Git blobs and 80 EP001 input blobs match validated baseline. R11 run 48907416413: 568 rendered frames, 488 across eight passing jobs, joint temporal gate failed (mean +15.9%, p95 +36.1% vs R10); pressure passes (mean -0.62%, p95 +11.05%). Three downloaded clips, 256 frames, SHA/full decode verified; sampled hotspot crops show possible overlay confound; no definite cause. Opening frame 250 editorial estimate. Update feedback without erasing original observations. R12 pins knowledge SHA and reference IDs in knowledge-sync.json, removes only separate decorative guide mesh as controlled hypothesis, preserves R11 rubber/HUD/camera and frozen timeline/audio/GLBs. 128 native frames in joint/pump-wide proof, compare R10 and joint R11, no weakened thresholds. No automatic promotion, no full render or publication. R&D and production share GitHub, not chat state.
