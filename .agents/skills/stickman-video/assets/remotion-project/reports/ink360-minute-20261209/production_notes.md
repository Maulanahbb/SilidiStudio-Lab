# Ink360 B — episode satu menit

## Hasil yang dituju

**The Courier Who Tried to Finish Early** adalah cerita fiksi original tentang kurir yang menebak label dua paket agar cepat selesai. Ketika kesalahannya diketahui, ia mencoba menutupinya, membuat kedua paket hampir jatuh, lalu memperbaikinya bersama supervisor.

Episode ini mengembangkan desain B yang sudah ditinjau Maul: kepala putih berbayang plum, rambut menyatu pada volume kepala, anggota tubuh tipis berwarna plum, dan dunia kota 3D bertekstur. Statusnya **kandidat pengembangan**, belum merupakan persetujuan artistik final atau publikasi.

- Durasi sasaran dan timeline terukur: **60,000 detik / 1.800 frame / 30 fps**.
- Format native: **1080 × 1920**, H.264/AAC, BT.709.
- 21 bagian cerita; 2 karakter; 2 paket; troli, mobil, pintu, dan ruang dispatch yang tersambung.
- Kamera mengikuti target di koordinat dunia. Sudut depan, samping, dan belakang terlihat sepanjang cerita. Ini bukan satu orbit 360° tanpa putus.
- Perjalanan kedua dari kantor ke mobil mempunyai potongan waktu yang disengaja pada frame 1576 agar aksinya tetap terbaca dalam satu menit.

## Naskah dan kontinuitas

| Identitas paket | Tujuan benar | Label yang ditebak di awal |
|---|---|---|
| 17 | NORTH | SOUTH |
| 42 | SOUTH | NORTH |

Nomor permanen pada depan, belakang, dan bawah kotak tidak berubah. Label kertas berubah ke tujuan yang benar saat pemeriksaan selesai. Supervisor memegang paket 17 setelah penyelamatan; kurir memegang paket 42. Ikatan paket 42 terlihat terlebih dahulu, disusul paket 17. Keduanya dimuat kembali sebelum kunci diberikan.

Cerita memakai narator Inggris; kalimat supervisor juga dibacakan narator. Tidak ada klaim sinkron bibir dialog karakter.

## Perubahan akting dan kamera

Tatapan mengikuti label, nomor paket, ancaman paket jatuh, lawan main, dan arah berjalan. Perubahan ekspresi mencakup rasa percaya diri, lega terlalu cepat, cemas, panik, malu, fokus, dan lega setelah selesai.

Gerak pengambilan/penangkapan mempunyai tahap mendekat, menjangkau, kontak, menahan, dan melepaskan. Siku kurir menyentuh paket 42 sebelum paket itu bergeser. Jalur berjalan menghindari sudut troli. Kepala dan posisi tangan pada meja diperbaiki supaya tidak menutupi label.

Kamera meliputi travelling ke mobil, pergantian sudut untuk memperlihatkan nomor, travelling kembali ke pintu kantor, interior yang terlihat lewat pintu sebenarnya, detail pencocokan label, serta penyerahan kunci. Detail nomor belakang dan bawah mempunyai insert tersendiri agar bukti cerita terbaca.

## Audio dan caption yang benar-benar diukur

Supertonic 3 M1 Inggris, SDK 1.3.1, model revision `aafc6e32416a594460b32413efc49d7fe4ce6d46`. Sepuluh checksum model diverifikasi oleh job sintesis. Semua 21 cue mempunyai kecocokan kata ASR lengkap dan menghasilkan 63 frasa caption.

Suara tutur aktual berjumlah **47,73 detik**; penempatan seluruh cue dan jeda membentuk tepat 60 detik. Sintesis memakai speed 1.08 dan tidak memerlukan percepatan tambahan setelah sintesis (`atempo=1.0`). Tidak ada ucapan dipotong untuk mengejar durasi.

Mix memuat VO, ambience jalan berkelanjutan, musik original prosedural, dan Foley yang mengikuti kontak visual. Revisi sinkron mengubah jadwal efek suara tanpa menyintesis ulang VO atau mengubah durasi shot/caption. Pengukuran WAV revisi: **−14,59 LUFS / −1,99 dBTP**. Nilai audio AAC pada MP4 final harus dibaca dari laporan QA export, bukan diasumsikan sama dengan WAV.

ASR dan pengukuran teknis tidak menggantikan peninjauan dengar oleh manusia; tidak ada klaim persetujuan listener.

## Bukti dan batas pemeriksaan

Laporan gerak menguji semua 1.800 frame, target tangan, jangkar kaki, footprint troli/van, volume solid kamera yang dimodelkan, dan pengulangan 63 frame dalam urutan acak. Pengujian mencakup pixel tekstur wajah dan identitas label. Angka kontak menunjukkan kecocokan target pada rig yang dibuat; bukan sertifikasi simulasi fisika, tabrakan semua mesh, atau kesamaan 100% dengan referensi.

Export final diperiksa melalui jumlah frame hasil decode, resolusi, frame rate, durasi, codec, kanal/sample rate audio, decode menyeluruh, loudness audio hasil encode, dan sampel setiap bagian cerita serta kontak penting.

## Sumber dan penyimpanan kerja

Source dan workflow berada pada branch `experiment/ink360-minute-20261209` di repository `Maulanahbb/SilidiStudio-Lab`, folder `.agents/skills/stickman-video/assets/remotion-project/src/benchmark/ink360-minute/`.

Basis B: commit `8f40610af17b3563f85b0be012c09d327acb5dfc`. Sintesis voice: run 48220448325. Preview visual yang direvisi: run 48223673663, source commit `229911f5ee9413ea5695cb3771d3520411aa5001`.

Tekstur brick pavement dan brick wall berasal dari Poly Haven. File manifest mencatat URL sumber, lisensi CC0, MD5 dan SHA256 file yang diunduh. Geometri karakter/props, tekstur wajah, pakaian, papan, refleksi lingkungan, serta suara non-VO dibuat secara prosedural. Footage/audio video referensi tidak dimasukkan sebagai aset episode.

Data channel publikasi dan persetujuan publish belum ditetapkan. Biaya aktual runner tidak tersedia dari hasil workflow yang dipakai.
