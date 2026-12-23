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
  SiPenasaran.tsx   karakter chibi v2 + KacaPembesar (+ props gerak)
  teks.tsx          sistem teks + zona aman Shorts + OverlayShortsQA
  ThoughtBubble.tsx gelembung pikiran per beat + Beat
  dunia.tsx         world-motion (awan, jam, tetes air, uap, kipas, ...)
  ikon/index.tsx    library ikon code-drawn 38 + IKON_KATALOG
  gesture/index.tsx SiBergerak: gesture library terparameter
  UjiSiV2.tsx       still uji Si v2/teks — bukan produksi
  UjiIkonGerak.tsx  uji ikon/bubble/gerak/lensa — bukan produksi
  index.ts          re-export library
  latar/            komponen lokasi spesifik (menyusul per video)
public/fonts/       Poppins-Bold.ttf, NotoSansDisplay-Black.ttf (OFL)
```

## Aturan tambah aset baru (Sitran, 2026-12-23)

Bila ikon/template/aset yang dibutuhkan video **belum ada** di library,
agent **membuatnya sendiri saat itu juga** — tidak perlu menunggu izin
khusus, dan tidak boleh sekali pakai lalu dibuang. Prosedurnya:

1. **Cek katalog ini dulu** — pakai yang sudah ada bila sesuai; jangan
   menggambar ulang aset yang sama dengan nama lain.
2. **Buat parametrik** di `src/fakta/<kelompok>/` (ukuran/warna/teks/pose
   lewat props, gaya outline tebal + warna datar konsisten dengan Si v2),
   bukan hardcode satu video.
3. **Uji still kecil**: terbaca di ukuran HP dan 48px; ikon juga terbaca
   di dalam lensa kaca pembesar; gesture dicek frame 100ms (tanpa jendela
   beku). Tambahkan ke komposisi uji bila perlu.
4. **Masuk katalog ini**: nama, props, contoh pakai, kapan dipakai.
5. **Commit + push** ke repo `fakta-sehari-hari-v8` (snapshot batch
   non-workflow) agar awet dan bisa dipakai video berikutnya.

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


## ThoughtBubble + Beat (`ThoughtBubble.tsx`)

Pengganti kartu slide statis. Bubble awan di samping kepala Si, ekor
lingkaran menuju kepala, isi diagram **bertambah satu elemen per beat
narasi** — tidak tampil sekaligus.

| Komponen | Props | Kapan dipakai |
|---|---|---|
| `ThoughtBubble` | `x, y, lebar, tinggi, ekorX, ekorY, muncul` (frame) | scene penjelasan; latar diredam, Si tetap besar menunjuk |
| `Beat` | `mulai` (frame = detik kata di words.json), `x, y` (relatif bubble), `label?` | satu elemen diagram/ikon per beat, pop-in + settle |

Aturan keras: tidak ada setup visual sama >4 dtk tanpa elemen/aksi baru;
scene penjelasan maks 8 dtk sebelum ganti sudut/close-up; label Beat
muncul bersama elemennya, tidak telat/basi.

```tsx
<ThoughtBubble x={300} y={110} lebar={392} tinggi={300} ekorX={270} ekorY={470} muncul={80}>
  <Beat mulai={84} x={112} y={126} label="KERAN"><KeranAir size={124} /></Beat>
  <Beat mulai={98} x={262} y={118} label="POMPA"><PompaAir size={124} /></Beat>
</ThoughtBubble>
```

## Library ikon (`ikon/index.tsx`)

Ikon code-drawn SVG viewBox 120, outline tebal + warna datar konsisten
dengan Si v2, terbaca di 48px dan di dalam lensa kaca pembesar.
Props bersama: `size`, `warna`, `warna2`; sebagian menerima
`animasi` 0–1 (fase gerak kecil: tetes jatuh, uap naik, jarum berputar,
Zzz melayang) — parent memberi fase dari frame, ikon tidak membaca frame
sendiri. Daftar lengkap + nama tampil ada di `IKON_KATALOG` (dipakai
contact sheet `UjiIkon`); kelompoknya: air/dapur (KeranAir, Ember,
PompaAir, Pipa, TetesAir, NasiPiring, Kopi, KeranjangPasar), tubuh
(Otak — bentuk otak berlekuk, bukan awan — Mata, Telinga, Mulut,
TanganIkon, Hati), waktu/alam (JamDinding, Matahari, Bulan, Bintang,
HujanAwan, Api, Petir, TidurZzz, Pohon, Daun), rumah/motor (Rumah, Atap,
Bata, Motor), umum (UangKoin, TandaTanya, TandaSeru, Panah, GrafikNaik,
GrafikTurun, Baterai, HP, Buku, TasSekolah).

```tsx
<KeranAir size={128} animasi={(frame % 36) / 36} />
<SiPenasaran pose="kaca" objekKaca={/* ikon di dalam lensa */} />
```

Ikon yang belum ada: buat sendiri mengikuti aturan tambah aset baru di
atas, jangan menunggu izin dan jangan sekali pakai.

## Gesture library (`gesture/index.tsx`)

`SiBergerak` = SiPenasaran + timing Harinesia: lengan 0,4–1 dtk,
pop-in 0,1–0,2 + settle 0,5, **wajah berubah 3 frame sebelum lengan**,
tanpa squash-stretch. Props: `gesture, mulai` (frame), `durasi?`,
`ekspresi?`, `benda?` (ikon di tangan kanan), plus semua props
SiPenasaran (varian, warnaBaju, flip, width).

Gesture: `sapa` (melambai), `tunjuk`, `tawarkan` (menyodorkan benda),
`angkatBenda`, `geleng`, `angguk`, `tertawa` (mata X), `kaget`,
`menguap`, `berpikir` (tangan di dagu), `jalanMasuk` (kaki mengayun),
`diam` (napas halus, bukan patung).

```tsx
<SiBergerak gesture="tawarkan" mulai={116} width={372} benda={<Ember size={128} />} />
```

## World-motion (`dunia.tsx`)

Dunia ikut hidup; **checklist: minimal 2 world-motion per scene.**
Komponen: `AwanJalan`, `JamBergerak` (jarum detik jalan), `AirMenetes`,
`AirMengalir` (titik aliran di pipa), `DaunBergoyang`, `UapNaik`,
`CahayaJendela`, `KipasBerputar`, `BintangKelip`. Props bersama
`x, y, ukuran, kecepatan, fase, warna` — beri `fase` berbeda agar dua
komponen sama tidak sinkron.

## Panduan pakai ulang untuk video baru

1. Import dari `src/fakta/` (`import { SiPenasaran, SubtitleChunk } from "../fakta"`).
2. Karakter: `SiPenasaran` pose/ekspresi sesuai beat; karakter kedua varian
   pembeda + `PillLabel` untuk keduanya.
3. Subtitle: chunk 1–3 kata dari `words.json`, satu keyword kuning,
   posisi terkunci zona aman — jangan digeser manual ke bawah.
4. Angka/fakta penting: `KartuAngka`, satu fakta satu kartu, sebut sumber.
5. Still Fase 1 wajib dicek dengan `OverlayShortsQA` menimpa scene
   (komposisi uji terpisah seperti `UjiOverlay`) sebelum render penuh.
6. Scene penjelasan: `ThoughtBubble` + `Beat` per kata narasi, bukan
   kartu slide; maks 4 dtk setup sama, maks 8 dtk scene penjelasan.
7. Gerak: `SiBergerak` per beat (karakter menyebabkan kejadian) +
   minimal 2 world-motion `dunia.tsx` per scene.
8. Aset baru (ikon/latar/gesture/pose) yang belum ada: buat sendiri saat
   itu juga mengikuti prosedur tambah aset baru di atas — parametrik,
   uji still kecil, masuk katalog, commit + push. Tidak perlu izin khusus.
9. Render penuh tetap GitHub Actions (workflow umum), musik+SFX lokal
   setelah download — sesuai aturan tetap.

Catatan font di repo: snapshot push hanya teks, jadi font disimpan juga
sebagai `assets/font-poppins-bold.ttf.b64` dan
`assets/font-noto-display-black.ttf.b64` (decode-verified). Workflow
render perlu langkah decode ke `public/fonts/` sebelum render video yang
memakai sistem teks ini — perubahan workflow lewat browser (App tidak
punya izin Workflows), belum diterapkan.

## Pasca-perbaikan cacat wajib (2026-12-23 malam)

- `SiBergerak gesture="jalanMasuk"`: masuk dari tepi frame; prop
  `arahMasuk="kiri"|"kanan"`, `posisiX` (posisi kiri akhir kontainer,
  agar mulai separuh di tepi), `jarakMasuk`, `lebarFrame`. Kaki
  melangkah bergantian + terangkat, lengan mengayun berlawanan.
- Benda (`tawarkan`/`angkatBenda`): tangan + jari di ATAS benda,
  gagang digenggam (`TanganMenggenggam`), benda satu transform dengan
  tangan. Default ember benar tanpa tuning; benda lain atur
  `titikGenggam` (fraksi kotak benda) + `ukuranBenda`.
- `ThoughtBubble`: ukuran mengikuti isi beat yang sudah muncul dan
  tumbuh beranimasi, bentuk awan organik satu outline; `label` Beat
  default mati, tampil hanya dengan `tampilLabel` (jangan mengulang ikon).
- Idle hidup terpasang di diam/tunjuk/berpikir/tawarkan/angkatBenda —
  Si tidak nyaris diam saat bubble bertambah.
- Latar lokasi padat (`latar/`): `LatarDapur`, `LatarTeras`,
  `LatarWarung`, props `waktu` (pagi/siang/sore/malam), `warnaDinding`,
  `gerak`, `kecepatanGerak`, `redup`. World-motion sudah menempel masuk
  akal (jam di dinding, uap di meja, daun di pohon). Elemen penting di
  atas y=1000; subtitle tetap zona aman.
- Ikon digambar ulang: Motor (bebek/matic, layak objek utama), Atap
  genteng, Matahari tanpa wajah, TanganIkon, Mulut, Telinga, PompaAir
  berkonteks air, NasiPiring. API props tidak berubah.
- Komposisi uji: UjiPerbaikanA, UjiPerbaikanBubble, UjiGestureSisa
  (6 gesture sisa), UjiLatarSi, UjiLatarDapur/Teras/Warung, UjiIkonBaru.

## Shading + bubble scene mini + timing pose (2026-12-23 malam)

- `shading.tsx`: satu arah cahaya kiri-atas, `ShadingBentuk`,
  `BayanganTanah`, `BidangBayang`, `GarisSorot`, helper
  `gelapkan/terangkan/campurWarna`. Prop `shading` (boolean|0-1,
  default nyala) di `SiPenasaran`, semua ikon, dan latar; `false` =
  flat lama persis. `redup` latar tetap di atas shading.
- `ThoughtBubble` mode scene mini: anak `BeatScene {mulai}` +
  `LatarSceneMini` (langit/dinding+tanah menutup interior, putih
  kosong <15%) + `LabelSceneMini`; adegan di-clip bentuk awan,
  beri margin ±60px dari tepi bubble. Mode ikon `<Beat>` lama tetap
  kompatibel. Contoh 3 beat air jam 6 di `UjiPerbaikanB.tsx`.
- Timing pose: `tawarkan`/`angkatBenda`/`tunjuk` berpulsa tiap
  ±0,85-0,95 dtk, pose maks ±1 dtk; `geleng` horizontal ±17°,
  `angguk` tunduk vertikal — terbedakan. Benda default
  `ukuranBenda` 0,64×width karakter, gagang terlihat digenggam,
  berayun pendulum dari titik genggam; benda non-ikon tanpa prop
  `size` tidak diskalakan otomatis.
- Komposisi uji: UjiShadingSi/Ikon/Latar, UjiBubbleSceneMini,
  UjiTimingPose. Decode font workflow GitHub SUDAH diterapkan
  (commit repo 5610aaa).
