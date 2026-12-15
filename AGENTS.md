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

## Shared R&D / production handoff (14 Dec 2026)
- Before new production work, read [research/sync/README.md](research/sync/README.md), latest radar ideas/assets, production references and feedback from branch HEAD; pin knowledge commit and relevant IDs in the candidate plan. Recheck on next candidate, never mutate a running render.
- R&D proposals are not engine or editorial approval. Follow existing candidate and QA process. Production records scoped observed defects and test outcomes in research/sync/feedback.json. R&D reads that file and proposes solutions; no automatic adoption.

## Header direction (Maul, 14 Dec 2026)
- Historical v1 direction (superseded for new candidates on 15 Dec 2026): logo + MADEVERSE wordmark. Preserve historical renders and v1 source. No episode number, topic, progress strip or technical badge in top header. Technical labels and helpers belong at action or lower information area. Use candidate header component and confirm official logo before permanent promotion. Preserve historical masters and running jobs.

## Mainstream topic and sound direction (Maul, 15 Dec 2026)
- Prefer recognizable objects, transport, familiar construction and everyday manufacturing over obscure specialist research. Lead with the audience's question, not a technical paper or unfamiliar project. R&D and Production must read `docs/EDITORIAL_DIRECTION.json` and may use `docs/MAINSTREAM_TOPIC_QUEUE.json` as proposed leads. Novel topics only with a clear familiar payoff. Do not claim demand without data.
- Each new director plan includes visual-event sound cues, ambience, motor/flow/contact and restrained UI/transition sounds. Use actual measured motion timeline, separate stems, voice-first mix, original/licensed sounds, actual AV checks. Never overwrite approved masters; implementation remains candidate-tested.

## Ternyata gini — signature direction (Maul, 15 Dec 2026)
- New/revised candidates: exact upper-left text **Ternyata gini**, existing logo unchanged, no episode/progress badges. Use `brand/candidates/header-v2/`; never edit approved historical masters. Internal identifiers remain MADEVERSE.
- Scriptwriters, R&D and Production must read `docs/SCRIPTWRITER_BRIEF.md` and latest `docs/EDITORIAL_DIRECTION.json`. Hook first, spoken **Ternyata gini...** immediately next, then concrete explanation. First frame shows action; signature once, no bumper. Measure F1, event Foley and actual AV review.

## Familiar ≠ hanya sehari-hari (Maul, 15 Desember)
- Prioritaskan keajaiban konstruksi terkenal, landmark dunia/Indonesia, teknologi ekstrem, pulau buatan dan mesin raksasa yang dapat memancing pertanyaan publik. Baca `docs/EDITORIAL_DIRECTION.json` dan `docs/MAINSTREAM_TOPIC_QUEUE.json`; jangan hanya mengejar paper teknis atau berita terbaru. Rekomendasi Palm Jumeirah, Great Wall, lalu kandidat landmark lain; eskalator tetap eligible. Mix kategori adalah hipotesis produksi, bukan persentase yang disetujui atau klaim views.
