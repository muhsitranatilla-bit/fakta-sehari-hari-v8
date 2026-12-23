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
 * Tangan bebas rileks (bukan bola + jari kipas tangan bawaan pose diam —
 * cacat audit ketiga). Telapak membulat, empat jari menyatu dengan garis
 * pemisah + ujung jari membulat di bawah, ibu jari di sisi dalam.
 * Koordinat lokal (0,0) = pergelangan, jari mengarah ke bawah (+y);
 * putar mengikuti arah lengan bawah. Digambar gesture di lapisan atas
 * tepat di posisi tangan bawaan, jadi SiPenasaran tidak perlu diubah.
 */
const TanganBebas: React.FC<{ width: number; putar?: number; cermin?: boolean }> = ({
  width,
  putar = 0,
  cermin = false,
}) => (
  <svg
    viewBox="-50 -74 100 148"
    width={width}
    height={(width * 148) / 100}
    style={{
      overflow: "visible",
      display: "block",
      transform: `rotate(${putar}deg)${cermin ? " scaleX(-1)" : ""}`,
      transformOrigin: "50% 50%",
    }}
  >
    {/* bidang pergelangan: menutup ujung jari kipas tangan bawaan yang
        mengarah ke atas, menyambung lengan bawah ke telapak */}
    <path d="M-25 -72 L25 -72 L29 -26 L-29 -26 Z" fill={KULIT} />
    <path d="M-25 -72 L-29 -26 M25 -72 L29 -26" stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />
    {/* ibu jari sisi dalam */}
    <rect x={16} y={-2} width={17} height={42} rx={8.5} fill={KULIT} stroke={INK} strokeWidth={6}
      transform="rotate(-24 24 18)" />
    {/* telapak + jari menyatu: satu siluet membulat, ujung jari scallop */}
    <path
      d="M-30 -30 Q0 -42 30 -30 Q36 -12 33 14 Q32 30 20 33 Q16 47 5 45
         Q-3 55 -13 46 Q-24 48 -28 35 Q-37 30 -34 12 Q-35 -14 -30 -30 Z"
      fill={KULIT} stroke={INK} strokeWidth={6.5} strokeLinejoin="round"
    />
    {/* garis pemisah jari + ruas */}
    <g stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none">
      <path d="M-16 16 L-15 37" />
      <path d="M-2 18 L-2 43" />
      <path d="M12 17 L13 35" />
      <path d="M-26 2 Q0 11 26 2" opacity={0.55} />
    </g>
  </svg>
);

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
      // lengan menyentak ke objek lalu settle dengan overshoot kecil;
      // sesudahnya sentakan penegas kecil berkala (lihat idle di bawah)
      // supaya tetap menunjuk dengan hidup, bukan membeku menunjuk udara
      putarKanan = interpolate(pegas(lengan, 240), [0, 1], [34, 0]);
      putarKepala = interpolate(pegas(t), [0, 1], [0, 5]);
      geserKepala = [interpolate(pegas(t), [0, 1], [0, 8]), 0];
      break;
    }
    case "tawarkan": {
      // menyodorkan benda ke depan: lengan naik 0,6 dtk, badan condong.
      // Tangan kanan bawaan disembunyikan; TanganMenggenggam digambar di
      // atas benda dalam transform yang sama (lihat render di bawah).
      eks = ekspresi ?? "senyum";
      const naik = pegas(lengan, 150);
      putarKanan = interpolate(naik, [0, 1], [0, -52]);
      putarKepala = interpolate(pegas(t), [0, 1], [0, 4]);
      geserY = interpolate(naik, [0, 1], [0, -6]);
      genggamXY = putarTitik(tanganKananDiam, bahuKanan, putarKanan);
      break;
    }
    case "angkatBenda": {
      // jongkok kecil lalu angkat benda tinggi-tinggi (0,8 dtk)
      eks = ekspresi ?? "penasaran";
      const angkat = interpolate(lengan, [0, fps * 0.8], [0, 1], { ...jepit, easing: Easing.out(Easing.cubic) });
      putarKanan = interpolate(angkat, [0, 1], [0, -128]);
      putarKiri = interpolate(angkat, [0, 1], [0, 14]);
      geserY = Math.sin(Math.min(1, Math.max(0, lengan / (fps * 0.8))) * Math.PI) * 10 - angkat * 4;
      putarKepala = interpolate(angkat, [0, 1], [0, -7]);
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
      // VERTIKAL jelas: kepala tunduk 32px + putar 13° (dagu turun),
      // badan ikut membungkuk 9px, tanpa geser horizontal.
      // 2 anggukan dalam ±1,15 dtk, anggukan kedua masih besar.
      const d = durasi ?? fps * 1.15;
      const redam = Math.exp(-Math.max(0, t) / (d * 0.85));
      const ayun = Math.abs(Math.sin((Math.max(0, t) / fps) * Math.PI * 2.8));
      geserKepala = [0, ayun * 32 * redam];
      putarKepala = ayun * 13 * redam;
      geserY = ayun * 9 * redam;
      putarKiri = -ayun * 6 * redam;
      putarKanan = ayun * 6 * redam;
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
    // pulsa aksi sejak gesture mulai: pose tidak pernah ditahan statis
    // lebih dari ±1 dtk (audit ketiga: tawarkan/angkat nyaris statis
    // 1,6-3,4 dan 3,8-6,0 dtk)
    const tDetik = Math.max(0, t) / fps;
    if (gesture === "tunjuk") {
      // sentakan penegas: lengan menunjuk menyentak tiap ±0,85 dtk,
      // kepala ikut mengangguk ke arah objek
      const sentak = Math.pow(Math.max(0, Math.sin((detik / 0.85) * Math.PI * 2)), 3);
      putarKanan += -sentak * 11;
      geserKepala = [geserKepala[0] + sentak * 6, geserKepala[1] + sentak * 5];
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 7;
    } else if (gesture === "tawarkan") {
      // menyodorkan berulang: tiap ±0,95 dtk lengan mendorong benda ke
      // depan + badan condong + kepala mengangguk mengajak
      const sodor =
        tDetik > 0.5
          ? Math.pow(Math.max(0, Math.sin(((tDetik - 0.5) / 0.95) * Math.PI * 2)), 2)
          : 0;
      putarKanan += napas * 2.2 - sodor * 9;
      geserY -= sodor * 5;
      geserX += sodor * 5;
      geserKepala = [geserKepala[0] + sodor * 5, geserKepala[1] + sodor * 6];
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 6 - sodor * 5;
    } else if (gesture === "angkatBenda") {
      // sesudah terangkat: memompa angkatan + memantul kecil merayakan,
      // bukan membeku memegang benda di atas
      const pompa = tDetik > 0.75 ? Math.min(1, (tDetik - 0.75) / 0.3) : 0;
      const ayun = Math.sin(tDetik * Math.PI * 2 * 1.5);
      putarKanan += napas * 2.2 + ayun * 6 * pompa;
      geserY += -Math.abs(ayun) * 8 * pompa;
      putarKepala += ayun * 3 * pompa;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 6 + ayun * 8 * pompa;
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
  // benda berayun pendulum halus dari titik genggam (gagang di tangan,
  // badan benda menggantung berayun) — pose memegang tetap hidup
  const ayunBenda =
    gesture === "angkatBenda"
      ? Math.sin((frame / fps) * Math.PI * 2 * 1.1) * 4
      : Math.sin((frame / fps) * Math.PI * 2 * 0.85) * 3.2;

  // Tangan bebas rileks menimpa tangan bawaan "bola + jari kipas" pada
  // pose diam/sapa (kiri) dan diam/menguap (kanan, bila tidak menggenggam
  // benda). Posisi dihitung dari geometri lengan yang sama dengan
  // SiPenasaran (bahu/siku/tangan pose diam), diputar putarKiri/Kanan.
  const flip = Boolean((sisa as { flip?: boolean }).flip);
  const tanganBebas = (
    sisi: "kiri" | "kanan",
  ): { x: number; y: number; putar: number } => {
    const bahu: [number, number] = sisi === "kiri" ? [118, 300] : [302, 300];
    const siku: [number, number] = sisi === "kiri" ? [76, 386] : [344, 386];
    const tangan: [number, number] = sisi === "kiri" ? [92, 458] : [328, 458];
    const putar = sisi === "kiri" ? putarKiri : putarKanan;
    const tXY = putarTitik(tangan, bahu, putar);
    const sXY = putarTitik(siku, bahu, putar);
    // jari mengarah menjauhi siku (melanjutkan lengan bawah)
    const sudut =
      (Math.atan2(tXY[1] - sXY[1], tXY[0] - sXY[0]) * 180) / Math.PI - 90;
    return { x: flip ? 420 - tXY[0] : tXY[0], y: tXY[1] + geserY, putar: flip ? -sudut : sudut };
  };
  const bebasKiri = pose === "diam" || pose === "sapa";
  const bebasKanan = (pose === "diam" || pose === "menguap") && !adaBenda;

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
                <TanganBebas width={112 * skalaKoord} putar={tb.putar} cermin={flip} />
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
                <TanganBebas width={112 * skalaKoord} putar={tb.putar} cermin={!flip} />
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
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transform: "translate(-50%, -50%)",
            }}
          >
            <TanganMenggenggam width={112 * skalaKoord} arahPergelangan={flip ? 180 - arahPergelangan : arahPergelangan} />
          </div>
        </div>
      )}
    </div>
  );
};
