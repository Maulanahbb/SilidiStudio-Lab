# Glosarium Pelafalan Bahasa Indonesia (Gemini TTS & Edge-TTS)

## 1. Masalah Umum Pelafalan AI di Bahasa Indonesia

1. **Singkatan/akronim** dibaca sebagai satu kata (misalnya `"AI"`, `"PDF"`, `"KTP"`, `"UI"`).
2. **Kata serapan Inggris** di tengah kalimat Indonesia dibaca terlalu kaku atau aksennya melenceng.
3. **Angka, satuan, dan simbol** (`"90%"`, `"1.500"`, `"°C"`, `"-14 LUFS"`) sering salah baca.
4. **Imbuhan pada kata asing** (`"di-render"`, `"meng-upload"`, `"ke-trigger"`).

## 2. Aturan Penulisan Teks untuk TTS yang Natural

Terapkan teknik penulisan berikut pada field `text` di `scenes.json`:

| Bentuk Asli | Masalah | Penulisan Aman untuk TTS |
|---|---|---|
| `AI` | Kadang dibaca "ai" (seperti air) | `A-I` atau `ei-ai` |
| `UI/UX` | Dibaca satu kata aneh | `yu-ai yu-eks` atau `U-I U-X` |
| `PDF`, `MP4`, `FPS` | Terbaca cepat/terpotong | `P-D-F`, `em-pi-for`, `ef-pi-es` (atau `frame per detik`) |
| `di-render` | Jeda tanda hubung aneh | `dirender` |
| `1080p` | Dibaca "seribu delapan puluh pe" | `sepuluh delapan puluh pi` atau `full HD` |
| `9:16` | Dibaca "sembilan titik dua enam belas" | `sembilan banding enam belas` |
| `°C` | Simbol derajat sering terlewat | `derajat Celcius` |
| `%` | Kadang dibaca Inggris "percent" | `persen` |
| `Rp 50.000` | Titik ribuan membingungkan | `lima puluh ribu rupiah` |
| `Rayleigh` | Pelafalan Inggris di kalimat ID | `Rei-li` (misal `"hamburan Rei-li"`) |

## 3. Tips Tambahan untuk Gemini TTS & Edge-TTS

- **Hindari tanda kutip ganda `"` di dalam teks narasi** bila memungkinkan (pipeline akan menormalkannya menjadi tanda kutip tunggal `'` saat membungkus teks di dalam director prompt Gemini TTS).
- **Uji dengar 1 scene pendek** menggunakan `--scene scene_01` saat menemukan istilah ilmiah baru atau nama merek sebelum men-generate seluruh video.
