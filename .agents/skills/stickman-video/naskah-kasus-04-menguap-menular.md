# 🎬 Naskah & Planning Produksi: Arsip Kasus #004 — "Kenapa Menguap Bisa Menular?!"

> **Channel:** `@siliditahu` · **Seri:** Arsip Kasus `#004` (lanjutan `#001 Doorway Effect`, `#002 Bangun Jam 3 Pagi`, `#003 Earworm`)
> **Skin:** `detektif` · **Bahasa:** Indonesia (`id`) · **Rasio:** `9:16` (`1080×1920`, `layoutStyle: "cinematic_full"`)
> **Target Durasi:** `55 detik` (`~54–56 dtk` aktual, `30 fps`) · **Jumlah Scene:** `6 scene` (`scene_01`–`scene_06`)
> **Total Teks Bersih:** `136 kata` / `909 karakter` (kalibrasi presisi mengacu Kasus #003: `135 kata` = `54.5 detik`)
> **Status:** **Draft Planning (Menunggu Persetujuan Checkpoint 1 sebelum edit kode, generate gambar/TTS, & render)**

---

## 0. Spesifikasi Teknis & Konfigurasi `meta` (`scenes_kasus_04_menguap.json`)

| Parameter | Nilai Rencana | Catatan Implementasi |
|---|---|---|
| **Target File JSON** | `assets/remotion-project/public/scenes_kasus_04_menguap.json` | Bisa dijalankan via `--scenes public/scenes_kasus_04_menguap.json` (atau disalin ke `public/scenes.json` setelah mengarsipkan Kasus #003 ke `public/archive/`). |
| **Skin & Karakter** | `detektif` (`Si Lidi`, `deerstalker`, `#d97706`) | Menggunakan `src/skins/detektif.ts` (palet biru malam + emas, `spotlight`, kartu evidence). |
| **Voice TTS** | Utama: Gemini `Charon` · Cadangan: Edge-TTS `id-ID-ArdiNeural` | Dipilih `Charon` (bariton berat-mantap khas investigasi misteri, diarahkan agar tetap lincah, akrab, dan tidak kaku via `meta.tts_style`). |
| **BGM & Audio Mix** | `bgm_noir_mystery`, `volume: 0.055`, `audio_tempo: 1.0` | Sama persis dengan `public/scenes.json` (Kasus #003) agar narasi jernih dan BGM *auto-duck* halus. |
| **Caption** | `karaoke` | Dirender di luar `CameraRig` & `VfxLayer` (`0x transform`). |
| **Thumbnail (`9:16` Center-Safe)** | `ARSIP KASUS #004` · `"MENGUAP KOK NULAR?!"` | Highlight: `"KOK NULAR?!"`, stamp: `"TERUNGKAP"`, prop baru: `"yawn_contagion_case"`, action: `"yawn"` / `"shocked"`. |

---

## 1. Struktur Cerita & Verifikasi Fakta Ilmiah

| Aspek Sains | Fakta Terverifikasi untuk Naskah | Sumber Rujukan |
|---|---|---|
| **Prevalensi & Pemicu** | Sekitar **45–60% orang** rentan tertular menguap; bahkan mendengar/membaca/memikirkan kata menguap bisa memicu refleks. | Robert Provine (UMBC) |
| **Bantah Mitos + Fungsi Asli** | Menguap bukan sekadar "kurang oksigen", melainkan mekanisme **pendingin suhu otak (*brain cooling*)** untuk menjaga kewaspadaan. | Andrew C. Gallup & Gordon G. Gallup Jr. (2007) |
| **Mekanisme Saraf** | Melihat orang menguap memicu **neuron cermin (*mirror neurons*)** yang otomatis meniru gerakan rahang (*motor resonance*). | Neurosains sosial & sistem neuron cermin |
| **Bias Empati & Sosial** | Penularan paling cepat dan sering terjadi ke **keluarga & teman dekat** dibanding orang asing; anak `< 4–5 tahun` umumnya belum tertular, sementara hewan sosial seperti **anjing** (studi menunjukkan ~50–72%) bisa ikut tertular. | Ivan Norscia & Elisabetta Palagi (2011, *PLOS ONE*); studi anjing (Birkbeck College) |
| **Fungsi Evolusi** | Menyinkronkan tingkat kewaspadaan dalam satu kelompok (*group vigilance*). | Gordon Gallup dkk. |
| **Trik Anti-Ketularan** | Eksperimen menunjukkan **bernapas lewat hidung (*nasal breathing*)** menurunkan penularan menguap dari **~48% menjadi 0%** (kompres dingin dahi turun ke **9%**). | Andrew C. Gallup & Gordon G. Gallup Jr. (2007, *Evolutionary Psychology*) |

---

## 2. Breakdown Naskah, Visual, Kamera, & Audio per Scene

> **Aturan Pipeline yang Dijaga:**
> - Setiap scene (`>= 4s`) memiliki **3 beat `cameraShots`** dinamis (bebas `wide` statis beruntun).
> - Setiap `sfxEvents`, `vfx`, `cameraShots` transisi, dan `visualCues` diikat via **`anchorWord`** yang pasti ada di `words` hasil alignment.
> - Zona atas `9:16` memakai **MediaDock foto/ilustrasi + SVG animasi bergerak (`CinematicCanvas.tsx`)**, zona tengah karakter **Si Lidi**, zona bawah **caption karaoke**.

### Scene 4.1 (`scene_01`) — Hook Eksperimen Interaktif & Statistik (~8.5 dtk · 23 kata · 151 karakter bersih)
- **Background:** `archive_vault` · **Cinematic Scene:** `case004_01_trigger` · **Transisi:** `pop` → `whip_pan_right`
- **Karakter (2 Stickman di Panggung):**
  - `figuran` (`x: 0.70`, `facing: "left"`, `hat: "none"`, `outfit_color: "#0284c7"`): memulai aksi `yawn` saat `"lihat orang"`.
  - `lidi` (`x: 0.32`, `facing: "right"`, `hat: "deerstalker"`, `outfit_color: "#d97706"`): `think` → ketularan `yawn` (`expression: "tired"`) saat `"ikut kebuka"` → `shrug` (`expression: "surprised"`) saat `"hampir separuh"`.
- **Visual & VFX (`MediaDock` + SVG):**
  1. `yawn_trigger` (`"lihat orang"`): Foto `person_yawning.jpg` + banner `TES TAHAN NGUAP!` + `spotlight_focus` kuning.
  2. `contagion_wave` (`"ikut kebuka"`): Gelombang sinyal penularan `evolvePath` melesat dari karakter kanan ke Si Lidi + `shockwave_ring` merah.
  3. `population_yawn` (`"hampir separuh"`): Kartu survei 10 siluet kepala (`45–60% ORANG TERTULAR!`) + ikon gelombang suara saat `"kata menguap"` + `energy_sparks`.
- **Kamera (3 Beat):** `two_shot` `"center"` (`push_in`) → `zoom_burst` `closeup` `"lidi"` (`dutch_tilt`, `shakeOnSfx` di `"ikut kebuka"`) → `wide` `"center"` (`pull_out` di `"hampir separuh"`).
- **Audio (`sfxEvents`):** `ui_beep_timer` (`"Tahan"`) → `yawn_sigh_wave` (`"lihat orang"`) → `synapse_hit` (`"ikut kebuka"`) → `pop_bubble` (`"hampir separuh"`) → `ding_chord` (`"kata menguap"`).

> "[curious] Tahan ya... begitu lihat orang menguap lebar, mulutmu ikut kebuka nggak? Tenang, hampir separuh orang tertular, bahkan cuma dari mendengar kata menguap!"

---

### Scene 4.2 (`scene_02`) — Bantah Mitos Oksigen & Teori Pendingin Otak (~9.2 dtk · 23 kata · 158 karakter bersih)
- **Background:** `lab` · **Cinematic Scene:** `case004_02_cooling` · **Transisi:** `whip_pan_right` → `zoom_in_cut`
- **Karakter:** `lidi` (`think` → `shocked` → `point`)
- **Visual & VFX (`MediaDock` + SVG):**
  1. `myth_oxygen` (`"kurang oksigen"`): Kartu mitos `MITOS: KURANG O₂` dicoret silang merah besar (`glitch_flash` merah).
  2. `gallup_portrait` (`"Andrew Gallup"`): MediaDock potret **Dr. Andrew Gallup** + `spotlight_focus` emas.
  3. `brain_cooling` (`"mendinginkan suhu"`): Termometer & otak dengan bilah suhu turun dari merah `PANAS` ke biru sejuk `COOLING ✓` + aliran udara sejuk (`energy_sparks` cyan + `bokeh_particles`).
- **Kamera (3 Beat):** `wide` `"center"` (`pan_track`) → `zoom_burst` `medium` `"diagram_top"` (`"Andrew Gallup"`) → `insert_prop` `"diagram"` (`push_in`, `shakeOnSfx` di `"mendinginkan suhu"`).
- **Audio (`sfxEvents`):** `dossier_flip` (`at: 0.04`) → `error_buzz` (`"kurang oksigen"`) → `camera_shutter` (`"Andrew Gallup"`) → `cooling_breeze` + `sparkle_chime` (`"mendinginkan suhu"`).

> "Banyak yang kira menguap itu tanda kurang oksigen. [surprised] Padahal riset Andrew Gallup membuktikan, menguap justru berfungsi mendinginkan suhu otak yang mulai kepanasan!"

---

### Scene 4.3 (`scene_03`) — Pelaku Utama: Neuron Cermin (*Mirror Neurons*) (~8.8 dtk · 22 kata · 137 karakter bersih)
- **Background:** `mind_shadow` · **Cinematic Scene:** `case004_03_mirror` · **Transisi:** `zoom_in_cut` → `flash_cut`
- **Karakter:** `lidi` (`think` → `yawn` → `shocked`)
- **Visual & VFX (`MediaDock` + SVG):**
  1. `eye_scan` (`"melihat orang"`): MediaDock `person_yawning.jpg` dipindai sinar `laser_sweep` cyan (`OBSERVASI VISUAL`).
  2. `mirror_neurons` (`"neuron cermin"`): MediaDock `mirror_neurons.jpg` + dua siluet otak berhadapan dihubungkan sinyal pulsa `evolvePath` + ikon `Brain` (`synapse_hit` + `shockwave_ring` kuning).
  3. `auto_mimic` (`"meniru gerakan"`): Indikator `AUTO-REFLEKS RAHANG ✓` menyala serempak (`speed_lines`).
- **Kamera (3 Beat):** `medium` `"diagram_top"` (`"melihat orang"`) → `zoom_burst` `insert_prop` `"diagram"` (`"neuron cermin"`, `shakeOnSfx`) → `closeup` `"lidi"` (`dutch_tilt`, `dofBlur` di `"tanpa kamu"`).
- **Audio (`sfxEvents`):** `flashlight_click` (`"melihat orang"`) → `data_riser_hit` + `synapse_hit` (`"neuron cermin"`) → `yawn_sigh_wave` (`"meniru gerakan"`) → `click_snap` (`"sadari"`).

> "[curious] Lalu kenapa bisa nular? Saat melihat orang menguap, neuron cermin di otak langsung meniru gerakan itu secara otomatis tanpa kamu sadari!"

---

### Scene 4.4 (`scene_04`) — Faktor Empati: Keluarga, Balita, & Anjing (~10.0 dtk · 24 kata · 162 karakter bersih)
- **Background:** `archive_vault` · **Cinematic Scene:** `case004_04_empathy` · **Transisi:** `flash_cut` → `whip_pan_left`
- **Karakter:** `lidi` (`point` → `think` → `laugh`)
- **Visual & VFX (`MediaDock` + SVG):**
  1. `norscia_portrait` (`"Ivan Norscia"`): MediaDock potret **Dr. Ivan Norscia** (`spotlight_focus` pink/emas).
  2. `empathy_rings` (`"keluarga atau teman"`): Target lingkaran konsentris `KELUARGA (Tercepat) → TEMAN → ORANG ASING` dengan ikon `Heart` / koneksi menyala (`light_rays`).
  3. `toddler_vs_dog` (`"balita belum"` & `"anjing bisa"`): Split card `BALITA < 4 THN: ✗ BELUM` vs `ANJING: ✓ BISA TERTULAR (50–72%)` + MediaDock berganti ke foto `dog_yawning.jpg` + `impact_burst`!
- **Kamera (3 Beat):** `medium` `"diagram_top"` (`"Ivan Norscia"`) → `zoom_burst` `insert_prop` `"diagram"` (`"keluarga atau teman"`) → `wide` `"center"` (`pull_out`, `shakeOnSfx` di `"anjing bisa"`).
- **Audio (`sfxEvents`):** `camera_shutter` (`"Ivan Norscia"`) → `magnet_attract` (`"keluarga atau teman"`) → `huh_slide` (`"balita belum"`) → `boing_spring` + `sparkle_chime` (`"anjing bisa"`).

> "[excited] Uniknya, riset Ivan Norscia membuktikan menguap paling cepat menular ke keluarga atau teman dekat! Karena dipicu empati, balita belum tertular... tapi anjing bisa!"

---

### Scene 4.5 (`scene_05`) — Alasan Evolusi: Sinkronisasi Kewaspadaan Kelompok (~8.2 dtk · 20 kata · 141 karakter bersih)
- **Background:** `night_sky` · **Cinematic Scene:** `case004_05_vigilance` · **Transisi:** `whip_pan_left` → `zoom_out_cut`
- **Karakter:** `lidi` (`look_up` → `point`)
- **Visual & VFX (`MediaDock` + SVG):**
  1. `evolution_pack` (`"sisi evolusi"`): Ilustrasi siluet 4 anggota kelompok di bawah langit malam (`bokeh_particles`).
  2. `group_sync` (`"menyamakan kondisi"`): Gelombang radar kuning menyebar dari anggota #1 ke seluruh kelompok melalui jalur `evolvePath` (`charge_up`).
  3. `alert_sync` (`"ikut sinkron"`): Seluruh indikator menyala hijau-emas serempak `KEWASPADAAN KELOMPOK SINKRON ✓` (`light_rays` + `shockwave_ring`).
- **Kamera (3 Beat):** `wide` `"center"` (`pov_look_up`, `tilt_up`) → `zoom_burst` `insert_prop` `"diagram"` (`"menyamakan kondisi"`) → `closeup` `"diagram_bottom"` (`"ikut sinkron"`, `shakeOnSfx`).
- **Audio (`sfxEvents`):** `wind_ambient` / `brainwave_hum` (`"sisi evolusi"`) → `charge_up` (`"menyamakan kondisi"`) → `completion_chime_100` (`"ikut sinkron"`).

> "Dari sisi evolusi, efek menular ini menyamakan kondisi otak satu kelompok. Satu anggota waspada atau mengantuk, semuanya langsung ikut sinkron!"

---

### Scene 4.6 (`scene_06`) — Solusi Napas Hidung & Penutup Kasus (~9.6 dtk · 24 kata · 160 karakter bersih)
- **Background:** `office` · **Cinematic Scene:** `case004_06_close` · **Transisi:** `zoom_out_cut` → `none`
- **Karakter:** `lidi` (`suppress_yawn` → `point` → `wave`)
- **Visual & VFX (`MediaDock` + SVG):**
  1. `meeting_hold` (`"pas rapat"`): Suasana kantor/rapat (`office`), Si Lidi menahan nguap + MediaDock `nasal_breathing.jpg`.
  2. `nasal_shield` (`"bernapas lewat hidung"`): Diagram aliran udara biru sejuk masuk hidung mendinginkan otak + meteran turun drastis **`48% → 0% PENULARAN!`** + `confetti_burst` hijau (`"nol persen"`).
  3. `case_closed` (`"Kasus nomor"`): Stempel merah-emas ikonik **`KASUS DITUTUP!`** + **`ARSIP KASUS #004 · @SILIDITAHU`** (`impact_burst` + `confetti_burst`).
- **Kamera (3 Beat):** `medium` `"lidi"` (`dutch_tilt`, `push_in`) → `zoom_burst` `insert_prop` `"diagram"` (`"bernapas lewat hidung"`, `shakeOnSfx`) → `wide` `"center"` (`static`, `shakeOnSfx` di `"Kasus nomor"`).
- **Audio (`sfxEvents`):** `clock_tick` (`"pas rapat"`) → `cooling_breeze` (`"bernapas lewat hidung"`) → `completion_chime_100` (`"nol persen"`) → `stamp_thud` (`"Kasus nomor"`) → `noir_sting_resolve` + `confetti_pop` (`"resmi ditutup"`).

> "[excited] Mau nahan biar nggak ketularan pas rapat? Riset Gallup membuktikan: bernapas lewat hidung memangkas penularan hingga nol persen! Kasus nomor empat... resmi ditutup!"

---

## 3. Rencana Upgrade Engine & Daftar Aset Baru (Tahap Implementasi)

Setelah naskah di atas disetujui (**Checkpoint 1**), berikut perubahan terukur di `assets/remotion-project/` yang diperlukan:

| Modul / Folder | Perubahan / Aset Baru | Keterangan |
|---|---|---|
| **1. Pose & Aksi Karakter** | `src/types/scene.ts`, `src/lib/poses.ts`, `src/lib/actions.ts`, `src/components/Stickman.tsx`, `src/compositions/Scene.tsx` | Tambah `ActionName`: `"yawn"` (kepala mendongak ringan, mulut menguap oval animasi halus, mata `tired`) dan `"suppress_yawn"` (tangan menutup/menahan mulut saat rapat). Pastikan di `Scene.tsx` ketika ada 2 karakter (`scene_01`), `lidi` tetap sinkron bicara atau animasi mulut `yawn` memprioritaskan pose menguap. |
| **2. Gambar MediaDock** | `public/images/case04/` (7 file JPG) | Generate/siapkan: `person_yawning.jpg`, `brain_thermometer.jpg`, `andrew_gallup.jpg`, `mirror_neurons.jpg`, `ivan_norscia.jpg`, `dog_yawning.jpg`, `nasal_breathing.jpg`. |
| **3. Canvas Scene Kasus 4** | `src/components/CinematicCanvas.tsx` | Refactor `Case03MediaDock` menjadi `CaseMediaDock` reusable, lalu implementasikan 6 scene `case004_01_trigger` s/d `case004_06_close` dengan `@remotion/paths`, `lucide-react`, dan `visualCues` + `anchorWord`. |
| **4. Prop Thumbnail** | `src/types/scene.ts`, `src/components/PropsLayer.tsx`, `src/compositions/ThumbnailPoster.tsx` | Tambah `PropType`: `"yawn_contagion_case"` (dua ikon wajah/otak dengan gelombang kuning-merah menular) + mapping `resolvePosterPose("yawn")` di `ThumbnailPoster.tsx`. |
| **5. SFX & Pelafalan TTS** | `src/pipeline/generate-sfx.ts`, `src/pipeline/tts_provider.py` | Tambah SFX prosedural `yawn_sigh_wave.wav` & `cooling_breeze.wav` (44.1kHz mono, `SFX_VERSION = 12`), serta aturan pelafalan di `_apply_indonesian_phonetics`: `Andrew` → `Endru`, `Gallup` → `Gal-lap`, `Ivan` → `I-van`, `Norscia` → `Nor-sya`. |
| **6. File Naskah & Pipeline** | `public/scenes_kasus_04_menguap.json` | Jalankan urutan skrip core: `tts.ps1` → `align.ps1` → `build-scenes.ps1` → `render.ps1 -Mode preview` (Checkpoint 2) → `render.ps1 -Mode final` → `loudnorm.ps1` → `qa.ps1` → `thumbnail.ps1`. |

---

## 4. Checklist Eksekusi Produksi (Sesuai `SKILL.md`)

- [ ] **Checkpoint 1 (Sekarang):** Persetujuan user atas naskah 6 scene dan daftar aset/upgrade kode (suara `Charon` sudah dipilih).
- [ ] **Implementasi Engine & Aset:** Update pose `yawn`/`suppress_yawn`, SFX baru, pelafalan TTS, `CaseMediaDock` + `case004_*`, prop thumbnail, dan generate 7 gambar di `public/images/case04/`.
- [ ] **Generate Naskah JSON & Validasi Skema:** Tulis `public/scenes_kasus_04_menguap.json` + cek lint/TypeScript.
- [ ] **Audio & Alignment:** Jalankan `tts.ps1 --scenes public/scenes_kasus_04_menguap.json`, `align.ps1`, dan `build-scenes.ps1`.
- [ ] **Checkpoint 2 (Preview 540p):** Render preview (`render.ps1 -Mode preview -Scenes public/scenes_kasus_04_menguap.json`) & minta review user.
- [ ] **Final Render, Loudnorm, QA & Thumbnail:** Render 1080×1920 final, `loudnorm.ps1` (`-14 LUFS`), `qa.ps1` (semua check hijau), dan `thumbnail.ps1`.

---

## 5. Konfigurasi Prompt Style & TTS Khusus Suara `Charon`

### A. `Style Instructions` (AI Studio / `meta.tts_style`)
```text
Bacakan teks berikut dalam Bahasa Indonesia lisan yang natural, hangat, dan mengalir seperti pencerita misteri sains YouTube Shorts yang sedang mengobrol akrab—bukan pembaca berita kaku dan bukan suara trailer yang lambat atau monoton. Pertahankan karakter suara bariton yang mantap, tenang, dan berwibawa, namun jaga ritme tetap lincah, ringan, dan penuh rasa ingin tahu. Tarik napas halus dan beri jeda penasaran singkat di elipsis (...), jeda ringan di koma (,), naikkan nada secara ramah di tanda tanya (?), dan beri penekanan antusias namun tetap terkendali pada tanda seru (!). Tutup kalimat terakhir dengan nada tegas penuh kepuasan. Hanya ucapkan teks di dalam tanda kutip:
```

### B. Teks TTS Siap Tempel (Fonetik Aman untuk Generate Langsung)
```text
Tahan ya... begitu lihat orang menguap lebar, mulutmu ikut kebuka nggak? Tenang, hampir separuh orang tertular, bahkan cuma dari mendengar kata menguap!

Banyak yang kira menguap itu tanda kurang oksigen. Padahal riset Endru Gal-lap membuktikan, menguap justru berfungsi mendinginkan suhu otak yang mulai kepanasan!

Lalu kenapa bisa nular? Saat melihat orang menguap, neuron cermin di otak langsung meniru gerakan itu secara otomatis tanpa kamu sadari!

Uniknya, riset I-van Nor-sya membuktikan menguap paling cepat menular ke keluarga atau teman dekat! Karena dipicu empati, balita belum tertular... tapi anjing bisa!

Dari sisi evolusi, efek menular ini menyamakan kondisi otak satu kelompok. Satu anggota waspada atau mengantuk, semuanya langsung ikut sinkron!

Mau nahan biar nggak ketularan pas rapat? Riset Gal-lap membuktikan: bernapas lewat hidung memangkas penularan hingga nol persen! Kasus nomor empat... resmi ditutup!
```
