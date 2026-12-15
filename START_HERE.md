# Mulai / lanjut MADEVERSE

## Baca urutannya

1. Baca [AGENTS.md](AGENTS.md), [ENGINE_LOCK.json](ENGINE_LOCK.json), dan [production/STATUS.json](production/STATUS.json).
2. Baca [episodes/registry.json](episodes/registry.json) dan manifest episode yang sedang dikerjakan.
3. Baca [docs/DECISIONS.md](docs/DECISIONS.md), lalu [docs/PRODUCTION.md](docs/PRODUCTION.md) untuk eksekusi.
4. Sebelum kandidat produksi baru, baca [Knowledge & Production Sync](research/sync/README.md), bank ide/aset, referensi dan feedback di HEAD terbaru. Catat SHA referensi yang dipakai.

**Lokasi kerja:** [studio/madeverse](https://github.com/Maulanahbb/SilidiStudio-Lab/tree/studio/madeverse). Periksa nama cabang sebelum mengedit. Checkout cabang ini di direktori terpisah dari pekerjaan channel lain.

**Baseline aktif:** MADEVERSE Hybrid 1.0.0. **Episode resmi terakhir:** MADEVERSE-001 / crane, disetujui Maul pada 9 Desember 2026. **Episode aktif:** 02 — terowongan bawah laut (immersed tube), preview sebelumnya ditolak Maul; R02 lengkap untuk pembanding; R03 bukti shot dan preroll tersedia; R04 diterima sebagai arah visual yang lebih baik (belum approval final), R05 proof Blender selesai, R06 dua motion proof selesai; R07 native lengkap terverifikasi, belum approval; R08 tujuh klip selesai (dry dock timeout sebelum render); R09 9/10 proof lulus; R10 lengkap technical pass; R11 8/9 proof lulus, joint regresi; R12 kandidat uji guide mesh melalui Knowledge & Production Sync, belum approval. Cek STATUS dan manifest. Baca `episodes/EP002-tunnel/episode.json`; Episode 01 tetap master.

## Prompt untuk chat baru

> Gunakan skill madeverse-production untuk melanjutkan MADEVERSE. Buka repository Maulanahbb/SilidiStudio-Lab, cabang studio/madeverse, lalu baca START_HERE.md, ENGINE_LOCK.json, production/STATUS.json, dan katalog episode. Gunakan Episode 01 crane yang sudah disetujui sebagai baseline. Kerjakan hanya produksi MADEVERSE. Pertahankan 1080×1920/60 fps, narasi Indonesia, dan callout objek–garis–bar teks yang posisinya variatif. Laporkan status nyata, lalu lanjutkan pekerjaan yang diminta.

Skill adalah petunjuk memilih source dan workflow. Skill tidak otomatis menyalin riwayat chat, menjalankan render di latar belakang, atau memberi akses akun baru.

## Cek cepat

```bash
git clone --single-branch --branch studio/madeverse https://github.com/Maulanahbb/SilidiStudio-Lab.git madeverse-studio
cd madeverse-studio
python3 tools/verify_workspace.py
python3 tools/prepare_episode.py --episode EP001-crane
cd engine/remotion
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install tsc -p tsconfig.crane.json
npx --no-install remotion bundle src/crane-index.tsx --out-dir=dist
```

Lihat PRODUCTION.md untuk preview dan render. Selalu gunakan props hasil prepare; default hardcoded renderer memiliki 3360 frame, sedangkan Episode 01 memakai **3380** frame hasil pengukuran suara.

## 14 Desember — berikutnya
EP002 R12 joint gate masih gagal; jangan anggap final. EP003 Cold Spray masuk preproduction, baca `episodes/EP003-coldspray/episode.json` dan `preproduction/v1/director.md`. Untuk kandidat baru gunakan header minimal (logo + MADEVERSE saja), lihat `brand/candidates/header-v1/manifest.json`. Tidak ada perubahan master historis atau engine. Baca registry untuk nomor slot berikutnya.

## Episode 03 R03 production
Candidate adapter and native proof workflow prepared from director v1. Check `episodes/EP003-coldspray/episode.json` and the R03 workflow before claiming measured voice, assets, or rendered MP4. Minimal header implemented in candidate; official logo and visual QA pending. EP002 remains a separate unresolved candidate.

## Episode 03 R03 full candidate
Recovery run 49316596646 all six motion proofs passed and sampled video independently verified. Full 3828-frame / 63.8s candidate requested from exact proof source and inputs, 32 chunks. See manifest, full workflow and proof-review.json; editorial review and official logo verification remain open.

## 15 Desember — EP004
EP003 R03 full candidate technical pass, actual review pending. EP004 catwalk R01 candidate from Radar 006, knowledge SHA be5a26ec4f3bb926d7d9f3d410f47da8fadcedf7. Read `episodes/EP004-catwalk/episode.json`, director and proof workflow. No claims full MP4 until actual render and QA verified.

## 15 Desember — arahan topik dan SFX
Utamakan topik umum yang mudah dikenali; baca `docs/EDITORIAL_DIRECTION.json` dan shortlist `docs/MAINSTREAM_TOPIC_QUEUE.json`. EP004 tujuh motion proof lulus; kandidat audio terukur SFX1 siap review, lihat `episodes/EP004-catwalk/audio-candidates/SFX1/sound-review.json`. Full video belum dibuat.

## 15 Desember — Ternyata gini
Maul replaces upper-left text with Ternyata gini, retains logo; hook -> spoken Ternyata gini... -> explanation. Read `docs/SCRIPTWRITER_BRIEF.md`, `docs/EDITORIAL_DIRECTION.json` and `brand/candidates/header-v2/manifest.json`. EP004 R02 revised script/director at preproduction/v2; actual VO/AV proof pending. Historic render and internal IDs unchanged.

## Prioritas topik 15 Desember — landmark/megaproject
Baca `docs/EDITORIAL_DIRECTION.json`, `docs/MAINSTREAM_TOPIC_QUEUE.json` (44 kandidat) dan `docs/SCRIPTWRITER_BRIEF.md`. Palm Jumeirah dan Great Wall diprioritaskan sebagai rekomendasi; slot 05 belum assigned. Tidak memicu render baru.

## 15 Desember — EP004 R03
R02 ditolak editorial oleh Maul (VO aneh dan opening terlalu statis). R03 kandidat action-first, pendekkan hook, track pekerja berjalan, orbit lebar dan aerial reveal, SFX sesuai gerak. Audisi suara M2/M4; bukan approval voice. Workflow proof native, aktual audio/video belum terverifikasi. Lihat manifest dan feedback.

## 16 Desember — EP005 Palm Jumeirah
Slot 05 assigned from latest editorial queue after Maul requests next content. Read `episodes/EP005-palm/episode.json`, preproduction/v1 and R01 proof workflow. Native proofs and measured F1 requested, actual video pending. No engine replacement or publication. Radial gate candidate archived separately.
