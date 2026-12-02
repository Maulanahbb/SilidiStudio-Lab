# 🏗️ Planning Upgrade Framework `siliditahu-studio` (v13 — Multi-Style 2D/3D, Watch QA, & REAS)

> **Referensi Inspirasi:** Video Goretska AI (*"How I Make ANY Style of Viral 3D Shorts with Antigravity for Free"*) — menggabungkan **Three.js Skills**, **Shot Director**, **Watch**, **REA Video**, **Webapp Testing**, dan metode **REAS (*Reverse Engineer Any Style*)**.
> **Prinsip Utama:** Mempertahankan seluruh keunggulan core engine `stickman-video` saat ini (**44.1kHz procedural SFX harmonik C minor**, *auto-duck* BGM, Gemini/Edge TTS + `anchorWord`, `loudnorm -14 LUFS`, `SkinConfig`, `qa.ts`) sambil memperluas kapabilitasnya ke **Visual Watch QA, Import Audio AI Studio Otomatis, Shot Director 2.5D/3D, Ekspansi `lidi-3d` (Three.js + `@remotion/three` + Blender GLB), dan REAS Style Blueprint**.
> **Status:** **Draft Planning (Menunggu Persetujuan User sebelum implementasi kode)**

---

## 0. Peta Komparasi: Engine Saat Ini vs Target v13

| Komponen | Kondisi Saat Ini (`v12`) | Target Upgrade (`v13`) |
|---|---|---|
| **Audio AI Studio (`audioMentah/`)** | Split & clause-alignment dilakukan dengan script ad-hoc per episode. | Perintah resmi **`import-raw-audio.ps1`** otomatis memotong `audioMentah/*.wav` per paragraf, menormalisasi `44.1kHz` mono `-14 LUFS`, mengisi `tts-manifest.json`, dan menyelaraskan kata per segmen bicara. |
| **QA Visual (`qa.ts`)** | Validasi metadata, audio, `anchorWord`, durasi, LUFS; inspeksi frame masih manual. | Tambah **`watch-qa.ps1`** (terinspirasi skill *Watch*): ekstrak otomatis grid frame kunci tiap scene (`contact sheet`) + cek `blackdetect` FFmpeg sebelum render final 1080p. |
| **Kamera & Penyutradaraan** | `CameraRig.tsx` 2D/2.5D (`scale/translate/rotate`, 4-plane parallax). | Grammar **`Shot Director`** + dukungan kamera 3D koordinat `(x, y, z)` (`orbit`, `dolly`, `truck`, `rack_focus`, `fov`) serta *safe-zone guard* agar kartu atas tidak terpotong. |
| **Engine 3D (`lidi-3d`)** | Belum ada; baru direncanakan di `README.md` dan `SKILL.md`. | Skill baru **`.agents/skills/lidi-3d/`** berbasis **`@remotion/three` + `three` + `@react-three/fiber` v9** + dukungan aset `.glb` (Blender MCP) untuk gaya *Rick's Clips 3D* & *Vox/Fern 3D*. |
| **Kloning Gaya (`REAS`)** | 4 skin 2D (`lidi`, `detektif`, `brutal`, `glass`). | Template **`REAS` Blueprint** untuk membedah gaya video referensi (pacing cut, palet, pencahayaan, tipografi) menjadi preset skin baru tanpa mengulang dari nol. |

---

## 1. Fase 1 — Fondasi Workflow & Director QA (Prioritas Utama)

Fase ini langsung meningkatkan kecepatan dan kualitas produksi baik untuk seri 2D (*Arsip Kasus*, *AI & Ngoding*) maupun `lidi-3d` nantinya.

### 1.1 `import-raw-audio` Otomatis untuk `audioMentah/`
- **File Baru:**
  - `assets/remotion-project/src/pipeline/import-raw-audio.ts`
  - `.agents/skills/stickman-video/scripts/import-raw-audio.ps1`
- **Alur Kerja:**
  1. Terima argumen `--input <audioMentah/file.wav> --scenes <public/scenes_*.json> [--voice Charon] [--min-silence 0.85]`.
  2. Gunakan `ffmpeg silencedetect` untuk menemukan jeda antar-scene (jumlah jeda terpanjang = `scenes.length - 1`, dengan fallback pemetaan `--cuts` JSON bila dibutuhkan).
  3. Potong & standarkan tiap segmen memakai filter FFmpeg identik dengan `tts_provider.py` (`silenceremove`, `highpass=80`, EQ vokal `220Hz` & `3100Hz`, `loudnorm=I=-14:TP=-1.0:LRA=11`, `44.1kHz` mono `pcm_s16le`).
  4. Hitung `cacheKey` sesuai `src/lib/cache.ts`, simpan `.wav` + `.meta.json` di `output/audio/`, dan perbarui `tts-manifest.json` tanpa menghapus cache episode lain.
  5. Jalankan **Clause-Aware Alignment**: deteksi jeda internal (`silencedetect` `d=0.32`) pada tiap WAV scene lalu petakan klausa tanda baca (`...`, `?`, `!`, `.`, `,`) ke segmen bicara nyata → tulis `output/alignment/{scene_id}.json`.
- **Risiko & Mitigasi:** Jika pembicara menggabungkan 2 kalimat tanpa jeda cukup panjang, script menampilkan log pemetaan klausa vs segmen bicara dan menerima override manual `clauseSpans` opsional.

### 1.2 `watch-qa` — Audit Visual Otomatis (Terinspirasi Skill `Watch`)
- **File Baru / Edit:**
  - `assets/remotion-project/src/pipeline/watch-qa.ts`
  - `.agents/skills/stickman-video/scripts/watch-qa.ps1`
  - Integrasi opsional `--watch` di `qa.ts`
- **Fungsi Utama:**
  1. Membaca `src/generated/video-props.json` + MP4 preview/final hasil render.
  2. Mengekstrak **3 frame per scene** (`+0.3s` awal beat, tengah scene, dan `-0.5s` sebelum akhir/klimaks) ke `output/watch/<slug>/`.
  3. Menggabungkan semua frame menjadi **1 gambar Contact Sheet berlabel `scene_id + timestamp`** (`output/final/<slug>_watch_grid.jpg`) untuk inspeksi visual cepat oleh agen/user sebelum render 1080p.
  4. Menjalankan `ffmpeg -vf blackdetect=d=0.15:pix_th=0.10` untuk memastikan tidak ada *black frame* akibat error rendering WebGL/canvas.

### 1.3 Upgrade `Shot Director` & Safe-Zone Kamera
- **File Baru / Edit:**
  - `.agents/skills/stickman-video/references/shot-director.md`
  - `assets/remotion-project/src/components/CameraRig.tsx`
  - `assets/remotion-project/src/types/scene.ts`
  - `assets/remotion-project/src/pipeline/qa.ts`
- **Perbaikan Teknis:**
  1. **Safe-Zone `MediaDock` / `HeroCard`:** Saat `shotType` adalah `"two_shot"` atau `"medium"` pada `focusTarget: "center"` di rasio `9:16`, batasi `targetY` atau skala zoom agar `MediaDock` (`y: 148`) tidak terpotong di tepi atas layar (pelajaran langsung dari inspeksi Kasus #004).
  2. **Aturan Pacing `Shot Director`:** Tambah pemeriksaan lunak/peringatan di `qa.ts` jika satu beat kamera bertahan `> 4.5 detik` tanpa perubahan gerak/fokus, serta dokumentasikan pola transisi *match-cut*, *reaction cut*, dan *reveal zoom* di `shot-director.md`.
  3. **Ekstensi Skema Kamera:** Tambah field opsional di `CameraShotSchema` (`fov`, `cameraMode`, `target3d`, `cameraPos3d`, `easing`) agar backward-compatible untuk 2D dan siap dipakai di `lidi-3d`.

---

## 2. Fase 2 — Ekspansi `lidi-3d` (Three.js + `@remotion/three` + Blender GLB)

Fase ini mengaktifkan konsep `lidi-3d` untuk video bergaya *Rick's Clips* (3D stickman story), *Vox/Fern* (diorama 3D edukasi), maupun hybrid scene 3D di dalam video 2D.

### 2.1 Struktur Skill Modular
- **Folder Baru:** `.agents/skills/lidi-3d/`
  - `SKILL.md` — panduan konsep 3D, preset pencahayaan *three-point lighting*, dan pemanggilan wrapper core di `stickman-video/scripts/` (`--scenes public/scenes_3d_*.json`).
  - `references/threejs-remotion-rules.md` — aturan wajib **deterministik berbasis `useCurrentFrame()`**:
    - **DILARANG** memakai `useFrame((_, delta) => ...)` untuk animasi posisi/rotasi (menyebabkan jitter/desync saat multi-thread rendering di Remotion!).
    - Semua transform, walk cycle, rotasi, partikel, dan posisi kamera harus dihitung murni dari `frame`, `fps`, `POSES`, dan `interpolate()` / `spring()`.
    - Seluruh material/geometri memakai `useMemo` dan dibersihkan rapi agar memori headless Chrome tetap stabil.

### 2.2 Dependensi & Verifikasi WebGL Windows
- **Update `assets/remotion-project/package.json`:**
  - `@remotion/three`: `"4.0.547"` (wajib sama dengan versi `remotion: "4.0.547"`).
  - `three` + `@types/three` (rilis stabil modern `r170+`).
  - `@react-three/fiber`: **`^9.x`** *(kritis: project menggunakan `react: "19.3.1"`, sehingga R3F v8 akan konflik peer-dependency; wajib R3F v9!)*.
- **Update `render-cli.ts` (`resolveWindowsBrowserFlag`):**
  - Deteksi otomatis apakah `scenes` memiliki `layoutStyle === "three_d"`.
  - Jika mode 3D aktif di Windows: tambahkan `--gl=angle` (fallback `--gl=swangle` jika GPU headless bermasalah) dan uji *concurrency* aman (`1x–2x`) agar tidak kehabisan VRAM/konteks WebGL.

### 2.3 Komponen 3D Core (`assets/remotion-project/src/components/three/`)
- **`ThreeStage.tsx`:**
  - Membungkus `<ThreeCanvas width={width} height={height}>` dari `@remotion/three`.
  - Mengatur *skybox / cyclorama* berwarna selaras `SkinConfig` (mis. biru malam `#060b19` + lantai refleksi halus untuk gaya *detektif*, atau cerah matte *Rick's Clips*).
  - Menggerakkan `<PerspectiveCamera />` secara deterministik mengikuti `cameraShots` (`orbit`, `dolly`, `truck`, `crane`, `lookAt` ke karakter atau prop target).
- **`Stickman3D.tsx`:**
  - Karakter **Si Lidi 3D** berbasis sendi hierarkis (`hip → torso → head`, `shoulder → elbow → hand`, `hip → knee → foot`) yang **membaca langsung sudut `POSES` dari `src/lib/poses.ts`**! Artinya semua aksi yang sudah ada (`walk`, `think`, `point`, `shocked`, `yawn`, `suppress_yawn`, `wave`) langsung bekerja di 3D!
  - Topi `deerstalker` 3D, kacamata/mata ekspresif, jaket warna `#d97706`, dan bayangan lantai real-time (`castShadow` / `receiveShadow`).
- **`DioramaProps3D.tsx` & `GlbAssetLoader.tsx`:**
  - Prop 3D prosedural: bola dunia (*Vox* style), grafik bar 3D naik-turun, meja & monitor, kaca pembesar 3D, partikel 3D.
  - Loader `.glb` ringan (`public/models/*.glb`) sehingga **Blender MCP** yang sudah terpasang di workspace dapat dipakai membuat model custom kompleks (mis. otak 3D anatomis, gedung, kendaraan) lalu dimasukkan ke scene Remotion 3D!
- **Integrasi `Scene.tsx`:**
  - Tambah `layoutStyle: "three_d"` di `SceneInputSchema` (`src/types/scene.ts`).
  - Di `Scene.tsx`, bila `scene.layoutStyle === "three_d"`, render `<ThreeStage>` sambil tetap mempertahankan `<CaptionOverlay />` (di lapisan paling atas, `0x transform`), `sfxEvents`, `autoSfxEvents`, `bgm`, dan `VfxLayer`!

---

## 3. Fase 3 — `REAS` (*Reverse Engineer Any Style*) & Perpustakaan Gaya

Mengadopsi ide **REAS** + **`REA Video`** agar kamu bisa meniru/mengadaptasi gaya visual channel apa pun secara legal, orisinal, dan konsisten:

- **File Baru:** `.agents/skills/stickman-video/references/reas-blueprint.md`
- **Alur Kerja `REAS` (`5 Langkah`):**
  1. **Ekstrak Referensi:** Ambil 6–10 frame contoh + kurva ritme cut dari video referensi (`ffmpeg`).
  2. **Analisis 5 Dimensi Gaya:**
     - *Pacing:* durasi rata-rata per shot (mis. `1.8–2.8 dtk` ala *Rick's Clips* vs `4–6 dtk` ala *Vox*).
     - *Palet & Pencahayaan:* warna latar, aksen, rasio kontras, tipe bayangan (*flat hard shadow* vs *soft 3D rim light*).
     - *Komposisi 9:16:* proporsi karakter vs kartu infografis vs ruang caption.
     - *Tipografi & Caption:* gaya font, ketebalan stroke, posisi Y, animasi pop.
     - *Audio Cadence:* kepadatan SFX per 10 detik, karakter BGM.
  3. **Kompilasi ke Preset Skin (`src/skins/`):**
     - Contoh preset baru yang siap dibuat:
       - `rick_3d` (karakter 3D stickman ekspresif, warna cerah kontras tinggi, cut cepat, kamera orbit/zoom dinamis).
       - `vox_doc` (diorama kertas/3D matte, palet hangat krem-navy-merah editorial, peta/grafik beranimasi, kamera dolly tenang).
       - `zelva_retro` (2.5D retro cartoon *thick ink line*, tekstur grain halus, palet pastel vintage).
  4. **Validasi Pilot 10 Detik:** Render klip uji 10 detik + jalankan `watch-qa.ps1` untuk mencocokkan *feel* visual sebelum membuat episode penuh.

---

## 4. Urutan Eksekusi & Kriteria Lulus (Checklist)

| Tahap | Lingkup Pekerjaan | Kriteria Lulus (Verification Gate) |
|---|---|---|
| **Tahap 1** | `import-raw-audio.ps1` + `watch-qa.ps1` + `shot-director.md` + Safe-zone `CameraRig` | `npm run lint` lolos; `import-raw-audio.ps1` sukses memproses `audioMentah/audio 04.wav` menjadi 6 WAV + alignment akurat; `watch-qa.ps1` menghasilkan `*_watch_grid.jpg` + `blackdetect` pass. |
| **Tahap 2** | Install `@remotion/three`, `three`, `@react-three/fiber@^9` + uji WebGL Windows + bangun `lidi-3d` (`ThreeStage`, `Stickman3D`, `DioramaProps3D`) | Render test 5 detik (`1080×1920 @ 30fps`) dengan Chrome headless sukses tanpa *black frame*; `Stickman3D` berjalan deterministik sesuai `POSES`; lolos `qa.ps1` & `watch-qa.ps1`. |
| **Tahap 3** | `reas-blueprint.md` + minimal 1 preset gaya baru (`rick_3d` atau `vox_doc`) + integrasi `Blender MCP` `.glb` opsional | 1 klip pilot end-to-end ter-render bersih, `-14 LUFS`, dan lolos inspeksi visual `watch-qa`. |
