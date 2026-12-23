// World-motion Fakta Sehari-hari — library bersama (src/fakta/dunia.tsx).
// Dunia ikut hidup di tiap scene (audit 2026-12-23: latar statis = generic).
// Checklist: minimal 2 world-motion per scene (lihat KATALOG-ASET.md).
// Semua parametrik {x, y, ukuran, kecepatan, fase} dan berputar dari
// useCurrentFrame, jadi tinggal pasang di scene mana pun.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

const INK = "#26221f";

export interface DuniaProps {
  x?: number;
  y?: number;
  ukuran?: number;
  /** pengali kecepatan gerak */
  kecepatan?: number;
  /** geser fase awal 0-1 agar dua komponen sama tidak sinkron */
  fase?: number;
  warna?: string;
}

const pakaiWaktu = (kecepatan = 1, fase = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps * kecepatan + fase;
};

const Kotak: React.FC<DuniaProps & { children: React.ReactNode }> = ({ x = 0, y = 0, ukuran = 120, children }) => (
  <svg
    viewBox="0 0 120 120"
    width={ukuran}
    height={ukuran}
    style={{ position: "absolute", left: x, top: y, overflow: "visible" }}
  >
    {children}
  </svg>
);

/** Awan berjalan pelan melintasi langit (bungkus dalam scene langit). */
export const AwanJalan: React.FC<DuniaProps & { lebarLintasan?: number }> = ({
  lebarLintasan = 720, kecepatan = 1, fase = 0, warna = "#ffffff", ...p
}) => {
  const t = pakaiWaktu(kecepatan, fase);
  const geser = ((t * 22) % (lebarLintasan + 260)) - 260;
  return (
    <div style={{ position: "absolute", left: (p.x ?? 0) + geser, top: p.y ?? 0 }}>
      <Kotak {...p} x={0} y={0}>
        <g fill={warna} stroke={INK} strokeWidth={6}>
          <ellipse cx={60} cy={74} rx={48} ry={26} />
          <circle cx={42} cy={58} r={24} />
          <circle cx={76} cy={50} r={29} />
        </g>
      </Kotak>
    </div>
  );
};

/** Jam dinding dengan jarum detik bergerak; jamMenit = [jam, menit] awal. */
export const JamBergerak: React.FC<DuniaProps & { jamMenit?: [number, number] }> = ({
  jamMenit = [6, 0], kecepatan = 1, fase = 0, warna = "#f2a71b", ...p
}) => {
  const t = pakaiWaktu(kecepatan, fase);
  const detik = (t % 60) * 6;
  const menit = (jamMenit[1] + t / 60) * 6;
  const jam = ((jamMenit[0] % 12) + jamMenit[1] / 60 + t / 3600) * 30;
  const jarum = (sudut: number, panjang: number, tebal: number, warnaJarum: string) => (
    <line x1={60} y1={60} x2={60} y2={60 - panjang} stroke={warnaJarum} strokeWidth={tebal}
      strokeLinecap="round" transform={`rotate(${sudut} 60 60)`} />
  );
  return (
    <Kotak {...p}>
      <circle cx={60} cy={60} r={52} fill="#fffdf5" stroke={INK} strokeWidth={7} />
      <circle cx={60} cy={60} r={52} fill="none" stroke={warna} strokeWidth={9} />
      {[0, 90, 180, 270].map((a) => (
        <circle key={a} cx={60 + 40 * Math.sin((a * Math.PI) / 180)} cy={60 - 40 * Math.cos((a * Math.PI) / 180)}
          r={4.5} fill={INK} />
      ))}
      {jarum(jam, 26, 9, INK)}
      {jarum(menit, 38, 7, INK)}
      {jarum(detik, 44, 3.5, "#e4572e")}
      <circle cx={60} cy={60} r={6} fill={INK} />
    </Kotak>
  );
};

/** Tetes air jatuh berulang dari keran/pipa. */
export const AirMenetes: React.FC<DuniaProps & { tinggiJatuh?: number }> = ({
  tinggiJatuh = 90, kecepatan = 1, fase = 0, warna = "#3fa7e0", ...p
}) => {
  const t = pakaiWaktu(kecepatan, fase);
  const siklus = t % 1.15;
  const jatuh = Math.min(1, siklus / 0.62);
  const yTetes = jatuh * jatuh * tinggiJatuh;
  const membesar = siklus < 0.3 ? 0.4 + (siklus / 0.3) * 0.6 : 1;
  const percik = siklus > 0.62 && siklus < 0.85 ? (siklus - 0.62) / 0.23 : 0;
  return (
    <Kotak {...p}>
      <g transform={`translate(60 ${8 + yTetes}) scale(${membesar})`} opacity={siklus < 0.66 ? 1 : 0}>
        <path d="M0 -16 Q13 4 0 15 Q-13 4 0 -16 Z" fill={warna} stroke={INK} strokeWidth={4.5} />
      </g>
      {percik > 0 && (
        <g stroke={warna} strokeWidth={5} strokeLinecap="round" opacity={1 - percik}>
          <path d={`M${60 - 8 - percik * 20} ${14 + tinggiJatuh} h-12`} />
          <path d={`M${60 + 8 + percik * 20} ${14 + tinggiJatuh} h12`} />
        </g>
      )}
    </Kotak>
  );
};

/** Aliran air di dalam pipa mendatar: titik-titik bergerak searah aliran. */
export const AirMengalir: React.FC<DuniaProps & { panjang?: number; arah?: 1 | -1 }> = ({
  panjang = 300, arah = 1, kecepatan = 1, fase = 0, warna = "#3fa7e0", ...p
}) => {
  const t = pakaiWaktu(kecepatan, fase);
  const titik = Array.from({ length: 7 }, (_, i) => {
    const u = (((t * 0.55 + i / 7) % 1) + 1) % 1;
    return arah === 1 ? u * panjang : (1 - u) * panjang;
  });
  return (
    <svg width={panjang} height={44} style={{ position: "absolute", left: p.x ?? 0, top: p.y ?? 0, overflow: "visible" }}>
      <rect x={0} y={4} width={panjang} height={36} rx={17} fill="#cfe9f7" stroke={INK} strokeWidth={6} />
      {titik.map((cx, i) => (
        <circle key={i} cx={cx} cy={22 + (i % 2 ? 6 : -6)} r={7} fill={warna} />
      ))}
    </svg>
  );
};

/** Daun/ranting bergoyang kena angin. */
export const DaunBergoyang: React.FC<DuniaProps> = ({ kecepatan = 1, fase = 0, warna = "#3d9e57", ...p }) => {
  const t = pakaiWaktu(kecepatan, fase);
  const goyang = Math.sin(t * Math.PI * 1.1) * 7;
  return (
    <Kotak {...p}>
      <g transform={`rotate(${goyang} 60 112)`}>
        <path d="M60 112 Q58 70 60 34" stroke="#7a4a26" strokeWidth={9} strokeLinecap="round" fill="none" />
        {[
          [34, 62, -32], [86, 58, 32], [40, 34, -20], [82, 30, 22], [60, 16, 0],
        ].map(([cx, cy, r], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={17} ry={26} fill={warna} stroke={INK} strokeWidth={5}
            transform={`rotate(${r} ${cx} ${cy})`} />
        ))}
      </g>
    </Kotak>
  );
};

/** Uap naik dari kopi/makanan panas. */
export const UapNaik: React.FC<DuniaProps> = ({ kecepatan = 1, fase = 0, warna = "#b9c9d6", ...p }) => {
  const t = pakaiWaktu(kecepatan, fase);
  return (
    <Kotak {...p}>
      {[36, 60, 84].map((x, i) => {
        const u = (((t * 0.5 + i / 3) % 1) + 1) % 1;
        const y = 104 - u * 84;
        const xGoyang = x + Math.sin((u + i) * Math.PI * 2.4) * 7;
        return (
          <path key={x} d={`M${xGoyang} ${y} q10 -14 0 -28`} stroke={warna} strokeWidth={8}
            strokeLinecap="round" fill="none" opacity={Math.sin(u * Math.PI) * 0.9} />
        );
      })}
    </Kotak>
  );
};

/** Cahaya jendela berdenyut halus (matahari/lampu hidup). */
export const CahayaJendela: React.FC<DuniaProps & { lebar?: number; tinggi?: number }> = ({
  lebar = 180, tinggi = 220, kecepatan = 1, fase = 0, warna = "#ffd76a", ...p
}) => {
  const t = pakaiWaktu(kecepatan, fase);
  const denyut = 0.32 + Math.sin(t * Math.PI * 0.8) * 0.1;
  return (
    <div
      style={{
        position: "absolute",
        left: p.x ?? 0,
        top: p.y ?? 0,
        width: lebar,
        height: tinggi,
        background: `linear-gradient(160deg, ${warna} 0%, transparent 78%)`,
        opacity: denyut,
        borderRadius: 10,
        pointerEvents: "none",
      }}
    />
  );
};

/** Kipas angin berputar. */
export const KipasBerputar: React.FC<DuniaProps> = ({ kecepatan = 1, fase = 0, warna = "#7fb3d9", ...p }) => {
  const t = pakaiWaktu(kecepatan, fase);
  const sudut = (t * 340) % 360;
  return (
    <Kotak {...p}>
      <circle cx={60} cy={56} r={50} fill="#eef6fb" stroke={INK} strokeWidth={6} />
      <g transform={`rotate(${sudut} 60 56)`}>
        {[0, 120, 240].map((a) => (
          <ellipse key={a} cx={60} cy={30} rx={15} ry={27} fill={warna} stroke={INK} strokeWidth={5}
            transform={`rotate(${a} 60 56)`} />
        ))}
      </g>
      <circle cx={60} cy={56} r={11} fill="#f2a71b" stroke={INK} strokeWidth={5} />
      <path d="M60 106 L60 118 M38 118 H82" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    </Kotak>
  );
};

/** Bintang berkelip untuk scene malam. */
export const BintangKelip: React.FC<DuniaProps & { jumlah?: number; lebar?: number; tinggi?: number }> = ({
  jumlah = 14, lebar = 720, tinggi = 420, kecepatan = 1, fase = 0, warna = "#ffe89a", ...p
}) => {
  const t = pakaiWaktu(kecepatan, fase);
  const bintang = Array.from({ length: jumlah }, (_, i) => {
    const acak = (n: number) => {
      const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    return { x: acak(1) * lebar, y: acak(2) * tinggi, r: 3 + acak(3) * 5, f: acak(4) };
  });
  return (
    <svg width={lebar} height={tinggi} style={{ position: "absolute", left: p.x ?? 0, top: p.y ?? 0, overflow: "visible" }}>
      {bintang.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={warna}
          opacity={0.35 + Math.abs(Math.sin((t + b.f * 3) * Math.PI * 1.3)) * 0.65} />
      ))}
    </svg>
  );
};
