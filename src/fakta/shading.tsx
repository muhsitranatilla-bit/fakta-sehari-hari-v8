// Sistem shading ilustrasi bersama Fakta Sehari-hari (src/fakta/shading.tsx).
//
// Audit ketiga 2026-12-23: gaya library masih "flat-icon rapi tanpa shading
// ilustrasi" (ikon 6,5/10 vs Harinesia 8-9). File ini memberi satu bahasa
// cahaya yang sama untuk Si Penasaran, ikon, dan latar supaya terasa satu
// dunia, TANPA mengubah identitas/proporsi/pose Si v2 yang sudah disetujui.
//
// Bahasa cahayanya (cel-shading ilustrasi, bukan gradient AI generik):
//   - Satu arah cahaya tetap: dari KIRI-ATAS. Sisi kanan-bawah bentuk
//     menerima bayangan, sisi kiri-atas menerima sorotan hangat.
//   - Bayangan = bidang warna hangat-gelap tembus pandang dengan tepi
//     lembut (blur kecil), bentuk terminator melengkung mengikuti bentuk
//     (bukan sapuan gradient lurus menutupi seluruh objek).
//   - Sorotan = bidang putih-hangat tipis di kiri-atas + garis sorot
//     (rim) mengikuti tepi yang menghadap cahaya.
//   - Tekstur halus = grain titik sangat tipis (pattern), memberi rasa
//     kertas/ilustrasi, tidak mengotori wajah (tidak dipakai di wajah).
//   - Bayangan tanah = elips lembut bergeser ke kanan-bawah (menjauhi
//     cahaya kiri-atas), menempelkan objek ke lantai.
//
// Cara pakai prop di semua komponen library:
//   shading            default NYALA intensitas 1
//   shading={false}    mati total (tampilan flat lama, untuk perbandingan)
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
 * Shading di dalam satu siluet bentuk (path `d` + kotak pembatasnya):
 * bidang bayangan melengkung di kanan-bawah, sorotan hangat di kiri-atas,
 * grain halus opsional — semuanya di-clip ke siluet, outline asli bentuk
 * tetap tegas karena lapisan ini digambar di dalam, bukan menimpa garis.
 * `jangkauan` 0-1 mengatur seberapa jauh bayangan masuk ke tengah bentuk
 * (kecil = hanya crescent tepi, untuk wajah; besar = volume penuh benda).
 */
export const ShadingBentuk: React.FC<{
  d: string;
  kotak: Kotak;
  intensitas?: number;
  /** alternatif intensitas: boolean/0-1, diteruskan apa adanya dari prop komponen */
  shading?: ShadingProp;
  /** seberapa jauh bayangan/sorotan masuk; default 0.55 */
  jangkauan?: number;
  /** pengali opacity bayangan; default 1 */
  kekuatanBayang?: number;
  /** pengali opacity sorotan; default 1 */
  kekuatanSorot?: number;
  /** grain titik halus di dalam bentuk; default true */
  grain?: boolean;
  /** blur tepi bidang (satuan viewBox pemanggil); default skala dari kotak */
  blur?: number;
  warnaBayang?: string;
  warnaSorot?: string;
}> = ({
  d, kotak, intensitas, shading, jangkauan = 0.55, kekuatanBayang = 1, kekuatanSorot = 1,
  grain = true, blur, warnaBayang = WARNA_BAYANG, warnaSorot = WARNA_SOROT,
}) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  const { x, y, w, h } = kotak;
  const b = blur ?? Math.max(1.2, Math.min(w, h) * 0.045);
  // Pusat bidang bayangan di luar kanan-bawah bentuk; jangkauan menggesernya
  // masuk. Terminator = lengkung elips, bukan garis gradient lurus.
  const bx = x + w * (1.38 - jangkauan * 0.58);
  const by = y + h * (1.42 - jangkauan * 0.62);
  const sx = x + w * (-0.38 + jangkauan * 0.38);
  const sy = y + h * (-0.42 + jangkauan * 0.4);
  const titik = Math.max(3, Math.min(w, h) * 0.09);
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={`sh-clip-${id}`}>
          <path d={d} />
        </clipPath>
        <filter id={`sh-blur-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={b} />
        </filter>
        {grain && (
          <pattern id={`sh-grain-${id}`} width={titik} height={titik} patternUnits="userSpaceOnUse"
            patternTransform="rotate(24)">
            <circle cx={titik * 0.28} cy={titik * 0.3} r={titik * 0.09} fill={warnaBayang} opacity={0.16} />
            <circle cx={titik * 0.74} cy={titik * 0.78} r={titik * 0.07} fill="#ffffff" opacity={0.13} />
          </pattern>
        )}
      </defs>
      <g clipPath={`url(#sh-clip-${id})`}>
        <ellipse cx={sx} cy={sy} rx={w * 0.62} ry={h * 0.58} fill={warnaSorot}
          opacity={0.22 * s * kekuatanSorot} filter={`url(#sh-blur-${id})`} />
        <ellipse cx={bx} cy={by} rx={w * 0.66} ry={h * 0.62} fill={warnaBayang}
          opacity={0.28 * s * kekuatanBayang} filter={`url(#sh-blur-${id})`} />
        {/* inti bayangan lebih pekat menempel tepi kanan-bawah */}
        <ellipse cx={x + w * 1.06} cy={y + h * 1.08} rx={w * 0.46} ry={h * 0.44} fill={warnaBayang}
          opacity={0.17 * s * kekuatanBayang} filter={`url(#sh-blur-${id})`} />
        {grain && (
          <rect x={x - w * 0.1} y={y - h * 0.1} width={w * 1.2} height={h * 1.2}
            fill={`url(#sh-grain-${id})`} opacity={0.42 * s} />
        )}
      </g>
    </g>
  );
};

/**
 * Bidang bayangan datar tembus pandang untuk permukaan besar (dinding sisi
 * kanan, bawah rak/atap, lantai): path bebas, tepi boleh lembut (blur).
 */
export const BidangBayang: React.FC<{
  d: string;
  intensitas?: number;
  shading?: ShadingProp;
  opacity?: number;
  blur?: number;
  warna?: string;
}> = ({ d, intensitas, shading, opacity = 0.16, blur = 0, warna = WARNA_BAYANG }) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  return (
    <g pointerEvents="none">
      {blur > 0 && (
        <defs>
          <filter id={`sh-bb-${id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        </defs>
      )}
      <path d={d} fill={warna} opacity={opacity * s}
        filter={blur > 0 ? `url(#sh-bb-${id})` : undefined} />
    </g>
  );
};

/** Garis sorot (rim light) mengikuti tepi yang menghadap cahaya kiri-atas. */
export const GarisSorot: React.FC<{
  d: string;
  intensitas?: number;
  shading?: ShadingProp;
  lebar?: number;
  opacity?: number;
  warna?: string;
}> = ({ d, intensitas, shading, lebar = 5, opacity = 0.65, warna = "#ffffff" }) => {
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
  return (
    <path d={d} fill="none" stroke={warna} strokeWidth={lebar} strokeLinecap="round"
      opacity={opacity * s} pointerEvents="none" />
  );
};

/**
 * Bayangan tanah lembut: elips radial bergeser ke kanan (cahaya kiri-atas)
 * dengan inti kontak lebih gelap di bawah objek. Gambar SEBELUM objeknya.
 */
export const BayanganTanah: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  intensitas?: number;
  shading?: ShadingProp;
  opacity?: number;
}> = ({ cx, cy, rx, ry, intensitas, shading, opacity = 0.32 }) => {
  const id = useIdAman();
  const s = useS(shading, intensitas);
  if (s <= 0) return null;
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
      <ellipse cx={cx + geser} cy={cy} rx={rx} ry={ryy} fill={`url(#sh-tanah-${id})`} opacity={opacity * s} />
      <ellipse cx={cx + geser * 0.5} cy={cy} rx={rx * 0.55} ry={ryy * 0.62}
        fill={WARNA_BAYANG} opacity={opacity * 0.55 * s} />
    </g>
  );
};

/**
 * Lapisan cahaya satu frame penuh untuk latar (HTML overlay): sorotan
 * hangat lembut dari pojok kiri-atas, gelap halus di kanan-bawah, grain
 * kertas sangat tipis. Sengaja lemah supaya latar tidak menyaingi
 * karakter; `redup` latar tetap digambar di atas lapisan ini.
 */
export const LapisanCahayaFrame: React.FC<{ intensitas?: number }> = ({ intensitas = 1 }) => {
  const s = clamp01(intensitas);
  if (s <= 0) return null;
  return (
    <div
      style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background:
          `radial-gradient(ellipse 90% 55% at 12% -6%, rgba(255,243,217,${0.24 * s}) 0%, rgba(255,243,217,0) 62%),` +
          `radial-gradient(ellipse 95% 70% at 108% 112%, rgba(64,40,58,${0.21 * s}) 0%, rgba(64,40,58,0) 64%)`,
      }}
    />
  );
};

/** Grain kertas satu frame penuh (SVG pattern) untuk latar; sangat tipis. */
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
        <pattern id={`sh-grainframe-${id}`} width={9} height={9} patternUnits="userSpaceOnUse"
          patternTransform="rotate(24)">
          <circle cx={2.4} cy={2.7} r={0.85} fill={WARNA_BAYANG} opacity={0.14} />
          <circle cx={6.7} cy={7} r={0.65} fill="#ffffff" opacity={0.11} />
        </pattern>
      </defs>
      <rect x={0} y={0} width={lebar} height={tinggi} fill={`url(#sh-grainframe-${id})`} opacity={0.6 * s} />
    </svg>
  );
};
