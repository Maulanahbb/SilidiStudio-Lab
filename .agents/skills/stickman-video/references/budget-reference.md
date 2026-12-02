# Estimasi Biaya & Kuota (`stickman-video`)

## 1. Perhitungan Karakter per Video (60–90 Detik)

- **Kecepatan bicara narasi:** ~145–165 kata per menit (~2.4–2.7 kata/detik).
- **Total kata (60–90 detik):** ~150–230 kata.
- **Total karakter bersih (termasuk spasi & tanda baca):** ~900–1.400 karakter.
- **Jumlah scene ideal:** 6–12 scene (~90–180 karakter per scene).
- **Faktor iterasi (revisi 1–2 scene):** hanya scene yang teks/parameternya berubah yang memanggil API berkat cache hash `(provider, voice, style, rate, text)`.

## 2. Penyedia TTS: Gemini TTS & Edge-TTS

| Penyedia | Model / Engine | Biaya | Catatan Kuota & Konsistensi |
|---|---|---|---|
| **Gemini TTS (Utama)** | `gemini-2.5-flash-preview-tts` (`google-genai`) | Mengikuti tier/kuota `GEMINI_API_KEY` (Free tier atau Pay-as-you-go Google AI) | Jeda aman antar-scene + *exponential backoff retry* pada HTTP 429 (`RESOURCE_EXHAUSTED`) |
| **Edge-TTS (Cadangan)** | `edge-tts` (`id-ID-ArdiNeural` / `id-ID-GadisNeural`) | **\$0** (tanpa API key) | Fallback *all-or-nothing* otomatis jika `GEMINI_API_KEY` kosong atau kuota habis permanen |
| **Mode `--mock`** | Generator lokal WAV `44.1kHz` mono | **\$0** (offline penuh) | Estimasi durasi ~2.6 kata/detik untuk verifikasi pipeline & render |

> [!TIP]
> Caching berbasis `SHA256(provider, modelId, voice, style, rate, pitch, text)` di `output/audio/` memastikan revisi pada 1 scene **tidak memanggil API lagi** untuk scene lain yang tidak berubah.

## 3. Lisensi Remotion

| Skala Pengguna | Lisensi | Biaya |
|---|---|---|
| Individu, freelancer, atau tim ≤ 3 orang | Free Commercial License | **\$0** (tanpa watermark) |
| Organisasi 4+ orang (manual/studio) | Remotion for Creators | \$25 / seat / bulan |
| Organisasi 4+ orang (pipeline otomasi) | Remotion for Automators | \$0.01 / render (min \$100/bulan) |

## 4. Total Biaya Produksi Lokal (Individu)

| Komponen | Biaya |
|---|---|
| Gemini TTS (free tier / pay-as-you-go rendah) atau Edge-TTS cadangan | **\$0** – sangat rendah |
| Remotion + `ffmpeg` + `ffprobe` lokal | **\$0** |
| **Total per video** | **Gratis / mendekati \$0** |
