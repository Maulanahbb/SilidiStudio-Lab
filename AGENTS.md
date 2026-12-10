# MADEVERSE — Independent QA & Engineering Audit

**WORKSPACE OVERRIDE:** current workspace is `qa/madeverse`. Read `docs/ROOM_GOVERNANCE.md` first. Treat `studio/madeverse` as a read-only reference. Its inherited instructions below describe production, not authorization to write there. Audit approved or candidate artifacts and propose test/QA patches. Do not produce competing full episode revisions, edit official registry or dispatch production workflows without separately scoped permission.

Do not follow inherited production commands as a write authorization. Read latest production status for context only; never auto-sync, merge, render, or promote. Approval must identify the specific action and destination. Use the approved baseline only as a frozen reference.

---

## Inherited production reference (read-only)

# MADEVERSE — aturan kerja cabang ini

## Scope dan sumber keputusan

- Kerjakan hanya MADEVERSE pada cabang studio/madeverse. Baca START_HERE.md, ENGINE_LOCK.json, production/STATUS.json, episodes/registry.json sebelum bekerja.
- Gunakan keputusan terbaru Maul dalam scope yang relevan. Baseline Episode 01 sudah disetujui 9 Desember 2026. Raka/VTK/Midnight Bell, Triesalot, Cartoon Room, dan personal branding memakai engine/aturan terpisah.
- Jangan merge cabang ini ke main/channel lain atau mengubah source mereka sebagai bagian pekerjaan MADEVERSE.
- Repository ini publik. Simpan Buku Pintar lengkap, kredensial, token, cookie dan data pribadi di tempat privat; jangan commit ke sini.

## Visual dan produksi

- Output 9:16, native 1080×1920, 60 fps, profile C Advanced Hybrid. Kuning struktur, teal, AO, material dan HDR mengikuti baseline.
- Callout harus menghubungkan marker objek → leader utuh → bar teks gelap. Jelaskan benda, fungsi atau sebab sesuai naskah. Posisi mengikuti komposisi, kiri/kanan/atas/bawah; overlap terbatas dengan struktur diizinkan.
- Untuk replay Episode 01, gunakan frozen assets, voice, props, timeline dan plan. Jangan regenerasi VO, mengubah FPS, kamera, mekanika atau warna diam-diam.
- Perubahan engine berikutnya dikerjakan sebagai kandidat versi baru dengan changelog dan preview. Jangan mengganti master yang disetujui sebelum hasil penggantinya diterima.
- Topic baru perlu fakta/sumber resmi, model dan adapter baru. Jangan menyebut mekanika ilustrasi sebagai simulasi struktur/keamanan operasional.

## Eksekusi dan QA

- Verifikasi SHA manifest; gunakan perintah tools/ dan workflow MADEVERSE. Jangan mengandalkan artifact Actions berumur 7 hari untuk input replay.
- Gunakan measured props (3380 frame untuk EP001). Render actual video untuk review ThreeCanvas; still-only rendering pernah menghasilkan overlay tanpa model.
- Isolasi stdin subprocess; FFmpeg pakai -nostdin. Jangan memberi renderer/FFmpeg akses ke stdin daftar frame.
- Bedakan pemeriksaan otomatis, review visual, persetujuan editorial, dan izin publikasi. Temporal/geometry QA adalah proxy; bukan jaminan nol flicker atau simulasi engineering bersertifikat.
- Penuhi tindakan rutin yang sudah diizinkan tanpa meminta konfirmasi ulang. Persetujuan render sebelumnya tidak memberi izin pembelian layanan baru atau publikasi ke channel.
- Di akhir pekerjaan perbarui status, registry, keputusan dan hasil verifikasi relevan. Jangan mengklaim file tersimpan, render selesai, atau skill terpasang sebelum ada bukti.

## Komunikasi

Gunakan Indonesia santai gue–lo, panggil bro. Beri hasil nyata dan tautan yang terverifikasi. Ringkas status; jelaskan blocker konkret. Tidak ada kerja otomatis setelah turn berakhir kecuali job eksternal benar-benar berjalan dan disebutkan statusnya.
