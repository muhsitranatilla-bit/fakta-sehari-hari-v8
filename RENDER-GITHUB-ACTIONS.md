# Render via GitHub Actions — semua video Fakta Sehari-hari

Render penuh di VM ini makan ~3 jam (1,5 CPU, tanpa GPU). Jalur ini
memecah frame ke banyak runner GitHub paralel. **Terbukti 2026-12-23:**
render penuh SungkanShort (1448 frame, 20 chunk) selesai **19m42s**
(run #2 di repo `muhsitranatilla-bit/fakta-sehari-hari-v8`), ~9× lebih
cepat dari lokal. Konkurensi nyata hanya ~5–6 job bersamaan, sisanya
antre — jadi jangan berharap 20× lebih cepat.

## Cara kerja

1. **plan** — bagi range frame jadi N chunk (default 20).
2. **render-chunk** — tiap job (ubuntu-latest) checkout repo, decode
   aset `.b64`, install ffmpeg + `npm ci` + browser Remotion, lalu
   render 1 chunk jadi JPEG dengan `scripts/render_chunk_gh.sh`
   (skala 0,75, SwiftShader — sama persis dengan render lokal terbukti).
   Frame di-upload sebagai artifact (retention 3 hari).
3. **assemble** — download semua frame, verifikasi jumlah + ukuran,
   encode (Lanczos ke 720x1280, CRF 17), mux narasi dari
   `narration_b64`, upload mp4 final sebagai artifact `video-<label>`
   (retention 7 hari).

**Musik + SFX tidak dikerjakan di GitHub.** Setelah download mp4
final, jalankan `audio_mix.py` di folder video masing-masing secara
lokal (pola musik -6 dB yang sudah disetujui) — file musik itulah
yang di-upload ke YouTube.

## Video yang siap dirender

Semua komposisi terdaftar di `src/Root.tsx`. Input workflow untuk
render penuh tiap video:

| Video | composition | frame_end | flash_frame | narration_b64 | output_name |
|---|---|---|---|---|---|
| 01 sungkan | `SungkanShort` | 1447 | 168 | `assets/narration.mp3.b64` | `fakta-sehari-hari-01-v8-v2.mp4` |
| 02 pareidolia | `PareidoliaShort` | 1738 | 212 | `assets/narration-pareidolia.mp3.b64` | `fakta-sehari-hari-02-pareidolia.mp4` |
| 03 tidur | `TidurShort` | 1178 | 168 | `assets/narration-tidur.mp3.b64` | `fakta-sehari-hari-03-tidur.mp4` |
| 04 rumah | `RumahShort` | 1338 | *(kosong)* | `assets/narration-rumah.mp3.b64` | `fakta-sehari-hari-04-rumah.mp4` |
| motor | `MotorShort` | 1621 | *(kosong)* | `assets/narration-motor.mp3.b64` | `fakta-sehari-hari-motor.mp4` |
| menguap | `MenguapShort` | 1102 | 162 | `assets/narration-menguap.mp3.b64` | `fakta-sehari-hari-05-menguap.mp4` |
| air jam 6 | `AirJam6Short` | 1217 | 412 | `assets/narration-air-jam-6.mp3.b64` | `fakta-sehari-hari-air-jam-6.mp4` |

`frame_start=0`, `chunks=20`, `assemble=true`, `label` bebas
(mis. `air-jam-6-v1`). `frame_end` = `durationInFrames-1`;
`flash_frame` dari `FLASH_AT` di `src/videos/<slug>/story.ts`
(rumah `FLASH_AT=-100` dan motor tanpa flash = kosongkan).

Contoh air jam 6: composition `AirJam6Short`, frame 0–1217,
flash_frame `412`, narration_b64 `assets/narration-air-jam-6.mp3.b64`,
output_name `fakta-sehari-hari-air-jam-6.mp4`, label `air-jam-6-v1`.

## Render video baru

1. Tambah komposisi di `src/Root.tsx` (id, `durationInFrames` dari
   `TOTAL` di `story.ts` video itu, 720x1280, fps 30).
2. Buat narasi base64 (snapshot push hanya teks UTF-8):
   `base64 -w 76 narration.mp3 > assets/narration-<slug>.mp3.b64`
   lalu verifikasi `base64 -d` hasilnya byte-identical dengan aslinya.
3. Commit lokal, snapshot-push file non-workflow ke repo (lihat
   prosedur snapshot-push konektor GitHub; manifest dari
   `git ls-files` teks, exclude binary + workflow + sync record).
   **File `.github/workflows/render.yml` tidak bisa di-push lewat
   konektor** (GitHub App tidak punya izin Workflows) — perubahan
   workflow diterapkan lewat browser yang masuk sebagai pemilik repo.
4. GitHub: tab **Actions** → **Render Fakta Sehari-hari** →
   **Run workflow**, isi input sesuai tabel/pola di atas.
5. Download artifact `video-<label>` sebelum 7 hari, lalu
   musik+SFX lokal dengan `audio_mix.py`.

## Perbaikan sebagian

Jalankan workflow dengan range frame yang diperbaiki saja dan
`assemble=false`, mis. SungkanShort frame 640–730, `chunks=2`.
Download artifact `frames-*`, timpa frame lama, encode ulang lokal
(perintah encode ada di `REPORT.md`).

## Biaya

- Repo publik, runner standar: gratis, tanpa batas menit.
- Artifact: frame ~70 MB per render penuh (3 hari), video ~20 MB
  (7 hari).

## Kalau gagal

- Run pertama (2026-12-23) gagal semua chunk: `ffmpeg: command not
  found` — runner ubuntu-latest tidak lagi menyediakan ffmpeg.
  Sudah diperbaiki: step **Install ffmpeg** di job render-chunk dan
  assemble. Jangan hapus step itu.
- Satu chunk gagal: Re-run failed jobs; chunk yang sudah lengkap
  dilewati script (resumable).
- `npm ci` gagal: cek `package-lock.json` ikut ter-push.
- Frame kosong/aneh: buka log job di halaman Actions (log hanya
  tampil sambil masuk akun GitHub pemilik repo).

## Tes yang sudah dilakukan

- 2026-12-08: chunk SungkanShort 0–5 lokal, 6 frame, 55 detik.
- 2026-12-23: run penuh SungkanShort di GitHub sukses 19m42s
  (20/20 chunk + assemble, artifact 20.499.670 byte).
- 2026-12-23: generalisasi — chunk lokal `AirJam6Short` frame 0–5
  skala 0,75 via script baru: 6 frame >63 KB, 52 detik, lolos
  verifikasi. Narasi 6 video lain sebagai `.b64` decode-verified
  byte-identical.
