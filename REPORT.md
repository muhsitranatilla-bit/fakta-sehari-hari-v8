# v8 Remotion — Laporan Fase 1 (Stills)

**Tanggal:** 2026-12-01. **Status:** Fase 1 SELESAI — stills lolos cek konstruksi, menunggu verdict user. Video penuh TIDAK di-render, tidak ada yang di-upload, MEMORY.md tidak diubah.

## Yang dibangun

Proyek `~/workspace/fakta-motion/video-01/v8-remotion/` (salinan proyek uji yang sudah jalan, termasuk node_modules + headless shell). Komposisi baru **`SungkanShort`** (720×1280, 30 fps, 1448 frame) terdaftar di `src/Root.tsx` di samping `BridgeShort` (tidak diubah).

| File baru | Isi |
|---|---|
| `src/videos/sungkan/story.ts` | Timeline 5 adegan + kamera (SHOTS, CAMS, XFADE 6f, FLASH_AT 168, DOF), overlay subtitle/label/diagram/CTA |
| `src/videos/sungkan/world.ts` | Ruang tamu Indonesia 3D lukis (lantai papan, dinding krem, karpet oranye, sofa biru polos, jendela + tirai, gambar gunung + pink, jam 10:08, rak buku, tanaman, lampu rotan). Semua prop dari kode, TANPA GLB Kenney. Matahari tetap lewat jendela |
| `src/videos/sungkan/toon.ts` | Salinan toon.ts skill + ekstensi Fakta: outfit Si Penasaran (batik biru, motif wajik) & Bu RT (daster bunga, sanggul di ATAS kepala, kacamata bulat), prop "magnifier" & "plate" |
| `src/videos/sungkan/cast.ts` | Staging Fakta: Si di semua adegan, Bu RT di adegan 2–4; ekspresi per adegan (smile / smile_closed / laugh / grin); blink; contact blob |
| `src/videos/sungkan/Sungkan.tsx` | Komponen Remotion + post chain skill (ink → lens DOF → bloom → NEUTRAL tone map → grade) + overlay HTML Harinesia: subtitle 1 baris kata kunci kuning, label pil "BU RT" + pointer, kartu diagram SUNGKAN, panel CTA oranye + SUBSCRIBE |
| `src/videos/sungkan/{lights,paint,shade,ink,lensblur,grade,cardshade,build}.ts` | Salinan tak berubah dari template bridge |

**Narasi:** `video-01/narration.mp3` dipakai apa adanya (tidak di-generate ulang). `video-01/words.json` dibuat dengan faster-whisper (venv, model small): **141 kata, 48,24 dtk** — siap untuk lip-sync saat render penuh. (Perbaikan dari kegagalan pertama: faster-whisper/PyAV di VM ini error `metadata_errors`; solusinya decode mp3 ke raw PCM 16 kHz dengan ffmpeg lalu transcribe array numpy.)

**Render stills:** `npx remotion render … --frames=<f-2>-<f> --scale=0.75` (range 3 frame — `renderStill` menghasilkan frame kosong, gotcha skill yang sudah didokumentasikan). Output mp4 15 frame lalu diekstrak dengan ffmpeg. Kecepatan: **~7,5 dtk/frame** pada 540×960 (jauh lebih cepat dari 41 dtk/frame di laporan uji — komposisi 720×1280 lebih ringan dari 1080×1920). Stills tengah + akhir tiap adegan (10 frame) supaya push-in kamera ikut terverifikasi, bukan cuma tengah adegan.

## Stills final (540×960)

| Adegan | Frame | File |
|---|---|---|
| 1 Hook close-up | f90 (+f160 akhir) | `stills/sungkan-f90.jpg` (+ `sungkan-f160.jpg`) |
| 2 Cerita wide | f300 (+f465 akhir) | `stills/sungkan-f300.jpg` (+ `sungkan-f465.jpg`) |
| 3 Penjelasan + diagram | f700 (+f955 akhir) | `stills/sungkan-f700.jpg` (+ `sungkan-f955.jpg`) |
| 4 Twist | f1100 (+f1250 akhir) | `stills/sungkan-f1100.jpg` (+ `sungkan-f1250.jpg`) |
| 5 CTA | f1350 (+f1440 akhir) | `stills/sungkan-f1350.jpg` (+ `sungkan-f1440.jpg`) |

Sheet perbandingan: `stills/compare-sheet.jpg` (v8 kiri vs frame Harinesia asli kanan — hanya `h_true_fish_02.jpg` & `h_vape_01.jpg`; file `h_kerokan_*` TIDAK pernah dipakai).

## Skor vs Harinesia asli (skala sama dengan audit v7)

| Aspek | v8 | Catatan |
|---|---|---|
| Framing | **8,5/10** | Gramatika shot sama: close-up hook, wide two-shot, diagram, CTA. S4 karakter dekat tepi, S5 kaki di tepi bawah (crop close-up yang benar) |
| Karakter | **7/10** | Chibi bean-head, ekspresif (laugh X-eyes, grin), outfit + prop benar, konstruksi bersih. Tapi wajah lebih sederhana dari Harinesia (mata titik, tanpa highlight, tanpa tekstur) dan karakter lebih kecil di frame wide (~45% vs ~60-70%) |
| Latar | **7,5/10** | Ruangan lengkap 10+ prop, tekstur lukis, DOF, ink outline. Tapi lebih datar/jarang dari adegan Harinesia yang padat (warung penuh barang, pantai + laut + perahu) |
| Label | **9/10** | Pil "BU RT" + pointer putus-putus sampai ke kepala — sama konsepnya dengan pil "PENGUSAHA" Harinesia |
| Subtitle | **9/10** | 1 baris, kata kunci kuning, posisi + outline sama |
| Interaksi | **8/10** | Kaca pembesar diangkat, piring ditawarkan dua tangan, berdua tertawa — terbaca; prop agak kecil di wide shot |

**Verdict fase 1: LOLOS cek konstruksi.** Tidak ada cacat konstruksi tersisa (lihat bawah). Gap yang tersisa adalah kualitas gambar sistem (bean-head Pen API vs chibi ilustrasi Harinesia), bukan cacat individual — sama seperti kesimpulan v7.

## Cacat yang ditemukan & diperbaiki (3 ronde render)

1. **Ronde 1 → 2:**
   - Pita langit biru di atas dinding (S2/S4/S5) — dinding hanya 2,8 m, frame wide melihat ke atasnya. Dinding dinaikkan 2,8 → 4,6 m, lalu 5,2 m (S3 look-up butuh lebih tinggi). Terverifikasi hilang (top row pixel abu-abu, bukan biru).
   - Close-up S1 kepala terpotong tepi atas/samping — kamera terlalu dekat + titik tatap salah: pusat kepala sebenarnya ~1,20 m (bukan 1,44 m — dihitung dari design space toon.ts). Kamera ditarik (z 2,7 → 4,2), look y 1,42 → 1,20.
   - Diagram S3 menutupi kedua karakter — kartu diperkecil (500 → 400 px) + kamera S3 diubah jadi look-up (look y 1,64) supaya karakter berdiri di paruh bawah, kepala di bawah kartu, kaki utuh.
   - S5 Si terpotong di tepi kiri — kamera dipusatkan ke Si (look x −0,25 → −0,7); panel CTA dipindah ke bawah (top 470 → 760) supaya wajah + kaca pembesar terlihat.
   - Pointer label BU RT menggantung di udara — dipanjangkan 66 → 175 px, sekarang sampai ke sanggul.
   - Subtitle S1 & S4 meluber 2 baris — font 40 → 34 px; subtitle S4 dipersingkat jadi "Dua-duanya sungkan!" (narasi tetap utuh).
2. **Ronde 2 → 3 (temuan sistematis):** push-in kamera terlalu agresif — rate 0,0015–0,0025/frame berlipat jadi 0,5–0,6x selama adegan panjang, sehingga karakter terpotong tepi di AKHIR adegan (S3 f700: kedua kepala terpotong kiri/kanan). Rate diturunkan ke 0,0004–0,0012 (push akhir 0,8–0,9x). Kamera S3 dilebarkan (z 5,0 → 5,8, fov 44).
3. **Ronde 3 → 4:** hanya sisa pita langit tipis di S3 (dinding 4,6 m kurang untuk look-up) — dinding 5,2 m, terverifikasi hilang.

## Cek crop (skill animated_short_frame_check)

Semua dicek dengan crop 2x di `stills/check_*.png`: kepala/leher Si (dagu menimpa bahu, tanpa leher tabung), kepala Bu RT (sanggul di ATAS-tengah, kacamata bulat, dagu menimpa bahu), tangan kaca pembesar (kepalan DI ATAS gagang, garis jari kelihatan), tangan piring (dua kepalan DI ATAS tepi piring, garis jari kelihatan), kaki/sepatu Si & Bu RT (utuh di lantai/karpet, sepatu di bawah hem daster), kepala tertawa S4 (mata X + mulut terbuka), kepala grin S5. **Semua bersih.**

## Yang masih kurang (jujur)

- **Karakter lebih kecil di frame wide** (~45% tinggi frame vs Harinesia ~60-70%) dan **wajah lebih sederhana** (mata titik/arc, tanpa highlight mata, tanpa shading kulit, tanpa tekstur kain selain motif batik/daster). Ini batas sistem Pen API bean-head, bukan cacat yang bisa diperbaiki satu-satu.
- **Latar lebih jarang** dari Harinesia (dinding abu-abu polos di area atas; rak buku & tanaman sering di luar frame wide). Bisa ditambah: gambar dinding lebih banyak, tirai lebih lebar, tanaman kedua.
- **Belum terverifikasi:** animasi gerak (lip-sync vokal, kedip, kamera glide, crossfade, flash setelah hook), suara, dan timing kata vs narasi — semua itu hanya terlihat di video bergerak, bukan stills.
- **Perkiraan render penuh:** ~7,5 dtk/frame × 1448 frame ≈ **3 jam** pada skala 0,75 (540×960) — jauh lebih ringan dari perkiraan 16 jam di laporan uji (yang dihitung pada 1080×1920). Render skala penuh 720×1280 akan lebih lama; opsi: render 0,75 lalu upscale, atau render penuh semalaman.

## Menunggu verdict user

1. Apakah stills di atas sudah cukup dekat untuk **render video penuh** (3 jam, resumable per frame)?
2. Atau dorong dulu gambar karakternya (karakter lebih besar di frame wide, wajah lebih detail) sebelum render?
3. Catatan: v7-hybrid (karakter AI) dan v7-code masih menunggu pilihan untuk upload — v8 adalah jalur ketiga (pipeline kode 3D). Jika v8 dipilih, upload package `UPLOAD-video-01.md` tetap berlaku (judul/deskripsi sama).

---

## Revisi karakter — Fase 1b (2026-12-01)

**Status:** SELESAI — stills revisi lolos cek konstruksi + crop 2x, menunggu verdict user. Video penuh TIDAK di-render, tidak ada yang di-upload, MEMORY.md tidak diubah.

**Pilihan user (2026-12-01 13:10 WITA):** "Dorong gambar karakter dulu (lebih besar, wajah detail, kaca pembesar dipegang)" — sebelum render penuh.

### Perubahan

1. **Karakter lebih besar (cast.ts + story.ts):** skala karakter 1 → 1,2 (tinggi ~1,68 m → ~2,02 m), posisi dirapatkan (Si x −0,75 → −0,5; Bu x 0,85 → 0,5), kamera wide didekatkan (S2/S4 z 6,4/6,0 → 4,6; fov 44/42 → 42/41). Push-in TIDAK dinaikkan — malah diturunkan (S2 0,0006 → 0,00012; S4 0,0007 → 0,00012) supaya akhir adegan tidak terpotong. Hasil ukur: S2/S4 karakter **~71–75% tinggi frame** (target ≥60% tercapai); S3 ~45% (terbatas kartu diagram di 40% atas + subtitle — ruang tersisa hanya ~54%).
2. **Wajah lebih detail (toon.ts):** highlight putih di mata "dot"/"small"; 3 helai rambut pendek di dekat hairline (warna #3A3A48, di dalam kepala); bayangan lembut di bawah dagu; lipatan vertikal di batik & daster + garis hem; glint di lensa kacamata Bu RT. **Koreksi komentar lama:** "pusat kepala ~1,20 m" di story.ts fase 1 sebenarnya DAGU — pusat kepala ~1,44 m, mahkota ~1,68 m (design y 420/309/198 di atas sol 975, SU 0,00216). SI_EYES/BU_EYES diperbaiki 1,20 → 1,73 m (skala 1,2); look kamera S1/S5 disesuaikan (1,6/1,55 m).
3. **Kaca pembesar dipegang (toon.ts — cacat utama):** lengan kanan Si diangkat (tangan di samping wajah, bukan di dada); lensa dipindah ke kanan-atas kepalan (hx+49u, hy−50u), rim emas lebih gelap #D9962B + kaca lebih pekat. **Temuan saat cek crop:** kepalan tangan TIDAK kelihatan — kepala digambar SETELAH prop (bodyFront: prop lalu faceFront), jadi fill kepala menutupi gagang + kepalan yang menempel di tepi kanan kepala. Perbaikan: magnifier dipindah digambar SETELAH kepala (`magHand` dicatat di loop lengan, digambar setelah `p.rot = null`), kepalan + garis jari sekarang kelihatan di atas gagang, di tepi pipi. Terverifikasi di crop 2x f90/f300/f1350.
4. **Bonus latar (world.ts):** gambar batik (motif wajik biru, tengah oranye) di dinding antara jendela dan jam (x −1,2..−0,5, y 1,9–2,35) — dinding atas tidak lagi kosong. Diagram S3 dinaikkan (top 130 → 110); pointer label BU RT dipendekkan 175 → 70 px supaya ujungnya tepat di sanggul (kepala sekarang lebih tinggi di frame).

**Jalan buntu yang dicoba lalu dibuang:** helai rambut sebagai busur panjang (arc) di atas rambut — busur keluar dari siluet kepala dan terbaca seperti antena di crop. Diganti 3 goresan pendek di dalam rambut.

### Stills revisi (540×960, `stills/sungkan2-f*.jpg`, tidak menimpa fase 1)

| Adegan | Frame | File |
|---|---|---|
| 1 Hook close-up | f90 (+f160 akhir) | `stills/sungkan2-f90.jpg` (+ `sungkan2-f160.jpg`) |
| 2 Cerita wide | f300 (+f465 akhir) | `stills/sungkan2-f300.jpg` (+ `sungkan2-f465.jpg`) |
| 3 Penjelasan + diagram | f700 (+f958 akhir) | `stills/sungkan2-f700.jpg` (+ `sungkan2-f958.jpg`) |
| 4 Twist | f1100 (+f1252 akhir) | `stills/sungkan2-f1100.jpg` (+ `sungkan2-f1252.jpg`) |
| 5 CTA | f1350 (+f1440 akhir) | `stills/sungkan2-f1350.jpg` (+ `sungkan2-f1440.jpg`) |

Sheet perbandingan baru: `stills/compare-sheet2.jpg` (v8-revisi kiri vs Harinesia asli kanan). Crop cek 2x: `stills/check2/sungkan2-f*_maghand.jpg`, `..._plate.jpg`, `..._feet.jpg`. Skrip crop: `scripts/check2.py`; sheet: `scripts/compare_sheet2.py`.

### Skor baru vs Harinesia asli

| Aspek | Fase 1 | Fase 1b | Catatan |
|---|---|---|---|
| Framing | 8,5 | **9** | Karakter mengisi frame seperti Harinesia di S2/S4/S1/S5; S3 tetap terbatas diagram |
| Karakter | 7 | **8** | Lebih besar, highlight mata, helai rambut, shading dagu, lipatan baju, glint kacamata. Wajah tetap lebih sederhana dari Harinesia (mata titik/arc, tanpa pipi/blush, tanpa hidung) |
| Latar | 7,5 | **8** | Gambar batik isi dinding atas; tetap lebih datar dari adegan Harinesia yang padat & bertekstur |
| Label | 9 | **9** | Pointer sekarang tepat di sanggul |
| Subtitle | 9 | **9** | Tetap 1 baris, kata kunci kuning |
| Interaksi | 8 | **9** | Kaca pembesar jelas dipegang (kepalan + garis jari di atas gagang, lensa di depan dada/bahu); piring dua tangan |

**Cek konstruksi fase 1b — semua bersih:** kepala utuh (tidak terpotong tepi atas), kaki/sepatu utuh di lantai di semua wide (f300/f465/f700/f958/f1100/f1252), tidak ada yang keluar frame kiri/kanan, akhir adegan tidak terpotong push-in, kepalan kaca pembesar kelihatan di semua adegan, tangan piring dua kepalan di tepi piring, diagram tidak menutupi kepala, subtitle 1 baris tidak menabrak kaki (f958 kaki ~93%, subtitle ~96% — rapat tapi tidak tumpang).

### Yang masih kurang (jujur)

- Wajah tetap batas sistem bean-head: mata titik/arc (bukan mata ilustrasi ber-shading seperti Harinesia), tanpa hidung, tanpa tekstur kulit; kaki garis tipis (bukan tungkai penuh). Mendorong lebih jauh butuh rig wajah baru, bukan tweak.
- Latar tetap lebih datar dari Harinesia (dinding abu-abu polos, sofa sederhana, tanpa tekstur/nuansa); S3 karakter hanya ~45% karena kartu diagram.
- Lensa kaca pembesar menutupi sebagian jam dinding di sebagian besar shot (lensa di depan jam) — minor, terbaca wajar.
- Belum terverifikasi (sama seperti fase 1): animasi gerak, lip-sync, suara, timing kata — hanya terlihat di video bergerak.

### Menunggu verdict user (fase 1b)

1. Apakah stills revisi sudah cukup untuk **render video penuh** (~3 jam, skala 0,75, resumable)?
2. Atau dorong lagi gambar karakter (rig wajah baru / latar lebih padat) sebelum render?

---

## Render penuh — bug crossfade & perbaikan (2026-12-01)

**Status:** render berjalan (resumable per chunk 100 frame). User menyetujui render penuh 2026-12-01 14:39 WITA setelah stills revisi fase 1b.

**Bug ditemukan saat QA frame (bukan dari stills):** frame 171–199 (29 frame, ~1 dtk awal adegan 2) dan ~476–499 (awal adegan 3) adalah KANVAS 3D KOSONG — hanya latar krem #f5e9d0 + overlay HTML (label/subtitle/diagram). Terverifikasi dengan scan std/unique-color seluruh frame 0–499 + render diagnostik fresh (diag1–diag5). Stills fase 1/1b tidak menangkap ini karena stills diambil di TENGAH adegan (f90/f300/f700/f1100/f1350), bukan di awal adegan.

**Penyebab:** `XFADE` (crossfade 6 frame) membuat DUA `<ShotView>` (dua WebGL canvas) hidup bersamaan dan berbagi SATU `World` (satu `world.root`, satu pool tekstur). Setelah crossfade collapse (lapisan tinggal 1), canvas 3D tidak me-render ~29 frame lalu pulih sendiri di frame ~200. Terbukti: dengan `XFADE={}` (hard cut), frame 171–180 dan 472–482 langsung berisi adegan penuh (std 40–70, unique ~54–64k).

**Perbaikan (minimal, 1 baris):** `src/videos/sungkan/story.ts` — `XFADE = {}` + komentar penjelasan. Hard cut di tiap pergantian adegan (sesuai gramatika kamera skill + gaya potongan Harinesia). Flash putih setelah hook (FLASH_AT=168) tetap dipertahankan. `render_full.sh` juga diperbaiki: `frame_ok` mengecualikan frame 168 (flash putih penuh yang sah, ~11 KB) dari ambang 20 KB.

**Dampak:** frame hasil render lama yang mengandung blank (chunk 100–199 dan 400–499) DIHAPUS dan dirender ulang dengan kode perbaikan; chunk 0–99, 200–299, 300–399 sudah terverifikasi bersih dan dipakai apa adanya. Render dilanjutkan dari chunk 500–599.

**Riwayat render:** chunk 0–99 (11:50), 100–199 (9:28), 200–299 (6:36), 300–399 (7:01), 400–499 (8:16) selesai sebelum proses pertama terbunuh (SIGTERM, kemungkinan restart VM, ~07:27). Proses kedua dimulai ulang 07:28 dan dihentikan manual saat bug ditemukan. Browser sempat crash 2x (frame 104/105 dan 520/521, retry berhasil) — diduga tekanan memori (RAM bebas ~550 MB).

### Render penuh SELESAI (2026-12-01 09:48 WITA)

- **Semua 1448 frame selesai** — driver `scripts/render_full.sh` selesai exit 0; proses sempat terbunuh 2x lagi (SIGTERM, restart VM) dan dilanjutkan dari progress log (total waktu render ~4 jam dinding, 3 kali jalan).
- **Scan QA seluruh frame:** 1448/1448 ada, tidak ada yang hilang; satu-satunya frame yang ditandai scan adalah f0168 (flash putih penuh — sah). Tidak ada lagi frame kanvas kosong di transisi 168/472/965/1259.
- **Encode:** `ffmpeg -framerate 30 -i frames/f%04d.jpg -vf scale=720:1280:lanczos -c:v libx264 -crf 17` → `silent.mp4`, lalu mux `../narration.mp3` apa adanya (`-map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest`). Tidak ada musik/SFX tambahan — proyek tidak punya timeline audio; final = gambar + narasi (sama seperti v7).
- **Final:** `fakta-sehari-hari-01-v8.mp4` — 12.532.994 byte (~12 MB), 48,24 dtk, 720×1280, 30 fps, H.264 + AAC. Folder `frames/` (1448 JPEG) tetap disimpan untuk re-encode murah.
- **QA final:** ffprobe cocok (48,24 dtk / 720×1280 / 30 fps / AAC); `blackdetect` + `freezedetect` (≥0,5 dtk): nihil; cek gerak tiap 48 frame: semua berubah (diff 4,0–60), lompatan besar di tiap cut adegan (167→172: 49,3; 471→476: 59,8; 964→968: 60,2; 1258→1262: 52,8); frame final dicek langsung di t=3/24/45 dtk — bersih (kepala, tangan kaca pembesar, kaki, subtitle, diagram, CTA).
- **Transkrip Whisper (qa/transcript.txt):** semua kalimat naskah hadir. Artefak yang sudah dikenal: nggak→gak, tuan→Tuhan, dibilang→di bilang, ya→iya — bukan kalimat hilang.
- **Belum di-upload.** Menunggu pilihan user: v7-hybrid, v7-code, atau v8 ini. Paket upload `UPLOAD-video-01.md` tetap berlaku (judul/deskripsi sama).

---

## Gestur — Fase 2 (2026-12-01)

**Status:** SELESAI — klip tes gerak per adegan lolos verifikasi, menunggu verdict user. Video penuh TIDAK di-render ulang, tidak ada yang di-upload, MEMORY.md tidak diubah.

**Pemicu:** user 2026-12-01 20:14 WITA: "Karakternya cuman diam gitu aja? Gak ngapa ngapain? Cuman latar pindah pindah doang?" — BENAR. Verifikasi Muse: frame 7/10/13 dtk (adegan 2) dan 34/37/40 dtk (adegan 4) pose-nya IDENTIK, hanya kedip + push-in kamera. QA gerak sebelumnya keliru: hanya cek frame ada & tidak hitam, bukan membandingkan frame berjarak detik DALAM satu adegan. Mulut pun tidak bergerak sama sekali (ekspresi statis per adegan, tanpa lip-sync).

### Sistem pose yang dibangun

- `src/videos/sungkan/toon.ts` — `FrontOpts` baru: `magLift` (−1 rendah .. 0 rest .. 1 tinggi), `magOut` (0..1, lensa menunjuk ke karakter lain), `plateLift` (0 pinggang .. 1 dada, disodorkan), `armL` (tangan kiri: `hang` | `raise` telapak terbuka | `pointUp` | `pointDown` | `wave`, dengan `waveL` −1..1), `mouthOpen` (lip-sync 0..1). Tangan gestur: kepalan kulit + garis jari (gaya sama seperti kepalan kaca pembesar), bukan titik tinta. Aturan tangan tetap: tangan yang memegang digambar terakhir di atas benda; prop mengikuti tangan (lensa ikut kepalan, piring + kepalan ikut `plateLift`).
- `src/videos/sungkan/cast.ts` — keyframe pose per adegan (`SI_KEYS`/`BU_KEYS`, frame diikat ke `words.json`): field numerik diinterpolasi smoothstep antar key, field diskrit (mode, armL) melangkah di key. Gerak periodik sebagai override: angguk S3, lompat-tertawa S4, goyang-lambaian S5. `stage()` kini menghitung pose per frame (bukan satu pose statis per adegan).
- `src/videos/sungkan/words.ts` (baru, digenerate dari `video-01/words.json`) — lip-sync: mulut terbuka mengikuti amplop kata (sinus per kata, 0 di jeda antar kata); mulut laugh/grin tidak di-override. Mesin gerak `bodyFront` yang sudah ada (mode `stroll` langkah kaki + bob, `tilt`, `headTilt`) akhirnya dipakai — sebelumnya `stage()` selalu memanggil `mode: "stand"`.

### Gestur per adegan (diikat ke beat narasi)

| Adegan | Gestur |
|---|---|
| 1 Hook (f0–168) | Kaca pembesar naik dari dada ke samping mahkota (magLift −0,7 → 0,6), kepala menoleh kiri-kanan (look ±1, headTilt ±5–10°), miring kepala saat "makan?" |
| 2 Cerita (f168–472) | Si BERJALAN masuk dari luar frame kiri (x −2,2 → −0,5, mode `stroll`, 4 langkah, f168–228); Bu RT MENYODORKAN piring ke dada + condong ke Si (plateLift → 1, tilt −5°); Si melangkah mendekat + angkat telapak tangan saat "sedikit saja, Bu" (f392–417) |
| 3 Penjelasan (f472–965) | Si mengangguk 2x (f495–545), MENUNJUK kartu diagram dengan telunjuk kiri (f640–700), mengangkat bahu + telapak terbuka saat "tidak jujur" (f780–830); Bu RT mengangguk (f850–900) |
| 4 Twist (f965–1259) | Berdua TERTAWA sambil melonjak 2x/detik (bounce 0,05 m, terukur: kepala 10–11 px lebih tinggi di puncak), Si menunjuk Bu RT dengan kaca pembesar (magOut → 0,7, f1049–1130) |
| 5 CTA (f1259–1448) | Si MELAMBAIKAN tangan kiri ke kamera (f1294–1380, goyang 2x/detik), lalu menunjuk ke bawah ke arah SUBSCRIBE (f1382–1440) |

### Klip tes gerak (`gesture-tests/`, skala 0,75, skrip `scripts/gesture_tests.sh`)

| Adegan | Bukti | Hasil |
|---|---|---|
| S1 | stills f10/f45/f90/f130 | Lensa naik dari pipi ke mahkota; kepala menoleh kiri → kanan; mulut "O" saat kata berjalan (lip-sync) |
| S2 | klip `s2-walk.mp4` (f172–240, 2,3 dtk) + stills f260/f400 | f172 hanya Bu RT (Si di luar frame) → f206 Si setengah masuk, kaki melangkah → f240 Si tiba; f260 piring di dada, dua kepalan di tepi; f400 telapak terbuka terangkat, Si melangkah mendekat |
| S3 | stills f520/f670/f800 | f520 angguk; f670 telunjuk kiri menunjuk kartu; f800 telapak terbuka + kepala miring (angkat bahu) |
| S4 | klip `s4-laugh.mp4` (f1000–1070, 2,4 dtk) + still f1120 | Kepala terukur 10–11 px lebih tinggi di puncak lompatan (f1000/f1035 vs f1070); lensa bergeser ke kanan menunjuk Bu RT (magOut) |
| S5 | stills f1310/f1400 | f1310 telapak melambai di kiri kepala, jelas; f1400 telunjuk menunjuk ke bawah ke arah SUBSCRIBE |

Sheet perbandingan per adegan: `gesture-tests/sheet-s1.jpg` … `sheet-s5.jpg` (skrip `scripts/gesture_sheets.py`).

### Cacat yang ditemukan saat tes & diperbaiki

1. **Lensa terpotong tepi frame (S1 f130):** magLift 0,4 + kamera close-up S1b membuat lensa menyentuh tepi kanan-atas. → magLift akhir adegan diturunkan (f100: 0,3, f130/f160: 0,15); still di-render ulang, lensa kini utuh di dalam frame.
2. **Telapak "sedikit saja" terpotong tepi kiri (S2 f400):** tangan terangkat Si (x −0,5) jatuh di luar tepi frame wide. → Si melangkah mendekat (x −0,35) selama gestur; still di-render ulang, telapak + 3 jari kini utuh di dalam frame.
3. **Tangan tunjuk SUBSCRIBE tersembunyi di balik panel CTA (S5 f1400):** panel CTA adalah overlay HTML di atas tampilan 3D — tangan di bawah tepi atas panel tidak terlihat. → titik tangan dipindah ke atas panel (dada, jari menunjuk ke bawah ke arah panel).
4. **Tangan melambai tertutup rambut (S5 f1310):** tangan di x ~181 jatuh di dalam siluet kepala (tepi kiri ~182) yang digambar setelah lengan. → tangan digeser ke kiri (x ~162), kini jelas di luar kepala.

### Yang masih kurang (jujur)

- Lompatan tertawa 0,05 m (10 px) terasa hidup di video bergerak, tapi kecil di stills — kalau user mau lebih melonjak, naikkan ke 0,08 m (perlu render ulang klip S4 saja).
- Mulut lip-sync memakai amplop kata (buka-tutup per kata), bukan bentuk vokal per huruf seperti v4/v7 — ritmenya benar, bentuknya sederhana.
- Gestur tangan masih 2D datar (kepalan + garis jari) — bukan tangan berpose penuh; batas sistem Pen API.
- Render ulang penuh (~4 jam, resumable) BELUM dilakukan — menunggu verdict user atas klip tes ini.

### Menunggu verdict user (fase 2)

1. Apakah klip tes gerak ini sudah cukup hidup untuk **render ulang video penuh** (~4 jam, skala 0,75, resumable, frame lama yang tidak terdampak gestur bisa dipakai ulang)?
2. Atau ada gestur yang masih kurang / perlu diubah dulu?

---

## Gerak Hidup — Fase 3 (2026-12-01)

**Resep yang dipakai (dari skill, bukan karangan sendiri):**

| Resep | Sumber | Dipakai di |
|---|---|---|
| Setiap hold harus creep — tidak ada yang statis > 4 frame | cartoon-audio-short §4.5; muse-animated-shorts | Kamera: push-in naik (S2/S4 0,00012 → 0,0004/f, S3 0,0005, S5 0,0008) + drift lateral ±0,05 m periode 6 dtk; idle terus-menerus di semua karakter |
| `idle(f, seed)` ke setiap card + `blinkAt` | cartoon-audio-short §4.5 | `cast.ts idle()`: napas (y ±4 mm, ~2,5 dtk), micro-drift kepala (±1,2°, ~7 dtk), weight shift (±0,8°, ~5 dtk), kaca micro-drift — tidak pernah 0 |
| Anticipation → `back` overshoot → `spring` settle | cartoon-audio-short §4.5 | `poseAt`: lengan (magLift/magOut/plateLift/waveL) pakai easeOutBack(1,2) ~5% overshoot; kunci antisipasi 4 f sebelum gerak utama (kaca/piring turun sedikit, kepala menunduk sebelum telapak naik) |
| Tertawa = alternating tilt + bob | cartoon-audio-short §4.5 | S4: tilt ±3,5° (2 Hz) TIDAK sefase dengan bob 0,08 m (dari 0,05); kepala menengadah ke belakang di puncak; Bu RT berlawanan fase |
| Walk = jarak + fase langkah, kaki menapak, bob 3–7% | cartoon-audio-short §4.5 | S2 stroll sudah bob 3% + ayunan lengan (`hang` pakai fase langkah); jalan tetap 60 f masuk dari kiri |
| Reaksi visual mendarat 0–3 frame SEBELUM kata | kedua skill | Face-first: ekspresi berganti 3 f sebelum kata ("shock" f73 → "makan?" f76; "shock" f389 → "sedikit" f392; "nervous" f635 → "takut" f638) + kedip paksa menutupi pergantian (`swapBlinkAt`) |
| Ekspresi berganti 0–3 f sebelum kata, kedip menutupi | muse-animated-shorts | Sama seperti di atas; kedip 0,5–2,3 dtk dipertahankan (`lidAt`) |
| Push-in 0,15–0,35%/f (0,6%/f kata pukulan), 7-frame impact kicks, roll 4–5° | muse-animated-shorts | Push-in disesuaikan framing (13%/adegan, fase 1 membuktikan 0,0015+ memotong karakter); kick 7 frame di f965 (tertawa) & f1091 ("dua-duanya"); roll ±2° saat tertawa |
| "A 15-second low-resolution preview render is the fastest way to judge motion" | muse-animated-shorts | Verifikasi pakai klip preview pendek (skala 0,75), bukan stills |
| Secondary motion: sesuatu SELALU bergerak | cartoon-audio-short §4.5 + studi Harinesia (ombak/daun/cahaya) | Dunia: jarum detik jam (1 putaran/menit), awan lewat jendela, matahari drift ±0,15 m, lampu berdenyut; overlay: "!" pop, not musik, SUBSCRIBE berdenyut |
| Diagram beranimasi elemen demi elemen | Studi Harinesia (Nelayan 20–26 dtk: ikan bertambah, angka menghitung) | S3: judul pop-in, panah lingkaran tergambar (20 f), label pop satu per satu mengikuti kata ("tawaran" f510, "takut" f638, shrug f780) |
| Kepala memimpin, badan menyusul; wajah dulu, lengan kemudian | Studi Harinesia (a)–(f) | Kunci kepala 4–6 f sebelum kunci lengan (S3: headTilt f636 → pointUp f640; S4: headTilt f1045 → magOut f1049; S5: headTilt f1290 → wave f1294) |
| Lip-sync per suku kata | Studi Harinesia (mulut berubah tiap ~100 ms) | `mouthAt` baru: kata dipecah per vokal (a/i/u/e/o), 1 pulsa per suku kata, tidak pernah menutup penuh di tengah kata (lantai 0,25), puncak mengikuti vokal (a/o lebar, i/u sempit) |
| **Sengaja TIDAK dipakai** | Studi Harinesia (d), (e) | TIDAK ada squash & stretch badan dan TIDAK ada secondary motion tertinggal pada rambut/sanggul/kaca — Harinesia tidak melakukannya (badan rigid cut-out; yang bergerak adalah dunia & pop-in grafis). |

**Yang diubah (file):** `story.ts` (kamera: rate, drift, pan pembicara S2b/S3b, kick, roll tertawa), `cast.ts` (poseAt per-field + easeOutBack, idle, dartOffset, mouthAt suku kata, face-first expr + swapBlinkAt, punchBob, tertawa alternating), `Sungkan.tsx` (Diagram beranimasi, NameLabel pop-in, Bang "!", Notes "♪", CtaPanel berdenyut), `world.ts` (jarum detik, awan, drift matahari, denyut lampu). Gestur per adegan TETAP sama (S1–S5), hanya CARA geraknya yang berubah. Narasi/words.json TIDAK diubah.

**Klip tes v2** (skala 0,75, `gesture-tests/`, skrip `scripts/gesture_tests_v2.sh`): `s1-hook-v2.mp4`, `s2-walk-v2.mp4`, `s2-offer-v2.mp4`, `s3-diagram-v2.mp4`, `s3-point-v2.mp4`, `s4-laugh-v2.mp4`, `s5-wave-v2.mp4` + stills `s1-v2-f76.jpg`, `s2-v2-f400.jpg`, `s4-v2-f1120.jpg`.

**Verifikasi v2 (2026-12-01, selesai 14:08 WITA):** selisih frame tiap 100 ms di dalam tiap klip
(skrip `scripts/verify_v2.py`, disimpan di workspace supaya selamat dari restart VM).
Ambang beku: mean |diff| < 0,5. Hasil — **nol jendela beku di semua 7 klip**:

| Klip | Diff min / mean / max (100 ms) | Beku | Yang terlihat (sheet di `verify-v2/`) |
|---|---|---|---|
| s1-hook-v2.mp4 (f26–90) | 2,37 / 3,27 / 7,46 | 0/21 | Mulut berubah tiap 100 ms (per suku kata); shock face-first f73–77 (mata membesar + mulut O) sebelum "makan?" f76; kaca naik; kamera glide f84 |
| s2-walk-v2.mp4 (f168–240) | 2,79 / 13,18 / 103,10 | 0/24 | Si jalan masuk dari kiri (kaki melangkah, lengan ayun), piring Bu RT naik; frame pertama putih = flash transisi adegan di f168 (by design, bukan cacat) |
| s2-offer-v2.mp4 (f250–290) | 1,98 / 3,13 / 4,60 | 0/13 | "!" merah pop di atas kepala Si f260–285 (dicek crop); piring disodorkan; **mulut Bu RT ikut bergerak saat "Makan dulu, Nak!"** (fix, lihat bawah) |
| s3-diagram-v2.mp4 (f472–530) | 1,91 / 4,05 / 15,78 | 0/19 | Kartu muncul, judul pop-in, panah lingkaran tergambar 20 f, label "menawarkan" pop f510 mengikuti kata |
| s3-point-v2.mp4 (f630–710) | 1,71 / 5,31 / 16,94 | 0/26 | Si tunjuk ke atas (lengan kiri), nervous face-first f635, label "takut menyinggung" pop f638 mengikuti kata, kamera menengadah ke diagram |
| s4-laugh-v2.mp4 (f1000–1070) | 17,04 / 20,43 / 22,58 | 0/23 | Tertawa tilt bergantian (kepala miring kiri-kanan) + bob 0,08 m + roll kamera; jauh lebih besar dari v1 (mean 11,79); not "♪" mengambang; jarum detik jam bergerak |
| s5-wave-v2.mp4 (f1290–1380) | 2,18 / 3,38 / 4,24 | 0/30 | Lambaian goyang kiri-kanan (telapak terbuka, jari terlihat), pil SUBSCRIBE berdenyut, kamera push-in terlihat (karakter membesar) |

Perbandingan v1 → v2: s2-walk v1 min diff 0,63 (nyaris beku antar beat) → v2 min 2,79; s4-laugh v1 mean 11,79 → v2 mean 20,43 (tilt bergantian + bob lebih besar + roll).

**Cacat yang ditemukan saat verifikasi v2 dan diperbaiki:** mulut Bu RT beku saat dia bicara — di sheet s2-offer pertama, mulutnya senyum statis sementara subtitle "Makan dulu, Nak!" berbunyi. Padahal di Harinesia mulut pembicara bergerak. Fix (`cast.ts`): `mouthOpen` Bu RT = `mouthAt(t)` selama kalimatnya (f216–288), 0 di luar itu. Klip s2-offer di-render ulang (14:08) dan terverifikasi: mulut Bu RT kini membuka-menutup per suku kata ("Ma-kan" O lebar, "du-lu", "Nak!").

**Catatan insiden:** VM/service restart 13:33 WITA mematikan render di tengah klip s3-point; skrip di-jalankan ulang dan melanjutkan dari klip yang hilang (semua output lama di-skip). Restart juga menghapus `/tmp` — termasuk contact sheet studi Harinesia (`/tmp/hstudy/win/`) dan skrip verifikasi lama; teks studi di REPORT.md ini tetap jadi catatan, video referensi Harinesia di `~/workspace/fakta-motion/harinesia-reference/` selamat. Skrip verifikasi baru disimpan di `scripts/verify_v2.py` (workspace, persisten).

**Gap jujur yang tersisa:** lip-sync per suku kata (bukan bentuk vokal per huruf); tanpa motion blur sejati (skill menyebutkannya, pipeline kita tidak punya); push-in kamera sengaja di bawah spesifikasi skill (13%/adegan vs 0,15–0,35%/f) karena fase 1 membuktikan rate lebih tinggi memotong karakter; overshoot lengan ~5% (kecil, sesuai Harinesia — bukan spring besar).

---

## Render penuh v2 — gestur hidup (2026-12-01)

**Status:** SELESAI — video final + QA lolos, belum di-upload, MEMORY.md tidak diubah. User menyetujui render ulang penuh 2026-12-01 23:00 WITA setelah klip tes v2.

**Perintah & driver:** `scripts/render_full_v2.sh` (salinan `render_full.sh` v1, hanya ganti target ke `frames-v2/` + `render-logs-v2/`; skala 0,75, flag SwiftShader, chunk 100 frame, overlap 2 frame, retry 1x, ambang frame-ok >20 KB kecuali f168 flash). Smoke test 5 frame (f166–170) lolos ~40 dtk sebelum driver diluncurkan. **Frame v1 TIDAK dipakai ulang** — semua 1448 frame baru di `frames-v2/`; file v1 `fakta-sehari-hari-01-v8.mp4` tidak ditimpa. Kode gestur v2 tidak diubah selama render (tidak ada bug render).

**Riwayat render:** mulai 15:01 WITA, selesai 17:52 WITA (~2 jam 51 menit dinding). **2x restart VM** — 15:32 saat chunk 200-299 (resume 1: chunk 0-199 dilewati, diverifikasi 200 frame lengkap di disk) dan 17:32 saat chunk 1300-1399 (resume 2: chunk 0-1299 dilewati, diverifikasi 1300 frame lengkap). Waktu per chunk: 0-99: 12,5 mnt; 100-199: 11,6; 200-299: 8,5; 300-399: 8,5; 400-499: 10,2; 500-599: 12,8; 600-699: 12,6; 700-799: 12,75; 800-899: 12,8; 900-999: 11,6; 1000-1099: 8,4; 1100-1199: 8,4; 1200-1299: 10,6; 1300-1399: 13,6; 1400-1447: 6,8.

**Encode:** `ffmpeg -framerate 30 -i frames-v2/f%04d.jpg -vf scale=720:1280:lanczos -c:v libx264 -crf 17` → `render-logs-v2/silent-v2.mp4`, lalu mux `../narration.mp3` apa adanya (`-map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest`). Tidak ada musik/SFX — proyek tidak punya timeline audio (sama seperti v1). **Final: `fakta-sehari-hari-01-v8-v2.mp4` — 20.474.772 byte (~20 MB), 48,24 dtk, 720×1280, 30 fps, H.264 + AAC.** (Lebih besar dari v1 12 MB — gerak + detail dunia lebih banyak → bitrate CRF 17 lebih tinggi.)

**QA final (semua dicek dari file final):**
- Scan seluruh frame: 1448/1448 ada; tidak ada frame hilang, tidak ada std < 5, tidak ada frame ≤20 KB — kecuali f0168 (9.010 byte, flash putih penuh, by design FLASH_AT 168, hanya 4 frame).
- `blackdetect` (d=0,1): nihil. `freezedetect` (≥0,5 dtk): nihil.
- Bekas daerah blank v1 terverifikasi berisi adegan penuh: f171–199 std 39–49; f476–499 std 63–74 (diagram).
- Transkrip Whisper (`qa-v2/transcript.txt`): semua kalimat naskah hadir. Artefak yang sudah dikenal: tuan→Tuhan, dibilang→di bilang, nggak→gak — bukan kalimat hilang.
- Cek visual langsung frame t=0/6/16/24/40/48 dtk (`qa-v2/verify_t*.jpg`): hook close-up bersih (mulut "O" lip-sync, kaca dipegang); t=6 Bu RT + piring, adegan penuh (bukan blank); t=16 diagram sedang tergambar (judul + titik panah); t=24 diagram lengkap 2 label + Si menunjuk ke atas; t=40 berdua tertawa X-eyes + Si tunjuk Bu RT; t=48 CTA + SUBSCRIBE + tangan melambai kelihatan di atas panel. Semua bersih — kecuali satu cacat di bawah.
- **QA GERAK (cacat v1 — wajib):** selisih frame berjarak 2–3 dtk DALAM satu adegan (mean |diff|): t7→10: **32,1**; t10→13: **37,3**; t34→37: **28,9**; t37→40: **30,0** (v1 dulu ~0, pose identik). Dikonfirmasi visual (`qa-v2/motion_t*.jpg`): t7 Si setengah masuk di tepi kiri → t10 Si penuh di frame, mata tertutup, mulut "O" → t13 mulut terbuka lebar; t34→37→40 kepala naik-turun (bounce tertawa) + kamera creep + sudut kaca berubah. **Cacat "karakter cuma diam" v1 TIDAK terulang.**

**Cacat yang ditemukan (jujur, belum diperbaiki):** pita langit biru tipis di tepi ATAS frame selama beat S3b menengadah ke diagram — terukur: baris-biru-atas 0,00 di f472–622, 0,07 di f652, **1,00 di f682–712**, kembali 0,00 dari f742 (jendela ~f640–730, t≈21,3–24,3 dtk, tebal ~30/960 baris ≈ 3% tinggi frame). Penyebab: kamera v2 (pan + look-up ke diagram) melihat ke atas dinding 5,2 m — dinding yang cukup untuk kamera statis fase 1 tidak cukup untuk pan baru. Kelas cacat yang sama dengan yang diperbaiki di fase 1, muncul lagi karena gerakan kamera baru. **Tidak diperbaiki dalam render ini** (lingkup tugas: render + QA saja; perbaikan butuh naikkan dinding atau batasi pan S3b + render ulang ~2 chunk) — diserahkan ke keputusan user: terima apa adanya, atau perbaiki dulu sebelum upload.

### Menunggu verdict user (render v2)

Video final `fakta-sehari-hari-01-v8-v2.mp4` siap. Pilihan: (1) upload v2 ini (paket `UPLOAD-video-01.md` tetap berlaku), (2) perbaiki dulu pita langit di S3b (~20 menit render ulang 2 chunk), atau (3) ada yang lain dari video final yang perlu diubah.

---

## GitHub Actions — jalur render paralel (2026-12-08)

**Alasan:** user minta render lebih cepat (VM ini ~3 jam untuk render penuh;
revisi harus nunggu lagi). HP Android tidak bisa dipakai langsung sebagai GPU
untuk VM ini; jalur yang dibangun: GitHub Actions.

**Yang dibangun:**
- `.github/workflows/render.yml` — job `plan` (bagi range jadi N chunk) →
  `render-chunk` (matriks paralel, default 20 job, ubuntu-latest 4 vCPU/16 GB)
  → `assemble` (verifikasi frame, encode Lanczos 720x1280 CRF 17, mux
  `narration.mp3`). Input: frame_start/frame_end, chunks, label, assemble.
- `scripts/render_chunk_gh.sh` — render 1 chunk (overlap 2 frame, resumable,
  ambang frame-ok >20 KB kecuali flash f168), adaptasi `render_full_v2.sh`.
- `narration.mp3` ikut di-commit (dibutuhkan job assemble).
- `.gitignore` diperbarui: frames/, logs, tmp, video final, artefak QA lokal
  tidak ikut; `public/*.mp4` dan `narration.mp3` tetap ikut.
- `RENDER-GITHUB-ACTIONS.md` — panduan setup, biaya, perbaikan sebagian,
  troubleshooting.
- Repo lokal di-init + commit `40ffb11` (61 file). Remote BELUM ada —
  GitHub belum terhubung (2026-12-08); push butuh user hubungkan GitHub
  lalu buat repo (publik = gratis tanpa batas; privat = jatah Free $12/bln).

**Tes lokal (2026-12-08):**
- `render_chunk_gh.sh 0 5 /tmp/gh-test-frames 0.75`: 6 frame, 55 dtk,
  semua >20 KB, f0/f1 duplikat f2 sesuai desain.
- Pembagian chunk: 0-1447/20 = 1448 frame tanpa celah/duplikat;
  640-730/2 = f640-685 + f686-730 (siap untuk perbaikan pita langit).
- YAML workflow lolos parse.
- **Belum terbukti:** kecepatan sebenarnya di runner GitHub (perkiraan
  ~3-5 dtk/frame di 4 vCPU → video penuh ~10 menit dinding) — buktikan
  dengan satu run penuh pertama setelah push.

---

## Studi Gerak Harinesia (2026-12-01, frame demi frame)

**Status:** dipelajari SEBELUM membangun ulang gerak. Video: `YMvRkFDkwDo.mp4` (Nelayan vs Pengusaha, 51,7 dtk), `RQ3wOVVV4UI.mp4` (Vape vs Rokok), `P346Oc2abJ0.mp4` (Mata Panda) — semua dari `@harinesia_id`, terverifikasi. Video kerokan TIDAK dipakai. Metode: analisis selisih frame (10 fps) untuk menemukan puncak gerak, lalu contact sheet tiap 100 ms di jendela gerak. Sheet studi di `/tmp/hstudy/win/` (w1–w6 Nelayan, vape, panda).

### Yang diamati (dengan rujukan detik)

- **Nelayan 8,8–10,0 dtk — menunjuk + menoleh:** Pengusaha menunjuk ke Nelayan, lengan terulur ~0,5 dtk; kamera PAN kanan masuk ke close-up Nelayan; tangan Nelayan meraih ember ~0,4 dtk (lengan bergerak pelan, bukan snap); mulut bergerak per suku kata; perahu bergoyang, ombak bergerak.
- **Nelayan 14,0–15,2 dtk — reaksi "LHO!":** Nelayan "SANTAI BANGET." — badan hampir diam; yang hidup hanya kedip + mulut + angguk kecil. Kamera pan ke Pengusaha; tanda **"!"** muncul di atas kepalanya dalam 1–2 frame; mata membesar DULU, badan tetap diam.
- **Nelayan 19,9–21,6 dtk — diagram berpikir:** gelembung pikiran "DIJUAL Rp100.000 ≈Rp300.000" — isinya BERANIMASI (tumpukan uang + ikan tumbuh frame demi frame); "TERUS?" — mulut + mata + miring kepala mikro; gelembung baru muncul (pop-in) di ~21,5 dtk.
- **Nelayan 24,5–26,8 dtk — angka menghitung:** angka gelembung berubah "≈Rp1,4 JUTA" → "≈Rp1,5 JUTA" (menghitung naik); close-up "TERUS?" — mulut berubah tiap 100 ms, mata melirik kiri-kanan, kepala miring mikro; kamera push-in pelan; transisi zoom-out lewat lingkaran ke wide shot "≈Rp2 JUTA".
- **Nelayan 36,1–37,2 dtk — gelembung tumbuh:** mata Nelayan menutup pelan (puas), kepala menunduk sedikit; gelembung pikiran TUMBUH dari bola kecil ke ukuran penuh (~0,2 dtk, scale-in) berisi kucing + Nelayan; kamera pan ke Pengusaha.
- **Nelayan 42,0–43,2 dtk — musik mengambang:** hati merah pop-in; not musik mengambang naik terus-menerus; gelembung MEMBESAR memenuhi frame lalu jadi adegan; Nelayan bergoyang pelan kiri-kanan, mata tertutup, puas.
- **Vape 83,4–85,6 dtk — pukulan "ROKOK!":** ledakan radial kuning tumbuh dari lingkaran kecil ke penuh dalam ~0,1–0,2 dtk (overshoot), kata "ROKOK!" membesar, bintang-bintang pop; setelah itu ledakan berputar/berdenyut pelan. Pukulan = masuk cepat, settle lambat.
- **Mata Panda 55,4–57,6 dtk — idle kamar:** tanda "?" bergoyang pelan di atas kepala; cahaya HP berdenyut; flash putih → kamar mandi (fade-in); karakter hampir diam — yang hidup: mulut, kedip, angguk mikro kepala, kamera push-in pelan terus-menerus.

### Temuan terukur (a)–(h)

- **(a) Timing:** gestur lengan 0,4–1,0 dtk sampai selesai; pop-in (tanda "!", gelembung, ledakan) 0,1–0,2 dtk masuk + ~0,5 dtk settle; kamera drift terus-menerus ~1–2% skala/detik; reaksi wajah 1–3 frame SEBELUM kata pemicu.
- **(b) Easing:** lengan ease-in-out dengan pendaratan lembut (melambat sampai berhenti, tanpa snap); pop-in overshoot sedikit lalu settle (skala ~1,1 → 1,0); tidak ada gerak linear kecepatan konstan.
- **(c) Antisipasi:** wajah mendahului — mata/alism berubah 1–3 frame sebelum gestur; kepala terangkat sedikit sebelum lengan bergerak; tidak ada wind-up besar.
- **(d) Squash & stretch: TIDAK ADA pada badan** di semua jendela yang dipelajari — badan adalah cut-out kaku; yang "mengembang" hanya gelembung/ledakan (scale-in). Kesimpulan: JANGAN terapkan squash & stretch pada badan karakter — itu menjauhi Harinesia, bukan mendekati.
- **(e) Secondary motion:** ada di DUNIA, bukan di badan — ombak, perahu bergoyang, daun, not musik mengambang, cahaya berdenyut, bintang berkelip. Rambut/topi/prop TIDAK pernah tertinggal dari badan.
- **(f) Overlapping action:** mata/mulut berubah DULU, lalu kepala miring, lalu lengan bergerak; badan hampir tidak bergerak. Kepala memimpin, lengan menyusul, badan terakhir.
- **(g) Idle life:** ayunan napas (~1–2 px, siklus ~2 dtk), kedip tiap ~2–4 dtk, mata melirik tiap ~1 dtk (pupil berpindah arah), mulut micro-gerak, kepala drift pelan; ditambah idle dunia (ombak/daun/cahaya).
- **(h) Amplitudo:** KECIL — angguk kepala 1–2% tinggi karakter; lengan bergerak sampai ~20–30% tinggi tapi pelan; push-in kamera 5–10% per shot. Rasa "hidup" datang dari KONTINUITAS (tidak ada satu frame pun yang beku) + wajah, bukan dari amplitudo besar.

### Referensi VLsmbw-zA3E + skill (tambahan user 2026-12-01 20:55 WITA)

Video YouTube VLsmbw-zA3E ("Forget Claude! Create Viral 3D Animation with Muse AI", Ai With Saad) **tetap tidak bisa diunduh** (yt-dlp 429/SABR-only, sama seperti dulu). Yang dipakai sebagai gantinya, sesuai perintah user: deskripsi videonya + kedua SKILL.md yang videonya perkenalkan (sudah dibaca penuh) + skill engine mromidev + skill cek frame. Prinsip gerak yang diambil dari skill-skill itu — dan dipakai di fase 3 — ada di tabel resep di bawah (bagian "Gerak Hidup — Fase 3"). Yang TIDAK diambil dari video itu: topik, naskah, dan karakternya (hanya proses).

## Diagnosa Kekakuan Fase 2 (2026-12-01)

Dibandingkan sistem gestur fase 2 (`toon.ts` + `cast.ts`: keyframe pose, interpolasi smoothstep, lip-sync amplop kata) dengan studi di atas + resep skill:

1. **Mode `stand` = beku total.** `bodyFront`: bob hanya di mode march/stroll; di `stand` bob = 0. Antar key, karakter 100% diam kecuali kedip. Skill mromidev: "Flat holds read as freezes in QA (frozen span ≥12 f)".
2. **Kamera hampir statis.** Push-in S2/S4 = 0,00012/frame = 0,012%/frame — 12–30x LEBIH LAMBAT dari spesifikasi skill (0,15–0,35%/frame); S2/S3/S4 tanpa pan sama sekali (satu kunci kamera per adegan). Di Harinesia kamera selalu drift/pan.
3. **Lip-sync amplop kata.** Satu buka-tutup mulut per kata (sin^0,7), mulut menutup penuh di jeda antar kata → "manekin bicara". Harinesia: mulut berubah tiap ~100 ms (per suku kata), tidak pernah diam saat berbicara.
4. **Tidak ada lirik mata.** `look` hanya di-keyframe di beberapa titik (−1/0/1); pupil tidak pernah melirik. Pendengar tidak pernah melirik pembicara.
5. **Tidak ada face-first.** Ekspresi statis per adegan; wajah berubah di key yang sama dengan lengan (atau tidak berubah). Skill: ekspresi berganti 0–3 frame SEBELUM kata pemicu, dengan kedip menutupi pergantian.
6. **Smoothstep pose-ke-pose + hold mati.** Gerak → berhenti total → gerak → berhenti total. Tanpa overshoot/settle, tanpa antisipasi, tanpa drift setelah tiba. Ini ciri robot.
7. **Dunia mati.** Jam beku di 10:08, langit jendela statis, tanaman statis, lampu statis. Di Harinesia dunia selalu bergerak (ombak/daun/cahaya).
8. **Diagram statis.** Kartu SUNGKAN muncul utuh di awal adegan. Harinesia: diagram beranimasi elemen demi elemen (ikan bertambah, angka menghitung).
9. **Tidak ada aksen reaksi.** Tanpa pop "!", "?", not musik. Harinesia memberi tanda pop cepat di tiap beat.
10. **Tertawa = bounce vertikal saja** (0,05 m, tilt sefase dengan bob). Resep skill: tertawa = alternating tilt + bob (miring kiri-kanan BERGANTIAN + melonjak, tidak sefase).
