# Ink360 B — episode satu menit

## Hasil

**The Courier Who Tried to Finish Early** adalah cerita fiksi original tentang kurir yang menebak label dua paket agar cepat selesai. Ketika kesalahannya diketahui, ia mencoba menutupinya, membuat kedua paket hampir jatuh, lalu memperbaikinya bersama supervisor.

Episode ini mengembangkan desain B yang sudah ditinjau Maul: kepala putih berbayang plum, rambut menyatu pada volume kepala, anggota tubuh tipis berwarna plum, dan dunia kota 3D bertekstur. Statusnya **kandidat pengembangan**, belum merupakan persetujuan artistik final atau publikasi.

- Durasi ekspor dan timeline terukur: **60,000 detik / 1.800 frame / 30 fps**.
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

Mix memuat VO, ambience jalan berkelanjutan, musik original prosedural, dan Foley yang mengikuti kontak visual. Revisi sinkron mengubah jadwal efek suara tanpa menyintesis ulang VO atau mengubah durasi shot/caption. Pengukuran WAV revisi: **−14,59 LUFS / −1,99 dBTP**. Audio AAC pada MP4 akhir terukur **−14,64 LUFS / −1,63 dBTP**. Nilai ini diperiksa dari hasil encode, terpisah dari WAV.

ASR dan pengukuran teknis tidak menggantikan peninjauan dengar oleh manusia; tidak ada klaim persetujuan listener.

## Bukti dan batas pemeriksaan

Laporan gerak menguji semua 1.800 frame, target tangan, jangkar kaki, footprint troli/van, volume solid kamera yang dimodelkan, dan pengulangan 63 frame dalam urutan acak. Pengujian mencakup pixel tekstur wajah dan identitas label. Angka kontak menunjukkan kecocokan target pada rig yang dibuat; bukan sertifikasi simulasi fisika, tabrakan semua mesh, atau kesamaan 100% dengan referensi.

Export final diperiksa melalui jumlah frame hasil decode, resolusi, frame rate, durasi, codec, kanal/sample rate audio, decode menyeluruh, loudness audio hasil encode, dan sampel setiap bagian cerita serta kontak penting.

## Sumber dan penyimpanan kerja

Source dan workflow berada pada branch kandidat `experiment/ink360-minute-candidate-20261209` di repository `Maulanahbb/SilidiStudio-Lab`, folder `.agents/skills/stickman-video/assets/remotion-project/src/benchmark/ink360-minute/`.

Basis B: commit `8f40610af17b3563f85b0be012c09d327acb5dfc`. Sintesis voice: run 48220448325. Preview visual yang direvisi: run 48223673663, source commit `229911f5ee9413ea5695cb3771d3520411aa5001`.

Tekstur brick pavement dan brick wall berasal dari Poly Haven. File manifest mencatat URL sumber, lisensi CC0, MD5 dan SHA256 file yang diunduh. Geometri karakter/props, tekstur wajah, pakaian, papan, refleksi lingkungan, serta suara non-VO dibuat secara prosedural. Footage/audio video referensi tidak dimasukkan sebagai aset episode.

Data channel publikasi dan persetujuan publish belum ditetapkan. Biaya aktual runner tidak tersedia dari hasil workflow yang dipakai.

## Perbaikan terakhir dan ekspor yang diserahkan

Pemeriksaan native menemukan perubahan pose supervisor yang terlalu mendadak ketika mulai mundur sekitar 54,37 detik. Transisi yaw, lean, pelepasan tangan, dan pijakan kemudian diperhalus pada frame **1631–1644**. Sebanyak 15 frame native dirender untuk penggantian **1631–1645**; frame1645 cocok dengan pose akhir awal sehingga sambungan berikutnya tetap sama. Potongan dan sambungan pada MP4 akhir sudah diperiksa melalui sampel gambar aktual.

Ukuran perubahan posisi kepala pada transisi pertama turun dari sekitar 49,24 cm menjadi 2,08 cm pada koordinat rig. Ini bukti perbaikan transisi tersebut, bukan skor kemiripan terhadap referensi. Kurir dan transformasi kedua paket tetap sama. Tidak ada kegagalan baru pada jangkauan tangan/kaki yang diuji untuk potongan tersebut.

Empat bagian native berasal dari run **48225716671**, kemudian potongan perbaikan berasal dari run **48228322981**. Ekspor akhir berisi **1.800 frame, 60,000 detik, 1080 × 1920, 30 fps, H.264/AAC, BT.709**. Tidak ada upscaling atau interpolasi frame. Audio AAC dipertahankan identik byte per byte dari ekspor dasar terverifikasi; narasi dan timing tetap sama. Decode keseluruhan dan pengukuran audio pada MP4 terakhir kembali lulus.

Audit gerak dasar menyimpan 283 flag perpindahan target kaki pada ketinggian rendah. Flag itu mencakup transisi langkah/pose dan bukan pengukuran sliding pada piksel video. Laporan dasar dan pemeriksaan potongan perbaikan dibedakan dalam QA; ketepatan IK tidak disamakan dengan gerakan yang sempurna.

### Titik yang bisa dinilai saat menonton

- **00:09–00:14:** kamera mengikuti perjalanan kurir ke mobil.
- **00:26–00:32:** ekspresi dan pengungkapan nomor paket.
- **00:34–00:39:** paket bergeser dan kedua karakter menangkapnya.
- **00:41–00:46:** perjalanan kembali dan masuk ke kantor.
- **00:54–00:57:** transisi mundur yang diperhalus dan penyerahan kunci.

Aset narasi, musik, ambience, Foley, serta caption tersedia dalam `Ink360_Minute_Audio_Assets.zip`. Arsip audio merekam sumber dasar sebelum koreksi visual terakhir; semua audio dan waktunya tetap digunakan pada ekspor akhir.

**SHA256 MP4 akhir:** `05dadb2bcafa179f594fec028db6f60b5797840f7a71ce1f514eae76447bfce0`

**SHA256 acting source akhir:** `29ad56d2de1e625f561380de92fee108abce2fd28e322febd195f8c33248dd01`
