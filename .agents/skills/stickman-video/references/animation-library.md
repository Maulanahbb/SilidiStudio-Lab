# Animation, Pose, 2.5D Cinematography, SFX & VFX Library

## 1. Sistem Sendi & Motion Juice (`Stickman.tsx` + `actions.ts`)

`<Stickman />` menggunakan skeleton hierarkis 2D dalam koordinat lokal SVG (tinggi dasar karakter = `220px` pada `scale = 1.0`, titik jangkar kaki di `y = 0`, pinggul di `y = -88`, bahu di `y = -160`, pusat kepala di `y = -197`) dengan ketebalan garis `8.5px`, bayangan oval pijakan terkunci di `stage`, sepatu aksen, dan pakaian berwarna (`outfit_color` + `accessory`).

- **Motion Juice:**
  - *Squash & stretch* berbasis `spring()` otomatis pada aksi `jump` (stretch lepas landas + squash mendarat), `shocked` (overshoot kaget), dan micro-bounce saat transisi antar pose.
  - **Mikro-VFX kepala:** `zzz_float` (`tired`/`sleepy`), `question_bounce` (`curious` dengan spring), `sweat_drop` (`surprised`), dan `idea_sparks` (`excited`/`inspired`).
- **Props & Hero Card Motion Juice (`PropsLayer.tsx`):**
  - *Glossy sheen sweep* (kilau melintas lembut) dan bayangan elevasi dinamis berbasis `spring` pada Hero Infographic Card.

## 2. Mesin Kamera 2.5D Virtual (`CameraRig.tsx`) & 4-Plane Parallax

Setiap scene dirender melalui `CameraRig` dengan pemisahan **4 plane kedalaman** dan *overscan* 75% agar `pan`, `tilt`, `shake`, `dutch_tilt`, atau `whip_pan` tidak pernah menampakkan tepi kanvas kosong:
1. **`far_bg` (0.25x parallax):** Langit gradasi, pola *halftone*, matahari/bulan, aurora, gunung jauh, dan partikel ambient.
2. **`mid_bg` (0.60x parallax):** Jendela, jam dinding, rak buku, papan tulis, lukisan, rak tabung lab, bukit/awan, dan tirai panggung.
3. **`stage` (1.00x parallax):** Lantai & furnitur pijakan (kursi kerja, meja, kasur, meja lab), karakter stickman + bayangan kaki, Hero Infographic Card, dan prop interaktif.
4. **`foreground` (1.35x parallax):** Elemen tepi depan serta siluet bahu ter-blur untuk sudut `over_shoulder_left` / `over_shoulder_right` (otomatis menyembunyikan karakter pemilik bahu & Hero Card agar tidak tumpang tindih).

> [!IMPORTANT]
> `<CaptionOverlay />` selalu dirender **di luar `CameraRig` dan di atas `VfxLayer`** (0x transform) sehingga subtitle karaoke tetap tajam, lurus, dan stabil.

## 3. Library SFX Prosedural 44.1kHz (`generate-sfx.ts`) & Auto-Transition SFX

Seluruh preset disintesis secara prosedural pada **44.1kHz mono** dengan *phase-integrated sweep*, *ADSR envelope*, lapisan harmonik, dan *filtered noise*:

| Preset SFX | Karakter Suara | Momen Pemakaian Ideal |
|---|---|---|
| `pop_bubble` *(alias `pop`)* | Letupan balon hangat & empuk | Kemunculan kartu / prop |
| `whoosh_fast` *(alias `whoosh`)* | Sapuan angin cepat berfilter | Transisi `zoom_in_cut` / `zoom_out_cut` |
| `whip_pan` | Sapuan kamera whip tajam | Transisi `whip_pan_left/right` |
| `sub_boom` | Dentuman sub-bass sinematik | Shot `zoom_burst` / fakta dramatis |
| `ding_chord` *(alias `ding`)* | Denting akor lonceng hangat | Ide / fakta mengejutkan |
| `boing_spring` *(alias `boing`)* | Pantulan pegas elastis | Aksi `jump` / momen lucu |
| `huh_slide` | Peluit naik bernada tanya | Bingung / `shrug` / `think` |
| `charge_up` | Arpeggio naik bertenaga | Isi baterai / pemulihan energi |
| `sparkle_chime` | Glissando kristal pentatonik | Memori tersusun / kilau positif |
| `confetti_pop` | Letusan pesta + desis kilau | Penutup / selebrasi |
| `click_snap` | Klik taktil renyah | Pindah fokus prop / board |
| `bubble_fizz` | Rangkaian gelembung meletup | Proses detoks / lab kimia |
| `clock_tick` | Detak jam kayu ritmis | Suasana begadang / batas waktu |
| `footstep_tap` | Langkah kaki empuk | Mendarat / `walk` |
| `bgm_curious_soft` / `bgm_uplifting_soft` | Musik latar marimba + pad lembut | Ambience halus ~`-24 dB` (`volume: 0.08`) |

- **Auto-Transition SFX:** `build-props.ts` otomatis menyisipkan `whip_pan` pada transisi `whip_pan_left/right` & shot `whip_pan`, `whoosh_fast` pada `zoom_in_cut/zoom_out_cut`, dan `sub_boom` lembut pada shot `zoom_burst`.

## 4. Library VFX Deterministik (`VfxLayer.tsx`)

Semua VFX berjalan 100% deterministik berbasis `frame` (tanpa `Math.random()`):

| Preset VFX | Visual | Kapan Dipakai |
|---|---|---|
| `speed_lines` | Garis kecepatan radial di tepi layar (aman di luar wajah/kartu) | `zoom_burst`, `shocked`, lompatan cepat |
| `impact_burst` | Cincin shockwave + garis ledakan komik | `boing`, lompatan, sorotan fakta utama |
| `light_rays` | Berkas cahaya volumetrik lembut | Cahaya bulan (`bedroom_night`), sorot `lab`, matahari (`outdoor_field`) |
| `bokeh_particles` | Partikel cahaya / gelembung melayang halus di zona atas-tengah | Suasana malam, detoks otak, mood tenang |
| `confetti_burst` | Konfeti warna-warni dengan simulasi gravitasi | Penutup / selebrasi |
| `energy_sparks` | Kilatan petir/energi naik ke atas | Isi ulang energi / semangat / GPU / sinapsis |
| `film_grain_vignette` | Tekstur grain sangat tipis + vignette halus di luar caption | Nuansa sinematik hangat/dramatis |
| `shockwave_ring` | Cincin gelombang kejut berlapis + kilau bintang | Benturan S1 (`synapse_hit`, `usb_plug_click`, `stamp_thud`) |
| `glitch_flash` | Kilatan scanline & glitch RGB singkat di area panggung | Error sistem, `shield_crack`, `prompt injection`, `rm -rf` |
| `laser_sweep` | Berkas laser pemindai bergerak horizontal melintasi diagram | Pemotongan token, Vision OCR scan, pengecekan kode |
| `spotlight_focus` | Lingkaran sorot lampu radial terarah pada koordinat `(x, y)` | Menyorot komponen spesifik (mis. 1 dari 5 model, node kunci) |

> [!TIP]
> **Sinkronisasi Audio-Visual (`anchorWord`) & Tools Visual:**
> Gunakan `anchorWord` pada `sfxEvents`, `vfx`, `cameraShots`, dan `visualCues` agar animasi SVG (`@remotion/paths` `evolvePath`, `@remotion/shapes`, `lucide-react`), gerakan kamera (`"diagram"`, `"diagram_left"`, `"diagram_right"`, `"lidi"`), dan `@remotion/noise` *handheld* bekerja serempak tepat di kata yang diucapkan. Jangan hanya memicu SFX tanpa visual yang tampak!

## 5. Tata Letak 3 Zona (9:16), Pose, & Background

- **3 Zona `9:16`:** Zona Atas (`6%–48%` Hero Card), Zona Tengah (`48%–78%` panggung karakter & prop), Zona Bawah (`78%–94%` caption karaoke).
- **Pose & Aksi:** `standing`/`idle`, `walk`, `walk_in_from_left`, `walk_in_from_right`, `stop`, `point`, `wave`, `think`, `sit`, `shocked`, `laugh`, `shrug`, `jump`, `look_up`.
- **Backgrounds:** `office`, `bedroom_night`, `night_sky`, `lab`, `classroom`, `whiteboard`, `outdoor_field`, `stage`.
- **Props:** `sleepy_badge`, `brain_detox`, `memory_board`, `battery_charge`, `sparkle_burst`, `lightbulb`, `question_mark`, `exclamation`, `sun`, `laptop`, `board`, `arrow_right`.
