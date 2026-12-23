// Gesture library Fakta Sehari-hari — library bersama (src/fakta/gesture/).
// SiBergerak membungkus SiPenasaran dengan timing gerak Harinesia:
// lengan bergerak 0,4-1 dtk, pop-in 0,1-0,2 dtk + settle 0,5 dtk,
// wajah berubah 1-3 frame SEBELUM badan/lengan, tanpa squash-stretch.
// Semua gesture parametrik: {gesture, mulai (frame), durasi (frame)}.
// Aturan pakai + checklist world-motion ada di KATALOG-ASET.md.
//
// Perbaikan audit ikon-gerak 2026-12-23:
// - jalanMasuk: masuk DARI TEPI frame (mulai separuh di tepi, bukan
//   teriris vertikal di tengah), kecepatan jalan konstan, kaki melangkah
//   bergantian + terangkat, parameter arah masuk.
// - tawarkan/angkatBenda: benda + tangan penggenggam satu transform yang
//   sama persis; tangan+jari digambar DI ATAS benda melingkari gagang.
//   Default benar untuk Ember tanpa tuning geserBenda.
// - diam/tunjuk/dll: idle hidup terasa (kepala, tangan, napas) supaya Si
//   tidak nyaris diam saat ThoughtBubble bertambah isi.
//
// Perbaikan jalur B 2026-12-23 (audit ketiga):
// - Pose maks ±1 dtk: tawarkan/angkatBenda/tunjuk/berpikir/diam diberi
//   pulsa aksi berkala (menyodorkan, memompa angkatan, sentakan tunjuk,
//   goyang berpikir, pindah berat) — tidak ditahan statis 1,6-3,4 dtk.
// - geleng vs angguk amplitudo diperbesar & beda sumbu jelas: geleng
//   putar+geser kepala horizontal ±17°/±20px, angguk tunduk vertikal
//   32px + putar 13° + badan ikut membungkuk.
// - Benda genggaman diperbesar proporsional (default ±0,52 lebar badan;
//   ember seukuran ember sungguhan, bukan cangkir) dengan gagang
//   melengkung terlihat di kedua sisi jari; benda berayun pendulum dari
//   titik genggam. Ukuran elemen benda diskalakan otomatis ke
//   ukuranBenda, jadi <Ember size={128}/> lama ikut membesar.
// - Tangan bebas bukan bola+jari kipas: lapisan TanganBebas (telapak
//   rileks berjari menyatu + ibu jari) menimpa tangan bawaan pose diam.
//
// Perbaikan timing pose v3 2026-12-23 (audit shading-bubble §3):
// - GANTI AKSI nyata maks ±0,9 dtk, bukan pulsa goyang: tawarkan siklus
//   sodor -> angkat+presentasi tangan kiri -> tunjuk benda tangan kiri
//   -> sodor rendah mengajak; angkatBenda siklus angkat tinggi -> turun
//   ke pinggang -> angkat lagi condong lawan -> pegang di bahu
//   putar badan; tunjuk siklus tunjuk objek -> tarik+presentasi kiri ->
//   tunjuk tinggi -> dua tangan menunjuk. Transisi 0,3 dtk, tahan ±0,6.
// - Angguk amplitudo setara geleng: tunduk 50px + badan
//   membungkuk 18px, 2 anggukan besar; sumbu vertikal murni vs geleng
//   horizontal ±17°/±20px — terbedakan tanpa subtitle.
// - Benda berair (Ember): badan benda miring mengikuti kecepatan lengan
//   (pendulum tertinggal), permukaan air counter-rotate tetap mendatar
//   + slosh tertinggal arah gerak + tetes tumpah saat miring besar.
//   Prop permukaanAir untuk paksa nyala/mati (default deteksi Ember).
// - Tangan bebas digambar ulang: 4 jari terpisah beda panjang + ibu jari
//   sisi dalam, pergelangan menyatu lengan bawah tanpa garis cincin;
//   menimpa juga tangan kiri pose tunjuk & tangan kanan pose sapa.
import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  SiPenasaran,
  TanganMenggenggam,
  type Ekspresi,
  type Pose,
  type SiPenasaranProps,
} from "../SiPenasaran";

export type Gesture =
  | "sapa"
  | "tunjuk"
  | "tawarkan"
  | "geleng"
  | "angguk"
  | "tertawa"
  | "kaget"
  | "menguap"
  | "jalanMasuk"
  | "angkatBenda"
  | "berpikir"
  | "diam";

const jepit = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const KULIT = "#f6c48f";
const INK = "#26221f";

/**
 * Tangan bebas rileks digambar ulang (audit §3: bola + jari kipas masih
 * terlihat, garis pergelangan). Bentuk tangan sungguhan: pergelangan
 * sempit menyatu lengan bawah (tanpa garis cincin melintang), telapak
 * melebar, empat jari TERPISAH beda panjang (tengah terpanjang, kelingking
 * terpendek) dengan ujung membulat dan celah antar-jari, ibu jari miring
 * di sisi dalam. Bidang kulit polos di belakang menutup total tangan
 * bawaan bola+kias. Koordinat lokal (0,0) = titik tangan bawaan,
 * jari mengarah +y; `putar` mengikuti arah lengan bawah.
 */
const TanganBebas: React.FC<{ width: number; putar?: number; cermin?: boolean }> = ({
  width,
  putar = 0,
  cermin = false,
}) => (
  <svg
    viewBox="-56 -84 112 168"
    width={width}
    height={(width * 168) / 112}
    style={{
      overflow: "visible",
      display: "block",
      transform: `rotate(${putar}deg)${cermin ? " scaleX(-1)" : ""}`,
      transformOrigin: "50% 50%",
    }}
  >
    {/* penutup polos: menelan bola + jari kipas tangan bawaan seluruhnya */}
    <path d="M-27 -82 L27 -82 L34 -18 Q40 22 30 40 L-30 40 Q-40 22 -34 -18 Z" fill={KULIT} />
    {/* ibu jari sisi dalam: kapsul miring dari pangkal telapak */}
    <rect x={20} y={-14} width={18} height={46} rx={9} fill={KULIT} stroke={INK} strokeWidth={6}
      transform="rotate(-32 29 8)" />
    {/* pergelangan + telapak satu siluet: sempit di atas, melebar,
        menyempit ke pangkal jari; sisi pergelangan tanpa garis melintang */}
    <path
      d="M-24 -82 L24 -82 L30 -34 Q38 -8 34 16 L32 30 L-32 30 L-34 16
         Q-38 -8 -30 -34 Z"
      fill={KULIT} stroke={INK} strokeWidth={6.5} strokeLinejoin="round"
    />
    {/* empat jari terpisah, beda panjang, sedikit menyebar rileks */}
    {[
      { x: -24, panjang: 35, miring: -5 },
      { x: -8, panjang: 45, miring: -1.5 },
      { x: 8, panjang: 42, miring: 2 },
      { x: 23, panjang: 30, miring: 6 },
    ].map((j) => (
      <g key={j.x} transform={`rotate(${j.miring} ${j.x} 26)`}>
        <rect x={j.x - 7.5} y={24} width={15} height={j.panjang} rx={7.5}
          fill={KULIT} stroke={INK} strokeWidth={6} />
        <path d={`M${j.x - 4.5} ${24 + j.panjang * 0.52} Q${j.x} ${28 + j.panjang * 0.52} ${j.x + 4.5} ${24 + j.panjang * 0.52}`}
          stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.6} />
      </g>
    ))}
    {/* garis telapak halus */}
    <path d="M-24 -2 Q0 8 24 -4" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.5} />
  </svg>
);

/** Satu kunci aksi: siluet pose utuh, bukan pulsa goyang. */
interface KunciPose {
  kanan: number; kiri: number; kepala: number;
  gkX: number; gkY: number; gx: number; gy: number;
}
const kunci = (k: Partial<KunciPose>): KunciPose => ({
  kanan: 0, kiri: 0, kepala: 0, gkX: 0, gkY: 0, gx: 0, gy: 0, ...k,
});
/**
 * Siklus ganti aksi: tiap kunci ditahan ±62% periodenya lalu bertransisi
 * halus (smoothstep) ke kunci berikutnya. Periode 0,85-0,9 dtk berarti
 * pose dasar tidak pernah bertahan >±1 dtk (audit §3).
 */
const poseSiklus = (tDetik: number, daftar: KunciPose[], periode: number): KunciPose => {
  const n = daftar.length;
  const p = ((Math.max(0, tDetik) / periode) % n + n) % n;
  const i = Math.floor(p);
  const f = p - i;
  const a = daftar[i];
  const b = daftar[(i + 1) % n];
  const u = Math.min(1, Math.max(0, (f - 0.62) / 0.38));
  const s = u * u * (3 - 2 * u);
  const lerp = (x: number, y: number) => x + (y - x) * s;
  return {
    kanan: lerp(a.kanan, b.kanan), kiri: lerp(a.kiri, b.kiri),
    kepala: lerp(a.kepala, b.kepala), gkX: lerp(a.gkX, b.gkX),
    gkY: lerp(a.gkY, b.gkY), gx: lerp(a.gx, b.gx), gy: lerp(a.gy, b.gy),
  };
};
/** Kecepatan sudut lengan kanan (derajat/dtk) tertinggal 0,12 dtk —
 *  penggerak miring benda + slosh air yang terasa fisik. */
const kecepatanKananSiklus = (tDetik: number, daftar: KunciPose[], periode: number): number =>
  (poseSiklus(tDetik, daftar, periode).kanan - poseSiklus(tDetik - 0.12, daftar, periode).kanan) / 0.12;

const SIKLUS_TAWARKAN: KunciPose[] = [
  kunci({ kanan: -58, kiri: 18, kepala: 6, gkX: 10, gkY: 4, gx: 8, gy: -4 }), // sodor ke depan
  kunci({ kanan: -104, kiri: -88, kepala: -6, gkX: 12, gkY: -6, gx: 4, gy: -10 }), // angkat + presentasi kiri
  kunci({ kanan: -78, kiri: -104, kepala: 10, gkX: 14, gkY: 2, gx: -6, gy: -2 }), // tunjuk benda tangan kiri
  kunci({ kanan: -42, kiri: 26, kepala: 12, gkX: 6, gkY: 12, gx: 10, gy: 4 }), // sodor rendah mengajak
];
const SIKLUS_ANGKAT: KunciPose[] = [
  kunci({ kanan: -132, kiri: 128, kepala: -9, gkX: 8, gkY: -8, gx: 0, gy: -12 }), // angkat tinggi dua tangan naik
  kunci({ kanan: -84, kiri: -92, kepala: 8, gkX: 12, gkY: 6, gx: 6, gy: 2 }), // turun ke pinggang, kiri menunjuk ember
  kunci({ kanan: -144, kiri: 44, kepala: -12, gkX: -6, gkY: -10, gx: -10, gy: -16 }), // angkat lagi condong lawan
  kunci({ kanan: -96, kiri: -64, kepala: 14, gkX: 16, gkY: 0, gx: 12, gy: -4 }), // pegang di bahu, badan putar
];
const SIKLUS_TUNJUK: KunciPose[] = [
  kunci({ kanan: 0, kiri: 10, kepala: 6, gkX: 10, gkY: 0, gx: 6, gy: -2 }), // tunjuk objek
  kunci({ kanan: 44, kiri: -78, kepala: -4, gkX: -8, gkY: -4, gx: -6, gy: 2 }), // tarik + presentasi kiri
  kunci({ kanan: -36, kiri: 30, kepala: -10, gkX: 12, gkY: -10, gx: 8, gy: -14 }), // tunjuk tinggi
  kunci({ kanan: -12, kiri: -100, kepala: 12, gkX: 16, gkY: 4, gx: -8, gy: 0 }), // dua tangan menunjuk
];

/**
 * Karakter yang beraksi per beat. `benda` = benda yang ditawarkan/diangkat
 * (ikon dari src/fakta/ikon), digenggam tangan kanan.
 * Wajah memimpin: ekspresi gesture aktif sejak frame `mulai`, lengan mulai
 * bergerak 3 frame kemudian.
 */
export const SiBergerak: React.FC<
  Omit<SiPenasaranProps, "pose" | "ekspresi" | "sembunyikanTanganKanan"> & {
    gesture: Gesture;
    /** frame gesture dimulai */
    mulai?: number;
    /** durasi gesture dalam frame (default per gesture) */
    durasi?: number;
    /** ekspresi paksa; default mengikuti gesture */
    ekspresi?: Ekspresi;
    /** benda di tangan kanan (tawarkan/angkatBenda) */
    benda?: React.ReactNode;
    /**
     * Titik genggam pada benda sebagai fraksi kotak benda [x, y] 0..1 —
     * titik inilah yang menempel persis di tangan, jari melingkari di sana.
     * Default [0.5, 0.18] = puncak gagang Ember (ikon viewBox 120, gagang
     * di (60, 22)), jadi Ember benar tanpa tuning. Benda lain: beri fraksi
     * gagangnya, mis. gagang di tengah atas benda = [0.5, 0.1].
     */
    titikGenggam?: [number, number];
    /**
     * Ukuran kotak benda px. Default ±0,64 x width karakter (ember
     * seukuran ember sungguhan relatif Si, bukan cangkir). Elemen benda
     * diskalakan otomatis dari prop `size`-nya ke ukuran ini, jadi
     * pemakaian lama <Ember size={128}/> ikut membesar tanpa diubah.
     */
    ukuranBenda?: number;
    /** koreksi halus posisi benda, px koordinat viewBox karakter.
     *  Default [0,0] sudah benar; ini hanya untuk penyesuaian artistik. */
    geserBenda?: [number, number];
    /**
     * Permukaan air miring/slosh di mulut benda (ember): mengikuti
     * kecepatan lengan, tetap mendatar + tetes saat miring besar.
     * Default: nyala otomatis bila benda Ember; beri false untuk benda
     * kering, true untuk benda berair lain (geometri mulut ember).
     */
    permukaanAir?: boolean;
    /** arah jalanMasuk: masuk dari tepi kiri atau kanan frame */
    arahMasuk?: "kiri" | "kanan";
    /**
     * Jarak tempuh jalanMasuk dalam px frame. Default: dihitung dari
     * `posisiX` bila diberi (mulai separuh badan di tepi frame), bila tidak
     * width*1,02 (pas untuk posisi akhir dekat tepi masuk).
     */
    jarakMasuk?: number;
    /** posisi kiri akhir kontainer karakter di frame (px); dipakai
     *  jalanMasuk agar titik mulai persis di tepi frame dari mana pun
     *  posisi akhirnya */
    posisiX?: number;
    /** lebar frame untuk arahMasuk="kanan" (default 720) */
    lebarFrame?: number;
  }
> = ({
  gesture,
  mulai = 0,
  durasi,
  ekspresi,
  benda,
  titikGenggam = [0.5, 0.18],
  ukuranBenda,
  geserBenda = [0, 0],
  permukaanAir,
  arahMasuk = "kiri",
  jarakMasuk,
  posisiX,
  lebarFrame = 720,
  width = 420,
  ...sisa
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame - mulai; // frame sejak gesture mulai
  const lengan = t - 3; // wajah dulu, lengan menyusul 3 frame

  const pegas = (f: number, kaku = 180) =>
    spring({ frame: f, fps, config: { damping: 15, stiffness: kaku, mass: 0.8 } });

  let pose: Pose = "diam";
  let eks: Ekspresi = ekspresi ?? "senyum";
  let putarKepala = 0;
  let geserKepala: [number, number] = [0, 0];
  let putarKiri = 0;
  let putarKanan = 0;
  let geserY = 0;
  let langkah = 0;
  let amplitudoLangkah = 16;
  let geserX = 0;
  let skala = 1;
  // posisi titik genggam dalam koordinat viewBox 420x580
  let genggamXY: [number, number] | null = null;
  // kecepatan sudut lengan kanan (derajat/dtk) untuk miring benda + slosh
  let velKanan = 0;
  const terapkanKunci = (k: KunciPose, masuk: number) => {
    putarKanan = k.kanan * masuk;
    putarKiri = k.kiri * masuk;
    putarKepala = k.kepala * masuk;
    geserKepala = [k.gkX * masuk, k.gkY * masuk];
    geserX = k.gx * masuk;
    geserY = k.gy * masuk;
  };

  const tanganKananDiam: [number, number] = [328, 458];
  const sikuKananDiam: [number, number] = [344, 386];
  const bahuKanan: [number, number] = [302, 300];
  const putarTitik = (titik: [number, number], pusat: [number, number], derajat: number): [number, number] => {
    const rad = (derajat * Math.PI) / 180;
    const dx = titik[0] - pusat[0];
    const dy = titik[1] - pusat[1];
    return [pusat[0] + dx * Math.cos(rad) - dy * Math.sin(rad), pusat[1] + dx * Math.sin(rad) + dy * Math.cos(rad)];
  };

  switch (gesture) {
    case "sapa": {
      pose = "sapa";
      // lengan terangkat lalu melambai: ayunan mereda
      const naik = pegas(lengan, 200);
      const ayun = Math.sin(Math.max(0, lengan) / fps * Math.PI * 3.2) * 16 * Math.exp(-Math.max(0, lengan) / (fps * 1.1));
      putarKanan = interpolate(naik, [0, 1], [38, 0]) + ayun;
      putarKepala = interpolate(pegas(t), [0, 1], [0, -4]);
      geserY = -Math.abs(Math.sin(Math.max(0, t) / fps * Math.PI * 2)) * 4 * Math.exp(-Math.max(0, t) / fps);
      break;
    }
    case "tunjuk": {
      pose = "tunjuk";
      eks = ekspresi ?? "penasaran";
      // GANTI AKSI tiap 0,85 dtk (bukan sentakan pulsa): tunjuk objek ->
      // tarik lengan + presentasi tangan kiri -> tunjuk tinggi -> dua
      // tangan menunjuk sambil badan berputar. Siluet berubah nyata.
      const tSiklus = Math.max(0, t - 3) / fps;
      const masuk = Math.min(1, Math.max(0, pegas(lengan, 240)));
      terapkanKunci(poseSiklus(tSiklus, SIKLUS_TUNJUK, 0.85), masuk);
      putarKanan += (1 - masuk) * 34; // lengan masuk dari bawah
      velKanan = kecepatanKananSiklus(tSiklus, SIKLUS_TUNJUK, 0.85) * masuk;
      break;
    }
    case "tawarkan": {
      // GANTI AKSI tiap 0,9 dtk: sodor -> angkat benda + presentasi
      // tangan kiri -> tunjuk benda dengan tangan kiri -> sodor rendah
      // mengajak (kepala angguk). Tangan kanan bawaan disembunyikan;
      // TanganMenggenggam di atas benda dalam transform yang sama.
      eks = ekspresi ?? "senyum";
      const tSiklus = Math.max(0, t - 3 - fps * 0.35) / fps;
      const masuk = Math.min(1, Math.max(0, pegas(lengan, 150)));
      terapkanKunci(poseSiklus(tSiklus, SIKLUS_TAWARKAN, 0.9), masuk);
      velKanan = kecepatanKananSiklus(tSiklus, SIKLUS_TAWARKAN, 0.9) * masuk;
      genggamXY = putarTitik(tanganKananDiam, bahuKanan, putarKanan);
      break;
    }
    case "angkatBenda": {
      // Angkat masuk 0,8 dtk, lalu GANTI AKSI tiap 0,85 dtk: angkat
      // tinggi -> turun ke pinggang -> angkat lagi condong lawan
      // -> pegang di bahu badan berputar. Bukan pompa goyang di tempat.
      eks = ekspresi ?? "penasaran";
      const tSiklus = Math.max(0, t - 3 - fps * 0.55) / fps;
      const masuk = interpolate(lengan, [0, fps * 0.8], [0, 1], { ...jepit, easing: Easing.out(Easing.cubic) });
      terapkanKunci(poseSiklus(tSiklus, SIKLUS_ANGKAT, 0.85), masuk);
      geserY += Math.sin(Math.min(1, Math.max(0, lengan / (fps * 0.8))) * Math.PI) * 10 * (1 - masuk);
      velKanan = kecepatanKananSiklus(tSiklus, SIKLUS_ANGKAT, 0.85) * masuk;
      genggamXY = putarTitik(tanganKananDiam, bahuKanan, putarKanan);
      break;
    }
    case "geleng": {
      // HORIZONTAL jelas: kepala berputar ±17° + bergeser kiri-kanan
      // ±20px, badan melawan ±4px, lengan mengayun berlawanan.
      // ±2 gelengan penuh dalam 1,2 dtk, redaman lambat supaya gelengan
      // kedua masih terbaca di contact sheet (audit ketiga: dulu ±11°
      // dan tak terbedakan dari angguk).
      eks = ekspresi ?? "penasaran";
      const d = durasi ?? fps * 1.2;
      const redam = Math.exp(-Math.max(0, t) / (d * 0.8));
      const ayun = Math.sin((Math.max(0, t) / fps) * Math.PI * 3.6);
      putarKepala = ayun * 17 * redam;
      geserKepala = [ayun * 20 * redam, Math.abs(ayun) * 3 * redam];
      geserX = -ayun * 4 * redam;
      putarKiri = ayun * 9 * redam;
      putarKanan = ayun * 9 * redam;
      break;
    }
    case "angguk": {
      // VERTIKAL setara geleng (audit §3: dulu tunduk halus 32px/13°,
      // jauh lebih lemah dari geleng ±17°/±20px): kepala tunduk 50px
      // (dagu turun ke dada, putar kecil 12° saja agar tidak terbaca
      // miring geleng), badan membungkuk 18px, lengan
      // ikut menekan turun, TANPA geser horizontal sama sekali.
      // 2 anggukan besar penuh dalam ±1,2 dtk (puncak tiap 0,59 dtk),
      // redaman sangat lambat supaya anggukan kedua sama besarnya.
      const d = durasi ?? fps * 1.2;
      const redam = Math.exp(-Math.max(0, t) / (d * 1.6));
      const ayun = Math.pow((1 - Math.cos((Math.max(0, t) / fps) * Math.PI * 2 * 1.7)) / 2, 0.8);
      geserKepala = [0, ayun * 50 * redam];
      putarKepala = ayun * 12 * redam;
      geserY = ayun * 18 * redam;
      putarKiri = -ayun * 12 * redam;
      putarKanan = ayun * 12 * redam;
      break;
    }
    case "tertawa": {
      eks = ekspresi ?? "tertawa";
      const goyang = Math.sin((Math.max(0, t) / fps) * Math.PI * 5);
      geserY = -Math.abs(goyang) * 9;
      putarKepala = goyang * 6;
      geserKepala = [goyang * 5, Math.abs(goyang) * 4];
      putarKanan = goyang * 12;
      putarKiri = -goyang * 12;
      break;
    }
    case "kaget": {
      pose = "sapa";
      eks = ekspresi ?? "kaget";
      // pop mundur 0,12 dtk lalu settle; lengan terangkat kaget
      skala = interpolate(pegas(t, 300), [0, 1], [1, 1.05]);
      putarKanan = interpolate(pegas(lengan, 280), [0, 1], [46, 6]);
      putarKiri = interpolate(pegas(lengan, 280), [0, 1], [0, 26]);
      geserY = interpolate(pegas(t, 300), [0, 1], [0, -9]);
      break;
    }
    case "menguap": {
      pose = "menguap";
      eks = ekspresi ?? "ngantuk";
      const d = durasi ?? fps * 1.6;
      const fase = Math.min(1, Math.max(0, t / d));
      putarKepala = -Math.sin(fase * Math.PI) * 7;
      geserY = Math.sin(fase * Math.PI) * 5;
      putarKiri = Math.sin(fase * Math.PI) * -6;
      break;
    }
    case "berpikir": {
      // tangan di mulut/dagu (pose menguap tanpa Z), kepala miring, mata penasaran
      pose = "menguap";
      eks = ekspresi ?? "penasaran";
      putarKepala = interpolate(pegas(t), [0, 1], [0, 8]);
      geserKepala = [0, interpolate(pegas(t), [0, 1], [0, 5])];
      putarKanan = interpolate(pegas(lengan), [0, 1], [0, -18]);
      break;
    }
    case "jalanMasuk": {
      // Masuk DARI TEPI frame: titik mulai dihitung supaya badan mulai
      // separuh di tepi (bukan muncul teriris di tengah frame), lalu
      // berjalan dengan kecepatan nyaris konstan sampai posisi akhir.
      // Kaki melangkah bergantian mengikuti jarak tempuh (bukan waktu
      // semata) supaya kaki tidak meluncur di tanah.
      const d = durasi ?? fps * 1.4;
      const arah = arahMasuk === "kiri" ? -1 : 1;
      const jarak =
        jarakMasuk ??
        (posisiX !== undefined
          ? arahMasuk === "kiri"
            ? posisiX + width * 0.58 // mulai: tepi kanan badan 42% masuk frame
            : lebarFrame - posisiX - width + width * 0.58
          : width * 1.02);
      const maju = interpolate(t, [0, d], [0, 1], jepit);
      // kecepatan konstan, hanya melambat halus di 15% terakhir (berhenti)
      const kemajuan = maju < 0.85 ? maju : 0.85 + (1 - Math.pow(1 - (maju - 0.85) / 0.15, 2)) * 0.15;
      geserX = arah * jarak * (1 - kemajuan);
      const sedangJalan = t >= 0 && t < d;
      // satu siklus sin = dua langkah; panjang langkah ±0,22 lebar badan
      // (cocok dengan busur ayunan kaki 24 derajat, kaki tidak meluncur)
      const faseLangkah = (jarak * kemajuan) / (width * 0.22) * Math.PI;
      const redamAkhir = interpolate(maju, [0.82, 1], [1, 0], jepit);
      langkah = sedangJalan ? Math.sin(faseLangkah) * redamAkhir : 0;
      amplitudoLangkah = 24;
      geserY = sedangJalan ? -Math.abs(Math.cos(faseLangkah)) * 7 * redamAkhir : 0;
      // lengan mengayun berlawanan dengan kaki
      putarKanan = sedangJalan ? Math.sin(faseLangkah) * 17 * redamAkhir : 0;
      putarKiri = sedangJalan ? -Math.sin(faseLangkah) * 17 * redamAkhir : 0;
      // kepala menoleh ke arah jalan
      putarKepala = sedangJalan ? (arahMasuk === "kiri" ? 6 : -6) : 0;
      geserKepala = [sedangJalan ? (arahMasuk === "kiri" ? 7 : -7) : 0, 0];
      break;
    }
    default:
      // diam: gerak dasarnya dari lapisan idle di bawah
      break;
  }

  // --- Lapisan idle hidup -------------------------------------------------
  // Gesture yang posenya ditahan (diam/tunjuk/berpikir/tawarkan/
  // angkatBenda/sapa sesudah melambai) tetap hidup terasa: napas, kepala
  // bergeser + miring, lengan bebas mengayun, anggukan kecil berkala.
  // Ini yang mencegah Si nyaris diam saat ThoughtBubble bertambah isi
  // (diff kecil 3-5 dtk pada audit). Fase dari frame absolut supaya
  // menyambung antar-gesture tanpa lompat.
  const beridle =
    gesture === "diam" ||
    gesture === "tunjuk" ||
    gesture === "berpikir" ||
    gesture === "tawarkan" ||
    gesture === "angkatBenda" ||
    gesture === "jalanMasuk"; // sesudah tiba, tidak jadi patung
  if (beridle && t >= 0) {
    const detik = frame / fps;
    const napas = Math.sin((detik / 2.3) * Math.PI * 2);
    geserY += napas * 3.4;
    putarKepala += Math.sin((detik / 3.1) * Math.PI * 2 + 0.7) * 2.8;
    geserKepala = [
      geserKepala[0] + Math.sin((detik / 3.1) * Math.PI * 2) * 5,
      geserKepala[1],
    ];
    // anggukan kecil tiap ±2,6 dtk (kepala turun-naik 0,5 dtk)
    const siklus = detik % 2.6;
    if (siklus < 0.5) {
      geserKepala = [geserKepala[0], geserKepala[1] + Math.sin((siklus / 0.5) * Math.PI) * 8];
    }
    // tawarkan/angkatBenda/tunjuk: ganti aksi nyata dari siklus kunci
    // di switch (0,85-0,9 dtk) — idle di sini hanya napas halus, BUKAN
    // pulsa goyang penambal pose statis (audit §3).
    if (gesture === "tunjuk" || gesture === "tawarkan" || gesture === "angkatBenda") {
      putarKanan += napas * 1.6;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 3;
    } else if (gesture === "berpikir") {
      // kepala bergoyang mikir + tangan dagu mengetuk kecil
      putarKepala += Math.sin((detik / 1.7) * Math.PI * 2) * 3.5;
      geserKepala = [
        geserKepala[0] + Math.sin((detik / 1.7) * Math.PI * 2 + 0.6) * 6,
        geserKepala[1] + Math.pow(Math.max(0, Math.sin((detik / 0.8) * Math.PI * 2)), 3) * 4,
      ];
      putarKanan += Math.pow(Math.max(0, Math.sin((detik / 0.8) * Math.PI * 2)), 3) * 4;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 6;
    } else if (gesture === "diam") {
      // pindah berat badan kiri-kanan + lengan mengayun: diam yang hidup
      geserX += Math.sin((detik / 3.4) * Math.PI * 2) * 5;
      putarKepala += Math.sin((detik / 3.4) * Math.PI * 2 + 0.5) * 2;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 7;
      putarKanan += napas * 5;
    } else if (gesture !== "jalanMasuk" || t >= (durasi ?? fps * 1.4)) {
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 7;
      putarKanan += napas * 5;
    }
  } else if (t >= 0) {
    // idle halus untuk gesture beraksi (sapa/geleng/angguk/tertawa/
    // kaget/menguap): sesudah aksi utamanya reda tidak jadi patung
    const detik = frame / fps;
    geserY += Math.sin((detik / 2.3) * Math.PI * 2) * 2.2;
    if (gesture === "sapa") {
      // lambaian berlanjut kecil, tidak berhenti mendadak
      putarKanan += Math.sin(detik * Math.PI * 2 * 1.6) * 7;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 6;
    }
  }

  // Titik genggam dihitung SETELAH semua putaran lengan final (termasuk
  // idle) supaya benda menempel persis di tangan setiap frame.
  if (benda && (gesture === "tawarkan" || gesture === "angkatBenda")) {
    genggamXY = putarTitik(tanganKananDiam, bahuKanan, putarKanan);
  }
  // arah pergelangan: dari titik genggam menuju siku (lengan bawah)
  const sikuXY = putarTitik(sikuKananDiam, bahuKanan, putarKanan);
  const arahPergelangan = genggamXY
    ? (Math.atan2(sikuXY[1] - genggamXY[1], sikuXY[0] - genggamXY[0]) * 180) / Math.PI
    : 180;

  const tinggi = (width * 580) / 420;
  const skalaKoord = width / 420;
  const adaBenda = Boolean(benda && genggamXY);
  // benda proporsional: default ±0,52 lebar badan (ember sungguhan,
  // bukan cangkir); elemen benda diskalakan dari prop size-nya
  const ukuranBendaEfektif = ukuranBenda ?? width * 0.64;
  const sizeBendaAsli =
    React.isValidElement(benda) &&
    typeof (benda.props as { size?: number }).size === "number"
      ? (benda.props as { size: number }).size
      : ukuranBendaEfektif;
  const skalaBenda = ukuranBendaEfektif / sizeBendaAsli;
  // Benda miring mengikuti gerakan lengan: badan benda tertinggal
  // (pendulum) dari arah ayunan lengan — lengan menyapu naik, ember
  // miring melawan; diam di kunci aksi, ember kembali tegak. Bukan lagi
  // goyang pendulum jam dinding yang tak berhubungan dengan aksi.
  const jepitSudut = (v: number, maks: number) => Math.min(maks, Math.max(-maks, v));
  const ayunBenda =
    jepitSudut(-velKanan * 0.075, 16) +
    Math.sin((frame / fps) * Math.PI * 2 * 0.85) * 1.4;
  // Permukaan air: counter-rotate terhadap miring ember supaya tetap
  // mendatar (gravitasi), ditambah slosh tertinggal searah kecepatan
  // lengan — saat ember disapu, air menumpuk ke sisi belakang dan
  // permukaannya miring nyata; saat berhenti, kembali rata.
  const namaBenda =
    React.isValidElement(benda) && typeof benda.type === "function"
      ? (benda.type as { name?: string }).name ?? ""
      : "";
  const adaAir = permukaanAir ?? namaBenda === "Ember";
  const sloshAir = jepitSudut(-velKanan * 0.06, 13);
  const putarAir = -ayunBenda + sloshAir;
  // mulut ember (ikon viewBox 120: elips air cx60 cy44 rx36 ry11)
  // relatif titik genggam, dalam px kotak benda efektif
  const mulutAir: [number, number] = [
    (0.5 - titikGenggam[0]) * ukuranBendaEfektif,
    (44 / 120 - titikGenggam[1]) * ukuranBendaEfektif,
  ];
  const rxAir = (36 / 120) * ukuranBendaEfektif;
  const ryAir = (11 / 120) * ukuranBendaEfektif;

  // Tangan bebas rileks menimpa tangan bawaan "bola + jari kipas" pada
  // pose diam/sapa (kiri) dan diam/menguap (kanan, bila tidak menggenggam
  // benda). Posisi dihitung dari geometri lengan yang sama dengan
  // SiPenasaran (bahu/siku/tangan pose diam), diputar putarKiri/Kanan.
  const flip = Boolean((sisa as { flip?: boolean }).flip);
  const tanganBebas = (
    sisi: "kiri" | "kanan",
  ): { x: number; y: number; putar: number } => {
    // geometri lengan persis SiPenasaran per pose (bahu/siku/tangan)
    const geo: Record<string, { bahu: [number, number]; siku: [number, number]; tangan: [number, number] }> =
      sisi === "kiri"
        ? {
            tunjuk: { bahu: [118, 300], siku: [70, 372], tangan: [104, 428] },
            diam: { bahu: [118, 300], siku: [76, 386], tangan: [92, 458] },
          }
        : {
            sapa: { bahu: [302, 300], siku: [372, 232], tangan: [366, 108] },
            diam: { bahu: [302, 300], siku: [344, 386], tangan: [328, 458] },
          };
    const g = geo[pose] ?? geo.diam;
    const putar = sisi === "kiri" ? putarKiri : putarKanan;
    const tXY = putarTitik(g.tangan, g.bahu, putar);
    const sXY = putarTitik(g.siku, g.bahu, putar);
    // jari mengarah menjauhi siku (melanjutkan lengan bawah)
    const sudut =
      (Math.atan2(tXY[1] - sXY[1], tXY[0] - sXY[0]) * 180) / Math.PI - 90;
    return { x: flip ? 420 - tXY[0] : tXY[0], y: tXY[1] + geserY, putar: flip ? -sudut : sudut };
  };
  // tangan bebas menimpa SEMUA tangan bawaan bola/kias/genggam-kosong:
  // kiri diam/sapa/tunjuk, kanan diam/menguap/sapa (bila tidak menggenggam)
  const bebasKiri = pose === "diam" || pose === "sapa" || pose === "tunjuk";
  const bebasKanan = (pose === "diam" || pose === "menguap" || pose === "sapa") && !adaBenda;

  return (
    <div
      style={{
        position: "relative",
        width,
        height: tinggi,
        // overflow visible eksplisit: badan tidak pernah teriris oleh kotak
        // kontainer sendiri; satu-satunya irisan yang sah adalah tepi frame
        overflow: "visible",
        transform: `translateX(${geserX}px) scale(${skala})`,
        transformOrigin: "50% 100%",
      }}
    >
      <SiPenasaran
        {...sisa}
        width={width}
        pose={pose}
        ekspresi={eks}
        putarKepala={putarKepala}
        geserKepala={geserKepala}
        putarLenganKiri={putarKiri}
        putarLenganKanan={putarKanan}
        geserBadanY={geserY}
        langkah={langkah}
        amplitudoLangkah={amplitudoLangkah}
        sembunyikanTanganKanan={adaBenda}
      />
      {/* tangan bebas rileks di atas tangan bawaan bola+jari kipas */}
      {bebasKiri &&
        (() => {
          const tb = tanganBebas("kiri");
          return (
            <div style={{ position: "absolute", left: tb.x * skalaKoord, top: tb.y * skalaKoord, width: 0, height: 0, overflow: "visible" }}>
              <div style={{ position: "absolute", left: 0, top: 0, transform: "translate(-50%,-50%)" }}>
                <TanganBebas width={92 * skalaKoord} putar={tb.putar} cermin={flip} />
              </div>
            </div>
          );
        })()}
      {bebasKanan &&
        (() => {
          const tb = tanganBebas("kanan");
          return (
            <div style={{ position: "absolute", left: tb.x * skalaKoord, top: tb.y * skalaKoord, width: 0, height: 0, overflow: "visible" }}>
              <div style={{ position: "absolute", left: 0, top: 0, transform: "translate(-50%,-50%)" }}>
                <TanganBebas width={92 * skalaKoord} putar={tb.putar} cermin={!flip} />
              </div>
            </div>
          );
        })()}
      {adaBenda && genggamXY && (
        // SATU transform untuk benda + tangan penggenggam: keduanya tidak
        // bisa bergeser relatif. Titik genggam benda ditaruh persis di
        // titik tangan; benda menggantung dari gagang dan berayun
        // pendulum halus; tangan+jari digambar di atasnya melingkari
        // gagang, lengkung gagang terlihat di kedua sisi jari.
        <div
          style={{
            position: "absolute",
            left: ((flip ? 420 - genggamXY[0] : genggamXY[0]) + geserBenda[0]) * skalaKoord,
            top: (genggamXY[1] + geserY + geserBenda[1]) * skalaKoord,
            width: 0,
            height: 0,
            overflow: "visible",
            transform: `rotate(${ayunBenda}deg)`,
            transformOrigin: "0 0",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: -titikGenggam[0] * ukuranBendaEfektif,
              top: -titikGenggam[1] * ukuranBendaEfektif,
              width: ukuranBendaEfektif,
              height: ukuranBendaEfektif,
              overflow: "visible",
            }}
          >
            <div style={{ transform: `scale(${skalaBenda})`, transformOrigin: "0 0", width: sizeBendaAsli, height: sizeBendaAsli }}>
              {benda}
            </div>
          </div>
          {adaAir && (
            // Permukaan air hidup di atas mulut ember bawaan ikon:
            // counter-rotate (tetap mendatar) + slosh mengikuti kecepatan
            // lengan; sorot bergeser ke sisi tumpukan air; tetes tumpah
            // dari sisi rendah saat slosh besar.
            <svg
              width={ukuranBendaEfektif}
              height={ukuranBendaEfektif}
              viewBox={`${-ukuranBendaEfektif / 2} ${-ukuranBendaEfektif / 2} ${ukuranBendaEfektif} ${ukuranBendaEfektif}`}
              style={{ position: "absolute", left: -ukuranBendaEfektif / 2, top: -ukuranBendaEfektif / 2, overflow: "visible" }}
            >
              <g transform={`translate(${mulutAir[0]} ${mulutAir[1]}) rotate(${flip ? -putarAir : putarAir})`}>
                <ellipse cx={0} cy={0} rx={rxAir} ry={ryAir} fill="#54b9e8" stroke={INK} strokeWidth={ukuranBendaEfektif * 0.045} />
                <ellipse cx={-rxAir * 0.28 + sloshAir * 1.6} cy={-ryAir * 0.18} rx={rxAir * 0.62} ry={ryAir * 0.55} fill="#a8dcf5" />
                <path d={`M${-rxAir * 0.7} ${ryAir * 0.25} Q0 ${ryAir * (0.25 + Math.abs(sloshAir) * 0.06)} ${rxAir * 0.7} ${ryAir * 0.25}`}
                  fill="none" stroke="#ffffff" strokeWidth={ukuranBendaEfektif * 0.02} strokeLinecap="round" opacity={0.8} />
              </g>
              {Math.abs(sloshAir) > 8 &&
                [0, 1, 2].map((i) => {
                  const sisi = sloshAir > 0 ? 1 : -1;
                  const jatuh = ((frame * 2.2 + i * 13) % 30) / 30;
                  return (
                    <circle key={i}
                      cx={mulutAir[0] + sisi * (rxAir * 0.92 + jatuh * 14)}
                      cy={mulutAir[1] + ryAir + jatuh * jatuh * ukuranBendaEfektif * 0.34}
                      r={ukuranBendaEfektif * (0.026 - jatuh * 0.01)}
                      fill="#54b9e8" stroke={INK} strokeWidth={2.5} opacity={1 - jatuh * 0.55} />
                  );
                })}
            </svg>
          )}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transform: "translate(-50%, -50%)",
            }}
          >
            <TanganMenggenggam width={112 * skalaKoord} arahPergelangan={(flip ? 180 - arahPergelangan : arahPergelangan) - ayunBenda} />
          </div>
        </div>
      )}
    </div>
  );
};
