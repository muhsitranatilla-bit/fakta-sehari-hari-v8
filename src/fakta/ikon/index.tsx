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
//            Pipa aliran mengalir.
import React from "react";

export interface IkonProps {
  size?: number;
  warna?: string;
  warna2?: string;
  animasi?: number;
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

export const KeranAir: KomponenIkon = ({ size, warna = "#9db8c9", warna2 = AIR, animasi }) => {
  const fase = animasi ?? 0.45;
  return (
    <Ikon size={size}>
      {/* pipa masuk dari kiri + flensa dinding */}
      <rect x={10} y={24} width={14} height={38} rx={5} fill={warna} {...garis} />
      <rect x={20} y={32} width={48} height={20} fill={warna} {...garis} />
      {/* badan keran turun + mulut keran melebar */}
      <rect x={56} y={30} width={24} height={42} rx={7} fill={warna} {...garis} />
      <path d="M52 70 L84 70 L79 86 L57 86 Z" fill={warna} {...garis} />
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

export const Ember: KomponenIkon = ({ size, warna = "#e4572e", warna2 = "#54b9e8" }) => (
  <Ikon size={size}>
    <path d="M36 40 Q60 4 84 40" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M36 40 Q60 4 84 40" fill="none" stroke="#8a8f98" strokeWidth={6} strokeLinecap="round" />
    <path d="M30 44 L90 44 L82 106 Q81 112 74 112 L46 112 Q39 112 38 106 Z" fill={warna} {...garis} />
    <ellipse cx={60} cy={44} rx={36} ry={11} fill={warna2} {...garis} />
    <ellipse cx={60} cy={44} rx={24} ry={6} fill="#a8dcf5" />
    <path d="M35 72 L85 72" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.55} />
  </Ikon>
);

export const PompaAir: KomponenIkon = ({ size, warna = "#2e9e5b", warna2 = AIR, animasi }) => {
  const fase = animasi ?? 0.4;
  return (
    <Ikon size={size}>
      {/* tuas panjang ke kanan atas */}
      <GarisTebal d="M60 44 L100 16" warna={warna} tebal={9} />
      <circle cx={102} cy={15} r={9} fill="#e4572e" {...garis} strokeWidth={5} />
      {/* corong keluar ke kiri */}
      <GarisTebal d="M56 58 L28 58 L28 76" warna={warna} tebal={11} />
      {/* badan pompa + alas */}
      <rect x={50} y={40} width={20} height={62} rx={6} fill={warna} {...garis} />
      <circle cx={60} cy={42} r={11} fill={warna} {...garis} />
      <rect x={36} y={100} width={48} height={12} rx={5} fill="#6e8ca3" {...garis} />
      <Tetes cx={28} cy={88 + fase * 16} r={8} warna={warna2} opacity={1 - fase * 0.35} />
    </Ikon>
  );
};

export const Pipa: KomponenIkon = ({ size, warna = "#9db8c9", warna2 = AIR, animasi }) => (
  <Ikon size={size}>
    <GarisTebal d="M18 36 L72 36 Q90 36 90 54 L90 100" warna={warna} tebal={22} />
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

export const TetesAir: KomponenIkon = ({ size, warna = AIR, warna2 = "#a8dcf5" }) => (
  <Ikon size={size}>
    <Tetes cx={60} cy={62} r={40} warna={warna} />
    <path d="M42 66 Q40 84 52 92" fill="none" stroke={warna2} strokeWidth={8} strokeLinecap="round" />
  </Ikon>
);

export const NasiPiring: KomponenIkon = ({ size, warna = "#ffffff", warna2 = "#1d6fd1" }) => (
  <Ikon size={size}>
    {/* gunungan nasi */}
    <path d="M24 92 Q18 62 36 54 Q40 36 58 38 Q72 26 84 40 Q100 48 96 92 Z" fill={warna} {...garis} />
    <g stroke="#c9c2b4" strokeWidth={5} strokeLinecap="round">
      <path d="M44 66 L54 62" /><path d="M62 56 L72 60" /><path d="M52 78 L62 74" /><path d="M72 76 L82 72" />
    </g>
    {/* sambal/lauk di puncak */}
    <circle cx={82} cy={80} r={10} fill="#e4572e" {...garis} strokeWidth={5} />
    {/* piring */}
    <path d="M12 92 L108 92 L97 108 Q60 117 23 108 Z" fill={warna2} {...garis} />
  </Ikon>
);

export const Kopi: KomponenIkon = ({ size, warna = "#6b3f22", warna2 = "#f3e2c7", animasi }) => {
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
      <path d="M28 46 L82 46 L78 104 Q77 110 70 110 L40 110 Q33 110 32 104 Z" fill={warna} {...garis} />
      <ellipse cx={55} cy={46} rx={27} ry={8} fill={warna2} {...garis} strokeWidth={5} />
      <path d="M40 60 L42 98" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.4} />
    </Ikon>
  );
};

export const KeranjangPasar: KomponenIkon = ({ size, warna = "#c98a4b", warna2 = "#2e9e5b" }) => (
  <Ikon size={size}>
    {/* gagang + sayuran menyembul */}
    <path d="M38 44 Q60 8 82 44" fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
    <path d="M38 44 Q60 8 82 44" fill="none" stroke="#8a5a33" strokeWidth={5.5} strokeLinecap="round" />
    <circle cx={42} cy={40} r={13} fill={warna2} {...garis} strokeWidth={5} />
    <circle cx={62} cy={34} r={14} fill="#57c256" {...garis} strokeWidth={5} />
    <path d="M78 44 L92 18 L100 26 L86 48 Z" fill="#f28c28" {...garis} strokeWidth={5} />
    <path d="M92 18 Q96 8 104 8 M92 18 Q88 8 82 8" stroke={warna2} strokeWidth={6} fill="none" strokeLinecap="round" />
    {/* badan keranjang anyaman */}
    <path d="M22 52 L98 52 L90 106 Q89 112 82 112 L38 112 Q31 112 30 106 Z" fill={warna} {...garis} />
    <rect x={16} y={44} width={88} height={14} rx={7} fill="#a96f35" {...garis} />
    <g stroke="#8a5a33" strokeWidth={5} strokeLinecap="round">
      <path d="M28 76 L92 76" /><path d="M31 94 L89 94" />
      <path d="M44 60 L46 110" /><path d="M60 60 L60 110" /><path d="M76 60 L74 110" />
    </g>
  </Ikon>
);

// ---------------------------------------------------------------- tubuh

export const Otak: KomponenIkon = ({ size, warna = "#f0a3ab", warna2 = "#c96a74" }) => (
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

export const Mata: KomponenIkon = ({ size, warna = "#6b3f22", warna2 = "#ffffff", animasi }) => {
  const lirik = animasi === undefined ? 0 : Math.sin(animasi * Math.PI * 2) * 10;
  return (
    <Ikon size={size}>
      <g stroke={INK} strokeWidth={7} strokeLinecap="round">
        <path d="M28 34 L20 20" /><path d="M60 26 L60 10" /><path d="M92 34 L100 20" />
      </g>
      <path d="M10 62 Q60 16 110 62 Q60 104 10 62 Z" fill={warna2} {...garis} />
      <circle cx={60 + lirik} cy={60} r={21} fill={warna} {...garis} strokeWidth={5} />
      <circle cx={60 + lirik} cy={60} r={10} fill={INK} />
      <circle cx={66 + lirik} cy={53} r={4.5} fill="#ffffff" />
    </Ikon>
  );
};

export const Telinga: KomponenIkon = ({ size, warna = KULIT, warna2 = "#d98a5f" }) => (
  <Ikon size={size}>
    <path d="M66 12 Q98 14 100 48 Q101 72 84 86 Q76 110 56 108 Q38 106 40 86
             Q42 72 34 58 Q26 42 38 30 Q46 14 66 12 Z" fill={warna} {...garis} />
    <g stroke={warna2} strokeWidth={6} fill="none" strokeLinecap="round">
      <path d="M62 34 Q82 36 80 56 Q78 70 64 74" />
      <path d="M56 52 Q66 50 66 62 Q66 72 56 74" />
    </g>
  </Ikon>
);

export const Mulut: KomponenIkon = ({ size, warna = "#8a3b2e", warna2 = "#f28ba0" }) => (
  <Ikon size={size}>
    {/* bibir */}
    <path d="M12 56 Q36 30 52 44 Q60 38 68 44 Q84 30 108 56 Q92 94 60 96 Q28 94 12 56 Z"
      fill="#e4576e" {...garis} />
    {/* rongga mulut terbuka: gigi atas + lidah */}
    <path d="M26 58 Q60 46 94 58 Q86 86 60 87 Q34 86 26 58 Z" fill={warna} {...garis} strokeWidth={5} />
    <path d="M32 57 Q60 49 88 57 Q86 68 76 68 L44 68 Q34 68 32 57 Z" fill="#ffffff" />
    <ellipse cx={60} cy={82} rx={17} ry={8} fill={warna2} />
  </Ikon>
);

export const TanganIkon: KomponenIkon = ({ size, warna = KULIT, warna2 = "#d98a5f" }) => (
  <Ikon size={size}>
    {/* empat jari */}
    {[
      { x: 34, y: 16, h: 46 }, { x: 52, y: 8, h: 54 },
      { x: 70, y: 12, h: 50 }, { x: 87, y: 24, h: 40 },
    ].map((j) => (
      <rect key={j.x} x={j.x} y={j.y} width={16} height={j.h} rx={8} fill={warna} {...garis} strokeWidth={5.5} />
    ))}
    {/* ibu jari menyamping */}
    <rect x={15} y={54} width={17} height={46} rx={8.5} fill={warna} {...garis} strokeWidth={5.5}
      transform="rotate(34 24 77)" />
    {/* telapak */}
    <rect x={30} y={52} width={72} height={60} rx={16} fill={warna} {...garis} />
    <g stroke={warna2} strokeWidth={5} fill="none" strokeLinecap="round">
      <path d="M46 80 Q62 72 78 80" /><path d="M48 96 Q64 90 80 96" />
    </g>
  </Ikon>
);

export const Hati: KomponenIkon = ({ size, warna = "#e23b4e", warna2 = "#ff8fa0" }) => (
  <Ikon size={size}>
    <path d="M60 106 Q14 72 14 42 Q14 16 40 16 Q54 16 60 30 Q66 16 80 16 Q106 16 106 42 Q106 72 60 106 Z"
      fill={warna} {...garis} />
    <path d="M32 34 Q28 48 36 58" fill="none" stroke={warna2} strokeWidth={8} strokeLinecap="round" />
  </Ikon>
);

// ---------------------------------------------------------------- waktu & alam

export const JamDinding: KomponenIkon = ({ size, warna = "#fff7e6", warna2 = "#e4572e", animasi }) => {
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
      <circle cx={60} cy={60} r={48} fill={warna2} {...garis} />
      <circle cx={60} cy={60} r={39} fill={warna} {...garis} strokeWidth={5} />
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

export const Matahari: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#f28c28", animasi }) => (
  <Ikon size={size}>
    <g transform={`rotate(${(animasi ?? 0) * 45} 60 60)`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const rad = (a * Math.PI) / 180;
        const x1 = 60 + Math.cos(rad) * 34, y1 = 60 + Math.sin(rad) * 34;
        const x2 = 60 + Math.cos(rad) * 50, y2 = 60 + Math.sin(rad) * 50;
        return (
          <g key={a} strokeLinecap="round">
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={14} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={warna2} strokeWidth={7} />
          </g>
        );
      })}
    </g>
    <circle cx={60} cy={60} r={27} fill={warna} {...garis} />
    <circle cx={51} cy={56} r={4} fill={INK} />
    <circle cx={69} cy={56} r={4} fill={INK} />
    <path d="M50 66 Q60 74 70 66" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
  </Ikon>
);

const BintangKecil: React.FC<{ cx: number; cy: number; r: number; warna: string }> = ({ cx, cy, r, warna }) => (
  <path d={`M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28}
            L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`}
    fill={warna} {...garis} strokeWidth={4.5} />
);

export const Bulan: KomponenIkon = ({ size, warna = "#f6d743", warna2 = "#f2a71b" }) => (
  <Ikon size={size}>
    <path d="M80 12 A50 50 0 1 0 80 108 A40 40 0 1 1 80 12 Z" fill={warna} {...garis} />
    <BintangKecil cx={92} cy={34} r={13} warna={warna2} />
    <BintangKecil cx={102} cy={66} r={9} warna={warna2} />
  </Ikon>
);

export const Bintang: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#f28c28" }) => (
  <Ikon size={size}>
    <path d="M60 8 L74 44 L112 46 L82 70 L92 108 L60 86 L28 108 L38 70 L8 46 L46 44 Z"
      fill={warna} {...garis} />
    <path d="M60 8 L74 44 L112 46 L82 70 L92 108 L60 86 Z" fill={warna2} opacity={0.45} />
  </Ikon>
);

export const HujanAwan: KomponenIkon = ({ size, warna = "#aebfd0", warna2 = AIR, animasi }) => {
  const fase = animasi ?? 0.35;
  return (
    <Ikon size={size}>
      <path d="M34 66 Q12 66 14 48 Q16 32 34 30 Q40 12 60 13 Q80 12 88 28 Q106 30 105 48 Q104 66 84 66 Z"
        fill={warna} {...garis} />
      <g stroke={warna2} strokeWidth={8} strokeLinecap="round"
        transform={`translate(0 ${fase * 12})`} opacity={1 - fase * 0.45}>
        <path d="M36 78 L30 94" /><path d="M60 78 L54 94" /><path d="M84 78 L78 94" />
      </g>
    </Ikon>
  );
};

export const Api: KomponenIkon = ({ size, warna = "#f2681c", warna2 = "#f6c90e", animasi }) => {
  const jilat = animasi === undefined ? 1 : 1 + Math.sin(animasi * Math.PI * 2) * 0.06;
  return (
    <Ikon size={size}>
      <g transform={`translate(60 108) scale(1 ${jilat}) translate(-60 -108)`}>
        <path d="M60 6 Q66 30 84 44 Q102 60 96 84 Q90 108 60 108 Q30 108 24 84
                 Q19 64 34 50 Q32 66 44 72 Q40 44 60 6 Z" fill={warna} {...garis} />
        <path d="M60 52 Q74 68 72 86 Q70 102 58 102 Q44 102 43 86 Q42 70 54 62 Q52 74 60 78 Q56 64 60 52 Z"
          fill={warna2} {...garis} strokeWidth={5} />
      </g>
    </Ikon>
  );
};

export const Petir: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#f28c28" }) => (
  <Ikon size={size}>
    <path d="M70 6 L26 68 L52 68 L42 114 L94 48 L66 48 Z" fill={warna} {...garis} />
    <path d="M70 6 L26 68 L52 68 L58 44 L66 48 L94 48 Z" fill={warna2} opacity={0.4} />
  </Ikon>
);

export const TidurZzz: KomponenIkon = ({ size, warna = "#5b7fb8", warna2 = "#f6d743", animasi }) => {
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
      {z(46, 64, 18, 0.75)}
      {z(64, 40, 24, 0.9)}
      {z(82, 14, 22, 1)}
    </Ikon>
  );
};

export const Pohon: KomponenIkon = ({ size, warna = "#2e9e5b", warna2 = "#8a5a33" }) => (
  <Ikon size={size}>
    <ellipse cx={60} cy={110} rx={38} ry={8} fill="#57c256" {...garis} strokeWidth={5} />
    <path d="M52 108 L56 68 L64 68 L68 108 Z" fill={warna2} {...garis} strokeWidth={5} />
    <path d="M60 78 L42 62 M60 74 L78 58" stroke={warna2} strokeWidth={9} strokeLinecap="round" />
    <path d="M60 8 Q78 8 84 24 Q102 28 100 46 Q112 58 100 70 Q96 86 78 84 Q68 96 52 88
             Q34 92 28 76 Q12 70 18 52 Q8 38 22 28 Q26 12 44 14 Q50 6 60 8 Z" fill={warna} {...garis} />
    <circle cx={42} cy={44} r={6.5} fill="#e23b4e" {...garis} strokeWidth={4} />
    <circle cx={74} cy={34} r={6.5} fill="#e23b4e" {...garis} strokeWidth={4} />
    <circle cx={66} cy={66} r={6.5} fill="#e23b4e" {...garis} strokeWidth={4} />
  </Ikon>
);

export const Daun: KomponenIkon = ({ size, warna = "#57c256", warna2 = "#2e9e5b" }) => (
  <Ikon size={size}>
    <path d="M102 14 Q104 78 48 100 Q22 108 14 102 Q16 44 66 24 Q88 15 102 14 Z" fill={warna} {...garis} />
    <path d="M20 98 Q52 62 94 24" fill="none" stroke={warna2} strokeWidth={6} strokeLinecap="round" />
    <path d="M20 98 Q12 108 8 112" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
  </Ikon>
);

// ---------------------------------------------------------------- rumah & kendaraan

export const Rumah: KomponenIkon = ({ size, warna = "#fff3d6", warna2 = "#c85a3a" }) => (
  <Ikon size={size}>
    <rect x={82} y={22} width={14} height={26} fill="#a96f35" {...garis} strokeWidth={5} />
    <rect x={30} y={56} width={60} height={52} fill={warna} {...garis} />
    <path d="M60 12 L112 58 L96 58 L60 28 L24 58 L8 58 Z" fill={warna2} {...garis} />
    <rect x={50} y={76} width={20} height={32} rx={3} fill="#8a5a33" {...garis} strokeWidth={5} />
    <circle cx={65} cy={93} r={3} fill="#f6c90e" />
    <rect x={74} y={64} width={12} height={12} fill="#a8dcf5" {...garis} strokeWidth={4} />
    <rect x={34} y={64} width={12} height={12} fill="#a8dcf5" {...garis} strokeWidth={4} />
  </Ikon>
);

export const Atap: KomponenIkon = ({ size, warna = "#c85a3a", warna2 = "#a8432a" }) => (
  <Ikon size={size}>
    <path d="M60 14 L112 66 L92 66 L60 36 L28 66 L8 66 Z" fill={warna} {...garis} />
    <g stroke={warna2} strokeWidth={5} fill="none" strokeLinecap="round">
      <path d="M38 52 Q46 58 54 52" /><path d="M66 52 Q74 58 82 52" />
      <path d="M50 38 Q57 44 64 38" />
    </g>
    <g fill={warna2} {...garis} strokeWidth={4.5}>
      <circle cx={24} cy={70} r={9} /><circle cx={42} cy={70} r={9} /><circle cx={60} cy={70} r={9} />
      <circle cx={78} cy={70} r={9} /><circle cx={96} cy={70} r={9} />
    </g>
    <rect x={24} y={84} width={72} height={13} rx={5} fill="#8a5a33" {...garis} />
  </Ikon>
);

export const Bata: KomponenIkon = ({ size, warna = "#c85a3a", warna2 = "#e8dcc8" }) => {
  const bata = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={52} height={26} rx={5} fill={warna} {...garis} strokeWidth={5.5} />
      <path d={`M${x + 8} ${y + 8} L${x + 26} ${y + 8}`} stroke={warna2} strokeWidth={5} strokeLinecap="round" opacity={0.7} />
    </g>
  );
  return (
    <Ikon size={size}>
      {bata(34, 22)}
      {bata(8, 52)}
      {bata(60, 52)}
      {bata(34, 82)}
    </Ikon>
  );
};

export const Motor: KomponenIkon = ({ size, warna = "#e4572e", warna2 = "#33415e" }) => (
  <Ikon size={size}>
    {/* roda */}
    {[28, 94].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy={90} r={17} fill="#ffffff" stroke={INK} strokeWidth={9} />
        <circle cx={cx} cy={90} r={6} fill="#8a8f98" {...garis} strokeWidth={4} />
      </g>
    ))}
    {/* bodi belakang + jok panjang (matic/bebek Indonesia) */}
    <path d="M16 82 Q12 54 38 50 L62 50 Q70 50 70 60 L66 74 Q64 84 52 84 L34 84 Q20 90 16 82 Z"
      fill={warna} {...garis} strokeWidth={5.5} />
    <path d="M28 50 Q30 40 44 40 L66 40 Q74 40 73 48 Q72 54 62 54 L38 54 Q28 56 28 50 Z"
      fill={warna2} {...garis} strokeWidth={5.5} />
    {/* dek kaki + tameng depan */}
    <path d="M64 84 L84 84" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M64 84 L84 84" stroke="#8a8f98" strokeWidth={6} strokeLinecap="round" />
    <path d="M80 34 Q98 42 96 66 Q95 84 84 88 L76 88 Q72 60 80 34 Z" fill={warna} {...garis} strokeWidth={5.5} />
    {/* setang + lampu */}
    <path d="M82 36 L74 22 L62 20" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M82 36 L74 22 L62 20" fill="none" stroke="#8a8f98" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={90} cy={48} r={8} fill="#f6d743" {...garis} strokeWidth={5} />
    {/* knalpot */}
    <path d="M52 98 L24 102" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M52 98 L24 102" stroke="#c9d1d8" strokeWidth={6} strokeLinecap="round" />
  </Ikon>
);

// ---------------------------------------------------------------- uang, tanda, grafik

export const UangKoin: KomponenIkon = ({ size, warna = "#f6c90e", warna2 = "#c98a12" }) => (
  <Ikon size={size}>
    <circle cx={60} cy={60} r={48} fill={warna} {...garis} />
    <circle cx={60} cy={60} r={37} fill="none" stroke={warna2} strokeWidth={5} strokeDasharray="4 7" strokeLinecap="round" />
    <text x={60} y={76} textAnchor="middle" fontFamily="'Poppins', sans-serif"
      fontWeight={800} fontSize={42} fill={warna2}>Rp</text>
    <path d="M30 34 Q38 24 50 20" fill="none" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.75} />
  </Ikon>
);

export const TandaTanya: KomponenIkon = ({ size, warna = "#f28c28" }) => (
  <Ikon size={size}>
    <GarisTebal d="M40 40 Q40 16 62 16 Q86 16 86 38 Q86 54 62 60 L62 76" warna={warna} tebal={15} />
    <circle cx={62} cy={98} r={10} fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

export const TandaSeru: KomponenIkon = ({ size, warna = "#e23b4e" }) => (
  <Ikon size={size}>
    <path d="M50 10 L72 10 L67 74 L55 74 Z" fill={warna} {...garis} />
    <circle cx={61} cy={96} r={11} fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

export const Panah: KomponenIkon = ({ size, warna = "#2e9e5b", animasi }) => {
  const geser = animasi === undefined ? 0 : Math.sin(animasi * Math.PI * 2) * 7;
  return (
    <Ikon size={size}>
      <g transform={`translate(${geser} 0)`}>
        <path d="M12 46 L62 46 L62 24 L108 60 L62 96 L62 74 L12 74 Z" fill={warna} {...garis} />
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

export const GrafikNaik: KomponenIkon = ({ size, warna = "#2e9e5b", warna2 = "#a8dcf5" }) => (
  <Ikon size={size}>
    <SumbuGrafik warna2={warna2} />
    <GarisTebal d="M26 88 L50 64 L68 76 L96 34" warna={warna} tebal={9} />
    <path d="M78 30 L100 28 L98 52 L86 38 Z" fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

export const GrafikTurun: KomponenIkon = ({ size, warna = "#e23b4e", warna2 = "#f5c6cc" }) => (
  <Ikon size={size}>
    <SumbuGrafik warna2={warna2} />
    <GarisTebal d="M26 30 L50 52 L68 42 L96 84" warna={warna} tebal={9} />
    <path d="M80 88 L102 90 L98 66 L86 80 Z" fill={warna} {...garis} strokeWidth={5} />
  </Ikon>
);

// ---------------------------------------------------------------- benda sehari-hari

export const Baterai: KomponenIkon = ({ size, warna = "#57c256", warna2 = "#ffffff", animasi }) => {
  const level = Math.min(1, Math.max(0, animasi ?? 0.72));
  return (
    <Ikon size={size}>
      <rect x={94} y={48} width={12} height={24} rx={5} fill="#8a8f98" {...garis} strokeWidth={5} />
      <rect x={12} y={34} width={84} height={52} rx={12} fill={warna2} {...garis} />
      <rect x={19} y={41} width={70 * level} height={38} rx={7} fill={warna} />
      <path d="M58 44 L44 64 L54 64 L50 78 L66 56 L55 56 Z" fill="#ffffff" {...garis} strokeWidth={4} />
    </Ikon>
  );
};

export const HP: KomponenIkon = ({ size, warna = "#33415e", warna2 = "#a8dcf5" }) => (
  <Ikon size={size}>
    <rect x={36} y={8} width={48} height={104} rx={12} fill={warna} {...garis} />
    <rect x={43} y={20} width={34} height={76} rx={5} fill={warna2} />
    {/* gelembung chat di layar */}
    <path d="M50 34 L72 34 Q77 34 77 40 L77 52 Q77 58 72 58 L60 58 L50 68 L50 58 Q45 58 45 52 L45 40 Q45 34 50 34 Z"
      fill="#ffffff" {...garis} strokeWidth={4} />
    <circle cx={54} cy={46} r={3} fill={INK} />
    <circle cx={62} cy={46} r={3} fill={INK} />
    <circle cx={70} cy={46} r={3} fill={INK} />
    <rect x={52} y={102} width={16} height={5} rx={2.5} fill="#ffffff" />
  </Ikon>
);

export const Buku: KomponenIkon = ({ size, warna = "#1d6fd1", warna2 = "#e4572e" }) => (
  <Ikon size={size}>
    {/* sampul belakang menyembul */}
    <path d="M60 30 Q38 16 14 22 L14 96 Q38 90 60 102 Q82 90 106 96 L106 22 Q82 16 60 30 Z"
      fill={warna} {...garis} />
    {/* halaman terbuka */}
    <path d="M60 38 Q42 26 22 30 L22 88 Q42 84 60 94 Q78 84 98 88 L98 30 Q78 26 60 38 Z"
      fill="#fff7e6" {...garis} strokeWidth={5} />
    <path d="M60 38 L60 94" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    <g stroke="#b9c4cc" strokeWidth={5} strokeLinecap="round">
      <path d="M30 44 Q42 41 52 46" /><path d="M30 58 Q42 55 52 60" /><path d="M30 72 Q42 69 52 74" />
      <path d="M68 46 Q78 41 90 44" /><path d="M68 60 Q78 55 90 58" /><path d="M68 74 Q78 69 90 72" />
    </g>
    {/* pita pembatas */}
    <path d="M84 24 L84 52 L77 45 L70 52 L70 26 Q77 24 84 24 Z" fill={warna2} {...garis} strokeWidth={4} />
  </Ikon>
);

export const TasSekolah: KomponenIkon = ({ size, warna = "#1d6fd1", warna2 = "#f6c90e" }) => (
  <Ikon size={size}>
    <path d="M46 30 Q46 12 60 12 Q74 12 74 30" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
    <path d="M46 30 Q46 12 60 12 Q74 12 74 30" fill="none" stroke={warna} strokeWidth={6} strokeLinecap="round" />
    <rect x={28} y={28} width={64} height={82} rx={20} fill={warna} {...garis} />
    <path d="M28 52 Q60 40 92 52" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
    <rect x={42} y={66} width={36} height={34} rx={10} fill={warna2} {...garis} strokeWidth={5} />
    <path d="M42 80 L78 80" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    <circle cx={60} cy={80} r={4.5} fill="#ffffff" {...garis} strokeWidth={3.5} />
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
