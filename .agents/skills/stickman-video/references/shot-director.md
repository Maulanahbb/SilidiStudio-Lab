# Shot Director Grammar (`stickman-video` & `lidi-3d`)

Panduan penyutradaraan sinematik untuk menjaga retensi Shorts (`9:16`) dan Long-form (`16:9`) agar setiap *cut* dan gerak kamera punya motivasi visual yang jelas.

## 1. Aturan Ritme & Pacing Shot

| Durasi Scene | Minimal Beat Kamera | Ritme Pergantian Fokus Ideal |
|---|---|---|
| `< 4 detik` | 1–2 beat | Maks. 3.0 detik per sudut |
| `4–11 detik` | **Minimal 2–3 beat** | Ganti fokus/skala tiap **2.5–3.8 detik** via `anchorWord` |
| `>= 12 detik` | **Minimal 3–4 beat** | Wajib variasikan *wide → diagram → closeup/dutch_tilt* |

- **DILARANG** mengulang `shotType: "wide"` + `movement: "static"` di dua scene berturut-turut.
- **Motivasi Cut:** Setiap transisi `zoom_burst` atau `whip_pan` di tengah scene wajib dipicu oleh kata kunci fakta/twist (`anchorWord`) dan disertai respon visual (`visualCues` / `vfx` / `actionCues`).

## 2. Tata Bahasa Sudut & Safe-Zone (`9:16`)

- **Zona Atas (`y: 6%–48%`):** Header badge + `MediaDock` / Hero Infographic Card. Pastikan shot pembuka dengan `MediaDock` tidak memakai zoom > `1.04` saat `focusTarget: "center"` agar tepi atas kartu tidak terpotong.
- **Zona Tengah (`y: 48%–78%`):** Panggung karakter & objek stage.
- **Zona Bawah (`y: 78%–94%`):** Zona eksklusif `CaptionOverlay` (dilarang menaruh label penting di sini).
- **Pemilihan POV Sesuai Emosi:**
  - Bingung / ragu / mitos salah: `dutch_tilt` atau `high_angle`.
  - Pengungkapan fakta / kejutan: `zoom_burst` + `low_angle` + `shakeOnSfx: true`.
  - Penjelasan diagram / tokoh: `insert_prop` ke `"diagram_top"` / `"diagram"` / `"diagram_left"`.
  - Penutup / CTA: `wide` `"center"` `pull_out` agar seluruh elemen terlihat utuh.

## 3. Tata Bahasa Kamera 3D (`layoutStyle: "three_d"`)

Gunakan field opsional pada `cameraShots`:
- `cameraMode`: `"3d_orbit"` (mengitari subjek), `"3d_dolly"` (maju/mundur menembus kedalaman Z), `"3d_truck"` (geser lateral sejajar subjek), `"3d_crane"` (naik/turun vertikal).
- `fov`: `35`–`45` untuk potret/closeup dramatis, `50`–`62` untuk ruang diorama lebar.
- `cameraPos3d`: `[x, y, z]` posisi awal kamera di ruang 3D.
- `target3d`: `[x, y, z]` titik bidik kamera (mis. kepala karakter `[0, 1.45, 0]`, atau prop diorama `[1.2, 0.8, 0]`).

## 4. Audit Visual Wajib (`watch-qa`)

Setelah `render.ps1 -Mode preview`, jalankan:
```powershell
powershell -ExecutionPolicy Bypass -File .agents/skills/stickman-video/scripts/watch-qa.ps1
```
Periksa `output/final/*_watch_grid.jpg` untuk memastikan:
1. Tidak ada teks/kartu terpotong di tepi atas/samping.
2. Tidak ada objek latar menutupi wajah karakter.
3. `blackdetect` = `0` segmen hitam.
