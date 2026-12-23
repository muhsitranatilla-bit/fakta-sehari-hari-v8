// Gesture library Fakta Sehari-hari — library bersama (src/fakta/gesture/).
// SiBergerak membungkus SiPenasaran dengan timing gerak Harinesia:
// lengan bergerak 0,4-1 dtk, pop-in 0,1-0,2 dtk + settle 0,5 dtk,
// wajah berubah 1-3 frame SEBELUM badan/lengan, tanpa squash-stretch.
// Semua gesture parametrik: {gesture, mulai (frame), durasi (frame)}.
// Aturan pakai + checklist world-motion ada di KATALOG-ASET.md.
import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SiPenasaran, type Ekspresi, type Pose, type SiPenasaranProps } from "../SiPenasaran";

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
 * (ikon dari src/fakta/ikon), mengikuti tangan kanan.
 * Wajah memimpin: ekspresi gesture aktif sejak frame `mulai`, lengan mulai
 * bergerak 3 frame kemudian.
 */
export const SiBergerak: React.FC<
  Omit<SiPenasaranProps, "pose" | "ekspresi"> & {
    gesture: Gesture;
    /** frame gesture dimulai */
    mulai?: number;
    /** durasi gesture dalam frame (default per gesture) */
    durasi?: number;
    /** ekspresi paksa; default mengikuti gesture */
    ekspresi?: Ekspresi;
    /** benda di tangan kanan (tawarkan/angkatBenda) */
    benda?: React.ReactNode;
    /** geser benda dari posisi tangan, px dalam koordinat lebar karakter */
    geserBenda?: [number, number];
  }
> = ({ gesture, mulai = 0, durasi, ekspresi, benda, geserBenda = [0, 0], width = 420, ...sisa }) => {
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
  let geserX = 0;
  let skala = 1;
  // posisi benda dalam koordinat viewBox 420x580 (tangan kanan pose diam)
  let bendaXY: [number, number] | null = null;

  const tanganKananDiam: [number, number] = [328, 458];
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
      // lengan menyentak ke objek lalu settle dengan overshoot kecil
      putarKanan = interpolate(pegas(lengan, 240), [0, 1], [34, 0]);
      putarKepala = interpolate(pegas(t), [0, 1], [0, 5]);
      geserKepala = [interpolate(pegas(t), [0, 1], [0, 8]), 0];
      break;
    }
    case "tawarkan": {
      // menyodorkan benda ke depan: lengan naik 0,6 dtk, badan condong
      eks = ekspresi ?? "senyum";
      const naik = pegas(lengan, 150);
      putarKanan = interpolate(naik, [0, 1], [0, -52]);
      putarKepala = interpolate(pegas(t), [0, 1], [0, 4]);
      geserY = interpolate(naik, [0, 1], [0, -6]);
      bendaXY = putarTitik(tanganKananDiam, bahuKanan, putarKanan);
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
      bendaXY = putarTitik(tanganKananDiam, bahuKanan, putarKanan);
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
      geserY = -Math.abs(goyang) * 7;
      putarKepala = goyang * 5;
      putarKanan = goyang * 9;
      putarKiri = -goyang * 9;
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
      const d = durasi ?? fps * 1.8;
      const masuk = interpolate(t, [0, d], [0, 1], { ...jepit, easing: Easing.out(Easing.quad) });
      geserX = interpolate(masuk, [0, 1], [-width * 1.15, 0]);
      const jalan = t >= 0 && t < d;
      langkah = jalan ? Math.sin((t / fps) * Math.PI * 4.4) : 0;
      geserY = jalan ? -Math.abs(Math.cos((t / fps) * Math.PI * 4.4)) * 6 : 0;
      putarKanan = jalan ? Math.sin((t / fps) * Math.PI * 4.4) * 13 : 0;
      putarKiri = jalan ? -Math.sin((t / fps) * Math.PI * 4.4) * 13 : 0;
      break;
    }
    default:
      // diam hidup: napas halus + kedip lewat kepala, bukan patung
      geserY = Math.sin((frame / fps) * Math.PI * 0.9) * 2.5;
      putarKepala = Math.sin((frame / fps) * Math.PI * 0.45) * 1.6;
  }

  const tinggi = (width * 580) / 420;
  const skalaKoord = width / 420;

  return (
    <div
      style={{
        position: "relative",
        width,
        height: tinggi,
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
      />
      {benda && bendaXY && (
        <div
          style={{
            position: "absolute",
            left: (bendaXY[0] + geserBenda[0]) * skalaKoord,
            top: (bendaXY[1] + geserBenda[1] + geserY) * skalaKoord,
            transform: "translate(-50%, -78%)",
          }}
        >
          {benda}
        </div>
      )}
    </div>
  );
};
