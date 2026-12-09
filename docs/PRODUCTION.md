# Produksi MADEVERSE

## Yang sudah bisa dijalankan

Replay Episode 01 dari source dan input yang diarsipkan. Renderer saat ini crane-specific. Tidak ada generasi ulang suara atau asset pada jalur replay.

Prasyarat: Node 22, npm, Python 3.11+, FFmpeg/ffprobe, browser Chromium yang didukung Remotion; runner tervalidasi asal memakai Ubuntu 24.04 + --gl=swangle. Gunakan package-lock.json yang disimpan. npm ci --ignore-scripts adalah instalasi yang dipakai pipeline asal.

## Perintah dari root repository

```bash
python3 tools/verify_workspace.py
python3 tools/prepare_episode.py --episode EP001-crane
(cd engine/remotion && npm ci --ignore-scripts --no-audit --no-fund)
(cd engine/remotion && npx --no-install tsc -p tsconfig.crane.json)
(cd engine/remotion && npx --no-install remotion bundle src/crane-index.tsx --out-dir=dist)
python3 tools/production.py smoke --sample validation
```

Validation hanya memeriksa sampel untuk membuktikan migrasi source bisa dirender. Untuk preview seluruh callout:

```bash
python3 tools/production.py smoke --sample all
```

Render native dibagi enam bagian; lihat matrix.json. Chunk dapat dijalankan satu per satu:

```bash
python3 tools/production.py chunk --part 01
```

Jalankan 01 sampai 06, kemudian `python3 tools/production.py assemble --chunks render-output/checkpoints`. Untuk checkpoint yang diunduh dari Actions gunakan direktori render-output/downloads. Penggabungan harus memakai voice-mix.m4a asli, copy audio, memverifikasi hash paket audio, total 3380 frame, 1080×1920/60fps, dan decode penuh. QA temporal tidak menggantikan review video/suara.

## GitHub Actions

- **MADEVERSE Validate**: berjalan pada perubahan cabang studio/madeverse untuk mengecek manifest, TypeScript, mekanika dan render sampel.
- **MADEVERSE Render**: khusus preview/final yang diminta. Request awal mode none sehingga pembentukan ruang ini tidak merender ulang seluruh episode.

Untuk meminta preview/final yang sudah diizinkan:

```bash
python3 tools/production.py request --mode preview --episode EP001-crane
# atau --mode final
git add production/render-request.json
git commit -m "madeverse: request EP001 preview"
git push origin studio/madeverse
```

workflow_dispatch juga tersedia dalam YAML, tetapi tombol manual GitHub dapat mensyaratkan workflow ada di default branch. Jalur push render-request di cabang ini tetap menjadi cara yang didokumentasikan; tidak perlu memindahkan workflow ke cabang channel lain.

## Batas dan pemulihan

- Asset + input + plan kini berada di episodes/EP001-crane. Semua checksum wajib lulus; jangan memulihkan dari commit/MP4 yang berbeda hanya karena namanya mirip.
- Frozen props/detail-props menjadi sumber panjang video. Default renderer 3360 tidak cocok dengan timeline EP001 3380.
- Procedural rigid-body cache hanya contact proxy; bukan analisis struktur crane.
- TTS Episode 01 adalah F1 Indonesia, Supertonic revision aafc6e32416a594460b32413efc49d7fe4ce6d46, atempo1.0, 44.1kHz mono. Hindi/English/M1/default30fps dari engine lain bukan fallback yang diizinkan.
- Input/sumber di Git tahan lama selama branch dipertahankan. Artifact render Actions tetap punya retention; segera simpan MP4 final beserta hash ke penyimpanan yang tahan lama setelah render selesai.
- SHA MP4 replay bisa berbeda karena encoding/runtime meskipun source sama. Jangan menandai file baru sebagai exact approved master hanya berdasarkan tampilannya.

## Source authoring

engine/remotion/lab berisi generator Blender, PolyHaven asset acquisition, physics cache, TTS/alignment, planner dan QA yang berasal dari produksi asli. Nama file monas_voice_lock.json dan MonasWorld.tsx adalah legacy reuse; keduanya adalah salinan lokal yang dibekukan. Tidak ada import live dari branch atau engine channel lain.

Planner varied memakai authoring-reference/connected di episode ini. Planner tersebut khusus crane; episode baru memerlukan anchor/occlusion/route plan baru, timeline baru dan bukti fakta baru. Tidak otomatis menjadi compiler semua topik.
