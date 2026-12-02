# Scene JSON Schema (`scenes.json`, v1)

Semua naskah dan rencana visual disimpan di `assets/remotion-project/public/scenes.json` (atau file JSON target yang diberikan ke `tts` / `align` / `build-scenes`) dan divalidasi dengan `zod` sebelum pipeline TTS/render berjalan.

## Struktur Lengkap

```json
{
  "version": 1,
  "meta": {
    "title": "Kenapa Kita Butuh Tidur",
    "language": "id",
    "aspect_ratio": "9:16",
    "target_duration_sec": 30,
    "fps": 30,
    "visual_style": "modern_explainer",
    "skin": "lidi",
    "narrator_voice_id": "Puck",
    "character_voices": {
      "guru": "Charon",
      "murid": "Aoede"
    },
    "tts_style": "Bacakan teks berikut dalam bahasa Indonesia dengan gaya narator edukasi YouTube Shorts yang santai, ekspresif, ritme dinamis, dan artikulasi jelas. Hanya ucapkan teks di dalam tanda kutip:",
    "caption_style": "karaoke",
    "bgm": {
      "track": "bgm_curious_soft",
      "volume": 0.08
    }
  },
  "scenes": [
    {
      "id": "scene_01",
      "speaker": "narrator",
      "text": "Pernah begadang semalaman, [curious] lalu besoknya badan terasa lemas dan otak jadi susah fokus?",
      "emotion_tags": ["tired", "curious"],
      "duration_hint_sec": 5.4,
      "cameraShots": [
        {
          "startAt": 0.0,
          "transition": "smooth",
          "shotType": "wide",
          "pov": "eye_level",
          "focusTarget": "center",
          "movement": "push_in",
          "handheld": 0.25,
          "shakeOnSfx": true,
          "dofBlur": false
        },
        {
          "startAt": 0.48,
          "transition": "smooth",
          "shotType": "closeup",
          "pov": "high_angle",
          "focusTarget": "budi",
          "movement": "dutch_tilt",
          "handheld": 0.3,
          "shakeOnSfx": false,
          "dofBlur": true
        }
      ],
      "characters": [
        {
          "id": "budi",
          "label": "Budi",
          "show_label": false,
          "actions": ["sit", "shrug"],
          "position": { "x": 0.36, "y": 0.72 },
          "facing": "right",
          "scale": 1.0,
          "color": "#111827",
          "outfit_color": "#3b82f6",
          "accessory": "shirt"
        }
      ],
      "props": [
        {
          "type": "sleepy_badge",
          "variant": "card",
          "badge": "POIN #1 · MASALAH",
          "x": 0.5,
          "y": 0.25,
          "scale": 1.0,
          "label": "Kurang Tidur?",
          "subtitle": "Fokus anjlok · Otak lelah"
        }
      ],
      "background": "office",
      "sfx": [],
      "sfxEvents": [
        { "name": "clock_tick", "at": 0.02, "volume": 0.24 },
        { "name": "pop_bubble", "at": 0.08, "volume": 0.32 },
        { "name": "huh_slide", "at": 0.48, "volume": 0.30 }
      ],
      "vfx": [
        { "type": "bokeh_particles", "startAt": 0.0, "duration": 1.0, "color": "#a5b4fc", "intensity": 0.55 },
        { "type": "film_grain_vignette", "startAt": 0.0, "duration": 1.0, "intensity": 0.6 }
      ],
      "transition_in": "pop",
      "transition_out": "whip_pan_left"
    }
  ]
}
```

## Referensi Field

### Root
- `version` (number, wajib): Harus `1`.
- `meta` (object, wajib): Metadata proyek dan konfigurasi global.
- `scenes` (array of Scene, wajib): Minimal 1 scene, idealnya 5–12 scene.

### `meta`
- `title` (string, wajib): Judul video (dipakai untuk nama file output dan metadata).
- `language` (`"id" | "en"`, wajib): Bahasa utama video, dideteksi dari prompt user.
- `aspect_ratio` (`"16:9" | "9:16" | "both"`, default `"16:9"`): Rasio output render final.
- `target_duration_sec` (number, default `75`): Target total durasi dalam detik.
- `fps` (number, default `30`): Frame rate render.
- `visual_style` (`"modern_explainer" | "whiteboard"`, default `"modern_explainer"`): Gaya visual *explainer* modern berwarna cerah dan berlapis.
- `skin` (`"lidi" | "stick" | "detektif" | "noir" | "brutal" | "pop" | "glass" | "tech"`, default `"lidi"`): Preset tema visual modular (`src/skins/`). Mendukung pemanggilan nama pendek/alias dari prompt user:
  - **`lidi`** (alias: `stick`) — gaya colorful flat standar (default).
  - **`detektif`** (alias: `noir`) — tema maskot **Siliditahu**: topi *deerstalker* & kaca pembesar opsional, palet biru malam + kuning emas, kartu *evidence*, efek *spotlight*.
  - **`brutal`** (alias: `pop`) — gaya **Neubrutalism**: outline hitam tebal, *hard drop shadow* tanpa blur, warna kontras tinggi (kuning/cyan/magenta), sudut tegas.
  - **`glass`** (alias: `tech`) — gaya **Glassmorphism** gelap: panel semi-transparan buram, garis aksen neon, nuansa futuristik/sains.
- `narrator_voice_id` (string, opsional): Override suara narator (`Puck`, `Charon`, `Fenrir`, `Kore`, `Aoede` untuk Gemini; atau `id-ID-ArdiNeural` / `id-ID-GadisNeural` untuk Edge-TTS). Default diambil dari `src/config/voices.json`.
- `character_voices` (record<string, string>, opsional): Mapping `speaker` → nama suara yang valid untuk provider aktif.
- `tts_style` (string, opsional): Override *director style prompt* untuk Gemini TTS.
- `caption_style` (`"karaoke" | "sentence" | "none"`, default `"karaoke"`): Gaya caption per kata dengan animasi *pop* kontras tinggi (selalu dirender di luar `CameraRig` & `VfxLayer` pada 0x transform).
- `bgm` (object, opsional): `{ track: "bgm_curious_soft" | "bgm_uplifting_soft" | "bgm_noir_mystery" | "bgm_brutal_groove" | "bgm_tech_pulse" | "none", volume: 0.08 }` — musik latar prosedural lembut (~-24 dB di bawah narasi) dengan fade-in/out mulus. Jika field `bgm` tidak diisi, otomatis mengikuti track mood bawaan dari `meta.skin`.

### `scenes[i]`
- `id` (string, wajib): ID unik scene, format disarankan `scene_01`, `scene_02`, dst.
- `speaker` (string, wajib): `"narrator"` atau key di `meta.character_voices`.
- `text` (string, wajib): Teks narasi/dialog. Tag `[...]` opsional otomatis dihapus sebelum sintesis suara dan tampilan caption.
- `emotion_tags` (string[], opsional): Tag emosi untuk ekspresi wajah & mikro-VFX di sekitar kepala (`"tired"`, `"sleepy"`, `"curious"`, `"surprised"`, `"panic"`, `"excited"`, `"happy"`, `"inspired"`).
- `duration_hint_sec` (number, opsional): Estimasi fallback bila audio belum dibuat.
- `cameraShots` (array of CameraShot, direkomendasikan): Beat kamera 2.5D virtual (`startAt` / `startAtSec` / `anchorWord` / `anchorOccurrence` / `anchorOffsetSec`, `transition`, `shotType`, `pov`, `focusTarget`: `"center" | "diagram" | "diagram_left" | "diagram_right" | "diagram_top" | "diagram_bottom" | "card" | "prop" | "focus:x,y" | <character_id>`, `movement`, `handheld`, `shakeOnSfx`, `dofBlur`).
- `camera` (object, opsional fallback lama): `{ zoom, pan_x, pan_y, move }`.
- `characters` (array, wajib minimal 0): Daftar stickman di scene (`id`, `label`, `show_label`, `actions`, `position`, `facing`, `scale`, `color`, `outfit_color`, `accessory`, opsional `hat`: `"none" | "deerstalker" | "writer_cap" | "camera_lens" | "visor_futuristic" | "coder_headset" | "magnet_helm" | "architect_hardhat" | "qa_cap"`, opsional `hand_prop`: `"none" | "magnifying_glass" | "auto"`).
- `props` (array, opsional): Kartu infografis & properti ilustrasi SVG berlapis (`type`, `variant`: `"card" | "prop"`, `badge`, `label`, `subtitle`, `accent_color`).
- `visualCues` (array of VisualCue, direkomendasikan untuk scene ber-SFX / konsep teknis): Mengikat kata kunci narasi (`anchorWord`) dengan objek visual / animasi konkret di layar (`{ id?, visual, anchorWord?, anchorOccurrence?, anchorOffsetSec?, at?, duration?, label?, highlight? }`).
- `background`: `"whiteboard" | "outdoor_field" | "classroom" | "office" | "lab" | "stage" | "bedroom_night" | "night_sky" | "doorway_hall" | "archive_vault" | "server_room" | "neural_space" | "terminal_noir"`.
- `sfx`: Array nama SFX legacy pada awal scene.
- `sfxEvents`: Array SFX terjadwal `{ name, at?, atSec?, anchorWord?, anchorOccurrence?, anchorOffsetSec?, volume }` (`at`: rasio `0.0–1.0` atau detik jika `> 1.0`, atau gunakan `anchorWord` agar otomatis terkunci ke timestamp kata).
- `vfx`: Array VFX modular deterministik `{ type, startAt?, startAtSec?, anchorWord?, anchorOccurrence?, anchorOffsetSec?, duration, durationSec?, color?, intensity?, x?, y? }`. Preset: `"speed_lines" | "impact_burst" | "light_rays" | "bokeh_particles" | "confetti_burst" | "energy_sparks" | "film_grain_vignette" | "shockwave_ring" | "glitch_flash" | "laser_sweep" | "spotlight_focus"`.
- `transition_in`, `transition_out`: `"none" | "cut" | "hard_cut" | "fade" | "pop" | "slide_left" | "slide_right" | "whip_pan_left" | "whip_pan_right" | "zoom_in_cut" | "zoom_out_cut" | "flash_cut"`. Transisi sinematik otomatis memicu *Auto-Transition SFX* (`whip_pan`, `whoosh_fast`, `sub_boom`).

## Aturan Penyutradaraan Kamera, Audio-Visual Parity, SFX, & VFX

1. **Kamera Dinamis:** Dilarang memakai `wide` statis lebih dari 1 scene berturut-turut; tiap scene `>= 4 detik` wajib memiliki minimal 2 beat kamera, dan **scene `>= 12 detik` wajib memiliki minimal 3 beat kamera**; gunakan target zona (`"diagram"`, `"diagram_left"`, `"diagram_right"`, ID karakter) untuk menyorot objek saat disebut narator.
2. **Audio-Visual Parity & `anchorWord` Sync:** Jangan membuat SFX atau menyebut konsep konkret (mis. *GPU*, *laser token*, *USB-C*) hanya sebagai suara! Setiap momen tersebut wajib memiliki `visualCues` / ilustrasi SVG nyata dengan `anchorWord` + reaksi kamera + VFX yang sesuai.
3. **SFX & VFX Terukur:** Gunakan `sfxEvents` dan `vfx` tepat di beat naskah atau pergantian kamera; pastikan VFX tidak menutupi caption atau wajah karakter.
3. **Caption Aman:** `CaptionOverlay` berada di luar `CameraRig` & `VfxLayer` (0x transform, lapisan paling atas).

## Aturan Validasi

1. `id` scene tidak boleh duplikat dan hanya boleh berisi `[a-zA-Z0-9_-]`.
2. Satu `text` scene disarankan ≤ 450 karakter (~5–15 detik).
3. Jangan biarkan `text` kosong atau hanya berisi tag tanpa kata yang diucapkan.
4. Jaga **1 scene = 1 bahasa dominan**; istilah asing diberi panduan pelafalan di `pronunciation-glossary.md`.
