# QA Checklist (`stickman-video`)

## 1. QA Otomatis (Dijalankan oleh `scripts/qa.ps1` / `scripts/qa.sh`)

| Pemeriksaan | Kriteria Lulus | Jika Gagal |
|---|---|---|
| **Audio per scene** | Setiap scene di `scenes.json` punya file WAV `44.1kHz` mono valid & ukuran > 1 KB | Re-run `tts` untuk scene terkait |
| **Konsistensi provider** | Semua scene di `output/audio/tts-manifest.json` memakai satu penyedia yang sama | Re-run `tts` penuh |
| **Alignment timestamps** | `startSec < endSec` dan `startSec` monoton naik (`prev.endSec <= next.startSec`) | Re-run `align` atau perbaiki di `align.ts` |
| **Total durasi** | Dalam ±25% dari `meta.target_duration_sec` (toleransi wajar untuk narasi natural) | Info/warning; rapikan naskah jika jauh melenceng |
| **Gap antar scene** | Tidak ada jeda bisu > 2.0 detik yang tak disengaja | Cek padding di `build-props.ts` |
| **Word count caption** | Jumlah kata caption cocok dengan kata bersih naskah (tag `[...]` diabaikan) | Cek regex strip tag di `align.ts` |
| **Sinematografi multi-shot** | Scene `>= 4s` minimal 2 beat kamera; scene `>= 12s` minimal 3 beat kamera; bebas `wide` statis beruntun | Tambah variasi `cameraShots` dinamis |
| **Sinkronisasi Audio-Visual** | Seluruh `anchorWord` cocok dengan kata naskah, dan setiap scene `>= 5s` ber-SFX punya `visualCues`/`props`/`cinematicScene` | Perbaiki `anchorWord` atau tambah ilustrasi/visual cue |
| **Resolusi video** | `1920x1080` (16:9) atau `1080x1920` (9:16) via `ffprobe` | Cek parameter render di `render-cli.ts` |
| **Frame rate** | `30` fps | Cek `Root.tsx` & `render-cli.ts` config |
| **Loudness** | `-16.5 <= integrated LUFS <= -11.5` (target `-14.0 LUFS`), true peak `<= -1.0 dBTP` | Jalankan ulang `loudnorm` |
| **Ukuran file** | `< 100 MB` untuk video 60–90 detik | Cek CRF / bitrate encoding |

## 2. QA Manual (Review oleh User / Agen)

- [ ] **Narasi natural & seragam:** Tidak terdengar robotik, warna suara konsisten di semua scene.
- [ ] **Pelafalan:** Nama orang, istilah asing, dan angka terbaca benar (Bahasa Indonesia / Inggris).
- [ ] **Animasi stickman:** Tidak ada pose patah, anggota tubuh tetap tersambung di sendi, transisi halus.
- [ ] **Sinkronisasi:** Mulut buka-tutup dan highlight caption mengikuti ucapan secara real-time.
- [ ] **Keterbacaan caption:** Kontras tinggi terhadap background, ukuran cukup besar di 16:9 maupun 9:16, tidak menumpuk karakter stickman.
- [ ] **Audio mix:** SFX tidak menutupi suara narator; tidak ada clipping atau potong mendadak di akhir scene.
