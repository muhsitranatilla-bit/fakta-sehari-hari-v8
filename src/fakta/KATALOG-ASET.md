# Katalog Aset Fakta Sehari-hari

Aturan Sitran (2026-12-23): **semua aset/template disimpan baik-baik dan dipakai
berulang untuk video berikutnya, tidak dibuat ulang.** Library bersama di
`src/fakta/`, ter-commit dan ter-push ke repo `fakta-sehari-hari-v8`.
Video baru mengambil dari sini; aset baru yang dibuat untuk satu video wajib
masuk library ini + katalog ini, parametrik lewat props (bukan hardcode
satu video).

Struktur:

```
src/fakta/
  SiPenasaran.tsx   karakter chibi v2 + KacaPembesar
  teks.tsx          sistem teks + zona aman Shorts + OverlayShortsQA
  UjiSiV2.tsx       still uji (UjiPose/UjiTeks/UjiOverlay) — bukan produksi
  index.ts          re-export library
  ikon/             library ikon code-drawn (prioritas 4, belum dibuat)
  latar/            komponen lokasi spesifik (menyusul per video)
  gesture/          gesture library terparameter (prioritas 4, belum dibuat)
public/fonts/       Poppins-Bold.ttf, NotoSansDisplay-Black.ttf (OFL)
```

## SiPenasaran (`SiPenasaran.tsx`)

Karakter chibi v2: kepala 43% tinggi badan (250/580), chin menimpa bahu
tanpa leher, torso pendek, kaki pendek bersepatu, lengan beruas
bahu-siku-pergelangan, tangan bisa menggenggam/menunjuk/menutup mulut.
viewBox 420x580, diskalakan lewat `width`.

| Prop | Nilai | Default |
|---|---|---|
| `pose` | `sapa` `tunjuk` `kaca` `menguap` `diam` | `diam` |
| `ekspresi` | `senyum` `penasaran` `kaget` `ngantuk` | ikut pose |
| `varian` | `si` (batik biru) `teman` (keriting, hijau) | `si` |
| `warnaBaju` | warna CSS | batik biru / hijau |
| `flip` | boolean | `false` |
| `objekKaca` | ReactNode di dalam lensa (pose `kaca`) | — |
| `width` | px | 420 |

Contoh:

```tsx
<SiPenasaran pose="tunjuk" ekspresi="penasaran" width={400} />
<SiPenasaran pose="menguap" varian="teman" width={300} />
<SiPenasaran pose="kaca" objekKaca={<KeranKecil />} />
```

Kapan dipakai: setiap video, Si selalu varian `si`; karakter kedua dari
basis sama (`teman` atau varian baru dengan ciri pembeda wajib: rambut,
baju, aksesori, label nama). Kaca pembesar hanya saat memeriksa objek —
bukan terangkat permanen.

## KacaPembesar (`SiPenasaran.tsx`)

Alat, bukan prop template: `children` di dalam lensa diskalakan 1,7x dan
di-clip lingkaran, lensa jernih. Props: `cx, cy, r, sudutGagang, children`.
Tangan yang menggenggam gagang digambar terakhir (di atas) oleh pose `kaca`.

## Sistem teks (`teks.tsx`)

Font embed lokal `public/fonts/`: Poppins Bold (teks/label) + Noto Sans
Display Black (judul/subtitle/angka), lisensi bebas OFL. Panggil
`useFontFakta()` sekali di komposisi; render menunggu font siap.
Menggantikan Arial di semua video berikutnya.

**Zona aman Shorts** (bukti screenshot upload menguap 2026-12-23): UI bawah
YouTube mulai ±1030px, rel tombol kanan x>610 pada y 590–1090, UI atas
y<110. Konstanta `ZONA_AMAN` di `teks.tsx` adalah sumber kebenarannya.

| Komponen | Props | Kapan dipakai |
|---|---|---|
| `SubtitleChunk` | `kata: string[]` (1–3), `keyword` (indeks, kuning), `ukuran` (44), `bawah` (≤1000), `pop` (0–1) | subtitle mengikuti narasi per chunk kata |
| `PillLabel` | `teks, x, y, keX, keY, warna` | wajib untuk Si + lawan/objek utama; pointer harus mendarat di objek |
| `KartuAngka` | `angka, satuan, keterangan, sumber?, x, y, lebar, warna` | satu fakta/angka satu kartu |
| `OverlayShortsQA` | — | QA Fase 1/2 saja, tidak masuk video final |

Contoh:

```tsx
<SubtitleChunk kata={["KENAPA", "KITA", "MENGUAP?"]} keyword={2} />
<PillLabel teks="SI PENASARAN" x={44} y={392} keX={206} keY={520} />
<KartuAngka angka="70%" satuan="TUBUH" keterangan="kita isinya air" x={52} y={128} />
```

## Panduan pakai ulang untuk video baru

1. Import dari `src/fakta/` (`import { SiPenasaran, SubtitleChunk } from "../fakta"`).
2. Karakter: `SiPenasaran` pose/ekspresi sesuai beat; karakter kedua varian
   pembeda + `PillLabel` untuk keduanya.
3. Subtitle: chunk 1–3 kata dari `words.json`, satu keyword kuning,
   posisi terkunci zona aman — jangan digeser manual ke bawah.
4. Angka/fakta penting: `KartuAngka`, satu fakta satu kartu, sebut sumber.
5. Still Fase 1 wajib dicek dengan `OverlayShortsQA` menimpa scene
   (komposisi uji terpisah seperti `UjiOverlay`) sebelum render penuh.
6. Aset baru (ikon/latar/gesture/pose): buat parametrik di folder
   `src/fakta/<kelompok>/`, tambahkan baris di katalog ini, commit + push.
7. Render penuh tetap GitHub Actions (workflow umum), musik+SFX lokal
   setelah download — sesuai aturan tetap.

Catatan font di repo: snapshot push hanya teks, jadi font disimpan juga
sebagai `assets/font-poppins-bold.ttf.b64` dan
`assets/font-noto-display-black.ttf.b64` (decode-verified). Workflow
render perlu langkah decode ke `public/fonts/` sebelum render video yang
memakai sistem teks ini — perubahan workflow lewat browser (App tidak
punya izin Workflows), belum diterapkan.
