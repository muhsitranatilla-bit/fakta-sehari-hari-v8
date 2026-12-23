# Render via GitHub Actions — Fakta Sehari-hari video 01

Render penuh v8 di VM ini makan ~3 jam (1,5 CPU, tanpa GPU). Jalur ini
memecah 1448 frame ke banyak runner GitHub yang jalan paralel, jadi satu
video penuh selesai dalam hitungan menit, bukan jam.

## Cara kerja

1. **plan** — bagi range frame jadi N chunk (default 20).
2. **render-chunk** — tiap job (ubuntu-latest, 4 vCPU, 16 GB di repo publik)
   checkout repo, `npm ci`, `npx remotion browser ensure`, lalu render 1
   chunk jadi JPEG dengan `scripts/render_chunk_gh.sh` (skala 0,75,
   SwiftShader — sama persis dengan render lokal yang sudah terbukti).
   Frame di-upload sebagai artifact.
3. **assemble** — download semua artifact, verifikasi jumlah + ukuran frame,
   encode (`ffmpeg`, Lanczos ke 720x1280, CRF 17) lalu mux `narration.mp3`.
   Video final di-upload sebagai artifact.

## Setup (sekali saja)

1. Buat repo GitHub baru (publik = gratis tanpa batas; privat = jatah akun
   Free $12/bulan, ~2.000 menit Linux — satu render penuh ~200 menit).
   Nama bebas, mis. `fakta-sehari-hari-v8`.
2. Push isi folder ini ke repo (lihat "File yang di-push" di bawah).
   Jangan push `node_modules/` — runner menjalankan `npm ci` sendiri.
3. Di GitHub: tab **Actions** -> **Render Fakta Sehari-hari** ->
   **Run workflow**. Isi:
   - `frame_start` / `frame_end`: `0` / `1447` untuk video penuh.
   - `chunks`: `20` (maks job paralel akun Free).
   - `label`: mis. `v8-v2` (nama file final:
     `fakta-sehari-hari-01-v8-v2.mp4`).
   - `assemble`: `true` untuk video penuh.
4. Tunggu job selesai, lalu download artifact `video-<label>` dari halaman
   run tersebut. Artifact video tersimpan 7 hari, frame 3 hari — download
   segera.

## Perbaikan sebagian (mis. pita langit f640-730)

Jalankan workflow dengan `frame_start=640`, `frame_end=730`, `chunks=2`,
`assemble=false`. Download artifact `frames-0` + `frames-1`, timpa
frame lama di `frames-v2/f0640.jpg` … `f0730.jpg`, lalu encode ulang
secara lokal (perintah encode ada di `REPORT.md`, bagian "Render penuh v2").

## File yang di-push

- `src/`, `public/`, `package.json`, `package-lock.json`,
  `remotion.config.ts`, `tsconfig.json`, `narration.mp3` (396 KB),
  `.github/workflows/render.yml`, `scripts/render_chunk_gh.sh`,
  `RENDER-GITHUB-ACTIONS.md` (file ini), `REPORT.md`.
- JANGAN di-push (sudah di `.gitignore`): `node_modules/`, `frames*/`,
  `render-logs*/`, `remotion-tmp/`, video final `*.mp4`.
- JANGAN PERNAH push folder `references/` dari clone
  `mromidev/claude-animated-shorts` (materi studi privat, bukan bagian
  repo ini).

## Biaya

- Repo publik, runner standar: gratis, tanpa batas menit.
- Repo privat, akun Free: jatah $12/bulan (~2.000 menit Linux).
  Satu render penuh ≈ 20 job × ~10 menit ≈ 200 menit → ~10 render/bulan.
- Artifact: frame ~70 MB per render penuh (retention 3 hari), video
  ~20 MB (7 hari) — jauh di bawah jatah penyimpanan gratis.

## Kalau gagal

- Satu chunk gagal: job itu bisa di-re-run sendiri (Re-run failed jobs);
  chunk yang sudah lengkap dilewati script (resumable).
- `npm ci` gagal: cek `package-lock.json` ikut ter-push.
- `browser ensure` gagal: re-run job (unduhan Chromium kadang timeout).
- Frame hasil render kosong/aneh: cek log chunk di
  `render-logs-gh/chunk-<start>-<end>.log` (tersimpan di artifact? tidak —
  log hanya di output job; buka log job di halaman Actions).

## Tes lokal yang sudah dilakukan

- `scripts/render_chunk_gh.sh 0 5 /tmp/gh-test-frames 0.75`: 6 frame,
  55 detik, semua >20 KB, f0/f1 duplikat f2 sesuai desain (2026-12-08).
- Pembagian chunk diuji: 0-1447/20 chunk = 1448 frame tanpa celah dan
  tanpa duplikat; 640-730/2 chunk = f640-685 + f686-730.
- Workflow YAML lolos parse; job `plan`/`render-chunk`/`assemble` lengkap.
- Yang BELUM terbukti: kecepatan sebenarnya di runner GitHub (perkiraan
  ~3-5 dtk/frame di 4 vCPU) — buktikan dengan satu run penuh pertama.
