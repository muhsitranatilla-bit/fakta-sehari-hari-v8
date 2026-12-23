// Library latar lokasi Fakta Sehari-hari (src/fakta/latar/).
// Audit 2026-12-23: scene langit+tanah kosong = dekorasi, bukan dunia.
// Tiga lokasi padat detail 720x1280, parametrik, world-motion dunia.tsx
// menempel di benda yang masuk akal (jam di dinding, uap cangkir/panci,
// awan di jendela/langit, daun bergoyang, air menetes dari keran).
//
// Props bersama (LatarProps):
//   waktu          "pagi" | "siang" | "sore" | "malam" (default "siang")
//                  mengubah langit di jendela/luar + tint cahaya ruangan
//   warnaDinding   warna dinding utama (default khas tiap lokasi)
//   gerak          false = matikan world-motion (still QA); default true.
//                  Komponen dunia.tsx membaca frame sendiri, jadi latar
//                  tidak perlu prop frame.
//   kecepatanGerak pengali kecepatan world-motion (default 1)
//   redup          0-1 overlay gelap di atas latar (scene bubble/penjelasan)
//
// Zona aman Shorts (teks.tsx ZONA_AMAN): semua elemen penting di atas
// y=1000; di bawahnya hanya lantai/karpet/hal aman tertutup UI bawah.
// Area tengah bawah (x±200-520, y±620-1000) dijaga relatif bebas untuk
// Si berdiri; perabot besar menempel tepi kiri/kanan.
import React from "react";
import {
  BayanganTanah,
  BidangBayang,
  GrainFrame,
  LapisanCahayaFrame,
  PenyediaShading,
  ShadingBentuk,
  TeksturBidang,
  useIntensitasShading,
  type ShadingProp,
} from "../shading";
import {
  AirMenetes,
  AwanJalan,
  BintangKelip,
  DaunBergoyang,
  JamBergerak,
  KipasBerputar,
  UapNaik,
} from "../dunia";

export type WaktuHari = "pagi" | "siang" | "sore" | "malam";

export interface LatarProps {
  waktu?: WaktuHari;
  warnaDinding?: string;
  gerak?: boolean;
  kecepatanGerak?: number;
  redup?: number;
  /** shading ilustrasi cahaya kiri-atas (default nyala); false = flat lama,
   *  angka 0-1 = intensitas. `redup` tetap di atas shading. */
  shading?: ShadingProp;
}

const INK = "#26221f";
const KAYU = "#8a5a33";
const KAYU_TUA = "#6e4525";
const FONT = "'Poppins', 'Noto Display', sans-serif";

/** Garis tepi standar, sekeluarga dengan ikon/Si v2. */
const g = (w = 5) =>
  ({ stroke: INK, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

/** Acak deterministik 0-1 dari indeks (detail stabil antar-render). */
const acak = (i: number, garam = 0) => {
  const v = Math.sin(i * 127.1 + garam * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const LANGIT: Record<WaktuHari, [string, string]> = {
  pagi: ["#a8d8f0", "#fdeec9"],
  siang: ["#7ec8f2", "#dff3fd"],
  sore: ["#f2a65a", "#fde3b8"],
  malam: ["#1d2a4a", "#3a4a73"],
};

/** Tint cahaya ruangan per waktu (di atas semua, di bawah redup). */
const TINT: Record<WaktuHari, { warna: string; opacity: number }> = {
  pagi: { warna: "#fff3d6", opacity: 0.1 },
  siang: { warna: "#ffffff", opacity: 0 },
  sore: { warna: "#f28c28", opacity: 0.14 },
  malam: { warna: "#16264d", opacity: 0.34 },
};

const Bungkus: React.FC<LatarProps & { children: React.ReactNode }> = ({
  waktu = "siang", redup = 0, shading, children,
}) => {
  const s = useIntensitasShading(shading);
  return (
  <PenyediaShading shading={s}>
  <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#f7e3bd" }}>
    {children}
    {/* cahaya kiri-atas + grain kertas sangat tipis: menyatukan latar
        dengan Si/ikon tanpa menyaingi karakter; tint waktu & redup di atasnya */}
    <LapisanCahayaFrame intensitas={s} />
    <GrainFrame intensitas={s} />
    <div style={{ position: "absolute", inset: 0, background: TINT[waktu].warna, opacity: TINT[waktu].opacity, pointerEvents: "none" }} />
    {redup > 0 && (
      <div style={{ position: "absolute", inset: 0, background: "#14100c", opacity: Math.min(1, redup), pointerEvents: "none" }} />
    )}
  </div>
  </PenyediaShading>
  );
};

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 720 1280" width={720} height={1280} style={{ position: "absolute", left: 0, top: 0 }}>
    {children}
  </svg>
);

/** Lantai ubin perspektif: baris makin tinggi ke bawah, garis menuju titik hilang. */
const LantaiUbin: React.FC<{ y0: number; warnaA: string; warnaB: string; kolom?: number }> = ({
  y0, warnaA, warnaB, kolom = 6,
}) => {
  const baris = 6;
  const tepiY = Array.from({ length: baris + 1 }, (_, i) => y0 + Math.pow(i / baris, 1.55) * (1280 - y0));
  const xAtas = (c: number) => (c / kolom) * 720;
  const xBawah = (c: number) => 360 + (xAtas(c) - 360) * 1.9;
  const xPada = (c: number, y: number) => {
    const t = (y - y0) / (1280 - y0);
    return xAtas(c) + (xBawah(c) - xAtas(c)) * t;
  };
  return (
    <g>
      <rect x={0} y={y0} width={720} height={1280 - y0} fill={warnaA} />
      {Array.from({ length: baris }, (_, r) =>
        Array.from({ length: kolom }, (_, c) =>
          (r + c) % 2 === 0 ? (
            <path
              key={`${r}-${c}`}
              d={`M${xPada(c, tepiY[r])} ${tepiY[r]} L${xPada(c + 1, tepiY[r])} ${tepiY[r]}
                  L${xPada(c + 1, tepiY[r + 1])} ${tepiY[r + 1]} L${xPada(c, tepiY[r + 1])} ${tepiY[r + 1]} Z`}
              fill={warnaB}
            />
          ) : null,
        ),
      )}
      <g stroke={INK} strokeWidth={3.5} opacity={0.35}>
        {tepiY.map((y) => (
          <line key={y} x1={0} y1={y} x2={720} y2={y} />
        ))}
        {Array.from({ length: kolom + 1 }, (_, c) => (
          <line key={c} x1={xAtas(c)} y1={y0} x2={xBawah(c)} y2={1280} />
        ))}
      </g>
      <rect x={0} y={y0 - 4} width={720} height={8} fill={INK} opacity={0.25} />
      <TeksturBidang d={`M0 ${y0} L720 ${y0} L720 1280 L0 1280 Z`}
        kotak={{ x: 0, y: y0, w: 720, h: 1280 - y0 }} tekstur="bintik" kekuatan={0.45} />
      {/* shading lantai: sisi kanan-bawah menjauhi cahaya kiri-atas */}
      <BidangBayang varian="tegas" d={`M330 ${y0} L720 ${y0} L720 1280 L120 1280 Z`} opacity={0.1} blur={36} />
    </g>
  );
};

/** Dinding ubin kotak (backsplash dapur / dinding warung bawah). */
const DindingUbin: React.FC<{ x: number; y: number; w: number; h: number; warnaA: string; warnaB: string; ukuran?: number }> = ({
  x, y, w, h, warnaA, warnaB, ukuran = 44,
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={warnaA} />
    {Array.from({ length: Math.ceil(h / ukuran) }, (_, r) =>
      Array.from({ length: Math.ceil(w / ukuran) }, (_, c) =>
        (r + c) % 2 === 0 ? (
          <rect key={`${r}-${c}`} x={x + c * ukuran} y={y + r * ukuran} width={ukuran} height={ukuran} fill={warnaB} />
        ) : null,
      ),
    )}
    <g stroke={INK} strokeWidth={2.5} opacity={0.28}>
      {Array.from({ length: Math.ceil(h / ukuran) + 1 }, (_, r) => (
        <line key={`h${r}`} x1={x} y1={y + r * ukuran} x2={x + w} y2={y + r * ukuran} />
      ))}
      {Array.from({ length: Math.ceil(w / ukuran) + 1 }, (_, c) => (
        <line key={`v${c}`} x1={x + c * ukuran} y1={y} x2={x + c * ukuran} y2={y + h} />
      ))}
    </g>
    <BidangBayang varian="tegas" d={`M${x + w * 0.55} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x + w * 0.3} ${y + h} Z`}
      opacity={0.09} blur={22} />
    <TeksturBidang d={`M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`}
      kotak={{ x, y, w, h }} tekstur="garis" kekuatan={0.5} />
  </g>
);

/** Isi jendela: langit + atap/pohon jauh + matahari/bulan. Awan overlay terpisah. */
const PemandanganJendela: React.FC<{ x: number; y: number; w: number; h: number; waktu: WaktuHari }> = ({
  x, y, w, h, waktu,
}) => (
  <g>
    <defs>
      <clipPath id={`jendela-${x}-${y}`}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <linearGradient id={`langit-${x}-${y}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={LANGIT[waktu][0]} />
        <stop offset="100%" stopColor={LANGIT[waktu][1]} />
      </linearGradient>
    </defs>
    <g clipPath={`url(#jendela-${x}-${y})`}>
      <rect x={x} y={y} width={w} height={h} fill={`url(#langit-${x}-${y})`} />
      {waktu === "malam" ? (
        <path d={`M${x + w - 34} ${y + 26} A30 30 0 1 0 ${x + w - 34} ${y + 86} A24 24 0 1 1 ${x + w - 34} ${y + 26} Z`} fill="#f6d743" {...g(4)} />
      ) : (
        <g>
          <circle cx={x + w - 48} cy={y + 52} r={34} fill="#ffd76a" opacity={0.55} />
          <circle cx={x + w - 48} cy={y + 52} r={23} fill="#f6c90e" {...g(4.5)} />
        </g>
      )}
      {/* atap tetangga + pohon jauh */}
      <path d={`M${x - 10} ${y + h} L${x - 10} ${y + h - 58} L${x + w * 0.34} ${y + h - 104} L${x + w * 0.62} ${y + h - 58} L${x + w + 10} ${y + h - 58} L${x + w + 10} ${y + h} Z`}
        fill={waktu === "malam" ? "#2c3a5c" : "#c85a3a"} {...g(4.5)} />
      <path d={`M${x + w * 0.08} ${y + h - 58} L${x + w * 0.34} ${y + h - 104} L${x + w * 0.58} ${y + h - 58}`}
        fill="none" stroke={INK} strokeWidth={4} opacity={0.4} />
      <circle cx={x + 34} cy={y + h - 96} r={40} fill={waktu === "malam" ? "#1f4030" : "#2e9e5b"} {...g(4.5)} />
      <circle cx={x + 66} cy={y + h - 76} r={30} fill={waktu === "malam" ? "#26503c" : "#57c256"} {...g(4.5)} />
      <rect x={x + 28} y={y + h - 66} width={13} height={66} fill={KAYU_TUA} {...g(4)} />
    </g>
  </g>
);

/** Jendela berkusen + gorden; awan/bintang overlay dipasang pemanggil di rect sama. */
const Jendela: React.FC<{ x: number; y: number; w: number; h: number; waktu: WaktuHari; warnaGorden?: string }> = ({
  x, y, w, h, waktu, warnaGorden = "#e4572e",
}) => (
  <g>
    <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={8} fill={KAYU} {...g(6)} />
    <PemandanganJendela x={x} y={y} w={w} h={h} waktu={waktu} />
    <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke={KAYU_TUA} strokeWidth={10} />
    <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke={KAYU_TUA} strokeWidth={8} />
    {/* gorden kiri-kanan berlipat */}
    {[0, 1].map((sisi) => {
      const gx = sisi === 0 ? x - 6 : x + w - 40;
      return (
        <g key={sisi}>
          <path d={`M${gx} ${y - 16} L${gx + 46} ${y - 16} L${gx + 38} ${y + h * 0.72} Q${gx + 22} ${y + h * 0.8} ${gx + 8} ${y + h * 0.72} Z`}
            fill={warnaGorden} {...g(5)} />
          <path d={`M${gx + 15} ${y - 8} L${gx + 18} ${y + h * 0.68} M${gx + 30} ${y - 8} L${gx + 30} ${y + h * 0.7}`}
            stroke={INK} strokeWidth={3.5} opacity={0.3} fill="none" />
          <rect x={gx + 4} y={y + h * 0.52} width={38} height={12} rx={6} fill="#f2a71b" {...g(4)} />
        </g>
      );
    })}
    <rect x={x - 20} y={y + h + 10} width={w + 40} height={16} rx={6} fill={KAYU_TUA} {...g(5)} />
    <BidangBayang varian="tegas" d={`M${x - 14} ${y + h + 28} L${x + w + 26} ${y + h + 28} L${x + w + 34} ${y + h + 52} L${x - 6} ${y + h + 52} Z`}
      opacity={0.16} blur={7} />
  </g>
);

/** Awan/bintang di dalam rect jendela (overlay ter-clip). */
const LangitHidup: React.FC<{ x: number; y: number; w: number; h: number; waktu: WaktuHari; gerak: boolean; kecepatan: number }> = ({
  x, y, w, h, waktu, gerak, kecepatan,
}) =>
  !gerak ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden" }}>
      {waktu === "malam" ? (
        <BintangKelip x={0} y={0} lebar={w} tinggi={h * 0.7} jumlah={16} kecepatan={kecepatan} />
      ) : (
        <>
          <AwanJalan x={-40} y={14} ukuran={104} lebarLintasan={w + 80} kecepatan={kecepatan * 1.2} fase={10} />
          <AwanJalan x={-40} y={h * 0.34} ukuran={72} lebarLintasan={w + 80} kecepatan={kecepatan * 0.8} fase={20} />
        </>
      )}
    </div>
  );

/** Pot tanaman daun rimbun. (x,y) = tengah bibir pot. */
const PotTanaman: React.FC<{ x: number; y: number; skala?: number; warnaPot?: string; warnaDaun?: string }> = ({
  x, y, skala = 1, warnaPot = "#c85a3a", warnaDaun = "#2e9e5b",
}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    {[-38, -18, 0, 18, 38].map((dx, i) => (
      <ellipse key={dx} cx={dx} cy={-44 - (i % 2) * 16} rx={17} ry={34} fill={i % 2 ? "#57c256" : warnaDaun}
        {...g(4.5)} transform={`rotate(${dx * 0.7} ${dx} -10)`} />
    ))}
    <BayanganTanah varian="tegas" cx={0} cy={62} rx={36} ry={7} />
    <path d="M-34 0 L34 0 L27 52 Q26 60 17 60 L-17 60 Q-26 60 -27 52 Z" fill={warnaPot} {...g(5)} />
    <ShadingBentuk varian="tegas" d="M-34 0 L34 0 L27 52 Q26 60 17 60 L-17 60 Q-26 60 -27 52 Z"
      kotak={{ x: -34, y: 0, w: 68, h: 60 }} grain={false} />
    <rect x={-38} y={-12} width={76} height={16} rx={6} fill={warnaPot} {...g(5)} />
    <path d="M-30 22 L30 22" stroke="#ffffff" strokeWidth={6} opacity={0.4} strokeLinecap="round" />
  </g>
);

/** Cangkir kopi di atas tatakan; uap overlay dipasang pemanggil. */
const CangkirKopi: React.FC<{ x: number; y: number; skala?: number }> = ({ x, y, skala = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <BayanganTanah varian="tegas" cx={2} cy={40} rx={42} ry={8} opacity={0.26} />
    <ellipse cx={0} cy={34} rx={40} ry={10} fill="#ffffff" {...g(4.5)} />
    <path d="M24 -16 Q48 -14 46 4 Q44 20 24 20" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M24 -16 Q48 -14 46 4 Q44 20 24 20" fill="none" stroke="#dfe9ee" strokeWidth={6} strokeLinecap="round" />
    <path d="M-30 -24 L30 -24 L26 24 Q25 32 16 32 L-16 32 Q-25 32 -26 24 Z" fill="#ffffff" {...g(5)} />
    <ShadingBentuk varian="tegas" d="M-30 -24 L30 -24 L26 24 Q25 32 16 32 L-16 32 Q-25 32 -26 24 Z"
      kotak={{ x: -30, y: -24, w: 60, h: 56 }} jangkauan={0.42} tekstur="garis" kekuatanTekstur={0.8} />
    <ellipse cx={0} cy={-24} rx={30} ry={9} fill="#4a2c17" {...g(4.5)} />
    <ellipse cx={-6} cy={-25} rx={13} ry={4} fill="#8a5a33" />
    <path d="M-30 2 L28 2" stroke="#e4572e" strokeWidth={7} />
  </g>
);

/** Kursi plastik monoblock khas warung/teras. (x,y) = tengah dudukan. */
const KursiPlastik: React.FC<{ x: number; y: number; warna?: string; skala?: number }> = ({
  x, y, warna = "#1d6fd1", skala = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <BayanganTanah varian="tegas" cx={4} cy={100} rx={64} ry={11} opacity={0.28} />
    <path d="M-52 -118 Q0 -134 52 -118 L46 -34 L-46 -34 Z" fill={warna} {...g(6)} />
    <ShadingBentuk varian="tegas" d="M-52 -118 Q0 -134 52 -118 L46 -34 L-46 -34 Z"
      kotak={{ x: -52, y: -134, w: 104, h: 100 }} jangkauan={0.45} tekstur="alur" />
    {[-30, -10, 10, 30].map((dx) => (
      <path key={dx} d={`M${dx} -112 L${dx * 0.88} -44`} stroke={INK} strokeWidth={7} strokeLinecap="round" opacity={0.45} />
    ))}
    <path d="M-58 -30 L58 -30 L50 6 L-50 6 Z" fill={warna} {...g(6)} />
    <path d="M-46 6 L-54 96 M46 6 L54 96 M-30 6 L-28 92 M30 6 L28 92" stroke={INK} strokeWidth={15} strokeLinecap="round" />
    <path d="M-46 6 L-54 96 M46 6 L54 96 M-30 6 L-28 92 M30 6 L28 92" stroke={warna} strokeWidth={8} strokeLinecap="round" />
  </g>
);

/** Kucing tidur melingkar. (x,y) = tengah badan. */
const KucingTidur: React.FC<{ x: number; y: number; warna?: string; skala?: number }> = ({
  x, y, warna = "#f2a65a", skala = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <BayanganTanah varian="tegas" cx={2} cy={38} rx={66} ry={11} opacity={0.28} />
    <ellipse cx={0} cy={10} rx={62} ry={30} fill={warna} {...g(5)} />
    <ShadingBentuk varian="tegas" d="M-62 10 A62 30 0 1 0 62 10 A62 30 0 1 0 -62 10 Z"
      kotak={{ x: -62, y: -20, w: 124, h: 60 }} jangkauan={0.45} tekstur="serat" kekuatanTekstur={0.8} />
    <path d="M-52 22 Q-78 6 -62 -18" fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
    <path d="M-52 22 Q-78 6 -62 -18" fill="none" stroke={warna} strokeWidth={10} strokeLinecap="round" />
    <circle cx={38} cy={-2} r={27} fill={warna} {...g(5)} />
    <path d="M20 -22 L16 -42 L34 -30 Z M48 -26 L56 -44 L62 -24 Z" fill={warna} {...g(4.5)} />
    <path d="M24 -2 Q31 3 38 -2 M46 -2 Q53 3 60 -2" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d="M-30 -12 Q-24 6 -32 24 M-4 -16 Q2 4 -4 28" stroke={INK} strokeWidth={5} fill="none" opacity={0.35} strokeLinecap="round" />
    <text x={66} y={-38} fontFamily={FONT} fontWeight={800} fontSize={30} fill="#5b7fb8">z</text>
    <text x={86} y={-62} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#5b7fb8">z</text>
  </g>
);

/** Sapu lidi/ijuk bersandar. (x,y) = ujung atas gagang, miring derajat. */
const Sapu: React.FC<{ x: number; y: number; miring?: number; panjang?: number }> = ({
  x, y, miring = 12, panjang = 230,
}) => (
  <g transform={`rotate(${miring} ${x} ${y})`}>
    <line x1={x} y1={y} x2={x} y2={y + panjang} stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <line x1={x} y1={y} x2={x} y2={y + panjang} stroke={KAYU} strokeWidth={7} strokeLinecap="round" />
    <path d={`M${x - 8} ${y + panjang} L${x + 8} ${y + panjang} L${x + 30} ${y + panjang + 78} Q${x} ${y + panjang + 92} ${x - 30} ${y + panjang + 78} Z`}
      fill="#d9b45b" {...g(5)} />
    {[-18, -6, 6, 18].map((dx) => (
      <path key={dx} d={`M${x + dx * 0.3} ${y + panjang + 8} L${x + dx} ${y + panjang + 80}`} stroke={INK} strokeWidth={3.5} opacity={0.4} />
    ))}
    <rect x={x - 13} y={y + panjang - 4} width={26} height={16} rx={5} fill="#e4572e" {...g(4)} />
  </g>
);

/** Toples bumbu/kue berlabel. (x,y) = alas tengah. */
const Toples: React.FC<{ x: number; y: number; w?: number; h?: number; warnaIsi: string; warnaTutup?: string }> = ({
  x, y, w = 44, h = 62, warnaIsi, warnaTutup = "#e4572e",
}) => (
  <g>
    <rect x={x - w / 2} y={y - h} width={w} height={h} rx={9} fill="#eaf4f9" {...g(4.5)} />
    <ShadingBentuk varian="tegas" d={`M${x - w / 2} ${y - h + 9} Q${x - w / 2} ${y - h} ${x - w / 2 + 9} ${y - h} L${x + w / 2 - 9} ${y - h} Q${x + w / 2} ${y - h} ${x + w / 2} ${y - h + 9} L${x + w / 2} ${y - 9} Q${x + w / 2} ${y} ${x + w / 2 - 9} ${y} L${x - w / 2 + 9} ${y} Q${x - w / 2} ${y} ${x - w / 2} ${y - 9} Z`}
      kotak={{ x: x - w / 2, y: y - h, w, h }} jangkauan={0.45} tekstur="garis" kekuatanTekstur={0.8} />
    <rect x={x - w / 2 + 5} y={y - h + 16} width={w - 10} height={h - 21} rx={6} fill={warnaIsi} />
    <rect x={x - w / 2 - 3} y={y - h - 13} width={w + 6} height={16} rx={6} fill={warnaTutup} {...g(4.5)} />
    <rect x={x - w / 4} y={y - h * 0.62} width={w / 2} height={h * 0.3} rx={4} fill="#ffffff" {...g(3.5)} />
    <path d={`M${x - w / 2 + 9} ${y - h + 22} L${x - w / 2 + 9} ${y - 14}`} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
  </g>
);

// ====================================================================== DAPUR
/**
 * LatarDapur — dapur rumah Indonesia padat: jendela bergorden + awan,
 * jam dinding bergerak, kalender, rel perkakas + untaian cabai/bawang,
 * rak bumbu + rak piring, kulkas bermagnet, dispenser galon, kompor
 * dengan panci beruap, wastafel keran menetes, rice cooker, meja kopi
 * pojok, karpet, kucing tidur. World-motion: awan/bintang jendela,
 * JamBergerak, UapNaik panci + cangkir, AirMenetes keran, KipasBerputar.
 */
export const LatarDapur: React.FC<LatarProps> = ({
  waktu = "siang", warnaDinding = "#f7e8c8", gerak = true, kecepatanGerak = 1, redup = 0, shading,
}) => (
  <Bungkus waktu={waktu} redup={redup} shading={shading}>
    <Svg>
      {/* dinding + plafon */}
      <rect x={0} y={0} width={720} height={900} fill={warnaDinding} />
      {Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 12 }, (_, c) => (
          <circle key={`${r}-${c}`} cx={30 + c * 62 + (r % 2) * 31} cy={104 + r * 62} r={4} fill="#e8cf9e" />
        )),
      )}
      <ShadingBentuk varian="tegas" d="M0 0 L720 0 L720 900 L0 900 Z"
        kotak={{ x: 0, y: 0, w: 720, h: 900 }} tekstur="bintik" kekuatanTekstur={0.55}
        jangkauan={0.3} kekuatanBayang={0.65} />
      <rect x={0} y={0} width={720} height={64} fill="#e6d3ac" />
      <rect x={0} y={60} width={720} height={9} fill={INK} opacity={0.22} />
      <BidangBayang varian="tegas" d="M520 64 L720 64 L720 900 L600 900 Z" opacity={0.07} blur={40} />
      {/* backsplash ubin di belakang meja dapur */}
      <DindingUbin x={0} y={556} w={720} h={156} warnaA="#bfe6dd" warnaB="#7fc9b8" ukuran={39} />
      <rect x={0} y={550} width={720} height={10} fill={KAYU_TUA} {...g(4)} />

      {/* jendela kiri + tanaman gantung + sill */}
      <Jendela x={44} y={128} w={216} h={288} waktu={waktu} />
      <PotTanaman x={86} y={452} skala={0.62} warnaPot="#1d6fd1" />
      <g>
        <path d="M292 64 L292 128" stroke={INK} strokeWidth={5} />
        <path d="M262 128 L322 128 L310 168 L274 168 Z" fill="#c85a3a" {...g(5)} />
        {[-24, -8, 8, 24].map((dx) => (
          <path key={dx} d={`M${292 + dx} 140 Q${292 + dx * 1.7} 190 ${292 + dx * 1.45} 232`} fill="none"
            stroke="#2e9e5b" strokeWidth={7} strokeLinecap="round" />
        ))}
        {[-34, -12, 12, 34].map((dx, i) => (
          <ellipse key={dx} cx={292 + dx} cy={196 + (i % 2) * 26} rx={11} ry={17} fill="#57c256" {...g(4)}
            transform={`rotate(${dx} ${292 + dx} ${196 + (i % 2) * 26})`} />
        ))}
      </g>
      {/* berkas cahaya dari jendela */}
      {waktu !== "malam" && (
        <path d="M60 150 L260 150 L470 720 L210 720 Z" fill="#ffd76a" opacity={waktu === "sore" ? 0.2 : 0.13} />
      )}

      {/* kalender dinding */}
      <g>
        <rect x={318} y={124} width={86} height={118} rx={7} fill="#ffffff" {...g(5)} />
        <rect x={318} y={124} width={86} height={32} rx={7} fill="#e23b4e" {...g(5)} />
        <text x={361} y={148} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={19} fill="#ffffff">2026</text>
        {Array.from({ length: 4 }, (_, r) =>
          Array.from({ length: 5 }, (_, c) => (
            <rect key={`${r}-${c}`} x={326 + c * 15} y={166 + r * 17} width={11} height={12} rx={2}
              fill={r === 2 && c === 3 ? "#e23b4e" : "#d8e2ea"} />
          )),
        )}
        <circle cx={361} cy={116} r={7} fill="#8a8f98" {...g(4)} />
      </g>

      {/* rel perkakas gantung + untaian cabai & bawang */}
      <line x1={296} y1={282} x2={562} y2={282} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <line x1={296} y1={282} x2={562} y2={282} stroke="#8a8f98" strokeWidth={5} strokeLinecap="round" />
      {[
        { x: 322, jenis: "sutil" }, { x: 372, jenis: "sendok" },
        { x: 422, jenis: "saringan" }, { x: 472, jenis: "pisau" },
      ].map(({ x, jenis }) => (
        <g key={x}>
          <path d={`M${x} 282 L${x} 306`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          {jenis === "sutil" && (
            <g>
              <rect x={x - 5} y={306} width={10} height={34} fill={KAYU} {...g(4)} />
              <path d={`M${x - 17} 340 L${x + 17} 340 L${x + 13} 378 L${x - 13} 378 Z`} fill="#9db8c9" {...g(4.5)} />
            </g>
          )}
          {jenis === "sendok" && (
            <g>
              <rect x={x - 4} y={306} width={8} height={42} fill="#8a8f98" {...g(4)} />
              <ellipse cx={x} cy={362} rx={17} ry={15} fill="#c9d1d8" {...g(4.5)} />
              <ellipse cx={x} cy={360} rx={10} ry={8} fill="#9db8c9" />
            </g>
          )}
          {jenis === "saringan" && (
            <g>
              <rect x={x - 4} y={306} width={8} height={30} fill={KAYU} {...g(4)} />
              <circle cx={x} cy={358} r={23} fill="#e8eef2" {...g(4.5)} />
              <path d={`M${x - 18} 348 L${x + 18} 368 M${x + 18} 348 L${x - 18} 368 M${x} 336 L${x} 380`} stroke="#9db8c9" strokeWidth={3.5} />
            </g>
          )}
          {jenis === "pisau" && (
            <g>
              <rect x={x - 6} y={306} width={12} height={30} rx={5} fill="#33415e" {...g(4)} />
              <path d={`M${x - 7} 336 L${x + 9} 336 Q${x + 12} 366 ${x - 2} 382 L${x - 7} 382 Z`} fill="#c9d1d8" {...g(4.5)} />
            </g>
          )}
        </g>
      ))}
      <g>
        <path d="M528 282 L528 392" stroke="#7a4a26" strokeWidth={5} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M528 ${300 + i * 22} q${i % 2 ? 20 : -20} 4 ${i % 2 ? 24 : -24} 26 q-14 2 -24 -8 Z`}
            fill="#e23b4e" {...g(4)} />
        ))}
        <path d="M556 282 L556 372" stroke="#7a4a26" strokeWidth={5} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={556 + (i % 2 ? 9 : -9)} cy={308 + i * 22} r={13} fill="#f3e2c7" {...g(4)} />
        ))}
      </g>

      {/* rak bumbu + rak piring */}
      <BidangBayang varian="tegas" d="M296 482 L568 482 L576 512 L304 512 Z" opacity={0.15} blur={7} />
      <rect x={292} y={464} width={272} height={15} rx={5} fill={KAYU} {...g(5)} />
      <path d="M312 479 L312 506 L340 479 M524 479 L524 506 L552 479" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <Toples x={326} y={464} warnaIsi="#e4572e" />
      <Toples x={382} y={464} warnaIsi="#f2a71b" warnaTutup="#1d6fd1" />
      <Toples x={438} y={464} warnaIsi="#57c256" warnaTutup="#2e9e5b" />
      <Toples x={494} y={464} warnaIsi="#ffffff" warnaTutup="#33415e" />
      <g>
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${532 + i * 4} ${464 - i * 13} L${562 + i * 4} ${464 - i * 13} L${556 + i * 4} ${452 - i * 13} L${538 + i * 4} ${452 - i * 13} Z`}
            fill={["#f28ba0", "#a8dcf5", "#f6d743"][i]} {...g(4)} />
        ))}
      </g>
      <BidangBayang varian="tegas" d="M296 584 L568 584 L576 612 L304 612 Z" opacity={0.15} blur={7} />
      <rect x={292} y={566} width={272} height={15} rx={5} fill={KAYU} {...g(5)} />
      {[318, 352, 386, 420, 454].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy={526} rx={15} ry={40} fill="#ffffff" {...g(4.5)} />
          <ellipse cx={x} cy={526} rx={8} ry={29} fill={["#a8dcf5", "#f5c6cc", "#bfe6dd", "#fdeec9", "#d8c8f0"][i]} />
        </g>
      ))}
      {[492, 522, 550].map((x) => (
        <g key={x}>
          <rect x={x - 13} y={516} width={26} height={50} rx={6} fill="#d8eef9" {...g(4.5)} />
          <rect x={x - 13} y={540} width={26} height={26} fill="#54b9e8" opacity={0.75} />
        </g>
      ))}

      {/* kulkas kanan bermagnet + catatan + keranjang di atas */}
      <g>
        <BayanganTanah varian="tegas" cx={648} cy={904} rx={72} ry={12} opacity={0.3} />
        <rect x={584} y={252} width={124} height={648} rx={16} fill="#b9cdd9" {...g(6)} />
        <rect x={584} y={252} width={124} height={648} rx={16} fill="#ffffff" opacity={0.18} />
        <ShadingBentuk varian="tegas" d="M584 268 Q584 252 600 252 L692 252 Q708 252 708 268 L708 884 Q708 900 692 900 L600 900 Q584 900 584 884 Z"
          kotak={{ x: 584, y: 252, w: 124, h: 648 }} jangkauan={0.4} tekstur="garis" kekuatanTekstur={0.7} />
        <line x1={584} y1={452} x2={708} y2={452} stroke={INK} strokeWidth={6} />
        <rect x={690} y={380} width={11} height={56} rx={5.5} fill="#6e8ca3" {...g(4)} />
        <rect x={690} y={474} width={11} height={72} rx={5.5} fill="#6e8ca3" {...g(4)} />
        <line x1={584} y1={660} x2={708} y2={660} stroke={INK} strokeWidth={5} opacity={0.55} />
        <rect x={604} y={560} width={52} height={38} rx={6} fill="#f6d743" {...g(4)} transform="rotate(3 630 579)" />
        <path d="M614 574 L646 576 M614 586 L638 588" stroke="#c98a12" strokeWidth={4.5} strokeLinecap="round" />
        <rect x={602} y={292} width={58} height={74} rx={5} fill="#fff7e6" {...g(4)} transform="rotate(-4 631 329)" />
        <path d="M612 314 L650 310 M612 330 L646 326 M612 346 L638 343" stroke="#9db8c9" strokeWidth={5} strokeLinecap="round" />
        {[["#e23b4e", 612, 282], ["#f2a71b", 668, 300], ["#2e9e5b", 618, 396], ["#1d6fd1", 662, 410]].map(([c, cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx as number} cy={cy as number} r={10} fill={c as string} {...g(4)} />
        ))}
        <path d="M606 252 L686 252 L676 216 L616 216 Z" fill="#c98a4b" {...g(5)} />
        <circle cx={632} cy={212} r={17} fill="#f28c28" {...g(4.5)} />
        <circle cx={660} cy={210} r={16} fill="#e23b4e" {...g(4.5)} />
        <path d="M612 232 L680 232" stroke={INK} strokeWidth={4} opacity={0.35} />
      </g>

      {/* meja dapur + kabinet + oven */}
      <rect x={0} y={700} width={720} height={30} fill="#a9713f" {...g(6)} />
      <rect x={0} y={700} width={720} height={10} fill="#c98a4b" />
      <rect x={0} y={730} width={584} height={170} fill="#3f7d74" {...g(6)} />
      <ShadingBentuk varian="tegas" d="M0 730 L584 730 L584 900 L0 900 Z"
        kotak={{ x: 0, y: 730, w: 584, h: 170 }} tekstur="serat" kekuatanTekstur={0.6} jangkauan={0.4} />
      <BidangBayang varian="tegas" d="M380 730 L584 730 L584 900 L470 900 Z" opacity={0.12} blur={26} />
      {[24, 150, 470].map((x) => (
        <g key={x}>
          <rect x={x} y={748} width={106} height={134} rx={8} fill="#4a9184" {...g(5)} />
          <rect x={x + 38} y={762} width={30} height={10} rx={5} fill="#f2a71b" {...g(3.5)} />
        </g>
      ))}
      <g>
        <rect x={292} y={748} width={158} height={134} rx={8} fill="#33415e" {...g(5)} />
        <rect x={306} y={782} width={130} height={84} rx={8} fill="#1d2739" {...g(4.5)} />
        <rect x={306} y={782} width={130} height={84} rx={8} fill="#f28c28" opacity={0.22} />
        <rect x={312} y={758} width={118} height={12} rx={6} fill="#c9d1d8" {...g(4)} />
        {[326, 356, 386, 416].map((cx) => (
          <circle key={cx} cx={cx} cy={806} r={7} fill="#c9d1d8" {...g(3.5)} />
        ))}
      </g>
      <rect x={0} y={884} width={720} height={18} fill={INK} opacity={0.28} />

      {/* dispenser galon kiri */}
      <g>
        <path d="M30 664 L30 596 Q30 562 62 562 Q94 562 94 596 L94 664 Z" fill="#54b9e8" {...g(5.5)} />
        <ellipse cx={62} cy={566} rx={24} ry={8} fill="#2ea3e8" {...g(4)} />
        <path d="M42 600 L82 600 M42 630 L82 630" stroke="#ffffff" strokeWidth={7} opacity={0.55} strokeLinecap="round" />
        <rect x={22} y={664} width={80} height={236} rx={12} fill="#eef3f6" {...g(6)} />
        <ShadingBentuk varian="tegas" d="M22 676 Q22 664 34 664 L90 664 Q102 664 102 676 L102 888 Q102 900 90 900 L34 900 Q22 900 22 888 Z"
          kotak={{ x: 22, y: 664, w: 80, h: 236 }} tekstur="garis" kekuatanTekstur={0.7} jangkauan={0.42} />
        <rect x={34} y={692} width={56} height={64} rx={8} fill="#33415e" {...g(4.5)} />
        <circle cx={50} cy={714} r={9} fill="#e23b4e" {...g(3.5)} />
        <circle cx={74} cy={714} r={9} fill="#2ea3e8" {...g(3.5)} />
        <rect x={40} y={792} width={44} height={10} rx={5} fill="#9db8c9" {...g(3.5)} />
      </g>

      {/* rice cooker + toples + talenan di meja */}
      <g>
        <path d="M140 700 L140 652 Q140 622 182 622 Q224 622 224 652 L224 700 Z" fill="#f3e2c7" {...g(5.5)} />
        <ShadingBentuk varian="tegas" d="M140 700 L140 652 Q140 622 182 622 Q224 622 224 652 L224 700 Z"
          kotak={{ x: 140, y: 622, w: 84, h: 78 }} kekuatanTekstur={0.6} jangkauan={0.45} />
        <path d="M140 648 Q182 632 224 648" fill="none" stroke={INK} strokeWidth={5} />
        <rect x={164} y={664} width={36} height={22} rx={6} fill="#e4572e" {...g(4)} />
        <circle cx={182} cy={618} r={9} fill="#33415e" {...g(4)} />
      </g>
      <Toples x={256} y={700} w={40} h={56} warnaIsi="#f6d743" warnaTutup="#2e9e5b" />
      <g transform="rotate(-8 292 668)">
        <rect x={276} y={606} width={34} height={94} rx={14} fill="#d9b45b" {...g(5)} />
        <circle cx={293} cy={620} r={6} fill={INK} opacity={0.5} />
      </g>

      {/* kompor + panci beruap + wajan */}
      <g>
        <rect x={316} y={672} width={164} height={28} rx={8} fill="#33415e" {...g(5.5)} />
        <ellipse cx={362} cy={672} rx={34} ry={9} fill="#1d2739" />
        <ellipse cx={442} cy={672} rx={26} ry={8} fill="#1d2739" />
        <path d="M352 672 Q362 656 372 672 M434 672 Q442 660 450 672" fill="none" stroke="#54b9e8" strokeWidth={6} strokeLinecap="round" />
        <path d="M322 664 L322 606 Q322 594 336 594 L388 594 Q402 594 402 606 L402 664 Q402 672 392 672 L332 672 Q322 672 322 664 Z"
          fill="#c9d1d8" {...g(5.5)} />
        <ShadingBentuk varian="tegas" d="M322 664 L322 606 Q322 594 336 594 L388 594 Q402 594 402 606 L402 664 Q402 672 392 672 L332 672 Q322 672 322 664 Z"
          kotak={{ x: 322, y: 594, w: 80, h: 78 }} tekstur="garis" kekuatanTekstur={0.8} jangkauan={0.45} />
        <path d="M322 626 L402 626" stroke="#8a8f98" strokeWidth={7} />
        <ellipse cx={362} cy={594} rx={42} ry={11} fill="#9db8c9" {...g(5)} />
        <circle cx={362} cy={582} r={9} fill="#33415e" {...g(4)} />
        <path d="M322 612 Q306 614 308 628 Q310 640 322 640 M402 612 Q418 614 416 628 Q414 640 402 640"
          fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M414 664 Q414 634 444 634 Q474 634 474 664 Z" fill="#4a4238" {...g(5)} />
        <ellipse cx={444} cy={634} rx={30} ry={8} fill="#26221f" {...g(4)} />
        <ellipse cx={444} cy={632} rx={19} ry={6.5} fill="#ffffff" />
        <path d="M474 642 L502 628" stroke={INK} strokeWidth={12} strokeLinecap="round" />
        <circle cx={444} cy={631} r={6.5} fill="#f2a71b" {...g(3)} />

      </g>

      {/* wastafel + keran + sabun/spons */}
      <g>
        <path d="M540 700 L540 640 Q540 612 512 612" fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
        <path d="M540 700 L540 640 Q540 612 512 612" fill="none" stroke="#9db8c9" strokeWidth={10} strokeLinecap="round" />
        <rect x={500} y={604} width={26} height={18} rx={6} fill="#6e8ca3" {...g(4.5)} />
        <rect x={528} y={656} width={24} height={13} rx={6} fill="#e4572e" {...g(4)} />
        <path d="M486 700 L574 700 L564 726 L496 726 Z" fill="#8a8f98" {...g(5)} />
        <ellipse cx={530} cy={702} rx={40} ry={8} fill="#54b9e8" />
        <g>
          <rect x={556} y={640} width={20} height={44} rx={7} fill="#57c256" {...g(4.5)} />
          <rect x={560} y={628} width={12} height={14} fill="#33415e" {...g(3.5)} />
          <rect x={488} y={678} width={34} height={16} rx={6} fill="#f6d743" {...g(4)} />
        </g>
      </g>

      {/* lampu gantung */}
      <g>
        <circle cx={360} cy={92} r={58} fill="#ffd76a" opacity={waktu === "malam" ? 0.4 : 0.16} />
        <path d="M322 92 A38 30 0 0 1 398 92 Z" fill="#e4572e" {...g(5.5)} />
        <rect x={314} y={88} width={92} height={12} rx={6} fill="#c73e2e" {...g(4.5)} />
        <circle cx={360} cy={104} r={11} fill="#ffd76a" {...g(4)} />
      </g>

      {/* lantai + karpet + meja kopi pojok + kucing + sapu + tong sampah */}
      <LantaiUbin y0={902} warnaA="#f3e2c7" warnaB="#a8c8b8" />
      <ellipse cx={376} cy={1064} rx={252} ry={92} fill="#c73e2e" {...g(6)} />
      <ellipse cx={376} cy={1064} rx={208} ry={70} fill="#e4572e" />
      <ellipse cx={376} cy={1064} rx={158} ry={48} fill="#f2a71b" />
      {[-150, -75, 0, 75, 150].map((dx) => (
        <path key={dx} d={`M${376 + dx} 1036 L${376 + dx + 22} 1064 L${376 + dx} 1092 L${376 + dx - 22} 1064 Z`} fill="#c73e2e" opacity={0.65} />
      ))}
      <ShadingBentuk varian="tegas" d="M124 1064 A252 92 0 1 0 628 1064 A252 92 0 1 0 124 1064 Z"
        kotak={{ x: 124, y: 972, w: 504, h: 184 }} tekstur="anyaman" kekuatanTekstur={0.55}
        jangkauan={0.35} kekuatanBayang={0.6} />
      <g>
        <ellipse cx={86} cy={946} rx={118} ry={30} fill={KAYU} {...g(6)} />
        <ellipse cx={86} cy={938} rx={118} ry={30} fill="#a9713f" {...g(5)} />
        <path d="M40 962 L30 1064 M132 962 L142 1064" stroke={INK} strokeWidth={17} strokeLinecap="round" />
        <path d="M40 962 L30 1064 M132 962 L142 1064" stroke={KAYU_TUA} strokeWidth={10} strokeLinecap="round" />
        <CangkirKopi x={104} y={902} skala={0.92} />
        <g>
          <ellipse cx={30} cy={922} rx={34} ry={11} fill="#ffffff" {...g(4.5)} />
          <circle cx={18} cy={912} r={13} fill="#f2a65a" {...g(4)} />
          <circle cx={42} cy={910} r={12} fill="#d98a3a" {...g(4)} />
        </g>
      </g>
      <KucingTidur x={188} y={1016} skala={0.86} />
      <Sapu x={128} y={640} miring={-9} panjang={196} />
      <g>
        <path d="M622 902 L686 902 L678 982 Q677 992 666 992 L642 992 Q631 992 630 982 Z" fill="#2e9e5b" {...g(5.5)} />
        <ShadingBentuk varian="tegas" d="M622 902 L686 902 L678 982 Q677 992 666 992 L642 992 Q631 992 630 982 Z"
          kotak={{ x: 622, y: 902, w: 64, h: 90 }} tekstur="alur" jangkauan={0.45} />
        <rect x={616} y={888} width={76} height={18} rx={8} fill="#257a46" {...g(5)} />
        <path d="M640 928 L642 966 M664 928 L662 966" stroke={INK} strokeWidth={5} opacity={0.35} strokeLinecap="round" />
      </g>
    </Svg>

    {/* world-motion menempel benda */}
    <LangitHidup x={44} y={128} w={216} h={288} waktu={waktu} gerak={gerak} kecepatan={kecepatanGerak} />
    {gerak && (
      <>
        <JamBergerak x={414} y={112} ukuran={112} jamMenit={[6, 2]} kecepatan={kecepatanGerak * 4} />
        <KipasBerputar x={528} y={96} ukuran={104} kecepatan={kecepatanGerak} />
        <UapNaik x={316} y={492} ukuran={92} kecepatan={kecepatanGerak} />
        <UapNaik x={64} y={800} ukuran={80} kecepatan={kecepatanGerak} fase={0.4} />
        <AirMenetes x={486} y={614} ukuran={54} tinggiJatuh={52} kecepatan={kecepatanGerak} />
      </>
    )}
  </Bungkus>
);

// ====================================================================== TERAS
/** Genteng bertekstur: baris lengkung tumpang tindih di dalam poligon atap. */
const Genteng: React.FC<{ x: number; y: number; w: number; h: number; warna?: string; warna2?: string }> = ({
  x, y, w, h, warna = "#c85a3a", warna2 = "#a8432a",
}) => {
  const baris = Math.max(2, Math.round(h / 34));
  const kolom = Math.max(4, Math.round(w / 46));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={warna} />
      {Array.from({ length: baris }, (_, r) =>
        Array.from({ length: kolom }, (_, c) => (
          <path
            key={`${r}-${c}`}
            d={`M${x + (c * w) / kolom} ${y + ((r + 1) * h) / baris}
                Q${x + ((c + 0.5) * w) / kolom} ${y + ((r + 1) * h) / baris - 20}
                 ${x + ((c + 1) * w) / kolom} ${y + ((r + 1) * h) / baris}`}
            fill="none" stroke={warna2} strokeWidth={6} strokeLinecap="round"
          />
        )),
      )}
      {Array.from({ length: kolom + 1 }, (_, c) => (
        <line key={c} x1={x + (c * w) / kolom} y1={y} x2={x + (c * w) / kolom} y2={y + h}
          stroke={INK} strokeWidth={3} opacity={0.22} />
      ))}
      <BidangBayang varian="tegas" d={`M${x + w * 0.55} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x + w * 0.35} ${y + h} Z`}
        opacity={0.16} blur={18} />
    </g>
  );
};

/**
 * LatarTeras — teras + halaman rumah Indonesia: langit berawan berjalan,
 * pohon besar, jemuran, atap genteng bertekstur + talang, dinding rumah
 * dengan pintu/jendela/lampu/plat nomor, pagar + semak bunga, sepeda
 * berkeranjang, kursi plastik + meja kopi beruap, keran dinding menetes
 * ke ember, pot-pot tanaman, sandal di depan pintu, daun kering di tanah.
 * World-motion: AwanJalan/bintang, DaunBergoyang, UapNaik cangkir,
 * AirMenetes keran.
 */
export const LatarTeras: React.FC<LatarProps> = ({
  waktu = "siang", warnaDinding = "#f2d8a7", gerak = true, kecepatanGerak = 1, redup = 0, shading,
}) => (
  <Bungkus waktu={waktu} redup={redup} shading={shading}>
    <Svg>
      <defs>
        <linearGradient id="langit-teras" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={LANGIT[waktu][0]} />
          <stop offset="100%" stopColor={LANGIT[waktu][1]} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={720} height={880} fill="url(#langit-teras)" />
      {waktu === "malam" ? (
        <path d="M128 60 A44 44 0 1 0 128 148 A35 35 0 1 1 128 60 Z" fill="#f6d743" {...g(5)} />
      ) : (
        <g>
          <circle cx={110} cy={108} r={58} fill="#ffd76a" opacity={0.5} />
          <circle cx={110} cy={108} r={38} fill="#f6c90e" {...g(5.5)} />
        </g>
      )}
      {/* burung jauh */}
      {[[238, 150], [292, 118], [336, 164]].map(([x, y]) => (
        <path key={x} d={`M${x - 17} ${y} Q${x - 6} ${y - 11} ${x} ${y} Q${x + 6} ${y - 11} ${x + 17} ${y}`}
          fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" opacity={0.7} />
      ))}
      {/* atap + pohon tetangga jauh */}
      <path d="M-10 620 L-10 540 L96 478 L202 540 L202 620 Z" fill={waktu === "malam" ? "#2c3a5c" : "#b3543a"} {...g(5)} />
      <path d="M196 620 L196 566 L282 516 L368 566 L368 620 Z" fill={waktu === "malam" ? "#33436a" : "#c85a3a"} {...g(5)} />
      <circle cx={330} cy={500} r={52} fill={waktu === "malam" ? "#1f4030" : "#2e9e5b"} {...g(5)} />
      <circle cx={382} cy={528} r={38} fill={waktu === "malam" ? "#26503c" : "#57c256"} {...g(5)} />

      {/* pohon besar kiri */}
      <path d="M52 880 Q44 640 66 470 Q74 400 58 330 L96 322 Q104 420 104 520 Q108 700 118 880 Z" fill={KAYU_TUA} {...g(6)} />
      <path d="M76 470 Q40 420 8 408 M84 430 Q130 380 176 372" fill="none" stroke={KAYU_TUA} strokeWidth={20} strokeLinecap="round" />
      <circle cx={66} cy={262} r={104} fill={waktu === "malam" ? "#1f4030" : "#2e9e5b"} {...g(6)} />
      <circle cx={160} cy={316} r={78} fill={waktu === "malam" ? "#26503c" : "#3d9e57"} {...g(6)} />
      <circle cx={6} cy={348} r={66} fill={waktu === "malam" ? "#26503c" : "#57c256"} {...g(6)} />
      <ShadingBentuk varian="tegas" d="M-38 262 A104 104 0 1 0 170 262 A104 104 0 1 0 -38 262 Z"
        kotak={{ x: -38, y: 158, w: 208, h: 208 }} tekstur="sisik" kekuatanTekstur={0.8} jangkauan={0.45} />
      <ShadingBentuk varian="tegas" d="M82 316 A78 78 0 1 0 238 316 A78 78 0 1 0 82 316 Z"
        kotak={{ x: 82, y: 238, w: 156, h: 156 }} tekstur="sisik" kekuatanTekstur={0.8} jangkauan={0.45} />
      {[[40, 220], [104, 268], [168, 300], [70, 330], [140, 210]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={11} fill="#f28c28" {...g(4)} />
      ))}

      {/* jemuran dari pohon ke tiang teras */}
      <path d="M150 392 Q268 428 386 396" fill="none" stroke={INK} strokeWidth={4.5} />
      <g>
        <path d="M186 404 L232 412 L228 478 L190 472 Z" fill="#1d6fd1" {...g(5)} />
        <path d="M186 404 L168 428 L184 440 L190 420 M232 412 L250 434 L234 448 L228 426" fill="#1d6fd1" {...g(5)} />
        <path d="M252 414 L300 414 L298 492 L254 492 Z" fill="#f28ba0" {...g(5)} />
        <path d="M254 444 L299 444 M255 468 L298 468" stroke="#ffffff" strokeWidth={7} />
        <path d="M318 410 L356 404 L360 462 L322 468 Z" fill="#f6d743" {...g(5)} />
        <ShadingBentuk varian="tegas" d="M186 404 L232 412 L228 478 L190 472 Z"
          kotak={{ x: 186, y: 404, w: 46, h: 74 }} tekstur="alur" kekuatanTekstur={0.6} jangkauan={0.45} />
        <ShadingBentuk varian="tegas" d="M252 414 L300 414 L298 492 L254 492 Z"
          kotak={{ x: 252, y: 414, w: 48, h: 78 }} tekstur="alur" kekuatanTekstur={0.6} jangkauan={0.45} />
        <ShadingBentuk varian="tegas" d="M318 410 L356 404 L360 462 L322 468 Z"
          kotak={{ x: 318, y: 404, w: 42, h: 64 }} tekstur="alur" kekuatanTekstur={0.6} jangkauan={0.45} />
        {[196, 222, 262, 290, 328, 348].map((x) => (
          <rect key={x} x={x} y={398 + (x % 3) * 3} width={8} height={16} rx={3} fill="#e4572e" {...g(3)} />
        ))}
      </g>

      {/* dinding rumah kanan + atap genteng + talang + tiang */}
      <rect x={392} y={196} width={328} height={692} fill={warnaDinding} {...g(6)} />
      {Array.from({ length: 8 }, (_, r) => (
        <line key={r} x1={392} y1={280 + r * 84} x2={720} y2={280 + r * 84} stroke={INK} strokeWidth={3} opacity={0.14} />
      ))}
      <ShadingBentuk varian="tegas" d="M392 196 L720 196 L720 888 L392 888 Z"
        kotak={{ x: 392, y: 196, w: 328, h: 692 }} tekstur="bata" kekuatanTekstur={0.55}
        jangkauan={0.35} kekuatanBayang={0.7} />
      <path d="M356 216 L720 216 L720 96 L470 96 Q400 96 356 216 Z" fill="#a8432a" {...g(6)} />
      <clipPath id="atap-teras">
        <path d="M356 216 L720 216 L720 96 L470 96 Q400 96 356 216 Z" />
      </clipPath>
      <g clipPath="url(#atap-teras)">
        <Genteng x={348} y={88} w={380} h={136} />
      </g>
      <rect x={348} y={210} width={372} height={20} rx={9} fill="#6e8ca3" {...g(5)} />
      <path d="M700 230 L700 700 Q700 724 676 724" fill="none" stroke="#6e8ca3" strokeWidth={15} />
      <path d="M700 230 L700 700 Q700 724 676 724" fill="none" stroke={INK} strokeWidth={15} opacity={0.25} />
      <BidangBayang varian="tegas" d="M392 230 L720 230 L720 330 L392 300 Z" opacity={0.14} blur={16} />
      <BidangBayang varian="tegas" d="M620 230 L720 230 L720 888 L660 888 Z" opacity={0.09} blur={30} />
      <rect x={372} y={230} width={34} height={658} fill="#e8cf9e" {...g(6)} />
      <rect x={364} y={230} width={50} height={26} rx={7} fill={KAYU} {...g(5)} />
      <rect x={364} y={852} width={50} height={36} rx={7} fill={KAYU} {...g(5)} />
      {/* lampu gantung teras */}
      <line x1={520} y1={230} x2={520} y2={282} stroke={INK} strokeWidth={6} />
      <path d="M488 318 L552 318 L534 280 L506 280 Z" fill="#2e9e5b" {...g(5.5)} />
      <circle cx={520} cy={326} r={14} fill="#ffd76a" {...g(4.5)} />
      <circle cx={520} cy={326} r={56} fill="#ffd76a" opacity={waktu === "malam" ? 0.42 : 0.15} />

      {/* jendela rumah + pot sill */}
      <Jendela x={428} y={368} w={104} h={158} waktu={waktu} warnaGorden="#2e9e5b" />
      <PotTanaman x={456} y={560} skala={0.55} />
      <PotTanaman x={508} y={560} skala={0.48} warnaPot="#1d6fd1" />

      {/* pintu + plat nomor + keset + sandal */}
      <g>
        <rect x={556} y={356} width={128} height={532} rx={10} fill={KAYU} {...g(6.5)} />
        <ShadingBentuk varian="tegas" d="M556 366 Q556 356 566 356 L674 356 Q684 356 684 366 L684 878 Q684 888 674 888 L566 888 Q556 888 556 878 Z"
          kotak={{ x: 556, y: 356, w: 128, h: 532 }} tekstur="serat" teksturSudut={90}
          kekuatanTekstur={0.8} jangkauan={0.42} />
        <rect x={574} y={382} width={92} height={150} rx={8} fill="#a9713f" {...g(5)} />
        <rect x={574} y={560} width={92} height={150} rx={8} fill="#a9713f" {...g(5)} />
        <rect x={574} y={736} width={92} height={122} rx={8} fill="#a9713f" {...g(5)} />
        <circle cx={580} cy={646} r={11} fill="#f2a71b" {...g(4.5)} />
        <rect x={586} y={300} width={68} height={42} rx={8} fill="#33415e" {...g(5)} />
        <text x={620} y={331} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill="#ffffff">12</text>
        <path d="M548 888 L692 888 L706 924 L534 924 Z" fill="#2e9e5b" {...g(5)} />
        <path d="M562 900 L678 900" stroke="#ffffff" strokeWidth={6} opacity={0.5} strokeLinecap="round" />
        {[498, 542].map((x, i) => (
          <g key={x} transform={`rotate(${i ? 9 : -7} ${x} 950)`}>
            <ellipse cx={x} cy={950} rx={17} ry={34} fill="#e4572e" {...g(4.5)} />
            <path d={`M${x} 928 L${x - 12} 950 M${x} 928 L${x + 12} 950`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* pagar + semak bunga kiri-tengah */}
      <g>
        <rect x={0} y={606} width={372} height={14} fill="#33415e" {...g(4.5)} />
        <rect x={0} y={700} width={372} height={12} fill="#33415e" {...g(4.5)} />
        {Array.from({ length: 13 }, (_, i) => (
          <g key={i}>
            <rect x={8 + i * 29} y={584} width={13} height={196} rx={6} fill="#46587a" {...g(4)} />
            <path d={`M${8 + i * 29} 584 L${14.5 + i * 29} 562 L${21 + i * 29} 584 Z`} fill="#46587a" {...g(4)} />
          </g>
        ))}
        <rect x={150} y={576} width={20} height={220} fill="#e8cf9e" {...g(5)} />
        <circle cx={160} cy={560} r={17} fill="#e8cf9e" {...g(5)} />
        {[36, 108, 196, 268, 336].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={758} r={44} fill={i % 2 ? "#3d9e57" : "#2e9e5b"} {...g(5)} />
            <ShadingBentuk varian="tegas" d={`M${x - 44} 758 A44 44 0 1 0 ${x + 44} 758 A44 44 0 1 0 ${x - 44} 758 Z`}
              kotak={{ x: x - 44, y: 714, w: 88, h: 88 }} tekstur="sisik" kekuatanTekstur={0.7} jangkauan={0.45} />
            {[[x - 20, 740], [x + 14, 728], [x + 4, 766]].map(([cx, cy], j) => (
              <circle key={j} cx={cx} cy={cy} r={9} fill={["#f28ba0", "#f6d743", "#e4572e"][j]} {...g(3.5)} />
            ))}
          </g>
        ))}
      </g>

      {/* lantai teras + anak tangga + halaman */}
      <LantaiUbin y0={888} warnaA="#e8d9b8" warnaB="#c9a86a" kolom={7} />
      <rect x={0} y={1006} width={720} height={34} fill="#b8a888" {...g(5)} />
      <rect x={0} y={1040} width={720} height={240} fill={waktu === "malam" ? "#1f4030" : "#57b84e"} />
      <TeksturBidang d="M0 1040 L720 1040 L720 1280 L0 1280 Z"
        kotak={{ x: 0, y: 1040, w: 720, h: 240 }} tekstur="garis" teksturSudut={65} kekuatan={0.5} />
      {/* bayangan tajuk pohon jatuh ke kanan-bawah halaman */}
      <BidangBayang varian="tegas" d="M60 1060 Q260 1010 430 1080 Q470 1160 320 1210 Q140 1240 60 1160 Z" opacity={0.14} blur={24} />
      {[70, 210, 360, 510, 650].map((x, i) => (
        <ellipse key={x} cx={x} cy={1108 + (i % 2) * 74} rx={72} ry={28} fill="#e6dcc4" {...g(5)} />
      ))}
      {Array.from({ length: 26 }, (_, i) => {
        const x = 24 + acak(i, 3) * 672;
        const y = 1064 + acak(i, 4) * 196;
        return (
          <path key={i} d={`M${x} ${y} q4 -22 10 -30 M${x + 10} ${y} q0 -24 -6 -34 M${x + 20} ${y} q-2 -20 6 -30`}
            fill="none" stroke={waktu === "malam" ? "#26503c" : "#2e9e5b"} strokeWidth={5} strokeLinecap="round" />
        );
      })}
      {/* daun kering berserak di lantai + halaman */}
      {Array.from({ length: 16 }, (_, i) => {
        const x = 36 + acak(i, 7) * 648;
        const y = 920 + acak(i, 8) * 320;
        return (
          <ellipse key={i} cx={x} cy={y} rx={15} ry={8} fill={["#d98a3a", "#c9852e", "#a8b84b"][i % 3]}
            {...g(3.5)} transform={`rotate(${acak(i, 9) * 140 - 70} ${x} ${y})`} />
        );
      })}

      {/* sepeda berkeranjang bersandar pagar */}
      <BayanganTanah varian="tegas" cx={212} cy={908} rx={128} ry={14} opacity={0.28} />
      <g>
        {[118, 292].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={846} r={58} fill="#ffffff" fillOpacity={0.25} stroke={INK} strokeWidth={11} />
            <circle cx={cx} cy={846} r={44} fill="none" stroke="#8a8f98" strokeWidth={5} />
            {[0, 45, 90, 135].map((a) => (
              <line key={a} x1={cx - 42} y1={846} x2={cx + 42} y2={846} stroke="#9db8c9" strokeWidth={4}
                transform={`rotate(${a} ${cx} 846)`} />
            ))}
            <circle cx={cx} cy={846} r={10} fill="#8a8f98" {...g(4)} />
          </g>
        ))}
        <path d="M118 846 L196 742 L292 846 M196 742 L268 742 L292 846 M196 742 L206 846 L292 846"
          fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M118 846 L196 742 L292 846 M196 742 L268 742 L292 846 M196 742 L206 846 L292 846"
          fill="none" stroke="#e23b4e" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={206} cy={846} r={17} fill="#33415e" {...g(4.5)} />
        <path d="M196 742 L188 712 M268 742 L282 706" stroke={INK} strokeWidth={11} strokeLinecap="round" />
        <path d="M158 706 Q188 694 218 706 Q212 724 188 724 Q164 724 158 706 Z" fill="#33415e" {...g(5)} />
        <path d="M282 706 Q306 690 322 702" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <path d="M292 846 L282 706" stroke="#8a8f98" strokeWidth={8} strokeLinecap="round" />
        <path d="M300 724 L356 724 L346 782 L310 782 Z" fill="#c98a4b" {...g(5)} />
        <path d="M304 744 L352 744 M308 764 L348 764" stroke={INK} strokeWidth={4} opacity={0.4} />
        <circle cx={320} cy={716} r={15} fill="#57c256" {...g(4)} />
        <circle cx={342} cy={714} r={13} fill="#f28c28" {...g(4)} />
        <path d="M118 790 Q118 772 140 768" fill="none" stroke="#c9d1d8" strokeWidth={9} strokeLinecap="round" />
      </g>

      {/* keran dinding + ember gayung */}
      <g>
        <path d="M452 648 L452 612 L420 612" fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" />
        <path d="M452 648 L452 612 L420 612" fill="none" stroke="#9db8c9" strokeWidth={9} strokeLinecap="round" />
        <rect x={408} y={604} width={24} height={17} rx={6} fill="#6e8ca3" {...g(4.5)} />
        <rect x={440} y={646} width={24} height={13} rx={6} fill="#e4572e" {...g(4)} />
        <path d="M384 806 L452 806 L444 884 Q443 894 432 894 L404 894 Q393 894 392 884 Z" fill="#1d6fd1" {...g(5.5)} />
        <ellipse cx={418} cy={806} rx={36} ry={11} fill="#54b9e8" {...g(5)} />
        <path d="M392 806 Q418 762 444 806" fill="none" stroke="#8a8f98" strokeWidth={7} />
        <g transform="rotate(-18 466 852)">
          <path d="M448 838 L484 838 L480 874 L452 874 Z" fill="#f28c28" {...g(4.5)} />
          <rect x={476} y={826} width={34} height={11} rx={5.5} fill="#f28c28" {...g(4)} />
        </g>
      </g>

      {/* pot-pot + kursi plastik + meja kopi */}
      <PotTanaman x={374} y={850} skala={0.92} />
      <PotTanaman x={690} y={872} skala={0.8} warnaPot="#1d6fd1" />
      <g>
        <ellipse cx={512} cy={862} rx={74} ry={20} fill={KAYU} {...g(6)} />
        <ellipse cx={512} cy={855} rx={74} ry={20} fill="#a9713f" {...g(5)} />
        <path d="M472 876 L464 968 M552 876 L560 968" stroke={INK} strokeWidth={16} strokeLinecap="round" />
        <path d="M472 876 L464 968 M552 876 L560 968" stroke={KAYU_TUA} strokeWidth={9} strokeLinecap="round" />
        <CangkirKopi x={492} y={816} skala={0.88} />
        <g transform="rotate(-7 544 838)">
          <rect x={518} y={820} width={54} height={38} rx={4} fill="#ffffff" {...g(4.5)} />
          <path d="M526 832 L564 832 M526 844 L556 844" stroke="#9db8c9" strokeWidth={5} strokeLinecap="round" />
        </g>
      </g>
      <KursiPlastik x={622} y={916} warna="#2e9e5b" skala={0.94} />
      <Sapu x={404} y={636} miring={8} panjang={180} />
      <KucingTidur x={238} y={962} warna="#9aa3ad" skala={0.8} />
    </Svg>

    {gerak && (
      <>
        {waktu === "malam" ? (
          <BintangKelip x={0} y={0} lebar={420} tinggi={380} jumlah={20} kecepatan={kecepatanGerak} />
        ) : (
          <>
            <AwanJalan x={-60} y={56} ukuran={150} lebarLintasan={560} kecepatan={kecepatanGerak} fase={14} />
            <AwanJalan x={-60} y={196} ukuran={104} lebarLintasan={520} kecepatan={kecepatanGerak * 0.7} fase={24} />
          </>
        )}
        <DaunBergoyang x={322} y={716} ukuran={112} kecepatan={kecepatanGerak} />
        <UapNaik x={452} y={716} ukuran={80} kecepatan={kecepatanGerak} fase={0.3} />
        <AirMenetes x={394} y={614} ukuran={52} tinggiJatuh={150} kecepatan={kecepatanGerak} />
      </>
    )}
  </Bungkus>
);

// ====================================================================== WARUNG
const PALET_WARUNG = ["#e4572e", "#f2a71b", "#2e9e5b", "#1d6fd1", "#e23b4e", "#f28ba0", "#57c256", "#f6d743"];

/** Satu rak dagangan penuh: toples / botol / kaleng-kotak / bungkus snack. */
const RakDagangan: React.FC<{ x: number; y: number; w: number; jenis: "toples" | "botol" | "kaleng" | "snack"; garam: number }> = ({
  x, y, w, jenis, garam,
}) => {
  const n = jenis === "toples" ? 5 : jenis === "botol" ? 9 : jenis === "kaleng" ? 8 : 7;
  const langkah = w / n;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const cx = x + langkah * (i + 0.5);
        const warna = PALET_WARUNG[Math.floor(acak(i, garam) * PALET_WARUNG.length)];
        if (jenis === "toples") {
          return (
            <g key={i}>
              <rect x={cx - 30} y={y - 96} width={60} height={96} rx={11} fill="#eaf4f9" {...g(5)} />
              {Array.from({ length: 7 }, (_, j) => (
                <circle key={j} cx={cx - 17 + acak(j, garam + i) * 34} cy={y - 18 - acak(j, garam + i + 9) * 58}
                  r={10 + acak(j, garam + i + 4) * 5} fill={j % 2 ? "#e8c98a" : "#d9a85b"} {...g(3.5)} />
              ))}
              <rect x={cx - 34} y={y - 112} width={68} height={19} rx={8} fill={warna} {...g(5)} />
            </g>
          );
        }
        if (jenis === "botol") {
          return (
            <g key={i}>
              <path d={`M${cx - 15} ${y} L${cx - 15} ${y - 56} Q${cx - 15} ${y - 72} ${cx - 6} ${y - 78}
                        L${cx - 6} ${y - 92} L${cx + 6} ${y - 92} L${cx + 6} ${y - 78}
                        Q${cx + 15} ${y - 72} ${cx + 15} ${y - 56} L${cx + 15} ${y} Z`}
                fill={warna} {...g(4.5)} />
              <rect x={cx - 15} y={y - 46} width={30} height={26} fill="#ffffff" opacity={0.9} />
              <rect x={cx - 8} y={y - 102} width={16} height={12} rx={4} fill="#33415e" {...g(3.5)} />
            </g>
          );
        }
        if (jenis === "kaleng") {
          const kotak = i % 3 === 2;
          return kotak ? (
            <g key={i}>
              <rect x={cx - 22} y={y - 84} width={44} height={84} rx={6} fill={warna} {...g(4.5)} />
              <circle cx={cx} cy={y - 56} r={13} fill="#ffffff" opacity={0.9} />
              <rect x={cx - 15} y={y - 32} width={30} height={9} rx={4} fill="#ffffff" opacity={0.8} />
            </g>
          ) : (
            <g key={i}>
              <rect x={cx - 18} y={y - 66} width={36} height={66} rx={7} fill={warna} {...g(4.5)} />
              <ellipse cx={cx} cy={y - 66} rx={18} ry={7} fill="#c9d1d8" {...g(4)} />
              <rect x={cx - 18} y={y - 44} width={36} height={20} fill="#ffffff" opacity={0.9} />
            </g>
          );
        }
        return (
          <g key={i} transform={`rotate(${(acak(i, garam) - 0.5) * 7} ${cx} ${y})`}>
            <rect x={cx - 24} y={y - 76} width={48} height={76} rx={9} fill={warna} {...g(4.5)} />
            <path d={`M${cx - 24} ${y - 76} L${cx + 24} ${y - 76} L${cx + 18} ${y - 62} L${cx - 18} ${y - 62} Z`} fill={INK} opacity={0.22} />
            <circle cx={cx} cy={y - 36} r={14} fill="#ffffff" opacity={0.92} />
            <path d={`M${cx - 14} ${y - 14} L${cx + 14} ${y - 14}`} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.85} />
          </g>
        );
      })}
      <BidangBayang varian="tegas" d={`M${x - 4} ${y + 18} L${x + w + 12} ${y + 18} L${x + w + 18} ${y + 40} L${x + 2} ${y + 40} Z`}
        opacity={0.14} blur={6} />
      <rect x={x - 8} y={y} width={w + 16} height={16} rx={6} fill={KAYU} {...g(5)} />
      {/* label harga kecil */}
      {[0.18, 0.52, 0.84].map((t, i) => (
        <g key={i} transform={`rotate(${(i - 1) * 5} ${x + w * t} ${y + 8})`}>
          <rect x={x + w * t - 21} y={y + 2} width={42} height={24} rx={4} fill="#fff7e6" {...g(3.5)} />
          <text x={x + w * t} y={y + 20} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={15} fill="#c73e2e">
            {["2rb", "5rb", "10rb"][i]}
          </text>
        </g>
      ))}
    </g>
  );
};

/** Renteng sachet gantung (kopi/sabun/sampo) dari balok atas. */
const RentengSachet: React.FC<{ x: number; y: number; jumlah?: number; garam: number }> = ({
  x, y, jumlah = 5, garam,
}) => (
  <g>
    <line x1={x} y1={y - 14} x2={x} y2={y + jumlah * 52} stroke={INK} strokeWidth={4} />
    {Array.from({ length: jumlah }, (_, i) => {
      const warna = PALET_WARUNG[Math.floor(acak(i, garam) * PALET_WARUNG.length)];
      const sy = y + i * 52;
      return (
        <g key={i} transform={`rotate(${(acak(i, garam + 2) - 0.5) * 6} ${x} ${sy})`}>
          <rect x={x - 23} y={sy} width={46} height={50} rx={7} fill={warna} {...g(4.5)} />
          <rect x={x - 23} y={sy} width={46} height={11} fill={INK} opacity={0.25} />
          <circle cx={x} cy={sy + 28} r={11} fill="#ffffff" opacity={0.92} />
          <path d={`M${x - 13} ${sy + 44} L${x + 13} ${sy + 44}`} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
        </g>
      );
    })}
  </g>
);

/**
 * LatarWarung — warung kopi/kelontong padat: spanduk, lampu renteng,
 * 4 rak dagangan penuh (toples kerupuk, botol, kaleng/kotak, snack)
 * berlabel harga, renteng sachet gantung, papan menu kapur, jam dinding
 * bergerak, kipas dinding berputar, etalase kaca berisi gorengan/permen
 * dengan teko + gelas kopi beruap + timbangan di atasnya, kulkas minuman
 * berbotol, meja-kursi plastik pojok, kardus + karung beras.
 * World-motion: JamBergerak, KipasBerputar, UapNaik gelas kopi.
 */
export const LatarWarung: React.FC<LatarProps> = ({
  waktu = "siang", warnaDinding = "#f2dfae", gerak = true, kecepatanGerak = 1, redup = 0, shading,
}) => (
  <Bungkus waktu={waktu} redup={redup} shading={shading}>
    <Svg>
      <rect x={0} y={0} width={720} height={992} fill={warnaDinding} />
      {Array.from({ length: 10 }, (_, r) =>
        Array.from({ length: 12 }, (_, c) => (
          <circle key={`${r}-${c}`} cx={30 + c * 62 + (r % 2) * 31} cy={196 + r * 78} r={4} fill="#e3c88f" />
        )),
      )}
      <ShadingBentuk varian="tegas" d="M0 0 L720 0 L720 992 L0 992 Z"
        kotak={{ x: 0, y: 0, w: 720, h: 992 }} tekstur="bintik" kekuatanTekstur={0.5}
        jangkauan={0.3} kekuatanBayang={0.65} />
      <rect x={0} y={0} width={720} height={54} fill="#e0c48c" />
      <rect x={0} y={50} width={720} height={9} fill={INK} opacity={0.22} />

      {/* spanduk */}
      <g>
        <rect x={18} y={66} width={684} height={88} rx={12} fill="#c73e2e" {...g(6)} />
        <rect x={18} y={66} width={684} height={26} fill="#f2a71b" />
        <rect x={18} y={128} width={684} height={26} fill="#2e9e5b" />
        <ShadingBentuk varian="tegas" d="M18 78 Q18 66 30 66 L690 66 Q702 66 702 78 L702 142 Q702 154 690 154 L30 154 Q18 154 18 142 Z"
          kotak={{ x: 18, y: 66, w: 684, h: 88 }} tekstur="anyaman" kekuatanTekstur={0.6} jangkauan={0.4} />
        <text x={360} y={126} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={47} fill="#ffffff"
          stroke={INK} strokeWidth={1.5}>
          WARUNG KELONTONG
        </text>
        {[70, 650].map((cx) => (
          <circle key={cx} cx={cx} cy={110} r={24} fill="#f6d743" {...g(5)} />
        ))}
        {[70, 650].map((cx) => (
          <path key={cx} d={`M${cx - 12} 118 Q${cx} 96 ${cx + 12} 118`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
        ))}
      </g>
      {/* lampu renteng */}
      <path d="M0 168 Q180 206 360 172 Q540 206 720 168" fill="none" stroke={INK} strokeWidth={4.5} />
      {[60, 150, 240, 330, 420, 510, 600, 678].map((x, i) => {
        const y = 184 + Math.sin((x / 720) * Math.PI * 2) * -8 + (i % 2) * 8;
        return (
          <g key={x}>
            <circle cx={x} cy={y} r={26} fill="#ffd76a" opacity={waktu === "malam" ? 0.45 : 0.18} />
            <circle cx={x} cy={y} r={11} fill="#ffd76a" {...g(4)} />
          </g>
        );
      })}

      <BidangBayang varian="tegas" d="M24 158 L704 158 L712 196 L32 196 Z" opacity={0.15} blur={8} />
      {/* rak dagangan kiri-tengah */}
      <rect x={16} y={216} width={452} height={552} rx={10} fill="#e8cf9e" {...g(6)} />
      <ShadingBentuk varian="tegas" d="M16 226 Q16 216 26 216 L458 216 Q468 216 468 226 L468 758 Q468 768 458 768 L26 768 Q16 768 16 758 Z"
        kotak={{ x: 16, y: 216, w: 452, h: 552 }} tekstur="serat" kekuatanTekstur={0.5}
        jangkauan={0.35} kekuatanBayang={0.7} />
      <BidangBayang varian="tegas" d="M330 216 L468 216 L468 768 L390 768 Z" opacity={0.09} blur={26} />
      <RakDagangan x={36} y={336} w={412} jenis="toples" garam={1} />
      <RakDagangan x={36} y={466} w={412} jenis="botol" garam={2} />
      <RakDagangan x={36} y={586} w={412} jenis="kaleng" garam={3} />
      <RakDagangan x={36} y={706} w={412} jenis="snack" garam={4} />
      <rect x={16} y={752} width={452} height={16} fill={KAYU_TUA} {...g(4.5)} />

      {/* renteng sachet di depan rak */}
      <rect x={8} y={196} width={472} height={17} rx={7} fill={KAYU_TUA} {...g(5)} />
      <RentengSachet x={84} y={228} jumlah={4} garam={11} />
      <RentengSachet x={196} y={228} jumlah={5} garam={12} />
      <RentengSachet x={308} y={228} jumlah={4} garam={13} />
      <RentengSachet x={420} y={228} jumlah={5} garam={14} />

      {/* papan menu kapur */}
      <g>
        <rect x={488} y={196} width={214} height={252} rx={12} fill={KAYU_TUA} {...g(6)} />
        <rect x={502} y={210} width={186} height={224} rx={8} fill="#2f4a3e" />
        <text x={595} y={252} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#ffd76a">MENU</text>
        <path d="M522 266 L668 266" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
        {[
          ["KOPI", "5rb"], ["TEH", "4rb"], ["MIE GORENG", "10rb"],
          ["NASI BUNGKUS", "8rb"], ["GORENGAN", "1rb"],
        ].map(([item, harga], i) => (
          <g key={item}>
            <text x={518} y={298 + i * 32} fontFamily={FONT} fontWeight={700} fontSize={item.length > 8 ? 15.5 : 21} fill="#ffffff">
              {item}
            </text>
            <text x={672} y={298 + i * 32} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={20} fill="#ffd76a">
              {harga}
            </text>
          </g>
        ))}
      </g>

      {/* kulkas minuman kanan */}
      <g>
        <BayanganTanah varian="tegas" cx={596} cy={988} rx={118} ry={13} opacity={0.3} />
        <rect x={486} y={560} width={216} height={424} rx={16} fill="#1d6fd1" {...g(6.5)} />
        <ShadingBentuk varian="tegas" d="M486 576 Q486 560 502 560 L686 560 Q702 560 702 576 L702 968 Q702 984 686 984 L502 984 Q486 984 486 968 Z"
          kotak={{ x: 486, y: 560, w: 216, h: 424 }} jangkauan={0.38} tekstur="garis" kekuatanTekstur={0.7} />
        <rect x={486} y={560} width={216} height={54} rx={16} fill="#f2a71b" {...g(5.5)} />
        <text x={594} y={598} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={29} fill="#ffffff" stroke={INK} strokeWidth={1}>
          MINUMAN
        </text>
        <rect x={502} y={626} width={150} height={342} rx={10} fill="#cfe9f7" {...g(5.5)} />
        {[700, 788, 876].map((y, r) => (
          <g key={y}>
            {Array.from({ length: 5 }, (_, i) => {
              const cx = 524 + i * 27;
              const warna = PALET_WARUNG[(i + r * 3) % PALET_WARUNG.length];
              return (
                <g key={i}>
                  <path d={`M${cx - 10} ${y} L${cx - 10} ${y - 38} Q${cx - 10} ${y - 50} ${cx - 4} ${y - 54}
                            L${cx - 4} ${y - 64} L${cx + 4} ${y - 64} L${cx + 4} ${y - 54}
                            Q${cx + 10} ${y - 50} ${cx + 10} ${y - 38} L${cx + 10} ${y} Z`}
                    fill={warna} {...g(3.5)} />
                  <rect x={cx - 10} y={y - 32} width={20} height={17} fill="#ffffff" opacity={0.9} />
                </g>
              );
            })}
            <rect x={506} y={y} width={142} height={9} fill="#8a8f98" />
          </g>
        ))}
        <path d="M516 640 L586 640 L530 950 L506 950 Z" fill="#ffffff" opacity={0.28} />
        <rect x={660} y={660} width={13} height={120} rx={6.5} fill="#c9d1d8" {...g(4.5)} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={688} cy={640 + i * 44} r={12} fill={PALET_WARUNG[i * 2]} {...g(4)} />
        ))}
      </g>

      {/* etalase kaca + isi + atasnya teko/gelas/timbangan/toples */}
      <g>
        <BayanganTanah varian="tegas" cx={246} cy={988} rx={238} ry={14} opacity={0.28} />
        <rect x={16} y={768} width={452} height={216} rx={12} fill={KAYU} {...g(6.5)} />
        <ShadingBentuk varian="tegas" d="M16 780 Q16 768 28 768 L456 768 Q468 768 468 780 L468 972 Q468 984 456 984 L28 984 Q16 984 16 972 Z"
          kotak={{ x: 16, y: 768, w: 452, h: 216 }} tekstur="serat" kekuatanTekstur={0.7} jangkauan={0.4} />
        <BidangBayang varian="tegas" d="M320 768 L468 768 L468 984 L380 984 Z" opacity={0.11} blur={24} />
        <rect x={32} y={800} width={300} height={150} rx={9} fill="#cfe9f7" {...g(5.5)} />
        {/* nampan gorengan */}
        <rect x={46} y={892} width={128} height={16} rx={7} fill="#8a8f98" {...g(4.5)} />
        {[[66, 880], [96, 872], [126, 880], [82, 858], [112, 856]].map(([cx, cy]) => (
          <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={19} ry={14} fill="#e8a84b" {...g(4)} />
        ))}
        {/* toples permen */}
        {[206, 258].map((cx, i) => (
          <g key={cx}>
            <rect x={cx - 22} y={856} width={44} height={62} rx={9} fill="#eaf4f9" {...g(4.5)} />
            {Array.from({ length: 6 }, (_, j) => (
              <circle key={j} cx={cx - 11 + acak(j, 20 + i) * 22} cy={872 + acak(j, 24 + i) * 36} r={7}
                fill={PALET_WARUNG[(j + i * 3) % PALET_WARUNG.length]} {...g(3)} />
            ))}
            <rect x={cx - 25} y={842} width={50} height={16} rx={7} fill={i ? "#2e9e5b" : "#e23b4e"} {...g(4.5)} />
          </g>
        ))}
        {/* tumpukan bungkus mie */}
        {[0, 1, 2].map((i) => (
          <rect key={i} x={288} y={888 - i * 30} width={40} height={28} rx={7}
            fill={PALET_WARUNG[i + 1]} {...g(4.5)} transform={`rotate(${(i - 1) * 4} 308 ${902 - i * 30})`} />
        ))}
        <path d="M48 812 L118 812 L72 940 L40 940 Z" fill="#ffffff" opacity={0.3} />
        {/* laci + pintu etalase kanan */}
        <rect x={344} y={800} width={108} height={66} rx={8} fill="#a9713f" {...g(5)} />
        <rect x={380} y={826} width={36} height={11} rx={5.5} fill="#f2a71b" {...g(3.5)} />
        <rect x={344} y={878} width={108} height={72} rx={8} fill="#a9713f" {...g(5)} />
        <circle cx={398} cy={914} r={9} fill="#f2a71b" {...g(4)} />
        <rect x={8} y={752} width={468} height={24} rx={9} fill="#6e4525" {...g(5.5)} />
        {/* di atas etalase: toples kerupuk, teko, gelas kopi, timbangan */}
        <g>
          <rect x={34} y={656} width={74} height={98} rx={13} fill="#eaf4f9" {...g(5.5)} />
          {Array.from({ length: 8 }, (_, j) => (
            <circle key={j} cx={52 + acak(j, 31) * 40} cy={682 + acak(j, 32) * 56} r={13} fill={j % 2 ? "#e8c98a" : "#d9a85b"} {...g(3.5)} />
          ))}
          <rect x={29} y={638} width={84} height={21} rx={9} fill="#e23b4e" {...g(5)} />
        </g>
        <g>
          <path d="M150 754 L150 700 Q150 678 178 678 Q206 678 206 700 L206 754 Z" fill="#c9d1d8" {...g(5.5)} />
          <path d="M206 706 Q234 700 240 682 L252 690 Q242 720 206 726 Z" fill="#9db8c9" {...g(5)} />
          <path d="M150 706 Q126 712 128 732 Q130 748 150 748" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
          <circle cx={178} cy={672} r={10} fill="#33415e" {...g(4)} />
          <path d="M150 724 L206 724" stroke="#8a8f98" strokeWidth={7} />
        </g>
        <CangkirKopi x={292} y={716} skala={0.95} />
        <g>
          <rect x={368} y={730} width={76} height={24} rx={8} fill="#33415e" {...g(5)} />
          <path d="M406 730 L406 668" stroke={INK} strokeWidth={11} strokeLinecap="round" />
          <circle cx={406} cy={656} r={27} fill="#fff7e6" {...g(5.5)} />
          <path d="M406 656 L420 640" stroke="#e23b4e" strokeWidth={6} strokeLinecap="round" />
          <circle cx={406} cy={656} r={5.5} fill={INK} />
          <ellipse cx={406} cy={700} rx={34} ry={11} fill="#c9d1d8" {...g(5)} />
          <circle cx={394} cy={692} r={10} fill="#f28c28" {...g(4)} />
          <circle cx={416} cy={690} r={10} fill="#e23b4e" {...g(4)} />
        </g>
      </g>

      {/* kalender kecil tergantung di pintu etalase */}
      <g>
        <rect x={366} y={884} width={64} height={60} rx={6} fill="#ffffff" {...g(4.5)} />
        <rect x={366} y={884} width={64} height={19} rx={6} fill="#1d6fd1" {...g(4.5)} />
        {Array.from({ length: 2 }, (_, r) =>
          Array.from({ length: 4 }, (_, c) => (
            <rect key={`${r}-${c}`} x={373 + c * 14} y={909 + r * 15} width={10} height={11} rx={2}
              fill={r === 0 && c === 2 ? "#e23b4e" : "#d8e2ea"} />
          )),
        )}
      </g>

      {/* lantai + meja kursi pojok + kardus/karung + sapu */}
      <LantaiUbin y0={984} warnaA="#e8dcc0" warnaB="#b8a888" kolom={7} />
      <ellipse cx={356} cy={1096} rx={216} ry={66} fill="#3f7d74" {...g(5.5)} />
      <ellipse cx={356} cy={1096} rx={172} ry={46} fill="#4a9184" />
      <g>
        <ellipse cx={118} cy={1014} rx={104} ry={27} fill={KAYU} {...g(6)} />
        <ellipse cx={118} cy={1007} rx={104} ry={27} fill="#a9713f" {...g(5)} />
        <path d="M72 1030 L62 1130 M164 1030 L174 1130" stroke={INK} strokeWidth={16} strokeLinecap="round" />
        <path d="M72 1030 L62 1130 M164 1030 L174 1130" stroke={KAYU_TUA} strokeWidth={9} strokeLinecap="round" />
        <CangkirKopi x={88} y={968} skala={0.9} />
        <g>
          <ellipse cx={158} cy={990} rx={36} ry={12} fill="#ffffff" {...g(4.5)} />
          <ellipse cx={146} cy={980} rx={16} ry={11} fill="#e8a84b" {...g(4)} />
          <ellipse cx={170} cy={978} rx={15} ry={11} fill="#d98a3a" {...g(4)} />
        </g>
      </g>
      <KursiPlastik x={252} y={1046} warna="#e4572e" skala={0.9} />
      <g>
        <rect x={560} y={1046} width={132} height={104} rx={8} fill="#c98a4b" {...g(6)} />
        <ShadingBentuk varian="tegas" d="M560 1054 Q560 1046 568 1046 L684 1046 Q692 1046 692 1054 L692 1142 Q692 1150 684 1150 L568 1150 Q560 1150 560 1142 Z"
          kotak={{ x: 560, y: 1046, w: 132, h: 104 }} tekstur="serat" kekuatanTekstur={0.7} jangkauan={0.45} />
        <path d="M560 1078 L692 1078 M626 1046 L626 1150" stroke={INK} strokeWidth={5} opacity={0.4} />
        <rect x={584} y={962} width={108} height={88} rx={8} fill="#d9a85b" {...g(6)} />
        <path d="M584 990 L692 990 M638 962 L638 1050" stroke={INK} strokeWidth={5} opacity={0.4} />
        <path d="M470 1150 L470 1058 Q470 1022 512 1022 Q554 1022 554 1058 L554 1150 Z" fill="#e8dcc0" {...g(6)} />
        <ShadingBentuk varian="tegas" d="M470 1150 L470 1058 Q470 1022 512 1022 Q554 1022 554 1058 L554 1150 Z"
          kotak={{ x: 470, y: 1022, w: 84, h: 128 }} tekstur="anyaman" kekuatanTekstur={0.8} jangkauan={0.45} />
        <path d="M470 1078 L554 1078" stroke="#c73e2e" strokeWidth={13} />
        <text x={512} y={1128} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={27} fill="#8a5a33">BERAS</text>
      </g>
      <Sapu x={486} y={806} miring={7} panjang={168} />
      <KucingTidur x={356} y={1088} warna="#f2a65a" skala={0.82} />
    </Svg>

    {gerak && (
      <>
        <KipasBerputar x={490} y={454} ukuran={96} kecepatan={kecepatanGerak} />
        <JamBergerak x={594} y={450} ukuran={106} jamMenit={[7, 5]} kecepatan={kecepatanGerak * 4} />
        <UapNaik x={250} y={598} ukuran={88} kecepatan={kecepatanGerak} />
        <UapNaik x={50} y={868} ukuran={76} kecepatan={kecepatanGerak} fase={0.45} />
      </>
    )}
  </Bungkus>
);
