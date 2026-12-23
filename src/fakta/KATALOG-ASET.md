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
  shading.tsx       bahasa cahaya kiri-atas + tekstur permukaan (lembut Si / tegas ikon+latar)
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

### Scene mini penyebab kejadian (audit shading-bubble §2, 2026-12-23)

Mode scene: anak `BeatScene {mulai}` + `LatarSceneMini` + `LabelSceneMini`
(adegan di-clip bentuk awan, margin ±60px dari tepi bubble). **Aturan
keras: aktor mini MENYEBABKAN kejadian, bukan menunjuknya** — menyiram
= ember miring di tangan + air melengkung KENA tanaman basah; memompa =
tangan di gagang tuas bergerak naik-turun + air mengalir di pipa.
Label bubble hanya info BARU singkat (jam/akibat, mis. `06.00 PAGI`,
`TEKANAN TURUN`, `06.10`), **tidak mengulang/parafrase subtitle**.
Si utama menunjuk KE ARAH bubble (bubble kanan-atas, lengan tunjuk
terangkat -42°; pakai pose langsung `SiPenasaran putarLenganKanan`
bila arah harus tetap, siklus gesture bisa berputar ke arah lain).

Primitif aksi di `ThoughtBubble.tsx` (overlay selebar bubble; beri
`lebar`/`tinggi` = kotak bubble, koordinat relatif kotak bubble):

| Komponen | Props | Kapan dipakai |
|---|---|---|
| `LenganAktorMini` | `bahu, tangan, tekuk?, warnaBaju?` | lengan overlay bahu->tangan menggenggam alat; putar lengan bawaan karakter searah (`putarLenganKanan`) agar tak ada lengan ketiga; `tekuk` besar saat tangan dekat badan |
| `EmberMenyiram` + `titikBibirEmberMenyiram(x,y,ukuran,sudut)` | `x, y` (titik genggam), `ukuran, sudut, warna?` | ember miring dari genggaman; animasikan `sudut` dari frame (34-47°) |
| `AliranAirMelengkung` | `dari, ke, frame, kuat?, percik?` | air dari bibir ember/corong KE sasaran + tetes berjalan + percikan/riak di sasaran |
| `PompaTuasMini` + `titikGagangPompaTuas(x,y,ukuran,sudutTuas)` | `x, y` (pivot), `ukuran, sudutTuas, frame, aliran?, bakY?, pipaY?` | pompa digerakkan aktor: tuas berputar, tangan di titik gagang terhitung, corong menuang ke bak, pipa bawah tanah mengalir menuju pompa; `sudutTuas` sin ±20° periode ±24 frame, `aliran` deras saat tuas turun |

Contoh hidup 3 beat air jam 6 di `UjiPerbaikanB.tsx`: `BubbleTestScene`
(90 frame, 3 beat × 30, untuk didaftarkan parent sebagai
`BubbleTestShort` 720×1280) dan `UjiBubbleSceneMini` (150 frame versi
lambat untuk still/QA). Bukti still:
`UjiBubbleSceneMini-v3.png` di folder perbaikan-shading-bubble
(beat 1 siraman kena tanaman, beat 2 tuas naik vs turun, beat 3 keran
kering; label info baru; Si menunjuk ke bubble).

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
Bata, Fondasi, Rangka, RolCat, Motor), umum (UangKoin, TandaTanya, TandaSeru, Panah, GrafikNaik,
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

**Ganti aksi maks ±0,9 dtk (v3, audit shading-bubble §3):** `tawarkan`,
`angkatBenda`, `tunjuk` bukan pulsa goyang — siklus 4 kunci aksi nyata
(tahan ±0,55 dtk, transisi 0,3 dtk): tawarkan = sodor → angkat +
presentasi tangan kiri → tunjuk benda tangan kiri → sodor rendah;
angkatBenda = angkat tinggi → turun ke pinggang → angkat lagi condong
lawan → pegang di bahu badan putar; tunjuk = tunjuk objek → tarik +
presentasi kiri → tunjuk tinggi → dua tangan menunjuk. `angguk`
tunduk vertikal 50px + badan bungkuk 18px (setara `geleng` horizontal
±17°/±20px, terbedakan tanpa subtitle). Benda berair (Ember terdeteksi
otomatis; prop `permukaanAir` paksa nyala/mati): badan benda miring
mengikuti kecepatan lengan, permukaan air counter-rotate tetap
mendatar + slosh + tetes tumpah saat miring besar. Tangan bebas
digambar ulang (4 jari terpisah beda panjang + ibu jari, pergelangan
menyatu tanpa garis cincin) menimpa tangan bawaan di pose
diam/sapa/tunjuk; tangan menggenggam: pergelangan menyatu lengan
bawah, ibu jari menyilang di depan pangkal jari.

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
- Shading v3 ikon+latar (audit 2026-12-23 18:34: ikon/latar nyaris tak
  terlihat, Harinesia menang di tekstur; disetujui Sitran 19:35):
  `varian="tegas"` di semua `ShadingBentuk/BidangBayang/GarisSorot/
  BayanganTanah` ikon + latar — opacity bidang naik, terminator cel
  bertepi terbaca, rim outline sorot kiri-atas -> bayang kanan-bawah,
  plus tekstur permukaan parametrik per material lewat prop `tekstur`
  (`anyaman` keranjang/tas/spanduk/karpet/karung, `alur` ember/jok/
  kursi plastik/jemuran, `serat` kayu pintu/rak/etalase/bingkai jam,
  `sisik` genteng/tajuk/semak, `bata` dinding rumah, `garis` metal/
  kaca/keramik, `gelombang` air, `bintik` organik/plester; bawaan
  tegas `bintik`, matikan `tekstur="tidak"` mis. putih mata;
  `kekuatanTekstur` untuk kulit/organ 0,55-0,7). Komponen baru
  `TeksturBidang` (tekstur saja: lantai/dinding ubin, rumput) dan
  `BayanganSiluet` (bayangan geser ikon garis: TandaTanya, grafik).
  `LapisanCahayaFrame`+`GrainFrame` latar diperkuat. Mode bawaan
  `lembut` TIDAK berubah — Si Penasaran + wajahnya persis v1 terbukti;
  jangan pindahkan Si ke tegas tanpa verdict Sitran. Bukti:
  `UjiShadingIkon-v3.png` (15 ikon) + `UjiShadingLatar-v3.png`
  (crop dapur/teras/warung) di folder perbaikan-shading-bubble;
  mean abs diff sebelum/sesudah ikon 3,06 -> 4,98 (masked per piksel
  ikon 13,2 -> 17,2), latar dapur 7,53 -> 13,95, teras 11,08,
  warung 15,08. Komposisi `UjiShadingLatar` kini 3 baris crop
  dapur/teras/warung (bukan dapur penuh + Si).
- `ThoughtBubble` mode scene mini: anak `BeatScene {mulai}` +
  `LatarSceneMini` (langit/dinding+tanah menutup interior, putih
  kosong <15%) + `LabelSceneMini`; adegan di-clip bentuk awan,
  beri margin ±60px dari tepi bubble. Mode ikon `<Beat>` lama tetap
  kompatibel. Perbaikan audit §2: aktor mini menyebabkan kejadian
  lewat primitif aksi (`LenganAktorMini`, `EmberMenyiram`,
  `AliranAirMelengkung`, `PompaTuasMini` + helper titik bibir/gagang),
  label hanya info baru tidak mengulang subtitle, Si utama menunjuk
  ke arah bubble. Contoh 3 beat air jam 6 di `UjiPerbaikanB.tsx`
  (`BubbleTestScene` 90 frame + `UjiBubbleSceneMini` 150 frame,
  still `UjiBubbleSceneMini-v3.png`).
- Timing pose: `tawarkan`/`angkatBenda`/`tunjuk` berpulsa tiap
  ±0,85-0,95 dtk, pose maks ±1 dtk; `geleng` horizontal ±17°,
  `angguk` tunduk vertikal — terbedakan. Benda default
  `ukuranBenda` 0,64×width karakter, gagang terlihat digenggam,
  berayun pendulum dari titik genggam; benda non-ikon tanpa prop
  `size` tidak diskalakan otomatis.
- Komposisi uji: UjiShadingSi/Ikon/Latar, UjiBubbleSceneMini,
  UjiTimingPose. Decode font workflow GitHub SUDAH diterapkan
  (commit repo 5610aaa).

## Perbaikan sisa cacat audit shading+bubble v3 (2026-12-23 malam)

- Shading ikon+latar mode `tegas` + tekstur permukaan parametrik
  (`tekstur` di `shading.tsx`); Si tetap mode lembut, wajah bersih.
  Bukti UjiShadingIkon-v3/UjiShadingLatar-v3.
- Bubble scene mini penyebab kejadian: primitif `LenganAktorMini`,
  `EmberMenyiram`, `AliranAirMelengkung`, `PompaTuasMini` di
  ThoughtBubble.tsx. Label info baru, tidak mengulang subtitle;
  Si menunjuk ke arah bubble.
- Gesture ganti aksi maks ±0,9 dtk, angguk setara geleng, air ember
  miring (`permukaanAir`), tangan bebas digambar ulang.
- Komposisi uji GitHub: `BubbleTestShort` 90 frame terdaftar di
  Root.tsx, narasi hening `assets/narration-bubble-test.mp3.b64`.
  Input workflow uji 1 chunk: composition=BubbleTestShort,
  frame_start=0, frame_end=89, chunks=1, label=bubble-test,
  assemble=true, narration_b64=assets/narration-bubble-test.mp3.b64,
  output_name=bubble-test.mp4, flash_frame=(kosong).
