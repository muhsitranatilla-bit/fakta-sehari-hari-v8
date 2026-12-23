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
    /** ukuran kotak benda px (samakan dengan prop size ikon; default 128) */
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
  ukuranBenda = 128,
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
      eks = ekspresi ?? "penasaran";
      const d = durasi ?? fps * 1.1;
      const redam = Math.exp(-Math.max(0, t) / (d * 0.55));
      putarKepala = Math.sin((Math.max(0, t) / fps) * Math.PI * 3.4) * 11 * redam;
      geserKepala = [Math.sin((Math.max(0, t) / fps) * Math.PI * 3.4) * 10 * redam, 0];
      break;
    }
    case "angguk": {
      const d = durasi ?? fps * 1.0;
      const redam = Math.exp(-Math.max(0, t) / (d * 0.6));
      const ayun = Math.abs(Math.sin((Math.max(0, t) / fps) * Math.PI * 2.6));
      geserKepala = [0, ayun * 13 * redam];
      putarKepala = ayun * 4 * redam;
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
    if (gesture === "tunjuk") {
      // sentakan penegas: lengan menunjuk menyentak kecil tiap ±0,9 dtk
      const sentak = Math.pow(Math.max(0, Math.sin((detik / 0.9) * Math.PI * 2)), 3);
      putarKanan += -sentak * 6;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 7;
    } else if (gesture === "tawarkan" || gesture === "angkatBenda") {
      // tangan pemegang benda ikut napas sedikit; benda menempel persis
      // karena titik genggam dihitung ulang sesudah idle (di bawah)
      putarKanan += napas * 2.2;
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 6;
    } else if (gesture !== "jalanMasuk" || t >= (durasi ?? fps * 1.4)) {
      putarKiri += Math.sin((detik / 2.3) * Math.PI * 2 + Math.PI) * 7;
      putarKanan += napas * 5;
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
      {adaBenda && genggamXY && (
        // SATU transform untuk benda + tangan penggenggam: keduanya tidak
        // bisa bergeser relatif. Titik genggam benda ditaruh persis di
        // titik tangan; benda tetap tegak (menggantung dari gagang),
        // tangan+jari digambar di atasnya melingkari gagang.
        <div
          style={{
            position: "absolute",
            left: (genggamXY[0] + geserBenda[0]) * skalaKoord,
            top: (genggamXY[1] + geserY + geserBenda[1]) * skalaKoord,
            width: 0,
            height: 0,
            overflow: "visible",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: -titikGenggam[0] * ukuranBenda,
              top: -titikGenggam[1] * ukuranBenda,
              width: ukuranBenda,
              height: ukuranBenda,
            }}
          >
            {benda}
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transform: "translate(-50%, -50%)",
            }}
          >
            <TanganMenggenggam width={104 * skalaKoord} arahPergelangan={arahPergelangan} />
          </div>
        </div>
      )}
    </div>
  );
};
