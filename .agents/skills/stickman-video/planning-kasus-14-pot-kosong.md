# 🎬 Planning Produksi Full 3D (`lidi-3d`): Arsip Kasus #014 — "Misteri Pot Kosong Jam Dua Pagi"

> **Channel:** `@siliditahu` · **Seri:** Fiksi Investigasi / *Slice of Life × Misteri Satir* (`KASUS-014` · Kompleks Merpati Blok B)
> **Sumber Ide:** [kasus_014_pot_kosong_remotion.json](file:///c:/Users/Fatih%20Taqiyyuddin/Downloads/kasus_014_pot_kosong_remotion.json) (`21 micro-shot`, `50 dtk`, `9:16`)
> **Arsitektur Visual (Terpilih):** **Full 3D `lidi-3d` (`layoutStyle: "three_d"` · Three.js + `@remotion/three`) + 2D HUD Deduction Overlay**
> **Skin & Tone:** `detektif` (aksen noir kuning-emas `#FACC15` + malam biru Blok B) · **Target Render:** `1080×1920` (`9:16`), `30 fps`, `~54–56 detik` (`9 scene` berbicara *cold-open hook*, `107 kata`, mempertahankan seluruh beat `S02–S21` plus teko kuning `#FACC15` di hook pembuka)
> **Status:** **Audio 3 Suara Siap Diaudit (`audioMentah/kasus14_audisi_3suara.wav`) · Menunggu Konfirmasi Audio untuk Mulai Build 3D (`lidi-3d`)**

---

## 0. Pengecekan Teknologi & Aset Tersedia (`v1.3`)

| Teknologi / Tool | Status Saat Ini | Peran di Kasus #014 |
|---|---|---|
| **`lidi-3d` (Three.js + `@remotion/three`)** | **Siap & Terverifikasi** (`render-cli.ts --gl=angle`) | Merender 3 karakter `Stickman3D`, 2 set 3D (*Teras Blok B* & *Jendela Kamar Raka*), pencahayaan 3-point + bayangan real-time, serta kamera `3d_orbit`, `3d_dolly`, `3d_truck`, `3d_crane`. |
| **Blender MCP (`get_addon_status`)** | **Terpasang, Blender belum terbuka (`localhost:9876` offline)** | Opsional: jika user membuka Blender & mengaktifkan *Connect to MCP server*, kita bisa impor model `.glb` Poly Haven / Poly Pizza ke `public/models/case14/` via `<GlbAssetLoader />`. Jika tidak, seluruh prop dibangun dengan **Three.js PBR procedural mesh** berkualitas tinggi. |
| **`image-generator` Subagent** | **Siap** | Membuat tekstur dinding/tanah/poster stiker ikan resolusi tinggi untuk `CanvasTexture` / material 3D & aset `MediaDock` bila diperlukan. |
| **`Shot Director` & `watch-qa.ps1`** | **Siap** | Menjamin framing `9:16` aman tanpa karakter/prop terpotong tepi, bebas wide statis beruntun, dan `0` black frames WebGL. |
| **`import-raw-audio.ps1` (`audioMentah/`)** | **Siap (bisa diperluas multi-file)** | Memecah rekaman AI Studio berdasar jeda hening menjadi `44.1kHz mono WAV` per scene + *word alignment* karaoke otomatis. |

---

## 1. Peningkatan Kualitas 3D Khusus Kasus #014 (Upgrade Engine `v1.3`)

Agar versi **3D (`lidi-3d`)** tidak terlihat kosong dan mampu mengekspresikan seluruh akting di JSON referensi, berikut modul 3D yang akan kita bangun saat fase eksekusi:

### A. Upgrade Karakter `Stickman3D.tsx` (3 Tokoh Berkarakter Jelas)
- **Detektif Kael (`kael` — `#F5C451` / `#d97706`):** Topi `fedora` / `deerstalker`, kerah mantel 3D (`trench_collar`), buku catatan kecil & pena di tangan kiri/kanan.
- **Raka (`raka` — `#63B3ED` / `#475569`):** Kaos abu-abu/biru (`#63B3ED` aksen nama), alis ekspresif tegang saat panik mengintip.
- **Pak Darman (`darman` — `#68D391` / `#16a34a`):** **Kacamata bulat 3D (`round_glasses`)** dengan lensa reflektor untuk beat ikonik `S08` (memantulkan titik LED merah CCTV!), teko penyiram kuning di tangan, serta aksi angkat tutup ember & aduk tanah dengan sekop.
- **Pose 3D Baru (`poses.ts` + `actions.ts`):** `peep_curtain`, `pour_can`, `crouch_hide`, `scribble_notebook`, `facepalm`, `lift_lid`, `stir_trowel`.

### B. Set & Diorama 3D Blok B (`Case14Stage3D.tsx` + `DioramaProps3D.tsx`)
1. **Set `set_darman_porch_blok_b` (Teras Malam Pak Darman):**
   - Lantai teras beton gelap + garis pagar Kompleks Merpati Blok B + tiang lampu jalan memancarkan *warm amber pointLight*.
   - **Clue #1 (`#FACC15`):** Pot terakota `LatheGeometry` berisi gundukan tanah gelap basah + **teko penyiram kuning menyala** dengan partikel tetes air animasi deterministik (`frame / fps`).
   - **Clue #2 (`#EF4444`):** Unit kamera **CCTV dinding 3D** dengan servo bermotor yang menoleh (`S17`) + LED merah berkedip & kerucut cahaya sudut pandang transparan (*volumetric FOV cone*).
   - **Clue #3 (`#38BDF8`):** **Ember umpan cyan bertutup** di samping pot (tutup bisa terangkat di `S19`) + ilustrasi cacing 3D menggeliat & **sekop tangan logam** (`S20`).
2. **Set `set_raka_window_interior` (Kamar Pengintai Raka):**
   - Ruangan redup bercahaya monitor biru (`#38BDF8` rim light), kusen jendela menghadap langsung ke teras Pak Darman di kejauhan (*depth Z!*), serta **gorden kain berlipat 3D** yang digenggam Raka.
3. **Teknik Sinematik `S11` (Split Investigation / Dual Angle) & `S06` (Blueprint Overlay):**
   - `S06`: Overlay HUD 2D garis ukur biru-kuning di atas panggung 3D (*takaran air* & *garis lintasan lirik mata*).
   - `S11`: Transisi cepat *3D Crane / Cut* antara ruang biru Raka-Kael dan Pak Darman yang berjalan masuk pintu rumah hangat, lalu `low_angle` *3D push-in* ke Kael saat menutup buku catatan.

### C. Upgrade Subtitel Multi-Pembicara & Audio Mix
- **Warna Aksen Pembicara di `Caption.tsx`:** Pill/badge aktif menyesuaikan pembicara saat ini (`#F5C451` Kael · `#63B3ED` Raka · `#68D391` Darman) agar dialog cepat 3 orang langsung mudah dibedakan.
- **SFX Baru di `generate-sfx.ts` (`44.1kHz mono`):** `water_pour_light`, `curtain_rustle`, `cctv_servo_whir`, `bucket_lid_pop`, `trowel_scrape`, dikombinasikan dengan SFX studio yang sudah ada (`clock_tick`, `whip_pan`, `alarm_alert_blip`, `synapse_hit`, `vinyl_scratch_stop`, `stamp_thud`, `boing_spring`, `chuckle`).
- **Musik Latar Dinamis:** `bgm_noir_mystery` saat investigasi (`scene_01`–`scene_07`), memudar/henti mendadak di transisi *dead silence* `S15`, lalu berlanjut nuansa ringan komedi di penutup (`scene_08`–`scene_10`).

---

## 2. Casting 3 Suara & Cara Pakai di Google AI Studio

### Susunan 3 Suara Resmi (Gemini TTS)
| Karakter | Peran | Suara AI Studio / Gemini TTS | Karakter Vokal | Scene yang Diucapkan |
|---|---|---|---|---|
| **Kael** | Detektif Narator | **`Charon`** | Bariton mantap, *deadpan* serius tapi kocak di ending | `scene_01`, `scene_03`, `scene_05`, `scene_06`, `scene_09` |
| **Raka** | Tetangga Panik | **`Fenrir`** | Cepat, ekspresif tegang, pas untuk bisik-bisik curiga | `scene_02`, `scene_04` |
| **Pak Darman** | Bapak Kompleks | **`Puck`** | Santai, hangat, enteng polos—pas untuk *anti-climax comedy* | `scene_07`, `scene_08` |

> [!IMPORTANT]
> **Catatan Batas Multi-Speaker Google AI Studio:** Menurut dokumentasi resmi Gemini TTS (`ai.google.dev`), mode **Multi-Speaker** hanya mendukung **maksimal 2 speaker per sekali generate** (`MultiSpeakerVoiceConfig`).
> Karena episode ini memakai **3 karakter (`Kael`, `Raka`, `Darman`)**, cara paling rapi tanpa mengorbankan kualitas suara adalah **2 kali generate di AI Studio (Metode A)**—atau pakai **Metode B** jika antarmuka AI Studio Anda bisa mengatur 3 speaker sekaligus dalam 1 file.

---

### METODE A *(Paling Akurat — 2 File Terpisah untuk 3 Suara Berbeda)*

#### File 1 — **Multi-Speaker Mode (2 Speaker: `Kael` & `Raka`)**
Simpan hasilnya ke: **`audioMentah/kasus14_kael_raka.wav`**
- **Pengaturan Speaker AI Studio:**
  - `Speaker 1 (Kael)` → **`Charon`**
  - `Speaker 2 (Raka)` → **`Fenrir`**
- **Style Instructions (Salin & Tempel di kolom Style):**
  ```text
  Read and act out this Indonesian comedy-mystery short dialogue naturally like two neighbors whispering during a midnight stakeout. Speaker Kael (Charon) speaks with a calm, deadpan, analytical baritone detective tone—brisk, conversational, never slow like a movie trailer, with a dry comedic punchline at the end. Speaker Raka (Fenrir) speaks faster in a hushed, paranoid, nervous whisper-panic tone. Leave a clear ~0.5 second pause between each numbered block so each line can be cleanly cut per scene. Speak only the dialogue, never read speaker names or numbers.
  ```
- **Script Dialog AI Studio (Multi-Speaker):**
  ```text
  Kael: Jam dua pagi, Pak Darman nyiram pot yang bahkan nggak ada tanamannya.

  Raka: Tiga minggu, Bang! Tanah doang! Jangan-jangan... dia ngubur barang bukti.

  Kael: Tunggu. Teko warna kuning, takaran air selalu pas... dan lihat, dia nyiram sambil melirik ke atas.

  Raka: Dia ngeliatin kita? Apa dia tahu kita ngintip?

  Kael: Motifnya nggak masuk akal. Kalau bukan ritual... berarti dia ngasih kode.

  Kael: Pak Darman. Jam segini... nyiram tanah kosong. Alibinya apa, Pak?

  Kael: Terkadang bukan tetanggamu yang aneh... kameramu aja yang kepo. Kasus selesai.
  ```

#### File 2 — **Single-Speaker Mode (`Darman`)**
Simpan hasilnya ke: **`audioMentah/kasus14_darman.wav`**
- **Pengaturan Speaker AI Studio:**
  - `Voice` → **`Puck`**
- **Style Instructions:**
  ```text
  Bacakan dialog Bahasa Indonesia ini dengan gaya bapak-bapak tetangga kompleks yang sangat santai, ramah, polos sedikit jenaka saat mengobrol ringan di teras malam hari. Tidak tegang dan tidak marah—terdengar enteng saja seolah hal itu biasa sekali. Beri jeda sekitar 0.6 detik antara paragraf pertama dan kedua. Hanya ucapkan teks di dalam tanda kutip:
  ```
- **Script Dialog AI Studio:**
  ```text
  "Lho, saya kira Mas Raka suka nonton. CCTV kamu tiap jam dua muter nge-zoom ke teras saya."

  "Biar kamu nggak bosen begadang. Lagian ini isinya cacing buat mancing subuh."
  ```

---

### METODE B *(Alternatif Jika Generate 1 File Utuh / Urutan Kronologis Penuh)*

Jika ingin men-generate seluruhnya dalam **1 file** (simpan ke **`audioMentah/audio 14.wav`**), gunakan skrip urutan utuh `scene_01`–`scene_09`:

- **Style Instructions (1 File):**
  ```text
  Bacakan naskah investigasi komedi ini dalam Bahasa Indonesia lisan yang natural, mengalir, dan lincah untuk YouTube Shorts 50 detik (bukan pembaca berita kaku). Kael berkarakter detektif bariton tenang dan deadpan; Raka berbisik panik agak cepat; Pak Darman sangat santai dan polos seperti bapak-bapak kompleks. Beri jeda hening sekitar setengah detik di antara setiap baris paragraf. Jangan ucapkan nama karakter; hanya ucapkan dialognya:
  ```
- **Script Kronologis 9 Scene (*Cold-Open Hook*):**
  ```text
  Kael: Jam dua pagi, Pak Darman nyiram pot yang bahkan nggak ada tanamannya.

  Raka: Tiga minggu, Bang! Tanah doang! Jangan-jangan... dia ngubur barang bukti.

  Kael: Tunggu. Teko warna kuning, takaran air selalu pas... dan lihat, dia nyiram sambil melirik ke atas.

  Raka: Dia ngeliatin kita? Apa dia tahu kita ngintip?

  Kael: Motifnya nggak masuk akal. Kalau bukan ritual... berarti dia ngasih kode.

  Kael: Pak Darman. Jam segini... nyiram tanah kosong. Alibinya apa, Pak?

  Darman: Lho, saya kira Mas Raka suka nonton. CCTV kamu tiap jam dua muter nge-zoom ke teras saya.

  Darman: Biar kamu nggak bosen begadang. Lagian ini isinya cacing buat mancing subuh.

  Kael: Terkadang bukan tetanggamu yang aneh... kameramu aja yang kepo. Kasus selesai.
  ```

---

## 3. Rangkuman 9 Scene & Koreografi Kamera 3D (`30 fps`)

| Scene | Pembicara (Suara) | Durasi WAV | Fokus & Koreografi Kamera 3D (`Shot Director`) |
|---|---|---|---|
| `scene_01` | `kael` (`Charon`) | `3.68s` | **Cold-Open Hook!** `wide`/`high_angle` (`3d_truck`) teko kuning `#FACC15` menyiram pot kosong → `whip_pan` + `3d_crane` naik ke LED merah CCTV `#EF4444` |
| `scene_02` | `raka` (`Fenrir`) | `5.97s` | Kamar biru Raka: `two_shot` balik gorden + Kael mencatat → `3d_dolly` `closeup` Raka |
| `scene_03` | `kael` (`Charon`) | `8.83s` | Blueprint HUD 2D → ember cyan `#38BDF8` → **`snap_zoom` `3d_dolly` ke kacamata Pak Darman (pantulan merah `S08`)** |
| `scene_04` | `raka` (`Fenrir`) | `2.57s` | `whip_pan` Raka jongkok tutup wajah (`dutch_tilt`) → `closeup` Kael garuk dagu pakai pena |
| `scene_05` | `kael` (`Charon`) | `5.98s` | Dual-angle / Split investigation Kael vs Darman → `low_angle` `3d_dolly` Kael tutup buku catatan |
| `scene_06` | `kael` (`Charon`) | `7.10s` | Pagar Blok B `3d_truck` Kael & Raka menghampiri → `OTS` `3d_dolly` ke Darman + *0.5s silent beat* |
| `scene_07` | `darman` (`Puck`) | `6.92s` | Lampu hangat: `pull_out` Darman tunjuk atas → `3d_orbit` ke CCTV Raka muter → `two_shot` Raka membeku & Kael *facepalm* |
| `scene_08` | `darman` (`Puck`) | `5.71s` | `3d_dolly` ke ember cyan berstiker ikan tutup terbuka → Darman aduk cacing pakai sekop, Raka malu di balik Kael |
| `scene_09` | `kael` (`Charon`) | `7.56s` | `closeup` (`3d_orbit` halus) Kael menatap kamera → stempel merah-emas **`KASUS #014 · SELESAI`** |

---

## 4. Status Audio & Langkah Eksekusi

1. **Audio 3 suara Gemini TTS sudah dibuat & diaudit** di [audioMentah/kasus14_audisi_3suara.wav](file:///d:/Moreyarteaa/siliditahu-studio/audioMentah/kasus14_audisi_3suara.wav) (`56.63s` termasuk jeda dramatis) + 9 file terpisah di `output/audio/`.
2. *(Opsional)* Jika ingin memakai model `.glb` Poly Haven/Poly Pizza (pot, teko, CCTV, ember), buka Blender lalu aktifkan *MCP for Blender → Connect to MCP server*.
3. Setelah user mengonfirmasi audio 9 scene ini sudah pas, kita langsung masuk ke build set & karakter **Full 3D (`lidi-3d`)** Kasus #014, render preview 540p, `watch-qa.ps1`, render final 1080×1920, `loudnorm.ps1`, dan `qa.ps1 --watch`!
