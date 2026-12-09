# MADEVERSE Production

Ruang produksi khusus MADEVERSE, channel engineering entertainment berbahasa Indonesia. Mulai dari [START_HERE.md](START_HERE.md).

**Episode 01: Bagaimana Crane Bisa Membangun Dirinya Sendiri Semakin Tinggi?**
Master disetujui Maul pada 9 Desember 2026. Engine aktif: **MADEVERSE Hybrid 1.0.0**, Remotion + React Three Fiber/Three.js, Blender GLB, 1080 × 1920 / 60 fps.

## Buka bagian yang dibutuhkan

| Bagian | Fungsi |
| --- | --- |
| [START_HERE.md](START_HERE.md) | Lanjut produksi dari chat baru |
| [ENGINE_LOCK.json](ENGINE_LOCK.json) | Identitas engine dan baseline yang disetujui |
| [episodes/registry.json](episodes/registry.json) | Nomor dan status episode resmi |
| [episodes/EP001-crane](episodes/EP001-crane) | Input, aset, suara, callout, QA dan approval Episode 01 |
| [engine/remotion](engine/remotion) | Source renderer dan alat authoring MADEVERSE |
| [docs/PRODUCTION.md](docs/PRODUCTION.md) | Perintah persiapan, preview, render dan QA |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Keputusan terbaru dan aturan pengembangan |
| [docs/NEXT_EPISODE.md](docs/NEXT_EPISODE.md) | Mulai topik berikutnya |

## Batas ruang kerja

Cabang **studio/madeverse** memiliki root, source, aset, katalog, dan workflow produksi sendiri. Lokasinya tetap di repository **Maulanahbb/SilidiStudio-Lab**; izin akses dan kuota Actions masih milik repository yang sama. Jangan merge seluruh cabang ini ke cabang produksi channel lain.

Renderer yang terbukti saat ini adalah episode crane. Core visual/callout dapat dipakai ulang, tetapi topik baru memerlukan model, mekanisme, naskah, timeline dan adapter scene tersendiri; mengganti judul bukan produksi episode baru.

Master yang diterima tetap memakai kode prototipe **04 / CRANE** di gambar. Identitas katalog resminya sekarang **MADEVERSE-001**. Lihat [approval](episodes/EP001-crane/APPROVAL.md).

Source lock mengacu commit `24e79e917dd23550ef59bdeea6ace2f6c5298be5`; input replay tersimpan di cabang ini dan tidak memerlukan artifact Actions lama yang kedaluwarsa. MP4 master disimpan terpisah; hash dan provenance ada di episode.json. Tidak ada publikasi ke channel dari workflow ini.
