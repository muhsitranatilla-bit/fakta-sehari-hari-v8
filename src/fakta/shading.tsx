// Sistem shading ilustrasi bersama Fakta Sehari-hari (src/fakta/shading.tsx).
//
// Audit ketiga 2026-12-23: gaya library masih "flat-icon rapi tanpa shading
// ilustrasi" (ikon 6,5/10 vs Harinesia 8-9). File ini memberi satu bahasa
// cahaya yang sama untuk Si Penasaran, ikon, dan latar supaya terasa satu
// dunia, TANPA mengubah identitas/proporsi/pose Si v2 yang sudah disetujui.
//
// Audit shading 2026-12-23 18:34: shading Si terbukti, ikon/latar nyaris
// tak terlihat mata telanjang (mean abs diff ikon 3,04; latar 7,58) dan
// Harinesia menang di TEKSTUR permukaan, bukan gradient. Perbaikan v3
// (disetujui Sitran 19:35) karena itu menambah mode `varian="tegas"` untuk
// ikon + latar: terminator cel-shading yang terbaca, rim cahaya kiri-atas /
// rim bayang kanan-bawah mengikuti outline, dan tekstur permukaan
// parametrik per material (anyaman, alur, serat kayu, sisik genteng/daun,
// bata, garis metal/kaca, gelombang air, bintik organik). Mode bawaan
// `lembut` TIDAK berubah sama sekali — Si Penasaran (termasuk wajahnya)
// persis seperti yang sudah terbukti di audit.
//
// Bahasa cahayanya (cel-shading ilustrasi, bukan gradient AI generik):
//   - Satu arah cahaya tetap: dari KIRI-ATAS. Sisi kanan-bawah bentuk
//     menerima bayangan, sisi kiri-atas menerima sorotan hangat.
//   - Bayangan = bidang warna hangat-gelap tembus pandang dengan tepi
//     lembut (blur kecil), bentuk terminator melengkung mengikuti bentuk
//     (bukan sapuan gradient lurus menutupi seluruh objek).
//   - Sorotan = bidang putih-hangat tipis di kiri-atas + garis sorot
//     (rim) mengikuti tepi yang menghadap cahaya.
//   - Tekstur permukaan = pattern parametrik di-clip ke siluet bentuk,
//     dipilih sesuai material permukaan; tidak dipakai di wajah Si.
//   - Bayangan tanah = elips lembut bergeser ke kanan-bawah (menjauhi
//     cahaya kiri-atas), menempelkan objek ke lantai.
//
// Cara pakai prop di semua komponen library:
//   shading            default NYALA intensitas 1
//   shading={false}    mati total (tampilan flat lama persis)
//   shading={0.5}      intensitas setengah (0-1; di luar rentang di-clamp)
// Latar menyebarkan intensitasnya lewat KonteksShading, jadi helper latar
// (pot, kursi, kucing, lantai ubin) ikut mati/redup bersama latarnya;
// prop shading eksplisit di komponen selalu menang atas konteks.
//
// Helper warna parametrik: gelapkan()/terangkan()/campurWarna() menurunkan
// warna bayangan/sorotan dari warna dasar apa pun (hex #rgb/#rrggbb),
// supaya ikon yang diganti warnanya lewat props tetap ter-shading benar.
import React from "react";

/** Prop shading bersama: boolean nyala/mati atau intensitas 0-1. */
export type ShadingProp = boolean | number;

/**
 * Kekuatan bahasa cahaya. `lembut` (bawaan) = shading v1 yang terbukti di
 * Si Penasaran, jangan diubah. `tegas` = v3 untuk ikon + latar: cel
 * terminator + rim outline + tekstur permukaan, terlihat mata telanjang.
 */
export type VarianShading = "lembut" | "tegas";

/**
 * Tekstur permukaan parametrik (pattern di-clip siluet, ikut mati saat
 * shading={false}). Pilih sesuai material, bukan dekorasi acak:
 *   anyaman   keranjang/tikar/kain tas/spanduk/karung
 *   alur      rusuk vertikal: ember & tong plastik, jok, tirai/baju lipat
 *   serat     serat kayu bergelombang: pintu, rak, etalase, bingkai jam
 *   sisik     lengkung tumpang tindih: genteng, tajuk pohon, semak
 *   bata      pola bata: dinding rumah
 *   garis     garis diagonal halus: metal, kaca, keramik, cat motor
 *   gelombang riak air: tetes/permukaan air
 *   bintik    bintik organik: otak, kulit, tanah liat, dinding plester
 *   grain     grain titik kertas sangat halus (bawaan mode lembut)
 *   tidak     tanpa tekstur (mis. putih mata)
 */
export type TeksturPermukaan =
  | "anyaman" | "alur" | "serat" | "sisik" | "bata"
  | "garis" | "gelombang" | "bintik" | "grain" | "tidak";

/** Arah cahaya tunggal library: dari kiri-atas, bayangan jatuh kanan-bawah. */
export const ARAH_CAHAYA = {
  dari: "kiri-atas",
  /** vektor menuju cahaya */
  keCahaya: [-1, -1] as const,
  /** vektor jatuhnya bayangan tanah */
  bayanganJatuh: [1, 0.35] as const,
} as const;

/** Warna bayangan bersama: cokelat-ungu hangat (bukan hitam polos). */
export const WARNA_BAYANG = "#40283a";
/** Warna sorotan bersama: putih hangat kekuningan. */
export const WARNA_SOROT = "#fff3d9";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Normalisasi prop shading menjadi intensitas 0-1 (undefined = bawaan). */
export const intensitasShading = (shading?: ShadingProp, bawaan = 1): number => {
  if (shading === undefined) return clamp01(bawaan);
  if (typeof shading === "boolean") return shading ? 1 : 0;
  return clamp01(shading);
};

/**
 * Konteks intensitas shading. Latar memasang provider dengan intensitasnya;
 * komponen di dalamnya (helper latar) mengikuti. Di luar provider,
 * intensitas bawaan 1 (nyala) — Si/ikon berdiri sendiri tetap ter-shading.
 */
export const KonteksShading = React.createContext<number>(1);

export const PenyediaShading: React.FC<{ shading?: ShadingProp; children: React.ReactNode }> = ({
  shading, children,
}) => (
  <KonteksShading.Provider value={intensitasShading(shading)}>{children}</KonteksShading.Provider>
);

/**
 * Intensitas efektif komponen: prop eksplisit menang; tanpa prop ikut
 * konteks (latar); tanpa konteks = 1.
 */
export const useIntensitasShading = (shading?: ShadingProp): number => {
  const konteks = React.useContext(KonteksShading);
  return shading === undefined ? konteks : intensitasShading(shading);
};

// ------------------------------------------------------------------ warna

type RGB = [number, number, number];

const parseWarna = (warna: string): RGB | null => {
  const m = warna.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const hex = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
};

const keHex = ([r, g, b]: RGB): string =>
  "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

/** Campur dua warna hex; t=0 warna a penuh, t=1 warna b penuh. */
export const campurWarna = (a: string, b: string, t: number): string => {
  const ca = parseWarna(a);
  const cb = parseWarna(b);
  if (!ca || !cb) return a;
  const k = clamp01(t);
  return keHex([ca[0] + (cb[0] - ca[0]) * k, ca[1] + (cb[1] - ca[1]) * k, ca[2] + (cb[2] - ca[2]) * k]);
};

/**
 * Gelapkan warna dasar ke arah warna bayangan bersama (hangat), bukan ke
 * hitam — bayangan ilustrasi tetap berwarna. jumlah 0-1.
 */
export const gelapkan = (warna: string, jumlah = 0.35): string =>
  campurWarna(warna, WARNA_BAYANG, clamp01(jumlah) * 0.85);

/** Terangkan warna dasar ke arah sorotan hangat. jumlah 0-1. */
export const terangkan = (warna: string, jumlah = 0.35): string =>
  campurWarna(warna, WARNA_SOROT, clamp01(jumlah) * 0.8);

// -------------------------------------------------------------- komponen

const useIdAman = () => React.useId().replace(/[^a-zA-Z0-9]/g, "");

/** Resolusi intensitas komponen shading: prop shading > intensitas > konteks. */
const useS = (shading?: ShadingProp, intensitas?: number): number => {
  const konteks = React.useContext(KonteksShading);
  if (shading !== undefined) return intensitasShading(shading);
  if (intensitas !== undefined) return clamp01(intensitas);
  return konteks;
};

export interface Kotak {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Isi pattern satu tekstur permukaan. `t` = ukuran ubin pattern (satuan
 * viewBox pemanggil). Warna selalu pasangan bayang/sorot bersama supaya
 * tekstur menyatu dengan bahasa cahaya, bukan pola warna baru.
 */
const IsiTekstur: React.FC<{
  tekstur: TeksturPermukaan;
  t: number;
  warnaBayang: string;
  warnaSorot: string;
}> = ({ tekstur, t, warnaBayang, warnaSorot }) => {
  const gelap = warnaBayang;
  const terang = "#ffffff";
  switch (tekstur) {
    case "anyaman":
      return (
        <g>
          <rect x={0} y={0} width={t / 2} height={t / 2} fill={gelap} opacity={0.3} />
          <rect x={t / 2} y={t / 2} width={t / 2} height={t / 2} fill={gelap} opacity={0.3} />
          <rect x={t / 2} y={0} width={t / 2} height={t / 2} fill={terang} opacity={0.17} />
          <rect x={0} y={t / 2} width={t / 2} height={t / 2} fill={terang} opacity={0.17} />
          <path d={`M0 0 L${t} 0 M0 ${t / 2} L${t} ${t / 2} M0 0 L0 ${t} M${t / 2} 0 L${t / 2} ${t}`}
            stroke={gelap} strokeWidth={t * 0.07} opacity={0.38} />
        </g>
      );
    case "alur":
      return (
        <g>
          <rect x={0} y={0} width={t * 0.44} height={t} fill={gelap} opacity={0.3} />
          <rect x={t * 0.56} y={0} width={t * 0.13} height={t} fill={terang} opacity={0.38} />
          <rect x={t * 0.86} y={0} width={t * 0.06} height={t} fill={gelap} opacity={0.22} />
        </g>
      );
    case "serat":
      return (
        <g fill="none" strokeLinecap="round">
          <path d={`M0 ${t * 0.28} Q${t * 0.5} ${t * 0.08} ${t} ${t * 0.28} Q${t * 1.5} ${t * 0.48} ${t * 2} ${t * 0.28}`}
            stroke={gelap} strokeWidth={t * 0.09} opacity={0.36} />
          <path d={`M0 ${t * 0.74} Q${t * 0.5} ${t * 0.56} ${t} ${t * 0.74} Q${t * 1.5} ${t * 0.92} ${t * 2} ${t * 0.74}`}
            stroke={terang} strokeWidth={t * 0.07} opacity={0.3} />
          <circle cx={t * 1.45} cy={t * 0.5} r={t * 0.07} fill={gelap} opacity={0.3} stroke="none" />
        </g>
      );
    case "sisik":
      return (
        <g fill="none" strokeLinecap="round">
          <circle cx={0} cy={t} r={t * 0.52} stroke={gelap} strokeWidth={t * 0.1} opacity={0.4} />
          <circle cx={t} cy={t} r={t * 0.52} stroke={gelap} strokeWidth={t * 0.1} opacity={0.4} />
          <circle cx={t / 2} cy={t / 2} r={t * 0.52} stroke={gelap} strokeWidth={t * 0.1} opacity={0.4} />
          <circle cx={t / 2} cy={t / 2} r={t * 0.38} stroke={terang} strokeWidth={t * 0.06} opacity={0.28} />
        </g>
      );
    case "bata":
      return (
        <g stroke={gelap} strokeLinecap="round">
          <path d={`M0 ${t / 2} L${t * 2} ${t / 2} M0 ${t} L${t * 2} ${t}`}
            strokeWidth={t * 0.08} opacity={0.34} fill="none" />
          <path d={`M${t / 2} 0 L${t / 2} ${t / 2} M${t * 1.5} 0 L${t * 1.5} ${t / 2} M${t} ${t / 2} L${t} ${t} M0 ${t / 2} L0 ${t} M${t * 2} ${t / 2} L${t * 2} ${t}`}
            strokeWidth={t * 0.08} opacity={0.3} fill="none" />
          <rect x={t * 0.08} y={t * 0.08} width={t * 0.8} height={t * 0.14} fill={terang} opacity={0.16} stroke="none" />
        </g>
      );
    case "garis":
      return (
        <g strokeLinecap="round">
          <path d={`M${-t * 0.2} ${t} L${t * 0.8} 0`} stroke={gelap} strokeWidth={t * 0.1} opacity={0.32} />
          <path d={`M${t * 0.35} ${t} L${t * 1.35} 0`} stroke={terang} strokeWidth={t * 0.08} opacity={0.34} />
        </g>
      );
    case "gelombang":
      return (
        <g fill="none" strokeLinecap="round">
          <path d={`M0 ${t * 0.32} Q${t * 0.5} ${t * 0.02} ${t} ${t * 0.32} Q${t * 1.5} ${t * 0.62} ${t * 2} ${t * 0.32}`}
            stroke={terang} strokeWidth={t * 0.11} opacity={0.42} />
          <path d={`M0 ${t * 0.8} Q${t * 0.5} ${t * 0.52} ${t} ${t * 0.8} Q${t * 1.5} ${t * 1.08} ${t * 2} ${t * 0.8}`}
            stroke={gelap} strokeWidth={t * 0.09} opacity={0.3} />
        </g>
      );
    case "bintik":
      return (
        <g>
          <circle cx={t * 0.26} cy={t * 0.3} r={t * 0.11} fill={gelap} opacity={0.42} />
          <circle cx={t * 0.76} cy={t * 0.78} r={t * 0.09} fill={gelap} opacity={0.36} />
          <circle cx={t * 0.78} cy={t * 0.22} r={t * 0.07} fill={terang} opacity={0.4} />
          <circle cx={t * 0.3} cy={t * 0.82} r={t * 0.06} fill={terang} opacity={0.34} />
        </g>
      );
    default: // grain — titik kertas sangat halus (persis v1)
      return (
        <g>
          <circle cx={t * 0.28} cy={t * 0.3} r={t * 0.09} fill={gelap} opacity={0.16} />
          <circle cx={t * 0.74} cy={t * 0.78} r={t * 0.07} fill={terang} opacity={0.13} />
        </g>
      );
  }
};

/** Lebar ubin pattern: serat/bata/gelombang dua kali lebih lebar dari tinggi. */
const lebarUbin = (tekstur: TeksturPermukaan, t: number) =>
  tekstur === "serat" || tekstur === "bata" || tekstur === "gelombang" ? t * 2 : t;

/**
 * Shading di dalam satu siluet bentuk (path `d` + kotak pembatasnya):
 * bidang bayangan melengkung di kanan-bawah, sorotan hangat di kiri-atas,
 * tekstur permukaan — semuanya di-clip ke siluet, outline asli bentuk
 * tetap tegas karena lapisan ini digambar di dalam, bukan menimpa garis.
 * `jangkauan` 0-1 mengatur seberapa jauh bayangan masuk ke tengah bentuk
 * (kecil = hanya crescent tepi, untuk wajah; besar = volume penuh benda).
 *
 * varian="lembut" (bawaan, Si): persis shading v1.
 * varian="tegas" (ikon/latar v3): opacity bidang naik, terminator cel
 * bertepi lebih tegas, rim outline sorot kiri-atas -> bayang kanan-bawah,
 * dan tekstur permukaan selalu tampil (bawaan "bintik"; pilih `tekstur`
 * sesuai material, matikan dengan tekstur="tidak").
 */
export const ShadingBentuk: React.FC<{
  d: string;
  kotak: Kotak;
  intensitas?: number;
  /** alternatif intensitas: boolean/0-1, diteruskan apa adanya dari prop komponen */
  shading?: ShadingProp;
  /** "lembut" bawaan (Si) | "tegas" v3 ikon/latar */
  varian?: VarianShading;
  /** tekstur permukaan; tegas bawaan "bintik", lembut ikut `grain` */
  tekstur?: TeksturPermukaan;
  /** pengali opacity tekstur; default 1 (kulit/organ ~0,55-0,7) */
  kekuatanTekstur?: number;
  /** putaran pattern tekstur derajat; default 0 (garis sudah diagonal) */
  teksturSudut?: number;
  /** seberapa jauh bayangan/sorotan masuk; default 0.55 */
  jangkauan?: number;
  /** pengali opacity bayangan; default 1 */
  kekuatanBayang?: number;
  /** pengali opacity sorotan; default 1 */
  kekuatanSorot?: number;
  /** grain titik halus mode lembut; default true (tegas: pakai `tekstur`) */
  grain?: boolean;
  /** blur tepi bidang (satuan viewBox pemanggil); default skala dari kotak */
  blur?: number;
  warnaBayang?: string;
  warnaSorot?: string;
}> = ({
  d, kotak, intensitas, shading, varian = "lembut", tekstur, kekuatanTekstur = 1,
  teksturSudut = 0, jangkauan = 0.55, kekuatanBayang = 1, kekuatanSorot = 1,
  grain = true, blur, warnaBayang = WARNA_BAYANG, warnaSorot = WARNA_SOROT,
}) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  const tegas = varian === "tegas";
  const { x, y, w, h } = kotak;
  const b = blur ?? Math.max(1.2, Math.min(w, h) * 0.045);
  // Pusat bidang bayangan di luar kanan-bawah bentuk; jangkauan menggesernya
  // masuk. Terminator = lengkung elips, bukan garis gradient lurus.
  const bx = x + w * (1.38 - jangkauan * 0.58);
  const by = y + h * (1.42 - jangkauan * 0.62);
  const sx = x + w * (-0.38 + jangkauan * 0.38);
  const sy = y + h * (-0.42 + jangkauan * 0.4);
  const titik = Math.max(3, Math.min(w, h) * 0.09);
  // Tekstur efektif: eksplisit menang; tegas bawaan bintik; lembut grain lama.
  const teksturEfektif: TeksturPermukaan =
    tekstur ?? (tegas ? "bintik" : grain ? "grain" : "tidak");
  const t = teksturEfektif === "grain"
    ? titik
    : clamp(Math.min(w, h) * (teksturEfektif === "anyaman" || teksturEfektif === "sisik" ? 0.24 : 0.2), 8, 30);
  const rimLebar = clamp(Math.min(w, h) * 0.1, 3, 11);
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={`sh-clip-${id}`}>
          <path d={d} />
        </clipPath>
        <filter id={`sh-blur-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={b} />
        </filter>
        {tegas && (
          <>
            <filter id={`sh-blurcel-${id}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation={Math.max(0.6, b * 0.32)} />
            </filter>
            {/* rim outline: sorot di tepi kiri-atas memudar ke bayang kanan-bawah */}
            <linearGradient id={`sh-rim-${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={warnaSorot} stopOpacity={0.9} />
              <stop offset="38%" stopColor={warnaSorot} stopOpacity={0} />
              <stop offset="62%" stopColor={warnaBayang} stopOpacity={0} />
              <stop offset="100%" stopColor={warnaBayang} stopOpacity={0.85} />
            </linearGradient>
          </>
        )}
        {teksturEfektif !== "tidak" && (
          <pattern id={`sh-tekstur-${id}`} width={lebarUbin(teksturEfektif, t)} height={t}
            patternUnits="userSpaceOnUse"
            patternTransform={teksturEfektif === "grain" ? "rotate(24)" : teksturSudut ? `rotate(${teksturSudut})` : undefined}>
            <IsiTekstur tekstur={teksturEfektif} t={t} warnaBayang={warnaBayang} warnaSorot={warnaSorot} />
          </pattern>
        )}
      </defs>
      <g clipPath={`url(#sh-clip-${id})`}>
        <ellipse cx={sx} cy={sy} rx={w * 0.62} ry={h * 0.58} fill={warnaSorot}
          opacity={(tegas ? 0.34 : 0.22) * s * kekuatanSorot} filter={`url(#sh-blur-${id})`} />
        <ellipse cx={bx} cy={by} rx={w * 0.66} ry={h * 0.62} fill={warnaBayang}
          opacity={(tegas ? 0.44 : 0.28) * s * kekuatanBayang} filter={`url(#sh-blur-${id})`} />
        {/* inti bayangan lebih pekat menempel tepi kanan-bawah */}
        <ellipse cx={x + w * 1.06} cy={y + h * 1.08} rx={w * 0.46} ry={h * 0.44} fill={warnaBayang}
          opacity={(tegas ? 0.3 : 0.17) * s * kekuatanBayang} filter={`url(#sh-blur-${id})`} />
        {tegas && (
          <>
            {/* terminator cel: tepi lengkung terbaca, bayangan kanan-bawah */}
            <ellipse cx={x + w * (1.22 - jangkauan * 0.24)} cy={y + h * (0.92 - jangkauan * 0.1)}
              rx={w * 0.62} ry={h * 0.88} fill={warnaBayang}
              opacity={0.2 * s * kekuatanBayang} filter={`url(#sh-blurcel-${id})`} />
            <ellipse cx={x + w * (-0.16 + jangkauan * 0.14)} cy={y + h * (-0.18 + jangkauan * 0.12)}
              rx={w * 0.55} ry={h * 0.54} fill={warnaSorot}
              opacity={0.16 * s * kekuatanSorot} filter={`url(#sh-blurcel-${id})`} />
          </>
        )}
        {teksturEfektif !== "tidak" && (
          <rect x={x - w * 0.1} y={y - h * 0.1} width={w * 1.2} height={h * 1.2}
            fill={`url(#sh-tekstur-${id})`}
            opacity={(teksturEfektif === "grain" ? 0.42 : 0.62) * s * kekuatanTekstur} />
        )}
        {tegas && (
          <path d={d} fill="none" stroke={`url(#sh-rim-${id})`} strokeWidth={rimLebar}
            opacity={0.55 * s} />
        )}
      </g>
    </g>
  );
};

/**
 * Tekstur permukaan saja di dalam siluet (tanpa bidang bayang/sorot):
 * permukaan besar latar yang sudah punya shading bidang sendiri
 * (lantai ubin, dinding ubin, halaman rumput).
 */
export const TeksturBidang: React.FC<{
  d: string;
  kotak: Kotak;
  tekstur: TeksturPermukaan;
  intensitas?: number;
  shading?: ShadingProp;
  /** pengali opacity tekstur; default 1 */
  kekuatan?: number;
  teksturSudut?: number;
}> = ({ d, kotak, tekstur, intensitas, shading, kekuatan = 1, teksturSudut = 0 }) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0 || tekstur === "tidak") return null;
  const { x, y, w, h } = kotak;
  const t = clamp(Math.min(w, h) * 0.2, 8, 30);
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={`sh-tb-clip-${id}`}>
          <path d={d} />
        </clipPath>
        <pattern id={`sh-tb-${id}`} width={lebarUbin(tekstur, t)} height={t}
          patternUnits="userSpaceOnUse"
          patternTransform={teksturSudut ? `rotate(${teksturSudut})` : undefined}>
          <IsiTekstur tekstur={tekstur} t={t} warnaBayang={WARNA_BAYANG} warnaSorot={WARNA_SOROT} />
        </pattern>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#sh-tb-${id})`}
        opacity={0.62 * s * kekuatan} clipPath={`url(#sh-tb-clip-${id})`} />
    </g>
  );
};

/**
 * Bidang bayangan datar tembus pandang untuk permukaan besar (dinding sisi
 * kanan, bawah rak/atap, lantai): path bebas, tepi boleh lembut (blur).
 * varian="tegas" menaikkan opacity 1,75x (ikon/latar v3).
 */
export const BidangBayang: React.FC<{
  d: string;
  intensitas?: number;
  shading?: ShadingProp;
  varian?: VarianShading;
  opacity?: number;
  blur?: number;
  warna?: string;
}> = ({ d, intensitas, shading, varian = "lembut", opacity = 0.16, blur = 0, warna = WARNA_BAYANG }) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  const op = varian === "tegas" ? Math.min(0.5, opacity * 1.75) : opacity;
  return (
    <g pointerEvents="none">
      {blur > 0 && (
        <defs>
          <filter id={`sh-bb-${id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        </defs>
      )}
      <path d={d} fill={warna} opacity={op * s}
        filter={blur > 0 ? `url(#sh-bb-${id})` : undefined} />
    </g>
  );
};

/** Garis sorot (rim light) mengikuti tepi yang menghadap cahaya kiri-atas. */
export const GarisSorot: React.FC<{
  d: string;
  intensitas?: number;
  shading?: ShadingProp;
  varian?: VarianShading;
  lebar?: number;
  opacity?: number;
  warna?: string;
}> = ({ d, intensitas, shading, varian = "lembut", lebar = 5, opacity = 0.65, warna = "#ffffff" }) => {
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  const tegas = varian === "tegas";
  return (
    <path d={d} fill="none" stroke={warna} strokeWidth={tegas ? lebar * 1.2 : lebar} strokeLinecap="round"
      opacity={(tegas ? Math.min(0.95, opacity * 1.55) : opacity) * s} pointerEvents="none" />
  );
};

/**
 * Bayangan siluet geser untuk ikon garis (tanda tanya, grafik): salinan
 * anak digeser ke kanan-bawah (menjauhi cahaya kiri-atas) dan diwarnai
 * rata warna bayangan. Gambar SEBELUM bentuk aslinya.
 */
export const BayanganSiluet: React.FC<{
  intensitas?: number;
  shading?: ShadingProp;
  dx?: number;
  dy?: number;
  opacity?: number;
  children: React.ReactNode;
}> = ({ intensitas, shading, dx = 4, dy = 5, opacity = 0.3, children }) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  const [r, g, b] = parseWarna(WARNA_BAYANG) ?? [64, 40, 58];
  return (
    <g pointerEvents="none" opacity={opacity * s} transform={`translate(${dx} ${dy})`}>
      <defs>
        <filter id={`sh-siluet-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feColorMatrix type="matrix"
            values={`0 0 0 0 ${r / 255}  0 0 0 0 ${g / 255}  0 0 0 0 ${b / 255}  0 0 0 1 0`} />
        </filter>
      </defs>
      <g filter={`url(#sh-siluet-${id})`}>{children}</g>
    </g>
  );
};

/**
 * Bayangan tanah lembut: elips radial bergeser ke kanan (cahaya kiri-atas)
 * dengan inti kontak lebih gelap di bawah objek. Gambar SEBELUM objeknya.
 * varian="tegas" menaikkan opacity 1,4x (ikon/latar v3).
 */
export const BayanganTanah: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  intensitas?: number;
  shading?: ShadingProp;
  varian?: VarianShading;
  opacity?: number;
}> = ({ cx, cy, rx, ry, intensitas, shading, varian = "lembut", opacity = 0.32 }) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  const op = varian === "tegas" ? Math.min(0.6, opacity * 1.4) : opacity;
  const ryy = ry ?? rx * 0.22;
  const geser = rx * 0.16; // jatuh ke kanan, menjauhi cahaya kiri-atas
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`sh-tanah-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={WARNA_BAYANG} stopOpacity={0.9} />
          <stop offset="62%" stopColor={WARNA_BAYANG} stopOpacity={0.45} />
          <stop offset="100%" stopColor={WARNA_BAYANG} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx + geser} cy={cy} rx={rx} ry={ryy} fill={`url(#sh-tanah-${id})`} opacity={op * s} />
      <ellipse cx={cx + geser * 0.5} cy={cy} rx={rx * 0.55} ry={ryy * 0.62}
        fill={WARNA_BAYANG} opacity={op * 0.55 * s} />
    </g>
  );
};

/**
 * Lapisan cahaya satu frame penuh untuk latar (HTML overlay): sorotan
 * hangat dari pojok kiri-atas, berkas diagonal cahaya, gelap di
 * kanan-bawah. v3 diperkuat (audit: latar nyaris sama sebelum/sesudah)
 * tapi tetap di bawah karakter; `redup` latar digambar di atas lapisan ini.
 * Hanya dipakai latar, jadi penguatan di sini tidak menyentuh Si/ikon.
 */
export const LapisanCahayaFrame: React.FC<{ intensitas?: number }> = ({ intensitas = 1 }) => {
  const s = clamp01(intensitas);
  if (s <= 0) return null;
  return (
    <div
      style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background:
          `radial-gradient(ellipse 90% 55% at 12% -6%, rgba(255,243,217,${0.36 * s}) 0%, rgba(255,243,217,0) 62%),` +
          `linear-gradient(135deg, rgba(255,243,217,${0.14 * s}) 0%, rgba(255,243,217,0) 46%, rgba(64,40,58,${0.16 * s}) 100%),` +
          `radial-gradient(ellipse 95% 70% at 108% 112%, rgba(64,40,58,${0.34 * s}) 0%, rgba(64,40,58,0) 64%)`,
      }}
    />
  );
};

/** Grain kertas satu frame penuh (SVG pattern) untuk latar; v3 lebih terasa. */
export const GrainFrame: React.FC<{ lebar?: number; tinggi?: number; intensitas?: number }> = ({
  lebar = 720, tinggi = 1280, intensitas = 1,
}) => {
  const id = useIdAman();
  const s = clamp01(intensitas);
  if (s <= 0) return null;
  return (
    <svg viewBox={`0 0 ${lebar} ${tinggi}`} width={lebar} height={tinggi}
      style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <defs>
        <pattern id={`sh-grainframe-${id}`} width={8} height={8} patternUnits="userSpaceOnUse"
          patternTransform="rotate(24)">
          <circle cx={2.2} cy={2.5} r={0.95} fill={WARNA_BAYANG} opacity={0.16} />
          <circle cx={6} cy={6.2} r={0.75} fill="#ffffff" opacity={0.14} />
        </pattern>
      </defs>
      <rect x={0} y={0} width={lebar} height={tinggi} fill={`url(#sh-grainframe-${id})`} opacity={0.85 * s} />
    </svg>
  );
};
