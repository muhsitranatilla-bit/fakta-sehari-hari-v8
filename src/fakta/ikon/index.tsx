// Library ikon code-drawn Fakta Sehari-hari (src/fakta/ikon/).
// Aturan aset pakai ulang: semua ikon parametrik lewat props, digambar kode
// (bukan gambar AI), gaya sama dengan Si Penasaran chibi v2 — outline tebal
// #26221f, warna datar, siluet besar supaya terbaca di 48px dan di dalam
// lensa KacaPembesar (diskalakan 1,7x + clip lingkaran).
//
// Semua ikon viewBox "0 0 120 120", props bersama:
//   size     lebar/tinggi px (default 120)
//   warna    warna utama (default khas tiap ikon)
//   warna2   warna pendamping (default khas tiap ikon)
//   animasi  fase 0-1 untuk gerak kecil; ikon TIDAK memanggil
//            useCurrentFrame — parent yang memberi fase (mis. (frame%30)/30).
//            Tanpa prop ini ikon diam di pose statis terbaiknya.
//            Arti fase per ikon: KeranAir/PompaAir tetes jatuh, Kopi uap
//            naik, JamDinding jarum menit 1 putaran, TidurZzz Z melayang,
//            HujanAwan hujan turun, Api jilat api, Matahari sinar berputar,
//            Panah geser, Mata pupil melirik, Baterai = level isi 0-1,
//            Pipa aliran mengalir, Motor roda berputar + kepulan knalpot.
import React from "react";
import {
  BayanganSiluet, BayanganTanah, GarisSorot, ShadingBentuk, type ShadingProp,
} from "../shading";

export interface IkonProps {
  size?: number;
  warna?: string;
  warna2?: string;
  animasi?: number;
  /** shading ilustrasi cahaya kiri-atas (default nyala); false = flat lama,
   *  angka 0-1 = intensitas. Lihat src/fakta/shading.tsx. */
  shading?: ShadingProp;
}

export type KomponenIkon = React.FC<IkonProps>;

const INK = "#26221f";
const KULIT = "#f6c48f";
const AIR = "#2ea3e8";

/** Garis tepi standar semua ikon. */
const garis = {
  stroke: INK,
  strokeWidth: 6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const Ikon: React.FC<{ size?: number; children: React.ReactNode }> = ({ size = 120, children }) => (
  <svg viewBox="0 0 120 120" width={size} height={size} style={{ overflow: "visible" }}>
    {children}
  </svg>
);

/** Garis tebal ber-outline: lapisan INK di bawah, warna di atas. */
const GarisTebal: React.FC<{ d: string; warna: string; tebal?: number; dash?: string; dashOffset?: number }> = ({
  d, warna, tebal = 12, dash, dashOffset,
}) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={INK} strokeWidth={tebal + 7} />
    <path d={d} stroke={warna} strokeWidth={tebal} strokeDasharray={dash} strokeDashoffset={dashOffset} />
  </g>
);

/** Tetes air teardrop berpusat di (cx, cy), tinggi ±2r. */
const Tetes: React.FC<{ cx: number; cy: number; r?: number; warna?: string; opacity?: number }> = ({
  cx, cy, r = 10, warna = AIR, opacity = 1,
}) => (
  <path
    d={`M${cx} ${cy - r} Q${cx + r * 0.85} ${cy + r * 0.25} ${cx + r * 0.72} ${cy + r * 0.55}
        A${r * 0.78} ${r * 0.78} 0 1 1 ${cx - r * 0.72} ${cy + r * 0.55}
        Q${cx - r * 0.85} ${cy + r * 0.25} ${cx} ${cy - r} Z`}
    fill={warna} opacity={opacity} {...garis} strokeWidth={5}
  />
);

// ---------------------------------------------------------------- air & dapur

export const KeranAir: KomponenIkon = ({ size, warna = "#9db8c9", warna2 = AIR, animasi, shading }) => {
  const fase = animasi ?? 0.45;
  return (
    <Ikon size={size}>
      {/* pipa masuk dari kiri + flensa dinding */}
      <rect x={10} y={24} width={14} height={38} rx={5} fill={warna} {...garis} />
      <rect x={20} y={32} width={48} height={20} fill={warna} {...garis} />
      {/* badan keran turun + mulut keran melebar */}
      <rect x={56} y={30} width={24} height={42} rx={7} fill={warna} {...garis} />
      <path d="M52 70 L84 70 L79 86 L57 86 Z" fill={warna} {...garis} />
      <ShadingBentuk varian="tegas" d="M20 32 L80 32 L80 70 L84 70 L79 86 L57 86 L52 70 L56 70 L56 52 L20 52 Z"
        kotak={{ x: 20, y: 32, w: 64, h: 54 }} tekstur="garis" shading={shading} jangkauan={0.5} grain={false} />
      <GarisSorot varian="tegas" d="M27 38 L52 38" shading={shading} lebar={5} opacity={0.55} />
      <rect x={57} y={80} width={22} height={7} fill="#6e8ca3" />
      {/* gagang putar silang */}
      <rect x={63} y={16} width={10} height={18} fill="#6e8ca3" {...garis} strokeWidth={5} />
      <rect x={40} y={8} width={56} height={13} rx={6.5} fill="#e4572e" {...garis} />
      <circle cx={40} cy={14.5} r={8} fill="#e4572e" {...garis} strokeWidth={5} />
      <circle cx={96} cy={14.5} r={8} fill="#e4572e" {...garis} strokeWidth={5} />
      {/* tetes jatuh (animasi = fase jatuh) */}
      <Tetes cx={68} cy={96 + fase * 14} r={8} warna={warna2} opacity={1 - fase * 0.35} />
    </Ikon>
  );
};

export const Ember: KomponenIkon = ({ size, warna = "#e4572e", warna2 = "#54b9e8", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={113} rx={36} ry={7} shading={shading} />
    <path d="M36 40 Q60 4 84 40" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M36 40 Q60 4 84 40" fill="none" stroke="#8a8f98" strokeWidth={6} strokeLinecap="round" />
    <path d="M30 44 L90 44 L82 106 Q81 112 74 112 L46 112 Q39 112 38 106 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M30 44 L90 44 L82 106 Q81 112 74 112 L46 112 Q39 112 38 106 Z"
      kotak={{ x: 30, y: 44, w: 60, h: 68 }} tekstur="alur" shading={shading} />
    <ellipse cx={60} cy={44} rx={36} ry={11} fill={warna2} {...garis} />
    <ellipse cx={60} cy={44} rx={24} ry={6} fill="#a8dcf5" />
    <path d="M35 72 L85 72" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.55} />
  </Ikon>
);

/**
 * Pompa tangan dengan konteks air (audit 2026-12-23: gambar ulang —
 * sebelumnya terbaca mesin tuas hijau). Corong menuang aliran air ke
 * ember, riak + percikan + genangan. warna = badan pompa, warna2 = air.
 * animasi 0-1: riak melebar + tetes percikan.
 */
export const PompaAir: KomponenIkon = ({ size, warna = "#2e9e5b", warna2 = AIR, animasi, shading }) => {
  const fase = animasi ?? 0.45;
  return (
    <Ikon size={size}>
      {/* genangan di tanah */}
      <ellipse cx={60} cy={111} rx={50} ry={7.5} fill="#a8dcf5" {...garis} strokeWidth={4} />
      <ellipse cx={38} cy={111} rx={16} ry={3.5} fill="#ffffff" opacity={0.65} />
      {/* tuas panjang + gagang + batang penghubung */}
      <GarisTebal d="M44 42 L88 13" warna={warna} tebal={9} />
      <rect x={82} y={6} width={24} height={12} rx={6} fill="#e4572e" {...garis} strokeWidth={4.5}
        transform="rotate(-33 94 12)" />
      <path d="M62 30 L48 52" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M62 30 L48 52" stroke="#8a8f98" strokeWidth={4} strokeLinecap="round" />
      {/* badan pompa + tutup + flensa alas berbaut */}
      <rect x={33} y={42} width={23} height={60} rx={7} fill={warna} {...garis} />
      <ShadingBentuk varian="tegas" d="M40 42 L49 42 Q56 42 56 49 L56 95 Q56 102 49 102 L40 102 Q33 102 33 95 L33 49 Q33 42 40 42 Z"
        kotak={{ x: 33, y: 42, w: 23, h: 60 }} tekstur="garis" shading={shading} grain={false} />
      <path d="M39 52 L39 94" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.45} />
      <circle cx={44.5} cy={42} r={12} fill={warna} {...garis} />
      <circle cx={44.5} cy={42} r={4.5} fill="#33415e" />
      <rect x={22} y={100} width={46} height={12} rx={5} fill="#6e8ca3" {...garis} />
      <circle cx={31} cy={106} r={3.2} fill={INK} />
      <circle cx={59} cy={106} r={3.2} fill={INK} />
      {/* corong keluar melengkung ke ember */}
      <path d="M52 54 Q78 50 79 66" fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
      <path d="M52 54 Q78 50 79 66" fill="none" stroke={warna} strokeWidth={10} strokeLinecap="round" />
      <path d="M71 62 L88 62 L85 74 L74 74 Z" fill="#257a46" {...garis} strokeWidth={4.5} />
      {/* aliran air menuang + percikan */}
      <path d={`M76.5 74 L${74.5 - fase * 1.5} 94 L${85.5 + fase * 1.5} 94 L82.5 74 Z`}
        fill={warna2} opacity={0.9} />
      <path d="M79.5 78 L79.5 92" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" opacity={0.8} />
      <g fill={warna2}>
        <circle cx={66 - fase * 5} cy={90 - fase * 6} r={3.4} opacity={1 - fase * 0.6} />
        <circle cx={94 + fase * 5} cy={90 - fase * 6} r={3.4} opacity={1 - fase * 0.6} />
        <circle cx={80} cy={84 - fase * 8} r={2.8} opacity={1 - fase * 0.6} />
      </g>
      {/* ember penampung + permukaan air beriak */}
      <path d="M58 94 L102 94 L97 110 Q96 114 90 114 L70 114 Q64 114 63 110 Z" fill="#1d6fd1" {...garis} strokeWidth={5} />
      <ShadingBentuk varian="tegas" d="M58 94 L102 94 L97 110 Q96 114 90 114 L70 114 Q64 114 63 110 Z"
        kotak={{ x: 58, y: 94, w: 44, h: 20 }} tekstur="alur" shading={shading} grain={false} />
      <ellipse cx={80} cy={94} rx={23} ry={6.5} fill={warna2} {...garis} strokeWidth={4.5} />
      <ellipse cx={80} cy={94} rx={5 + fase * 13} ry={1.8 + fase * 3.4} fill="none"
        stroke="#ffffff" strokeWidth={3} opacity={0.9 - fase * 0.65} />
      <path d="M64 104 L96 104" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.5} />
    </Ikon>
  );
};

export const Pipa: KomponenIkon = ({ size, warna = "#9db8c9", warna2 = AIR, animasi, shading }) => (
  <Ikon size={size}>
    <GarisTebal d="M18 36 L72 36 Q90 36 90 54 L90 100" warna={warna} tebal={22} />
    <ShadingBentuk varian="tegas" d="M18 25 L72 25 Q101 25 101 54 L101 100 L79 100 L79 54 Q79 47 72 47 L18 47 Z"
      kotak={{ x: 18, y: 25, w: 83, h: 75 }} shading={shading} tekstur="garis" jangkauan={0.45} />
    <GarisSorot varian="tegas" d="M24 29 L70 29 Q84 29 84 46" shading={shading} lebar={6} opacity={0.5} />
    {/* aliran air di dalam pipa */}
    <path d="M18 36 L72 36 Q90 36 90 54 L90 100" fill="none" stroke={warna2} strokeWidth={7}
      strokeLinecap="round" strokeDasharray="2 16" strokeDashoffset={-(animasi ?? 0) * 36} />
    {/* flensa kedua ujung + baut */}
    <rect x={8} y={16} width={15} height={40} rx={5} fill="#6e8ca3" {...garis} />
    <rect x={70} y={96} width={40} height={15} rx={5} fill="#6e8ca3" {...garis} />
    <circle cx={15.5} cy={25} r={3.2} fill={INK} />
    <circle cx={15.5} cy={47} r={3.2} fill={INK} />
    <circle cx={79} cy={103.5} r={3.2} fill={INK} />
    <circle cx={101} cy={103.5} r={3.2} fill={INK} />
  </Ikon>
);

export const TetesAir: KomponenIkon = ({ size, warna = AIR, warna2 = "#a8dcf5", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={108} rx={30} ry={6} shading={shading} opacity={0.22} />
    <Tetes cx={60} cy={62} r={40} warna={warna} />
    <ShadingBentuk varian="tegas" d="M60 22 Q94 72 88 84 A31 31 0 1 1 32 84 Q26 72 60 22 Z"
      kotak={{ x: 26, y: 22, w: 68, h: 80 }} tekstur="gelombang" shading={shading} jangkauan={0.45} grain={false} />
    <path d="M42 66 Q40 84 52 92" fill="none" stroke={warna2} strokeWidth={8} strokeLinecap="round" />
  </Ikon>
);

export const NasiPiring: KomponenIkon = ({ size, warna = "#ffffff", warna2 = "#1d6fd1", shading }) => (
  <Ikon size={size}>
    {/* kerupuk menyembul di belakang */}
    {[[28, 36, -24], [52, 26, -4], [76, 32, 18]].map(([cx, cy, r]) => (
      <g key={cx} transform={`rotate(${r} ${cx} ${cy})`}>
        <ellipse cx={cx} cy={cy} rx={20} ry={14} fill="#f3d9a4" {...garis} strokeWidth={4.5} />
        <circle cx={cx - 7} cy={cy - 2} r={2.6} fill="#d9a85b" />
        <circle cx={cx + 6} cy={cy + 3} r={2.6} fill="#d9a85b" />
      </g>
    ))}
    {/* gunungan nasi bertekstur butiran */}
    <BayanganTanah varian="tegas" cx={60} cy={112} rx={48} ry={7} shading={shading} />
    <path d="M22 92 Q16 62 34 54 Q38 36 56 38 Q70 27 82 40 Q100 48 97 92 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M22 92 Q16 62 34 54 Q38 36 56 38 Q70 27 82 40 Q100 48 97 92 Z"
      kotak={{ x: 16, y: 27, w: 84, h: 65 }} shading={shading} jangkauan={0.42}
      kekuatanBayang={0.7} grain={false} />
    <g stroke="#c9c2b4" strokeWidth={4.6} strokeLinecap="round">
      <path d="M38 64 L48 60" /><path d="M56 52 L66 56" /><path d="M46 78 L56 74" />
      <path d="M66 72 L76 68" /><path d="M34 80 L42 84" /><path d="M60 86 L70 82" />
      <path d="M48 44 L56 48" />
    </g>
    {/* sambal colek tidak beraturan (bukan bola telur) + cabai */}
    <path d="M72 84 Q70 72 80 70 Q86 63 93 69 Q102 71 100 81 Q101 90 91 91 L80 91 Q72 91 72 84 Z"
      fill="#c22e1a" {...garis} strokeWidth={4.5} />
    <g fill="#f28c28">
      <circle cx={82} cy={78} r={2.8} /><circle cx={91} cy={83} r={2.8} /><circle cx={86} cy={72} r={2.4} />
    </g>
    <path d="M94 66 Q100 58 106 58" fill="none" stroke="#2e9e5b" strokeWidth={5} strokeLinecap="round" />
    {/* irisan timun */}
    {[[30, 86], [44, 90]].map(([cx, cy]) => (
      <g key={cx}>
        <circle cx={cx} cy={cy} r={9} fill="#57c256" {...garis} strokeWidth={4} />
        <circle cx={cx} cy={cy} r={5} fill="#cdeac0" />
      </g>
    ))}
    {/* piring */}
    <path d="M10 92 L110 92 L98 109 Q60 118 22 109 Z" fill={warna2} {...garis} />
    <ShadingBentuk varian="tegas" d="M10 92 L110 92 L98 109 Q60 118 22 109 Z"
      kotak={{ x: 10, y: 92, w: 100, h: 26 }} tekstur="garis" shading={shading} grain={false} />
    <path d="M24 100 Q60 108 96 100" fill="none" stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" opacity={0.55} />
  </Ikon>
);

export const Kopi: KomponenIkon = ({ size, warna = "#6b3f22", warna2 = "#f3e2c7", animasi, shading }) => {
  const fase = animasi ?? 0.5;
  const uap = (x: number, geser: number) => (
    <path d={`M${x} 40 Q${x - 7} 30 ${x} 21 Q${x + 7} 12 ${x} 4`} fill="none"
      stroke="#b9c4cc" strokeWidth={6} strokeLinecap="round"
      transform={`translate(0 ${-fase * 6 + geser})`} opacity={0.45 + fase * 0.55} />
  );
  return (
    <Ikon size={size}>
      {uap(46, 0)}
      {uap(68, 3)}
      {/* gelas kopi tubruk + gagang */}
      <path d="M80 58 Q102 58 100 74 Q98 90 78 90" fill="none" stroke={INK} strokeWidth={15} strokeLinecap="round" />
      <path d="M80 58 Q102 58 100 74 Q98 90 78 90" fill="none" stroke="#dfe9ee" strokeWidth={7} strokeLinecap="round" />
      <BayanganTanah varian="tegas" cx={56} cy={112} rx={34} ry={6.5} shading={shading} />
      <path d="M28 46 L82 46 L78 104 Q77 110 70 110 L40 110 Q33 110 32 104 Z" fill={warna} {...garis} />
      <ShadingBentuk varian="tegas" d="M28 46 L82 46 L78 104 Q77 110 70 110 L40 110 Q33 110 32 104 Z"
        kotak={{ x: 28, y: 46, w: 54, h: 64 }} tekstur="alur" shading={shading} />
      <ellipse cx={55} cy={46} rx={27} ry={8} fill={warna2} {...garis} strokeWidth={5} />
      <path d="M40 60 L42 98" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.4} />
    </Ikon>
  );
};

export const KeranjangPasar: KomponenIkon = ({ size, warna = "#c98a4b", warna2 = "#2e9e5b", shading }) => (
  <Ikon size={size}>
    {/* gagang + sayuran menyembul */}
    <path d="M38 44 Q60 8 82 44" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
    <path d="M38 44 Q60 8 82 44" fill="none" stroke="#8a5a33" strokeWidth={5.5} strokeLinecap="round" />
    <circle cx={42} cy={40} r={13} fill={warna2} {...garis} strokeWidth={5} />
    <circle cx={62} cy={34} r={14} fill="#57c256" {...garis} strokeWidth={5} />
    <path d="M78 44 L92 18 L100 26 L86 48 Z" fill="#f28c28" {...garis} strokeWidth={5} />
    <path d="M92 18 Q96 8 104 8 M92 18 Q88 8 82 8" stroke={warna2} strokeWidth={6} fill="none" strokeLinecap="round" />
    {/* badan keranjang anyaman */}
    <BayanganTanah varian="tegas" cx={60} cy={113} rx={40} ry={7} shading={shading} />
    <path d="M22 52 L98 52 L90 106 Q89 112 82 112 L38 112 Q31 112 30 106 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M22 52 L98 52 L90 106 Q89 112 82 112 L38 112 Q31 112 30 106 Z"
      kotak={{ x: 22, y: 52, w: 76, h: 60 }} tekstur="anyaman" kekuatanTekstur={0.85} shading={shading} />
    <rect x={16} y={44} width={88} height={14} rx={7} fill="#a96f35" {...garis} />
    <g stroke="#8a5a33" strokeWidth={5} strokeLinecap="round">
      <path d="M28 76 L92 76" /><path d="M31 94 L89 94" />
      <path d="M44 60 L46 110" /><path d="M60 60 L60 110" /><path d="M76 60 L74 110" />
    </g>
  </Ikon>
);

// ---------------------------------------------------------------- tubuh

export const Otak: KomponenIkon = ({ size, warna = "#f0a3ab", warna2 = "#c96a74", shading }) => (
  <Ikon size={size}>
    {/* batang otak + otak kecil berstrip (ciri otak sungguhan, bukan awan) */}
    <path d="M74 84 L78 108 L92 108 L88 80 Z" fill={warna} {...garis} strokeWidth={5} />
    <ellipse cx={88} cy={86} rx={19} ry={13} fill={warna} {...garis} strokeWidth={5} transform="rotate(-18 90 88)" />
    <g stroke={warna2} strokeWidth={4} fill="none" strokeLinecap="round">
      <path d="M78 82 Q90 88 102 82" /><path d="M77 90 Q90 96 103 90" />
    </g>
    {/* belahan otak besar: dahi membulat di kiri, dasar rata */}
    <path d="M30 82 Q14 78 16 62 Q8 48 20 38 Q20 20 40 18 Q48 6 66 12 Q82 4 94 16
             Q110 20 106 38 Q116 50 104 60 Q108 76 90 80 Q84 88 68 85 L44 85 Q33 87 30 82 Z"
      fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M30 82 Q14 78 16 62 Q8 48 20 38 Q20 20 40 18 Q48 6 66 12 Q82 4 94 16 Q110 20 106 38 Q116 50 104 60 Q108 76 90 80 Q84 88 68 85 L44 85 Q33 87 30 82 Z"
      kotak={{ x: 8, y: 4, w: 108, h: 84 }} kekuatanTekstur={0.65} shading={shading} jangkauan={0.45} grain={false} />
    {/* lekuk girus */}
    <g stroke={warna2} strokeWidth={5.5} fill="none" strokeLinecap="round">
      <path d="M30 44 Q42 34 52 44 Q60 52 50 58" />
      <path d="M64 26 Q78 20 84 32 Q88 42 76 44" />
      <path d="M28 68 Q40 62 46 70" />
      <path d="M62 62 Q74 56 82 64 Q88 72 78 76" />
      <path d="M52 30 Q58 22 68 26" />
    </g>
  </Ikon>
);

export const Mata: KomponenIkon = ({ size, warna = "#6b3f22", warna2 = "#ffffff", animasi, shading }) => {
  const lirik = animasi === undefined ? 0 : Math.sin(animasi * Math.PI * 2) * 10;
  return (
    <Ikon size={size}>
      <g stroke={INK} strokeWidth={7} strokeLinecap="round">
        <path d="M28 34 L20 20" /><path d="M60 26 L60 10" /><path d="M92 34 L100 20" />
      </g>
      <path d="M10 62 Q60 16 110 62 Q60 104 10 62 Z" fill={warna2} {...garis} />
      <ShadingBentuk varian="tegas" d="M10 62 Q60 16 110 62 Q60 104 10 62 Z"
        kotak={{ x: 10, y: 16, w: 100, h: 88 }} tekstur="tidak" shading={shading} jangkauan={0.3}
        kekuatanBayang={0.65} grain={false} />
      <circle cx={60 + lirik} cy={60} r={21} fill={warna} {...garis} strokeWidth={5} />
      <circle cx={60 + lirik} cy={60} r={10} fill={INK} />
      <circle cx={66 + lirik} cy={53} r={4.5} fill="#ffffff" />
    </Ikon>
  );
};

/**
 * Telinga gaya diagram (audit 2026-12-23: lebih bermartabat) — heliks,
 * antiheliks bercabang, tragus, cuping, bayangan dalam.
 * warna = kulit, warna2 = bayangan/lekuk.
 */
export const Telinga: KomponenIkon = ({ size, warna = KULIT, warna2 = "#d98a5f", shading }) => (
  <Ikon size={size}>
    <path d="M68 10 Q100 12 102 46 Q103 70 87 85 Q80 112 58 111 Q39 110 41 89
             Q43 74 35 59 Q27 42 40 28 Q49 12 68 10 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M68 10 Q100 12 102 46 Q103 70 87 85 Q80 112 58 111 Q39 110 41 89 Q43 74 35 59 Q27 42 40 28 Q49 12 68 10 Z"
      kotak={{ x: 27, y: 10, w: 76, h: 102 }} kekuatanTekstur={0.55} shading={shading} jangkauan={0.3}
      kekuatanBayang={0.7} grain={false} />
    {/* bayangan cekungan dalam */}
    <path d="M62 30 Q86 32 85 54 Q84 72 68 79 Q56 84 50 74 Q44 64 48 50 Q52 34 62 30 Z"
      fill={warna2} opacity={0.38} />
    <g stroke={warna2} strokeWidth={5.5} fill="none" strokeLinecap="round">
      {/* heliks dalam */}
      <path d="M64 26 Q88 28 87 52 Q86 68 72 76" />
      {/* antiheliks bercabang Y */}
      <path d="M58 44 Q66 58 62 76 M58 44 Q50 38 47 48 M58 44 Q66 36 72 40" />
    </g>
    {/* tragus + lubang telinga */}
    <path d="M44 62 Q54 58 56 68 Q54 78 45 78 Q39 70 44 62 Z" fill={warna} {...garis} strokeWidth={4.5} />
    <ellipse cx={62} cy={68} rx={6} ry={8} fill="#8a4a2e" transform="rotate(-12 62 68)" />
    {/* cuping + sorotan */}
    <path d="M52 92 Q62 100 74 92" fill="none" stroke={warna2} strokeWidth={4.5} strokeLinecap="round" />
    <path d="M48 24 Q56 16 68 15" fill="none" stroke="#ffffff" strokeWidth={5.5} strokeLinecap="round" opacity={0.65} />
  </Ikon>
);

/**
 * Mulut terbuka gaya diagram (audit 2026-12-23: lebih bermartabat dari
 * organ emoji) — bibir redup, gigi atas/bawah terpisah, uvula, lidah
 * beralur. warna = rongga, warna2 = lidah.
 */
export const Mulut: KomponenIkon = ({ size, warna = "#7a2e2a", warna2 = "#e58a96", shading }) => (
  <Ikon size={size}>
    {/* bibir */}
    <path d="M10 58 Q32 34 50 45 Q60 39 70 45 Q88 34 110 58 Q96 98 60 100 Q24 98 10 58 Z"
      fill="#d96a76" {...garis} />
    <ShadingBentuk varian="tegas" d="M10 58 Q32 34 50 45 Q60 39 70 45 Q88 34 110 58 Q96 98 60 100 Q24 98 10 58 Z"
      kotak={{ x: 10, y: 34, w: 100, h: 66 }} kekuatanTekstur={0.6} shading={shading} jangkauan={0.35} grain={false} />
    <path d="M22 52 Q40 40 54 47" fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.5} />
    {/* rongga */}
    <path d="M25 59 Q60 48 95 59 Q88 88 60 89 Q32 88 25 59 Z" fill={warna} {...garis} strokeWidth={5} />
    {/* gigi atas terpisah */}
    <path d="M31 58 Q60 50 89 58 Q87 70 78 70 L42 70 Q33 70 31 58 Z" fill="#ffffff" />
    <g stroke="#c9c2b4" strokeWidth={3.2} strokeLinecap="round">
      <path d="M45 55 L45 69" /><path d="M60 53 L60 69" /><path d="M75 55 L75 69" />
    </g>
    {/* uvula menyembul di belakang gigi */}
    <path d="M55.5 62 Q60 58 64.5 62 Q64.5 71 60 73 Q55.5 71 55.5 62 Z" fill={warna2} {...garis} strokeWidth={3.2} />
    {/* lidah beralur + gigi bawah menyembul */}
    <path d="M38 86 Q44 72 60 72 Q76 72 82 86 Q72 90 60 90 Q48 90 38 86 Z" fill={warna2} />
    <path d="M60 76 L60 86" stroke={INK} strokeWidth={3.2} strokeLinecap="round" opacity={0.35} />
    <path d="M44 88 Q60 84 76 88 Q72 92 60 92 Q48 92 44 88 Z" fill="#ffffff" opacity={0.92} />
    {/* lipatan sudut mulut */}
    <path d="M12 60 Q6 62 5 68 M108 60 Q114 62 115 68" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
  </Ikon>
);

/**
 * Tangan terbuka (audit 2026-12-23: gambar ulang — bukan mitten kotak).
 * Empat jari terpisah celah latar terlihat, panjang berbeda, sedikit
 * mengipas, kuku + ruas jari, ibu jari menyamping, manset baju di
 * pergelangan. warna2 = garis telapak/manset.
 */
export const TanganIkon: KomponenIkon = ({ size, warna = KULIT, warna2 = "#d98a5f", shading }) => (
  <Ikon size={size}>
    {/* ibu jari menyamping, di belakang telapak */}
    <g transform="rotate(38 22 82)">
      <rect x={14} y={52} width={17} height={48} rx={8.5} fill={warna} {...garis} strokeWidth={5.5} />
      <ellipse cx={22.5} cy={60} rx={5} ry={7} fill="#f9dcc0" stroke={warna2} strokeWidth={3} />
    </g>
    {/* empat jari terpisah (celah antarjari = latar) */}
    {[
      { cx: 37, atas: 20, miring: -5 }, { cx: 56, atas: 8, miring: -1.5 },
      { cx: 75, atas: 13, miring: 2 }, { cx: 93, atas: 28, miring: 6 },
    ].map((j) => (
      <g key={j.cx} transform={`rotate(${j.miring} ${j.cx} 64)`}>
        <rect x={j.cx - 7.5} y={j.atas} width={15} height={66 - j.atas} rx={7.5}
          fill={warna} {...garis} strokeWidth={5.5} />
        <ellipse cx={j.cx} cy={j.atas + 9} rx={4.6} ry={6.4} fill="#f9dcc0" stroke={warna2} strokeWidth={3} />
        <path d={`M${j.cx - 5} ${j.atas + 24} Q${j.cx} ${j.atas + 27} ${j.cx + 5} ${j.atas + 24}`}
          fill="none" stroke={warna2} strokeWidth={3.5} strokeLinecap="round" />
      </g>
    ))}
    {/* telapak menutup pangkal jari */}
    <path d="M29 60 Q29 51 39 51 L93 51 Q103 51 103 62 L103 94 Q103 112 85 112 L47 112 Q29 112 29 94 Z"
      fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M29 60 Q29 51 39 51 L93 51 Q103 51 103 62 L103 94 Q103 112 85 112 L47 112 Q29 112 29 94 Z"
      kotak={{ x: 29, y: 51, w: 74, h: 61 }} kekuatanTekstur={0.55} shading={shading} jangkauan={0.4} grain={false} />
    <g stroke={warna2} strokeWidth={4.2} fill="none" strokeLinecap="round" opacity={0.85}>
      <path d="M42 74 Q58 66 76 72" />
      <path d="M44 90 Q62 84 82 90" />
      <path d="M38 62 Q34 82 44 98" />
    </g>
    {/* manset baju di pergelangan */}
    <rect x={40} y={101} width={60} height={13} rx={6} fill="#1d6fd1" {...garis} strokeWidth={4.5} />
    <path d="M47 107.5 L93 107.5" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" opacity={0.6} />
  </Ikon>
);

export const Hati: KomponenIkon = ({ size, warna = "#e23b4e", warna2 = "#ff8fa0", shading }) => (
  <Ikon size={size}>
    <path d="M60 106 Q14 72 14 42 Q14 16 40 16 Q54 16 60 30 Q66 16 80 16 Q106 16 106 42 Q106 72 60 106 Z"
      fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M60 106 Q14 72 14 42 Q14 16 40 16 Q54 16 60 30 Q66 16 80 16 Q106 16 106 42 Q106 72 60 106 Z"
      kotak={{ x: 14, y: 16, w: 92, h: 90 }} kekuatanTekstur={0.7} shading={shading} grain={false} />
    <path d="M32 34 Q28 48 36 58" fill="none" stroke={warna2} strokeWidth={8} strokeLinecap="round" />
  </Ikon>
);

// ---------------------------------------------------------------- waktu & alam

export const JamDinding: KomponenIkon = ({ size, warna = "#fff7e6", warna2 = "#e4572e", animasi, shading }) => {
  // tanpa animasi: posisi klasik 10:10; dengan animasi: jarum menit 1 putaran
  const menit = animasi === undefined ? 60 : animasi * 360;
  const jam = animasi === undefined ? 305 : 300 + animasi * 30;
  const ujung = (sudut: number, panjang: number): [number, number] => {
    const rad = ((sudut - 90) * Math.PI) / 180;
    return [60 + Math.cos(rad) * panjang, 60 + Math.sin(rad) * panjang];
  };
  const [mx, my] = ujung(menit, 32);
  const [jx, jy] = ujung(jam, 22);
  return (
    <Ikon size={size}>
      <BayanganTanah varian="tegas" cx={60} cy={110} rx={40} ry={6.5} shading={shading} opacity={0.24} />
      <circle cx={60} cy={60} r={48} fill={warna2} {...garis} />
      <ShadingBentuk varian="tegas" d="M12 60 A48 48 0 1 0 108 60 A48 48 0 1 0 12 60 Z"
        kotak={{ x: 12, y: 12, w: 96, h: 96 }} tekstur="serat" shading={shading} jangkauan={0.45} />
      <circle cx={60} cy={60} r={39} fill={warna} {...garis} strokeWidth={5} />
      <ShadingBentuk varian="tegas" d="M21 60 A39 39 0 1 0 99 60 A39 39 0 1 0 21 60 Z"
        kotak={{ x: 21, y: 21, w: 78, h: 78 }} kekuatanTekstur={0.5} shading={shading} jangkauan={0.32}
        kekuatanBayang={0.6} grain={false} />
      {[0, 90, 180, 270].map((a) => {
        const [x1, y1] = ujung(a, 30);
        const [x2, y2] = ujung(a, 36);
        return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={6} strokeLinecap="round" />;
      })}
      <line x1={60} y1={60} x2={jx} y2={jy} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <line x1={60} y1={60} x2={mx} y2={my} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <circle cx={60} cy={60} r={6} fill={warna2} {...garis} strokeWidth={4} />
    </Ikon>
  );
};

/**
 * Matahari tanpa wajah (audit 2026-12-23: wajah senyum = emoji anak,
 * menurunkan nada channel). Sinar panjang-pendek berselang, pijar lembut,
 * cakram berlapis. animasi 0-1: sinar berputar perlahan.
 */
export const Matahari: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#f28c28", animasi, shading }) => (
  <Ikon size={size}>
    <circle cx={60} cy={60} r={43} fill={warna2} opacity={0.22} />
    <g transform={`rotate(${(animasi ?? 0) * 45} 60 60)`}>
      {Array.from({ length: 16 }, (_, i) => {
        const a = i * 22.5;
        const panjang = i % 2 === 0;
        const rad = (a * Math.PI) / 180;
        const r1 = 33, r2 = panjang ? 54 : 44;
        const x1 = 60 + Math.cos(rad) * r1, y1 = 60 + Math.sin(rad) * r1;
        const x2 = 60 + Math.cos(rad) * r2, y2 = 60 + Math.sin(rad) * r2;
        return (
          <g key={a} strokeLinecap="round">
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={panjang ? 13 : 10} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={warna2} strokeWidth={panjang ? 6.5 : 4.5} />
          </g>
        );
      })}
    </g>
    <circle cx={60} cy={60} r={28} fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M32 60 A28 28 0 1 0 88 60 A28 28 0 1 0 32 60 Z"
      kotak={{ x: 32, y: 32, w: 56, h: 56 }} shading={shading} jangkauan={0.45} grain={false} />
    <circle cx={60} cy={60} r={20.5} fill="none" stroke={warna2} strokeWidth={4.5} opacity={0.8} />
    <path d="M44 46 Q50 38 60 37" fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.85} />
  </Ikon>
);

const BintangKecil: React.FC<{ cx: number; cy: number; r: number; warna: string }> = ({ cx, cy, r, warna }) => (
  <path d={`M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28}
            L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`}
    fill={warna} {...garis} strokeWidth={4.5} />
);

export const Bulan: KomponenIkon = ({ size, warna = "#f6d743", warna2 = "#f2a71b", shading }) => (
  <Ikon size={size}>
    <path d="M80 12 A50 50 0 1 0 80 108 A40 40 0 1 1 80 12 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M80 12 A50 50 0 1 0 80 108 A40 40 0 1 1 80 12 Z"
      kotak={{ x: 10, y: 10, w: 80, h: 100 }} kekuatanTekstur={1.25} shading={shading} jangkauan={0.4} grain={false} />
    <BintangKecil cx={92} cy={34} r={13} warna={warna2} />
    <BintangKecil cx={102} cy={66} r={9} warna={warna2} />
  </Ikon>
);

export const Bintang: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#f28c28", shading }) => (
  <Ikon size={size}>
    <path d="M60 8 L74 44 L112 46 L82 70 L92 108 L60 86 L28 108 L38 70 L8 46 L46 44 Z"
      fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M60 8 L74 44 L112 46 L82 70 L92 108 L60 86 L28 108 L38 70 L8 46 L46 44 Z"
      kotak={{ x: 8, y: 8, w: 104, h: 100 }} tekstur="garis" shading={shading} jangkauan={0.45} grain={false} />
    <path d="M60 8 L74 44 L112 46 L82 70 L92 108 L60 86 Z" fill={warna2} opacity={0.45} />
  </Ikon>
);

export const HujanAwan: KomponenIkon = ({ size, warna = "#aebfd0", warna2 = AIR, animasi, shading }) => {
  const fase = animasi ?? 0.35;
  return (
    <Ikon size={size}>
      <path d="M34 66 Q12 66 14 48 Q16 32 34 30 Q40 12 60 13 Q80 12 88 28 Q106 30 105 48 Q104 66 84 66 Z"
        fill={warna} {...garis} />
      <ShadingBentuk varian="tegas" d="M34 66 Q12 66 14 48 Q16 32 34 30 Q40 12 60 13 Q80 12 88 28 Q106 30 105 48 Q104 66 84 66 Z"
        kotak={{ x: 12, y: 12, w: 94, h: 54 }} kekuatanTekstur={0.6} shading={shading} jangkauan={0.5} grain={false} />
      <g stroke={warna2} strokeWidth={8} strokeLinecap="round"
        transform={`translate(0 ${fase * 12})`} opacity={1 - fase * 0.45}>
        <path d="M36 78 L30 94" /><path d="M60 78 L54 94" /><path d="M84 78 L78 94" />
      </g>
    </Ikon>
  );
};

export const Api: KomponenIkon = ({ size, warna = "#f2681c", warna2 = "#f6c90e", animasi, shading }) => {
  const jilat = animasi === undefined ? 1 : 1 + Math.sin(animasi * Math.PI * 2) * 0.06;
  return (
    <Ikon size={size}>
      <g transform={`translate(60 108) scale(1 ${jilat}) translate(-60 -108)`}>
        <path d="M60 6 Q66 30 84 44 Q102 60 96 84 Q90 108 60 108 Q30 108 24 84
                 Q19 64 34 50 Q32 66 44 72 Q40 44 60 6 Z" fill={warna} {...garis} />
        <ShadingBentuk varian="tegas" d="M60 6 Q66 30 84 44 Q102 60 96 84 Q90 108 60 108 Q30 108 24 84 Q19 64 34 50 Q32 66 44 72 Q40 44 60 6 Z"
          kotak={{ x: 19, y: 6, w: 83, h: 102 }} tekstur="alur" kekuatanTekstur={0.7} shading={shading} jangkauan={0.4}
          kekuatanSorot={0.5} grain={false} />
        <path d="M60 52 Q74 68 72 86 Q70 102 58 102 Q44 102 43 86 Q42 70 54 62 Q52 74 60 78 Q56 64 60 52 Z"
          fill={warna2} {...garis} strokeWidth={5} />
      </g>
    </Ikon>
  );
};

export const Petir: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#f28c28", shading }) => (
  <Ikon size={size}>
    <path d="M70 6 L26 68 L52 68 L42 114 L94 48 L66 48 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M70 6 L26 68 L52 68 L42 114 L94 48 L66 48 Z"
      kotak={{ x: 26, y: 6, w: 68, h: 108 }} tekstur="garis" shading={shading} jangkauan={0.45} grain={false} />
    <path d="M70 6 L26 68 L52 68 L58 44 L66 48 L94 48 Z" fill={warna2} opacity={0.4} />
  </Ikon>
);

export const TidurZzz: KomponenIkon = ({ size, warna = "#5b7fb8", warna2 = "#f6d743", animasi, shading }) => {
  const fase = animasi ?? 0.4;
  const z = (x: number, y: number, s: number, op: number) => (
    <g opacity={op} transform={`translate(0 ${-fase * 10})`}>
      <path d={`M${x} ${y} L${x + s} ${y} L${x} ${y + s} L${x + s} ${y + s}`}
        fill="none" stroke={INK} strokeWidth={s * 0.34 + 5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${x} ${y} L${x + s} ${y} L${x} ${y + s} L${x + s} ${y + s}`}
        fill="none" stroke={warna} strokeWidth={s * 0.34} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <Ikon size={size}>
      {/* bulan sabit kecil di kiri bawah */}
      <path d="M51 68 A26 26 0 1 0 51 108 A20 20 0 1 1 51 68 Z" fill={warna2} {...garis} strokeWidth={5} />
      <ShadingBentuk varian="tegas" d="M51 68 A26 26 0 1 0 51 108 A20 20 0 1 1 51 68 Z"
        kotak={{ x: 6, y: 62, w: 52, h: 52 }} shading={shading} jangkauan={0.4} grain={false} />
      {z(46, 64, 18, 0.75)}
      {z(64, 40, 24, 0.9)}
      {z(82, 14, 22, 1)}
    </Ikon>
  );
};

export const Pohon: KomponenIkon = ({ size, warna = "#2e9e5b", warna2 = "#8a5a33", shading }) => (
  <Ikon size={size}>
    <ellipse cx={60} cy={110} rx={38} ry={8} fill="#57c256" {...garis} strokeWidth={5} />
    <BayanganTanah varian="tegas" cx={62} cy={111} rx={34} ry={6.5} shading={shading} opacity={0.3} />
    <path d="M52 108 L56 68 L64 68 L68 108 Z" fill={warna2} {...garis} strokeWidth={5} />
    <ShadingBentuk varian="tegas" d="M52 108 L56 68 L64 68 L68 108 Z"
      kotak={{ x: 52, y: 68, w: 16, h: 40 }} shading={shading} tekstur="serat" teksturSudut={90} />
    <path d="M60 78 L42 62 M60 74 L78 58" stroke={warna2} strokeWidth={9} strokeLinecap="round" />
    <path d="M60 8 Q78 8 84 24 Q102 28 100 46 Q112 58 100 70 Q96 86 78 84 Q68 96 52 88
             Q34 92 28 76 Q12 70 18 52 Q8 38 22 28 Q26 12 44 14 Q50 6 60 8 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M60 8 Q78 8 84 24 Q102 28 100 46 Q112 58 100 70 Q96 86 78 84 Q68 96 52 88 Q34 92 28 76 Q12 70 18 52 Q8 38 22 28 Q26 12 44 14 Q50 6 60 8 Z"
      kotak={{ x: 8, y: 6, w: 104, h: 90 }} tekstur="sisik" shading={shading} jangkauan={0.5} />
    <circle cx={42} cy={44} r={6.5} fill="#e23b4e" {...garis} strokeWidth={4} />
    <circle cx={74} cy={34} r={6.5} fill="#e23b4e" {...garis} strokeWidth={4} />
    <circle cx={66} cy={66} r={6.5} fill="#e23b4e" {...garis} strokeWidth={4} />
  </Ikon>
);

export const Daun: KomponenIkon = ({ size, warna = "#57c256", warna2 = "#2e9e5b", shading }) => (
  <Ikon size={size}>
    <path d="M102 14 Q104 78 48 100 Q22 108 14 102 Q16 44 66 24 Q88 15 102 14 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M102 14 Q104 78 48 100 Q22 108 14 102 Q16 44 66 24 Q88 15 102 14 Z"
      kotak={{ x: 14, y: 14, w: 90, h: 94 }} tekstur="garis" teksturSudut={-38} shading={shading} jangkauan={0.45} grain={false} />
    <path d="M20 98 Q52 62 94 24" fill="none" stroke={warna2} strokeWidth={6} strokeLinecap="round" />
    <path d="M20 98 Q12 108 8 112" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
  </Ikon>
);

// ---------------------------------------------------------------- rumah & kendaraan

export const Rumah: KomponenIkon = ({ size, warna = "#fff3d6", warna2 = "#c85a3a", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={110} rx={50} ry={7} shading={shading} />
    <rect x={82} y={22} width={14} height={26} fill="#a96f35" {...garis} strokeWidth={5} />
    <rect x={30} y={56} width={60} height={52} fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M30 56 L90 56 L90 108 L30 108 Z"
      kotak={{ x: 30, y: 56, w: 60, h: 52 }} tekstur="bata" kekuatanTekstur={0.8} shading={shading} jangkauan={0.45} />
    <path d="M60 12 L112 58 L96 58 L60 28 L24 58 L8 58 Z" fill={warna2} {...garis} />
    <ShadingBentuk varian="tegas" d="M60 12 L112 58 L96 58 L60 28 L24 58 L8 58 Z"
      kotak={{ x: 8, y: 12, w: 104, h: 46 }} tekstur="sisik" shading={shading} jangkauan={0.55} grain={false} />
    <rect x={50} y={76} width={20} height={32} rx={3} fill="#8a5a33" {...garis} strokeWidth={5} />
    <circle cx={65} cy={93} r={3} fill="#f6c90e" />
    <rect x={74} y={64} width={12} height={12} fill="#a8dcf5" {...garis} strokeWidth={4} />
    <rect x={34} y={64} width={12} height={12} fill="#a8dcf5" {...garis} strokeWidth={4} />
  </Ikon>
);

/**
 * Atap genteng (audit 2026-12-23: gambar ulang — bukan tenda). Lereng
 * trapesium bertekstur genteng: baris lengkung tumpang tindih + alur
 * vertikal, bubungan beruas di puncak, ujung genteng berderet di lisplang,
 * dinding rumah menyembul di bawahnya.
 */
export const Atap: KomponenIkon = ({ size, warna = "#c85a3a", warna2 = "#a8432a", shading }) => (
  <Ikon size={size}>
    <defs>
      <clipPath id="lereng-atap-ikon">
        <path d="M38 22 L82 22 L112 72 L8 72 Z" />
      </clipPath>
    </defs>
    {/* dinding di bawah atap + ventilasi bulat */}
    <BayanganTanah varian="tegas" cx={60} cy={115} rx={42} ry={6} shading={shading} opacity={0.24} />
    <rect x={27} y={86} width={66} height={28} fill="#fff3d6" {...garis} strokeWidth={5.5} />
    <ShadingBentuk varian="tegas" d="M27 86 L93 86 L93 114 L27 114 Z"
      kotak={{ x: 27, y: 86, w: 66, h: 28 }} tekstur="bata" kekuatanTekstur={0.8} shading={shading} grain={false} />
    <circle cx={60} cy={100} r={8.5} fill="#a8dcf5" {...garis} strokeWidth={4} />
    <path d="M53 100 L67 100 M60 93 L60 107" stroke={INK} strokeWidth={3.2} opacity={0.55} />
    {/* lereng genteng */}
    <path d="M38 22 L82 22 L112 72 L8 72 Z" fill={warna} {...garis} strokeWidth={6} />
    <ShadingBentuk varian="tegas" d="M38 22 L82 22 L112 72 L8 72 Z"
      kotak={{ x: 8, y: 22, w: 104, h: 50 }} shading={shading} tekstur="sisik" jangkauan={0.5} />
    <g clipPath="url(#lereng-atap-ikon)">
      <path d="M60 22 L82 22 L112 72 L60 72 Z" fill={warna2} opacity={0.38} />
      {/* alur vertikal genteng, menyebar ke lisplang */}
      <g stroke={warna2} strokeWidth={4.5} opacity={0.85}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line key={i} x1={40 + i * 6.7} y1={20} x2={14 + i * 15.3} y2={74} />
        ))}
      </g>
      {/* baris genteng melengkung tumpang tindih */}
      {[36, 49, 62].map((y, r) => (
        <g key={y} fill="none" stroke={warna2} strokeWidth={5.5} strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => {
            const x0 = 2 + i * 15 + (r % 2) * 7;
            return <path key={i} d={`M${x0} ${y} Q${x0 + 7.5} ${y + 9} ${x0 + 15} ${y}`} />;
          })}
        </g>
      ))}
      <path d="M34 30 L18 62" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.35} />
    </g>
    {/* bubungan beruas di puncak */}
    {[42, 55, 68, 80].map((cx) => (
      <path key={cx} d={`M${cx - 8} 24 A8.5 8.5 0 0 1 ${cx + 8} 24 Z`} fill={warna2} {...garis} strokeWidth={4.5} />
    ))}
    {/* ujung genteng berderet di lisplang + papan lisplang */}
    {[17, 32, 47, 62, 77, 92, 104].map((cx) => (
      <path key={cx} d={`M${cx - 8} 72 A8 8 0 0 0 ${cx + 8} 72 Z`} fill={warna2} {...garis} strokeWidth={4.5} />
    ))}
    <rect x={12} y={79} width={96} height={10} rx={4.5} fill="#8a5a33" {...garis} strokeWidth={5} />
  </Ikon>
);

export const Bata: KomponenIkon = ({ size, warna = "#c85a3a", warna2 = "#e8dcc8", shading }) => {
  const bata = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={52} height={26} rx={5} fill={warna} {...garis} strokeWidth={5.5} />
      <ShadingBentuk varian="tegas" d={`M${x} ${y + 5} Q${x} ${y} ${x + 5} ${y} L${x + 47} ${y} Q${x + 52} ${y} ${x + 52} ${y + 5} L${x + 52} ${y + 21} Q${x + 52} ${y + 26} ${x + 47} ${y + 26} L${x + 5} ${y + 26} Q${x} ${y + 26} ${x} ${y + 21} Z`}
        kotak={{ x, y, w: 52, h: 26 }} kekuatanTekstur={1.1} shading={shading} grain={false} />
      <path d={`M${x + 8} ${y + 8} L${x + 26} ${y + 8}`} stroke={warna2} strokeWidth={5} strokeLinecap="round" opacity={0.7} />
    </g>
  );
  return (
    <Ikon size={size}>
      <BayanganTanah varian="tegas" cx={60} cy={110} rx={48} ry={6.5} shading={shading} />
      {bata(34, 22)}
      {bata(8, 52)}
      {bata(60, 52)}
      {bata(34, 82)}
    </Ikon>
  );
};

/**
 * Motor bebek/matic Indonesia tampak samping (audit 2026-12-23: gambar
 * ulang — layak objek utama). Roda sama besar berjari-jari terlihat penuh
 * (tameng tidak menutupi roda depan), jok panjang bertingkat, spion,
 * lampu depan, dek kaki, mesin, knalpot chrome, shock belakang.
 * animasi 0-1: jari-jari berputar + kepulan knalpot (fase jalan).
 */
export const Motor: KomponenIkon = ({ size, warna = "#e4572e", warna2 = "#33415e", animasi, shading }) => {
  const putar = (animasi ?? 0) * 360;
  const kepul = animasi === undefined ? 0 : animasi;
  const roda = (cx: number) => (
    <g key={cx}>
      <circle cx={cx} cy={90} r={17.5} fill="#33302c" {...garis} strokeWidth={5} />
      <circle cx={cx} cy={90} r={11} fill="#eef3f6" {...garis} strokeWidth={4} />
      <g transform={`rotate(${putar} ${cx} 90)`} stroke="#8a8f98" strokeWidth={3.6} strokeLinecap="round">
        {[0, 72, 144, 216, 288].map((a) => (
          <line key={a} x1={cx} y1={90} x2={cx} y2={80} transform={`rotate(${a} ${cx} 90)`} />
        ))}
      </g>
      <circle cx={cx} cy={90} r={4.2} fill="#6e8ca3" {...garis} strokeWidth={3.5} />
    </g>
  );
  return (
    <Ikon size={size}>
      <ellipse cx={60} cy={109} rx={54} ry={6} fill={INK} opacity={0.16} />
      {roda(27)}
      {roda(95)}
      {/* knalpot chrome rendah di belakang + kepulan */}
      {kepul > 0 && (
        <g fill="#c9d1d8" opacity={0.75 - kepul * 0.55}>
          <circle cx={6 - kepul * 2} cy={98 - kepul * 7} r={4 + kepul * 5} />
          <circle cx={12 - kepul * 3} cy={94 - kepul * 10} r={3 + kepul * 4} />
        </g>
      )}
      <path d="M56 92 Q42 99 30 100" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <path d="M56 92 Q42 99 30 100" fill="none" stroke="#9db8c9" strokeWidth={6} strokeLinecap="round" />
      <g transform="rotate(-5 20 100)">
        <rect x={3} y={93.5} width={36} height={13.5} rx={6.75} fill="#c9d1d8" {...garis} strokeWidth={4.5} />
        <circle cx={9} cy={100.25} r={3.6} fill={INK} />
        {[20, 27, 34].map((cx) => (
          <circle key={cx} cx={cx} cy={100.25} r={1.9} fill="#6e8ca3" />
        ))}
      </g>
      {/* lengan ayun + shock belakang berpegas */}
      <path d="M27 90 L56 83" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M27 90 L56 83" stroke="#6e8ca3" strokeWidth={5.5} strokeLinecap="round" />
      <path d="M41 54 L33 84" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M41 56 L37 63 L43 68 L36 74 L40 82" fill="none" stroke="#e23b4e" strokeWidth={4.2}
        strokeLinecap="round" strokeLinejoin="round" />
      {/* bodi belakang menyapu + strip + lampu belakang */}
      <path d="M13 76 Q9 52 32 46 L63 46 Q74 46 73 58 L68 72 Q63 81 48 81 L27 81 Q15 81 13 76 Z"
        fill={warna} {...garis} strokeWidth={5.5} />
      <ShadingBentuk varian="tegas" d="M13 76 Q9 52 32 46 L63 46 Q74 46 73 58 L68 72 Q63 81 48 81 L27 81 Q15 81 13 76 Z"
        kotak={{ x: 9, y: 46, w: 65, h: 35 }} tekstur="garis" kekuatanTekstur={0.8} shading={shading} jangkauan={0.5} grain={false} />
      <path d="M20 68 Q38 60 62 62" fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.75} />
      <path d="M13 54 Q10 62 13 69 L20 67 L20 55 Z" fill="#e23b4e" {...garis} strokeWidth={4} />
      {/* behel belakang + jok panjang bertingkat */}
      <path d="M24 42 Q13 39 11 48" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <path d="M24 42 Q13 39 11 48" fill="none" stroke="#c9d1d8" strokeWidth={4} strokeLinecap="round" />
      <path d="M23 47 Q23 37 37 36.5 L52 36.5 Q56 36.5 58 40 L70 40 Q79 40 78.5 46.5 Q78 52 67 52 L34 52 Q23 52 23 47 Z"
        fill={warna2} {...garis} strokeWidth={5.5} />
      <ShadingBentuk varian="tegas" d="M23 47 Q23 37 37 36.5 L52 36.5 Q56 36.5 58 40 L70 40 Q79 40 78.5 46.5 Q78 52 67 52 L34 52 Q23 52 23 47 Z"
        kotak={{ x: 23, y: 36, w: 56, h: 16 }} tekstur="alur" shading={shading} grain={false} />
      <path d="M30 45 L72 45" stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" opacity={0.22} strokeDasharray="3 5" />
      {/* mesin + dek kaki */}
      <rect x={47} y={72} width={27} height={19} rx={7} fill="#8a8f98" {...garis} strokeWidth={5} />
      <circle cx={60} cy={82} r={7} fill="#6e8ca3" {...garis} strokeWidth={4} />
      <path d="M51 77 L70 77" stroke={INK} strokeWidth={3.5} opacity={0.4} strokeLinecap="round" />
      <rect x={58} y={85} width={26} height={8.5} rx={4.25} fill={warna2} {...garis} strokeWidth={4.5} />
      <path d="M64 89.25 L78 89.25" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
      {/* garpu depan + spakbor (roda depan tetap terlihat penuh) */}
      <path d="M95 90 L85 42" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M95 90 L85 42" stroke="#c9d1d8" strokeWidth={5.5} strokeLinecap="round" />
      <path d="M75 80 A21.5 21.5 0 0 1 113 77" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d="M75 80 A21.5 21.5 0 0 1 113 77" fill="none" stroke={warna} strokeWidth={6} strokeLinecap="round" />
      {/* tameng depan ramping + lampu + sein */}
      <path d="M78 78 Q76 48 84 35 Q88 29 95 32 Q105 37 104 54 Q103 70 95 78 Q86 82 78 78 Z"
        fill={warna} {...garis} strokeWidth={5.5} />
      <ShadingBentuk varian="tegas" d="M78 78 Q76 48 84 35 Q88 29 95 32 Q105 37 104 54 Q103 70 95 78 Q86 82 78 78 Z"
        kotak={{ x: 76, y: 29, w: 29, h: 53 }} tekstur="garis" kekuatanTekstur={0.8} shading={shading} jangkauan={0.5} grain={false} />
      <path d="M84 72 Q83 52 88 41" fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.65} />
      <ellipse cx={98} cy={45} rx={6.5} ry={9} fill="#f6d743" {...garis} strokeWidth={4.5} transform="rotate(14 98 45)" />
      <circle cx={101} cy={61} r={4.6} fill="#f28c28" {...garis} strokeWidth={3.5} />
      {/* setang + grip + spion */}
      <path d="M85 38 L79 26" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M79 26 Q70 20 60 22" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <path d="M79 26 Q70 20 60 22" fill="none" stroke="#8a8f98" strokeWidth={4.2} strokeLinecap="round" />
      <rect x={50} y={18.5} width={15} height={8.5} rx={4.25} fill={warna2} {...garis} strokeWidth={4}
        transform="rotate(9 57 23)" />
      <path d="M77 25 L70 11" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
      <ellipse cx={68} cy={9} rx={8} ry={5.6} fill="#a8dcf5" {...garis} strokeWidth={4.5} transform="rotate(-16 68 8.5)" />
      <path d="M63 6 L71 4.5" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" />
    </Ikon>
  );
};

// ---------------------------------------------------------------- uang, tanda, grafik

export const UangKoin: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#c98a12", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={110} rx={42} ry={6.5} shading={shading} opacity={0.26} />
    <circle cx={60} cy={60} r={48} fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M12 60 A48 48 0 1 0 108 60 A48 48 0 1 0 12 60 Z"
      kotak={{ x: 12, y: 12, w: 96, h: 96 }} tekstur="garis" kekuatanTekstur={0.5} shading={shading} jangkauan={0.48} />
    <circle cx={60} cy={60} r={37} fill="none" stroke={warna2} strokeWidth={5} strokeDasharray="4 7" strokeLinecap="round" />
    <text x={60} y={76} textAnchor="middle" fontFamily="'Poppins', sans-serif"
      fontWeight={800} fontSize={42} fill={warna2}>Rp</text>
    <path d="M30 34 Q38 24 50 20" fill="none" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.75} />
  </Ikon>
);

export const TandaTanya: KomponenIkon = ({ size, warna = "#f28c28", shading }) => (
  <Ikon size={size}>
    <BayanganSiluet shading={shading}>
      <GarisTebal d="M40 40 Q40 16 62 16 Q86 16 86 38 Q86 54 62 60 L62 76" warna={warna} tebal={15} />
      <circle cx={62} cy={98} r={10} fill={warna} />
    </BayanganSiluet>
    <GarisTebal d="M40 40 Q40 16 62 16 Q86 16 86 38 Q86 54 62 60 L62 76" warna={warna} tebal={15} />
    <GarisSorot varian="tegas" d="M38 34 Q42 20 58 18" shading={shading} lebar={5} opacity={0.55} />
    <circle cx={62} cy={98} r={10} fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

export const TandaSeru: KomponenIkon = ({ size, warna = "#e23b4e", shading }) => (
  <Ikon size={size}>
    <path d="M50 10 L72 10 L67 74 L55 74 Z" fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M50 10 L72 10 L67 74 L55 74 Z"
      kotak={{ x: 50, y: 10, w: 22, h: 64 }} tekstur="garis" shading={shading} grain={false} />
    <circle cx={61} cy={96} r={11} fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

export const Panah: KomponenIkon = ({ size, warna = "#2e9e5b", animasi, shading }) => {
  const geser = animasi === undefined ? 0 : Math.sin(animasi * Math.PI * 2) * 7;
  return (
    <Ikon size={size}>
      <g transform={`translate(${geser} 0)`}>
        <path d="M12 46 L62 46 L62 24 L108 60 L62 96 L62 74 L12 74 Z" fill={warna} {...garis} />
        <ShadingBentuk varian="tegas" d="M12 46 L62 46 L62 24 L108 60 L62 96 L62 74 L12 74 Z"
          kotak={{ x: 12, y: 24, w: 96, h: 72 }} tekstur="garis" shading={shading} grain={false} />
      </g>
    </Ikon>
  );
};

const SumbuGrafik: React.FC<{ warna2: string }> = ({ warna2 }) => (
  <g>
    <rect x={30} y={72} width={16} height={30} fill={warna2} opacity={0.5} />
    <rect x={54} y={56} width={16} height={46} fill={warna2} opacity={0.5} />
    <rect x={78} y={40} width={16} height={62} fill={warna2} opacity={0.5} />
    <path d="M16 12 L16 104 L108 104" fill="none" stroke={INK} strokeWidth={7}
      strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

export const GrafikNaik: KomponenIkon = ({ size, warna = "#2e9e5b", warna2 = "#a8dcf5", shading }) => (
  <Ikon size={size}>
    <SumbuGrafik warna2={warna2} />
    <BayanganSiluet shading={shading} dx={3} dy={4} opacity={0.26}>
      <GarisTebal d="M26 88 L50 64 L68 76 L96 34" warna={warna} tebal={9} />
    </BayanganSiluet>
    <GarisTebal d="M26 88 L50 64 L68 76 L96 34" warna={warna} tebal={9} />
    <GarisSorot varian="tegas" d="M30 82 L50 62" shading={shading} lebar={3.5} opacity={0.5} />
    <path d="M78 30 L100 28 L98 52 L86 38 Z" fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

export const GrafikTurun: KomponenIkon = ({ size, warna = "#e23b4e", warna2 = "#f5c6cc", shading }) => (
  <Ikon size={size}>
    <SumbuGrafik warna2={warna2} />
    <BayanganSiluet shading={shading} dx={3} dy={4} opacity={0.26}>
      <GarisTebal d="M26 30 L50 52 L68 42 L96 84" warna={warna} tebal={9} />
    </BayanganSiluet>
    <GarisTebal d="M26 30 L50 52 L68 42 L96 84" warna={warna} tebal={9} />
    <GarisSorot varian="tegas" d="M30 26 L50 46" shading={shading} lebar={3.5} opacity={0.5} />
    <path d="M80 88 L102 90 L98 66 L86 80 Z" fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

// ---------------------------------------------------------------- benda sehari-hari

export const Baterai: KomponenIkon = ({ size, warna = "#57c256", warna2 = "#ffffff", animasi, shading }) => {
  const level = Math.min(1, Math.max(0, animasi ?? 0.72));
  return (
    <Ikon size={size}>
      <rect x={94} y={48} width={12} height={24} rx={5} fill="#8a8f98" {...garis} strokeWidth={5} />
      <rect x={12} y={34} width={84} height={52} rx={12} fill={warna2} {...garis} />
      <rect x={19} y={41} width={70 * level} height={38} rx={7} fill={warna} />
      <ShadingBentuk varian="tegas" d="M12 46 Q12 34 24 34 L84 34 Q96 34 96 46 L96 74 Q96 86 84 86 L24 86 Q12 86 12 74 Z"
        kotak={{ x: 12, y: 34, w: 84, h: 52 }} tekstur="garis" kekuatanTekstur={0.8} shading={shading} jangkauan={0.4} grain={false} />
      <path d="M58 44 L44 64 L54 64 L50 78 L66 56 L55 56 Z" fill="#ffffff" {...garis} strokeWidth={4} />
    </Ikon>
  );
};

export const HP: KomponenIkon = ({ size, warna = "#33415e", warna2 = "#a8dcf5", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={114} rx={30} ry={5.5} shading={shading} opacity={0.24} />
    <rect x={36} y={8} width={48} height={104} rx={12} fill={warna} {...garis} />
    <rect x={43} y={20} width={34} height={76} rx={5} fill={warna2} />
    <ShadingBentuk varian="tegas" d="M36 20 Q36 8 48 8 L72 8 Q84 8 84 20 L84 100 Q84 112 72 112 L48 112 Q36 112 36 100 Z"
      kotak={{ x: 36, y: 8, w: 48, h: 104 }} tekstur="garis" shading={shading} jangkauan={0.4}
      kekuatanBayang={0.75} grain={false} />
    {/* gelembung chat di layar */}
    <path d="M50 34 L72 34 Q77 34 77 40 L77 52 Q77 58 72 58 L60 58 L50 68 L50 58 Q45 58 45 52 L45 40 Q45 34 50 34 Z"
      fill="#ffffff" {...garis} strokeWidth={4} />
    <circle cx={54} cy={46} r={3} fill={INK} />
    <circle cx={62} cy={46} r={3} fill={INK} />
    <circle cx={70} cy={46} r={3} fill={INK} />
    <rect x={52} y={102} width={16} height={5} rx={2.5} fill="#ffffff" />
  </Ikon>
);

export const Buku: KomponenIkon = ({ size, warna = "#1d6fd1", warna2 = "#e4572e", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={106} rx={48} ry={6.5} shading={shading} opacity={0.24} />
    {/* sampul belakang menyembul */}
    <path d="M60 30 Q38 16 14 22 L14 96 Q38 90 60 102 Q82 90 106 96 L106 22 Q82 16 60 30 Z"
      fill={warna} {...garis} />
    {/* halaman terbuka */}
    <path d="M60 38 Q42 26 22 30 L22 88 Q42 84 60 94 Q78 84 98 88 L98 30 Q78 26 60 38 Z"
      fill="#fff7e6" {...garis} strokeWidth={5} />
    <ShadingBentuk varian="tegas" d="M60 38 Q42 26 22 30 L22 88 Q42 84 60 94 Q78 84 98 88 L98 30 Q78 26 60 38 Z"
      kotak={{ x: 22, y: 26, w: 76, h: 68 }} kekuatanTekstur={0.5} shading={shading} jangkauan={0.42}
      kekuatanBayang={0.7} grain={false} />
    <path d="M60 38 L60 94" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    <g stroke="#b9c4cc" strokeWidth={5} strokeLinecap="round">
      <path d="M30 44 Q42 41 52 46" /><path d="M30 58 Q42 55 52 60" /><path d="M30 72 Q42 69 52 74" />
      <path d="M68 46 Q78 41 90 44" /><path d="M68 60 Q78 55 90 58" /><path d="M68 74 Q78 69 90 72" />
    </g>
    {/* pita pembatas */}
    <path d="M84 24 L84 52 L77 45 L70 52 L70 26 Q77 24 84 24 Z" fill={warna2} {...garis} strokeWidth={4} />
  </Ikon>
);

export const TasSekolah: KomponenIkon = ({ size, warna = "#1d6fd1", warna2 = "#f6c90e", shading }) => (
  <Ikon size={size}>
    <path d="M46 30 Q46 12 60 12 Q74 12 74 30" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M46 30 Q46 12 60 12 Q74 12 74 30" fill="none" stroke={warna} strokeWidth={6} strokeLinecap="round" />
    <BayanganTanah varian="tegas" cx={60} cy={112} rx={38} ry={6.5} shading={shading} />
    <rect x={28} y={28} width={64} height={82} rx={20} fill={warna} {...garis} />
    <ShadingBentuk varian="tegas" d="M28 48 Q28 28 48 28 L72 28 Q92 28 92 48 L92 90 Q92 110 72 110 L48 110 Q28 110 28 90 Z"
      kotak={{ x: 28, y: 28, w: 64, h: 82 }} tekstur="anyaman" kekuatanTekstur={0.75} shading={shading} />
    <path d="M28 52 Q60 40 92 52" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
    <rect x={42} y={66} width={36} height={34} rx={10} fill={warna2} {...garis} strokeWidth={5} />
    <path d="M42 80 L78 80" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    <circle cx={60} cy={80} r={4.5} fill="#ffffff" {...garis} strokeWidth={3.5} />
  </Ikon>
);


/** Fondasi beton: plat + strip kaki di tanah galian, besi tulangan mencuat. */
export const Fondasi: KomponenIkon = ({ size, warna = "#cfc8b8", warna2 = "#8a5a33", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={112} rx={52} ry={6.5} shading={shading} />
    <path d="M6 96 L114 96 L106 112 L14 112 Z" fill={warna2} {...garis} strokeWidth={5.5} />
    <rect x={16} y={66} width={88} height={20} rx={4} fill={warna} {...garis} strokeWidth={5.5} />
    <rect x={28} y={86} width={64} height={14} fill="#b8b0a0" {...garis} strokeWidth={5} />
    {[34, 60, 86].map((x) => (
      <g key={x} stroke="#6e7680" strokeWidth={5} strokeLinecap="round">
        <line x1={x - 5} y1={66} x2={x - 5} y2={30} /><line x1={x + 5} y1={66} x2={x + 5} y2={30} />
        <line x1={x - 5} y1={42} x2={x + 5} y2={42} />
      </g>
    ))}
    <path d="M22 74 L52 74" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.55} />
  </Ikon>
);

/** Rangka beton: dua kolom + balok atas, siluet rangka rumah belum berdinding. */
export const Rangka: KomponenIkon = ({ size, warna = "#cfc8b8", warna2 = "#a89f8d", shading }) => (
  <Ikon size={size}>
    <BayanganTanah varian="tegas" cx={60} cy={112} rx={50} ry={6.5} shading={shading} />
    <rect x={12} y={100} width={96} height={12} rx={4} fill={warna2} {...garis} strokeWidth={5} />
    <rect x={20} y={34} width={16} height={68} fill={warna} {...garis} strokeWidth={5.5} />
    <rect x={84} y={34} width={16} height={68} fill={warna} {...garis} strokeWidth={5.5} />
    <rect x={52} y={48} width={16} height={54} fill={warna} {...garis} strokeWidth={5} opacity={0.92} />
    <rect x={10} y={16} width={100} height={18} rx={4} fill={warna} {...garis} strokeWidth={5.5} />
    <path d="M16 24 L52 24" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.55} />
  </Ikon>
);

/** Rol cat: rol krem bertekstur cat, rangka kawat, gagang di bawah tengah
 *  (titik genggam SiBergerak [0.5, 0.82]). */
export const RolCat: KomponenIkon = ({ size, warna = "#f6c177", warna2 = "#1d6fd1", shading }) => (
  <Ikon size={size}>
    <rect x={18} y={14} width={84} height={34} rx={15} fill={warna} {...garis} strokeWidth={6} />
    {[34, 52, 70, 88].map((x) => (
      <path key={x} d={`M${x} 17 Q${x + 5} 31 ${x} 45`} fill="none" stroke="#d99a55" strokeWidth={4.5} opacity={0.8} />
    ))}
    <path d="M26 24 L58 24" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.6} />
    <path d="M102 31 L108 31 L108 58 L66 58" fill="none" stroke="#6e7680" strokeWidth={6} strokeLinecap="round" />
    <rect x={52} y={56} width={17} height={46} rx={8} fill={warna2} {...garis} strokeWidth={5.5} />
    <path d="M57 66 L57 92" stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" opacity={0.5} />
  </Ikon>
);

// ---------------------------------------------------------------- katalog

/** Daftar semua ikon untuk contact sheet / QA parent. */
export const IKON_KATALOG: { nama: string; komponen: KomponenIkon }[] = [
  { nama: "KeranAir", komponen: KeranAir },
  { nama: "Ember", komponen: Ember },
  { nama: "PompaAir", komponen: PompaAir },
  { nama: "Pipa", komponen: Pipa },
  { nama: "TetesAir", komponen: TetesAir },
  { nama: "Otak", komponen: Otak },
  { nama: "JamDinding", komponen: JamDinding },
  { nama: "Matahari", komponen: Matahari },
  { nama: "Bulan", komponen: Bulan },
  { nama: "Bintang", komponen: Bintang },
  { nama: "NasiPiring", komponen: NasiPiring },
  { nama: "Kopi", komponen: Kopi },
  { nama: "Motor", komponen: Motor },
  { nama: "Rumah", komponen: Rumah },
  { nama: "Bata", komponen: Bata },
  { nama: "Atap", komponen: Atap },
  { nama: "Fondasi", komponen: Fondasi },
  { nama: "Rangka", komponen: Rangka },
  { nama: "RolCat", komponen: RolCat },
  { nama: "Pohon", komponen: Pohon },
  { nama: "Daun", komponen: Daun },
  { nama: "UangKoin", komponen: UangKoin },
  { nama: "Hati", komponen: Hati },
  { nama: "TandaTanya", komponen: TandaTanya },
  { nama: "TandaSeru", komponen: TandaSeru },
  { nama: "Panah", komponen: Panah },
  { nama: "GrafikNaik", komponen: GrafikNaik },
  { nama: "GrafikTurun", komponen: GrafikTurun },
  { nama: "Baterai", komponen: Baterai },
  { nama: "HP", komponen: HP },
  { nama: "Buku", komponen: Buku },
  { nama: "TasSekolah", komponen: TasSekolah },
  { nama: "KeranjangPasar", komponen: KeranjangPasar },
  { nama: "HujanAwan", komponen: HujanAwan },
  { nama: "Api", komponen: Api },
  { nama: "Petir", komponen: Petir },
  { nama: "TidurZzz", komponen: TidurZzz },
  { nama: "Mata", komponen: Mata },
  { nama: "Telinga", komponen: Telinga },
  { nama: "Mulut", komponen: Mulut },
  { nama: "TanganIkon", komponen: TanganIkon },
];
