# REAS Blueprint — Reverse Engineer Any Style (v1.3)

Workflow standar untuk membongkar gaya video referensi (misalnya *Rick's Clips 3D*, *Vox / Fern 3D Diorama*, atau kreator explainer viral lain) dan mengubahnya menjadi preset resmi di `siliditahu-studio` (`SkinConfig` + `scene.json` / `lidi-3d`), tanpa meniru aset berhak cipta.

---

## 1. Extract Visual Evidence (`FFmpeg`)

Sebelum menebak gaya secara subjektif, ambil sampel frame dari video referensi lokal (`ref.mp4`):

```powershell
# 1) Cek metadata durasi, fps, dan resolusi
ffprobe -v error -show_entries stream=width,height,r_frame_rate -show_entries format=duration -of default=noprint_wrappers=1 ref.mp4

# 2) Buat contact sheet (1 frame tiap 1.5 detik) untuk melihat warna & komposisi
ffmpeg -i ref.mp4 -vf "fps=1/1.5,scale=360:-1,tile=4x4" -frames:v 1 ref_grid.jpg

# 3) Deteksi rata-rata panjang shot / pergantian cut (scene score > 0.35)
ffmpeg -i ref.mp4 -vf "select='gt(scene,0.35)',showinfo" -f null - 2>&1 | Select-String "pts_time"
```

---

## 2. Bedah 5 Dimensi Gaya

Catat hasil observasi `ref_grid.jpg` ke 5 parameter terukur:

| Dimensi | Apa yang Diukur | Target Pemetaan di Studio |
| --- | --- | --- |
| **1. Color 60-30-10** | Warna dominan latar (60%), panggung/kartu (30%), aksen CTA/caption (10%) | `background.palettes`, `heroCard`, `stageProp` |
| **2. Contrast & Edge** | Soft shadow vs hard comic border, vignette, grain, rim light | `heroCard.styleMode`, `character.hardShadowOffset`, `vfx` |
| **3. Pacing & Camera** | Cut tiap berapa detik? Statis, pan 2D, atau `3d_orbit` / `3d_dolly`? | `cameraShots[]`, `shot-director.md`, `layoutStyle: "three_d"` |
| **4. Typography & Caption** | Posisi caption (`bottom_center`), warna kata aktif, radius pill, uppercase | `caption.*` di `SkinConfig` |
| **5. Audio & SFX Density** | BGM tenang vs upbeat, rasio SFX tiap transisi/prop (`whoosh`, `pop`, `hit`) | `bgm.defaultTrack`, `sfxEvents[]` |

---

## 3. Mapping ke `SkinConfig`

Buat file baru di `.agents/skills/stickman-video/assets/remotion-project/src/skins/<skin_id>.ts`:

1. **Palet Latar (`background.palettes`)**: Gunakan `createUniformThemePalettes(...)` di `src/skins/paletteHelpers.ts` agar ke-20 `BackgroundType` otomatis konsisten dengan palet referensi, lalu override scene spesifik (`whiteboard`, `archive_vault`, `stage`, `lab`) jika perlu variasi.
2. **Karakter (`character`)**: Atur `strokeWidth`, `headFillColor`, `outfitColorOverride`, `defaultHat`, dan `hardShadowOffset`.
3. **Caption & VFX (`caption`, `vfx`)**: Sesuaikan kontras kata aktif (`activeColor` / `activeBg`) terhadap `containerBg`, serta `vignetteGradient` & `grainOpacityMultiplier`.
4. **Registrasi**:
   - Tambahkan ID & alias ke `src/skins/types.ts` (`SkinId`, `SkinAlias`)
   - Tambahkan ke `SKIN_PRESETS`, `SKIN_ALIASES`, dan `ALL_SKIN_INPUTS` di `src/skins/index.ts`
   - Tambahkan ke `SkinIdSchema` & `SkinNameSchema` di `src/types/scene.ts`

---

## 4. Preset Bawaan Hasil REAS v1.3

- **`rick_3d` (alias `rick`)**: Terinspirasi energi tinggi *Rick's Clips 3D* — latar kobalt/ungu kontras, aksen oranye-emas (`#f97316` / `#facc15`), caption bold `uppercase`, BGM upbeat. Cocok dipasangkan dengan `lidi-3d` (`layoutStyle: "three_d"`).
- **`vox_doc` (alias `vox`)**: Terinspirasi dokumenter investigasi *Vox / Fern* — palet editorial navy gelap (`#0f172a`), krem arsip (`#f5f0e1`), aksen merah jurnalisme (`#dc2626`) & emas, vignette lembut, `bgm_noir_mystery`.

---

## 5. Verifikasi Wajib Setelah Membuat Preset

1. Typecheck & lint:
   ```powershell
   npm --prefix .agents/skills/stickman-video/assets/remotion-project run lint
   ```
2. Uji render dengan `render.ps1` + inspeksi visual `watch-qa.ps1` (`_watch_grid.jpg`) untuk memastikan kontras caption, keterbacaan props/3D diorama, dan `0` black frames.
