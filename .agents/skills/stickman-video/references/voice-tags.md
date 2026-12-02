# Panduan Suara, Gaya Bicara, & Ekspresi (`stickman-video`)

## 1. Pilihan Suara Resmi

Pipeline mendukung dua penyedia TTS dengan kebijakan **all-or-nothing consistency** (seluruh scene dalam 1 video memakai penyedia yang sama):

### A. Gemini TTS (Utama — `google-genai`)
Model default: `gemini-2.5-flash-preview-tts` (override via env `GEMINI_TTS_MODEL`).

| Suara Prebuilt | Karakter Vokal | Rekomendasi Peran |
|---|---|---|
| **`Puck`** *(default)* | Santai, ekspresif, lincah | Narator edukasi / YouTube Shorts |
| `Charon` | Berat, berwibawa, tenang | Guru / mentor / fakta serius |
| `Fenrir` | Berenergi, tegas, ritme cepat | Hook dramatis / karakter aktif |
| `Kore` | Jelas, netral, artikulasi rapi | Penjelasan konsep teknis |
| `Aoede` | Hangat, ramah, melodis | Dialog / karakter pendamping |

### B. Edge-TTS (Cadangan Tanpa API Key)
Digunakan otomatis jika `GEMINI_API_KEY` tidak tersedia atau Gemini TTS gagal permanen setelah retry.

| Suara Neural | Bahasa | Rate Default | Pitch Default | Catatan |
|---|---|---|---|---|
| **`id-ID-ArdiNeural`** *(default)* | Indonesia | `+16%` | `-2Hz` | Narator pria ekspresif & ringkas |
| `id-ID-GadisNeural` | Indonesia | `+14%` | `+0Hz` | Narator wanita / dialog karakter |
| `en-US-GuyNeural` | Inggris | `+10%` | `+0Hz` | Narator pria EN |
| `en-US-JennyNeural` | Inggris | `+10%` | `+0Hz` | Narator wanita EN |

---

## 2. Pemisahan *Director Style Prompt* & Cara Mengganti Gaya Bicara

Untuk Gemini TTS, instruksi gaya bicara **dipisahkan** dari teks narasi agar narator tidak membacakan instruksi dan intonasi tiap scene tetap seragam.

- **Prompt Gaya Default (Bahasa Indonesia):**
  ```text
  Bacakan teks berikut dalam bahasa Indonesia dengan gaya narator edukasi YouTube Shorts yang santai, ekspresif, ritme dinamis, dan artikulasi jelas. Hanya ucapkan teks di dalam tanda kutip:
  ```
- Pipeline otomatis membungkus naskah bersih ke dalam tanda kutip di bawah instruksi tersebut:
  ```text
  <director_style_prompt>

  "<teks_narasi_bersih>"
  ```

### Cara Mengganti Gaya Bicara
1. **Via Environment Variable / `.env` (Global):**
   ```powershell
   $env:GEMINI_TTS_STYLE = "Bacakan teks berikut dengan gaya dokumenter sains yang tenang, mendalam, dan jelas. Hanya ucapkan teks di dalam tanda kutip:"
   ```
2. **Via `scenes.json` (Per Proyek):**
   Tambahkan field `meta.tts_style`:
   ```json
   "meta": {
     "title": "Misteri Laut Dalam",
     "language": "id",
     "tts_style": "Bacakan dengan nada penuh rasa ingin tahu dan antusias. Hanya ucapkan teks di dalam tanda kutip:"
   }
   ```
3. **Via Argumen CLI (Sekali Jalan):**
   ```powershell
   powershell -ExecutionPolicy Bypass -File .agents/skills/stickman-video/scripts/tts.ps1 --style "Bacakan dengan gaya santai dan ceria. Hanya ucapkan teks di dalam tanda kutip:"
   ```

> [!NOTE]
> Mengubah `style`, `voice`, `rate`, `provider`, atau `text` otomatis menghasilkan cache key baru untuk scene terkait tanpa merusak cache kombinasi sebelumnya.

---

## 3. Penanganan Tag `[...]` & Tanda Baca untuk Ritme Alami

- Inline tag seperti `[curious]`, `[surprised]`, atau `[excited]` di `scenes.json` tetap dapat dipakai untuk memicu ekspresi wajah stickman di `Scene.tsx` (`emotion_tags`), **namun otomatis dibersihkan** (`stripAudioTags`) sebelum dikirim ke Gemini TTS, Edge-TTS, maupun subtitle agar tidak ikut terbaca atau tampil sebagai bracket di layar.
- Untuk mengarahkan ritme baca alami pada Gemini TTS dan Edge-TTS, gunakan tanda baca:
  - Koma (`,`) = jeda napas pendek.
  - Elipsis (`...`) = jeda dramatis sebelum punchline/twist.
  - Tanda seru (`!`) dan tanda tanya (`?`) = menaikkan intonasi kalimat secara alami.
