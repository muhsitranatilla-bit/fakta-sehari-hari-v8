// Si Penasaran chibi v2 — library bersama Fakta Sehari-hari (src/fakta/).
// Parametrik: pose, ekspresi, varian, warna baju, flip, dan objek kaca
// pembesar semua lewat props, supaya dipakai ulang di semua video berikutnya
// tanpa dibuat ulang. Proporsi: kepala 250/580 = 43% tinggi karakter,
// chin menimpa bahu (tanpa leher), kaki pendek bersepatu (bukan lidi).
import React from "react";
import {
  BayanganTanah, BidangBayang, GarisSorot, ShadingBentuk, gelapkan, terangkan,
  useIntensitasShading, type ShadingProp,
} from "./shading";

export type Ekspresi = "senyum" | "penasaran" | "kaget" | "ngantuk" | "tertawa";
export type Pose = "sapa" | "tunjuk" | "kaca" | "menguap" | "diam";
export type Varian = "si" | "teman";

const INK = "#26221f";
const KULIT = "#f6c48f";
const KULIT_GELAP = "#e8a96b";

const Mata: React.FC<{ ekspresi: Ekspresi }> = ({ ekspresi }) => {
  if (ekspresi === "ngantuk") {
    return (
      <g stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none">
        <path d="M118 182 Q150 200 182 182" />
        <path d="M238 182 Q270 200 302 182" />
      </g>
    );
  }
  if (ekspresi === "tertawa") {
    return (
      <g stroke={INK} strokeWidth={11} strokeLinecap="round">
        <path d="M124 156 L176 200 M176 156 L124 200" />
        <path d="M244 156 L296 200 M296 156 L244 200" />
      </g>
    );
  }
  const pupilR = ekspresi === "kaget" ? 11 : 15;
  const geser = ekspresi === "penasaran" ? 8 : 0;
  return (
    <g>
      {[150, 270].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={178} rx={36} ry={44} fill="#fff" stroke={INK} strokeWidth={7} />
          <circle cx={cx + geser} cy={186} r={pupilR} fill={INK} />
          <circle cx={cx + geser + 5} cy={178} r={5} fill="#fff" />
        </g>
      ))}
    </g>
  );
};

const Alis: React.FC<{ ekspresi: Ekspresi }> = ({ ekspresi }) => {
  const y = ekspresi === "kaget" || ekspresi === "tertawa" ? 112 : 122;
  const kiriY = ekspresi === "penasaran" ? y - 14 : y;
  return (
    <g stroke={INK} strokeWidth={10} strokeLinecap="round" fill="none">
      <path d={`M116 ${kiriY + 6} Q150 ${kiriY - 12} 184 ${kiriY + 4}`} />
      <path d={`M236 ${y + 4} Q270 ${y - 12} 304 ${y + 6}`} />
    </g>
  );
};

const Mulut: React.FC<{ ekspresi: Ekspresi }> = ({ ekspresi }) => {
  if (ekspresi === "kaget")
    return <ellipse cx={210} cy={248} rx={17} ry={23} fill="#8a3b2e" stroke={INK} strokeWidth={6} />;
  if (ekspresi === "ngantuk")
    return <ellipse cx={210} cy={250} rx={22} ry={26} fill="#8a3b2e" stroke={INK} strokeWidth={6} />;
  if (ekspresi === "tertawa")
    return (
      <g>
        <path d="M160 232 Q210 306 260 232 Q210 254 160 232 Z" fill="#8a3b2e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d="M176 240 Q210 256 244 240 L240 256 Q210 268 180 256 Z" fill="#fff" />
        <ellipse cx={210} cy={274} rx={24} ry={12} fill="#e56b6f" />
      </g>
    );
  if (ekspresi === "penasaran")
    return (
      <g>
        <path d="M186 248 Q212 264 238 244" stroke={INK} strokeWidth={8} strokeLinecap="round" fill="none" />
      </g>
    );
  // senyum bergigi
  return (
    <g>
      <path d="M168 238 Q210 282 252 238 Q210 254 168 238 Z" fill="#fff" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M210 248 L210 262" stroke={INK} strokeWidth={4} />
    </g>
  );
};

/** Tangan: telapak + jari, digambar paling atas saat memegang benda. */
const Tangan: React.FC<{
  x: number; y: number; putar?: number; mode?: "terbuka" | "tunjuk" | "genggam" | "tutup";
  intensitas?: number;
}> = ({ x, y, putar = 0, mode = "terbuka", intensitas = 1 }) => {
  const idTangan = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const rTangan = mode === "tutup" ? 30 : 25;
  return (
  <g transform={`translate(${x} ${y}) rotate(${putar})`}>
    {mode === "tunjuk" && (
      <rect x={8} y={-10} width={56} height={20} rx={10} fill={KULIT} stroke={INK} strokeWidth={6} />
    )}
    {mode === "terbuka" &&
      [-24, -8, 8, 24].map((a) => (
        <rect key={a} x={-7} y={-60} width={14} height={42} rx={7} fill={KULIT} stroke={INK} strokeWidth={5}
          transform={`rotate(${a} 0 -12)`} />
      ))}
    <circle r={rTangan} fill={KULIT} stroke={INK} strokeWidth={7} />
    {intensitas > 0 && (
      <g>
        <clipPath id={`tangan-${idTangan}`}><circle r={rTangan - 3} /></clipPath>
        <g clipPath={`url(#tangan-${idTangan})`}>
          <ellipse cx={17} cy={19} rx={22} ry={18} fill={gelapkan(KULIT, 0.5)} opacity={0.34 * intensitas} />
          <ellipse cx={-15} cy={-17} rx={18} ry={14} fill="#fff3d9" opacity={0.28 * intensitas} />
        </g>
      </g>
    )}
    {mode === "genggam" && (
      <g stroke={INK} strokeWidth={5} strokeLinecap="round">
        <path d="M-16 -12 Q0 -4 16 -12" fill="none" />
        <path d="M-18 2 Q0 10 18 2" fill="none" />
      </g>
    )}
    {mode === "tutup" && (
      <g stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none">
        <path d="M-20 -14 Q0 -6 20 -14" />
        <path d="M-22 0 Q0 8 22 0" />
        <path d="M-18 14 Q0 21 18 14" />
      </g>
    )}
  </g>
  );
};

/**
 * Tangan menggenggam gagang benda, digambar DI ATAS benda (lapisan paling
 * atas) supaya jari benar-benar melingkari gagang — bukan mengintip dari
 * belakang benda (cacat crop-ember audit 2026-12-23).
 * Koordinat lokal: titik (0,0) = titik genggam pada gagang, gagang dianggap
 * melintang horizontal di y=0. Empat jari melengkung dari atas gagang
 * sampai ujungnya turun ke bawah gagang; telapak di bawah gagang; ibu jari
 * menyilang di depan. `arahPergelangan` (derajat, 0 = ke kanan) mengarahkan
 * pergelangan menuju lengan bawah. Render sebagai <svg> mandiri selebar
 * `width` px (viewBox 104x104) agar bisa ditaruh di lapisan HTML di atas
 * benda oleh gesture library, dalam satu transform yang sama dengan benda.
 */
export const TanganMenggenggam: React.FC<{
  width?: number;
  /** arah dari titik genggam menuju pergelangan/lengan, derajat */
  arahPergelangan?: number;
  /** shading ilustrasi (default nyala); false = flat lama */
  shading?: ShadingProp;
}> = ({ width = 92, arahPergelangan = 180, shading }) => {
  const s = useIntensitasShading(shading);
  const rad = (arahPergelangan * Math.PI) / 180;
  const wx = Math.cos(rad) * 52;
  const wy = Math.sin(rad) * 52;
  // sisi pergelangan: garis outline hanya di tepi, sejajar lengan bawah,
  // tanpa cincin melintang di sambungan (audit §3: pergelangan menekuk aneh)
  const px = -Math.sin(rad) * 15;
  const py = Math.cos(rad) * 15;
  return (
    <svg viewBox="-52 -52 104 104" width={width} height={width} style={{ overflow: "visible", display: "block" }}>
      {/* pergelangan menyatu lengan bawah: bidang kulit selebar lengan
          bawah, outline tepi saja meneruskan outline lengan */}
      <path d={`M${wx + px} ${wy + py} L${px * 0.9} ${14 + py * 0.9} L${-px * 0.9} ${14 - py * 0.9} L${wx - px} ${wy - py} Z`}
        fill={KULIT} />
      <path d={`M${wx + px} ${wy + py} L${px * 0.9} ${14 + py * 0.9} M${wx - px} ${wy - py} L${-px * 0.9} ${14 - py * 0.9}`}
        stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />
      {/* telapak di bawah gagang */}
      <ellipse cx={0} cy={17} rx={27} ry={22} fill={KULIT} stroke={INK} strokeWidth={7} />
      {s > 0 && (
        <ellipse cx={13} cy={27} rx={19} ry={13} fill={gelapkan(KULIT, 0.5)} opacity={0.38 * s} />
      )}
      {/* empat jari melengkung melingkari gagang: pangkal di atas gagang,
          ujung turun melewati gagang ke bawah, sedikit menyebar */}
      {[
        { x: -21, miring: -7 }, { x: -7, miring: -2 },
        { x: 7, miring: 2 }, { x: 21, miring: 7 },
      ].map(({ x, miring }) => (
        <g key={x} transform={`rotate(${miring} ${x} -8)`}>
          <rect x={x - 7} y={-22} width={14} height={40} rx={7} fill={KULIT} stroke={INK} strokeWidth={5.5} />
          {s > 0 && <rect x={x + 1.5} y={-19} width={4} height={34} rx={2} fill={gelapkan(KULIT, 0.45)} opacity={0.45 * s} />}
          <path d={`M${x - 5} 4 Q${x} 8 ${x + 5} 4`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* ibu jari menyilang DI DEPAN pangkal jari (mengunci genggaman),
          bukan menggantung di sisi (audit §3) */}
      <rect x={-30} y={8} width={46} height={16} rx={8} fill={KULIT} stroke={INK} strokeWidth={6}
        transform="rotate(-16 -7 16)" />
      <path d="M8 6 Q12 13 9 20" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.65} />
    </svg>
  );
};

/** Lengan beruas bahu-siku-pergelangan: lengan baju tebal + lengan bawah kulit. */
const Lengan: React.FC<{
  bahu: [number, number]; siku: [number, number]; tangan: [number, number];
  warnaBaju: string; mode?: "terbuka" | "tunjuk" | "genggam" | "tutup"; putarTangan?: number;
  tanpaTangan?: boolean; putarBahu?: number; intensitas?: number;
}> = ({ bahu, siku, tangan, warnaBaju, mode = "terbuka", putarTangan = 0, tanpaTangan, putarBahu = 0, intensitas = 1 }) => {
  // Bila tangan digambar lapisan atas (menggenggam benda), lengan bawah
  // berhenti 20px sebelum titik tangan: ujung bulat ber-outline tepat di
  // titik genggam membentuk cincin tekuk pergelangan (audit §3). Stub
  // pergelangan TanganMenggenggam menjembatani sisa jaraknya menyatu.
  const ujung: [number, number] = tanpaTangan
    ? [tangan[0] + (siku[0] - tangan[0]) * 0.24, tangan[1] + (siku[1] - tangan[1]) * 0.24]
    : tangan;
  return (
  <g strokeLinecap="round" fill="none" transform={putarBahu ? `rotate(${putarBahu} ${bahu[0]} ${bahu[1]})` : undefined}>
    <path d={`M${bahu[0]} ${bahu[1]} L${siku[0]} ${siku[1]}`} stroke={INK} strokeWidth={52} />
    <path d={`M${bahu[0]} ${bahu[1]} L${siku[0]} ${siku[1]}`} stroke={warnaBaju} strokeWidth={40} />
    {intensitas > 0 && (
      <>
        {/* cahaya kiri-atas: bayangan sisi kanan-bawah lengan baju, sorot kiri-atas */}
        <path d={`M${bahu[0]} ${bahu[1]} L${siku[0]} ${siku[1]}`} stroke={gelapkan(warnaBaju, 0.5)}
          strokeWidth={13} opacity={0.38 * intensitas} transform="translate(7 7)" />
        <path d={`M${bahu[0]} ${bahu[1]} L${siku[0]} ${siku[1]}`} stroke={terangkan(warnaBaju, 0.55)}
          strokeWidth={7} opacity={0.38 * intensitas} transform="translate(-7 -7)" />
      </>
    )}
    <path d={`M${siku[0]} ${siku[1]} L${ujung[0]} ${ujung[1]}`} stroke={INK} strokeWidth={40} />
    <path d={`M${siku[0]} ${siku[1]} L${ujung[0]} ${ujung[1]}`} stroke={KULIT} strokeWidth={29} />
    {intensitas > 0 && (
      <>
        <path d={`M${siku[0]} ${siku[1]} L${ujung[0]} ${ujung[1]}`} stroke={gelapkan(KULIT, 0.45)}
          strokeWidth={8} opacity={0.36 * intensitas} transform="translate(4.5 4.5)" />
        <path d={`M${siku[0]} ${siku[1]} L${ujung[0]} ${ujung[1]}`} stroke="#fff3d9"
          strokeWidth={5} opacity={0.34 * intensitas} transform="translate(-4.5 -4.5)" />
      </>
    )}
    {!tanpaTangan && <Tangan x={tangan[0]} y={tangan[1]} mode={mode} putar={putarTangan} intensitas={intensitas} />}
  </g>
  );
};

/**
 * Kaca pembesar sebagai alat: isi di dalam lensa adalah children yang
 * diskalakan 1,7x dan di-clip lingkaran lensa — benar-benar memperbesar.
 * Letakkan di atas objek yang diperiksa, bukan terangkat permanen.
 */
export const KacaPembesar: React.FC<{
  cx: number; cy: number; r?: number; sudutGagang?: number; children?: React.ReactNode;
  shading?: ShadingProp;
}> = ({ cx, cy, r = 82, sudutGagang = 48, children, shading }) => {
  const s = useIntensitasShading(shading);
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const rad = (sudutGagang * Math.PI) / 180;
  const hx = cx + Math.cos(rad) * (r + 58);
  const hy = cy + Math.sin(rad) * (r + 58);
  return (
    <g>
      <line x1={cx + Math.cos(rad) * r * 0.82} y1={cy + Math.sin(rad) * r * 0.82} x2={hx} y2={hy}
        stroke={INK} strokeWidth={34} strokeLinecap="round" />
      <line x1={cx + Math.cos(rad) * r * 0.82} y1={cy + Math.sin(rad) * r * 0.82} x2={hx} y2={hy}
        stroke="#8a5a33" strokeWidth={23} strokeLinecap="round" />
      {s > 0 && (
        <line x1={cx + Math.cos(rad) * r * 0.82 - 4} y1={cy + Math.sin(rad) * r * 0.82 - 4} x2={hx - 4} y2={hy - 4}
          stroke={terangkan("#8a5a33", 0.55)} strokeWidth={7} strokeLinecap="round" opacity={0.7 * s} />
      )}
      <clipPath id={`lensa-${id}`}>
        <circle cx={cx} cy={cy} r={r - 9} />
      </clipPath>
      <circle cx={cx} cy={cy} r={r - 9} fill="#eaf6ff" opacity={0.55} />
      <g clipPath={`url(#lensa-${id})`}>
        <g transform={`translate(${cx} ${cy}) scale(1.7) translate(${-cx} ${-cy})`}>{children}</g>
        <path d={`M${cx - r * 0.55} ${cy - r * 0.25} Q${cx - r * 0.2} ${cy - r * 0.62} ${cx + r * 0.25} ${cy - r * 0.55}`}
          stroke="#ffffff" strokeWidth={13} strokeLinecap="round" fill="none" opacity={0.75} />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={17} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f2a71b" strokeWidth={9} />
      {s > 0 && (
        <path d={`M${cx - r * 0.72} ${cy - r * 0.68} A${r} ${r} 0 0 1 ${cx + r * 0.1} ${cy - r * 0.99}`}
          fill="none" stroke="#fff3d9" strokeWidth={6} strokeLinecap="round" opacity={0.75 * s} />
      )}
    </g>
  );
};

export interface SiPenasaranProps {
  pose?: Pose;
  ekspresi?: Ekspresi;
  varian?: Varian;
  /** warna baju; default batik biru Si / hijau teman */
  warnaBaju?: string;
  flip?: boolean;
  /** objek yang diperiksa kaca pembesar (pose "kaca"), digambar membesar di lensa */
  objekKaca?: React.ReactNode;
  width?: number;
  /** props gerak untuk gesture library (src/fakta/gesture) */
  putarKepala?: number;
  geserKepala?: [number, number];
  putarLenganKiri?: number;
  putarLenganKanan?: number;
  geserBadanY?: number;
  /** -1..1 ayunan kaki berjalan; kaki yang maju terangkat dari tanah */
  langkah?: number;
  /** amplitudo ayunan kaki berjalan, derajat (default 16) */
  amplitudoLangkah?: number;
  /** sembunyikan tangan kanan bawaan: gesture menggambar TanganMenggenggam
   *  di lapisan atas benda, lengan berhenti di pergelangan */
  sembunyikanTanganKanan?: boolean;
  /** shading ilustrasi cahaya kiri-atas (default nyala); false = flat lama,
   *  angka 0-1 = intensitas. Tidak mengubah pose/proporsi/identitas. */
  shading?: ShadingProp;
}

/** viewBox 420x580. Kepala 43% tinggi badan. */
export const SiPenasaran: React.FC<SiPenasaranProps> = ({
  pose = "diam", ekspresi, varian = "si", warnaBaju, flip = false, objekKaca, width = 420,
  putarKepala = 0, geserKepala = [0, 0], putarLenganKiri = 0, putarLenganKanan = 0,
  geserBadanY = 0, langkah = 0, amplitudoLangkah = 16, sembunyikanTanganKanan = false, shading,
}) => {
  const s = useIntensitasShading(shading);
  const baju = warnaBaju ?? (varian === "si" ? "#1d6fd1" : "#2e9e5b");
  const eks: Ekspresi = ekspresi ?? (pose === "menguap" ? "ngantuk" : pose === "kaca" ? "penasaran" : "senyum");
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");

  const lenganKiri = (() => {
    switch (pose) {
      case "menguap":
        return <Lengan bahu={[118, 300]} siku={[86, 392]} tangan={[196, 252]} warnaBaju={baju} mode="tutup" putarBahu={putarLenganKiri} intensitas={s} />;
      case "tunjuk":
        return <Lengan bahu={[118, 300]} siku={[70, 372]} tangan={[104, 428]} warnaBaju={baju} mode="genggam" putarBahu={putarLenganKiri} intensitas={s} />;
      default:
        return <Lengan bahu={[118, 300]} siku={[76, 386]} tangan={[92, 458]} warnaBaju={baju} putarBahu={putarLenganKiri} intensitas={s} />;
    }
  })();

  const lenganKanan = (() => {
    switch (pose) {
      case "sapa":
        return <Lengan bahu={[302, 300]} siku={[372, 232]} tangan={[366, 108]} warnaBaju={baju} putarTangan={-12} putarBahu={putarLenganKanan} tanpaTangan={sembunyikanTanganKanan} intensitas={s} />;
      case "tunjuk":
        return <Lengan bahu={[302, 300]} siku={[366, 292]} tangan={[398, 282]} warnaBaju={baju} mode="tunjuk" putarBahu={putarLenganKanan} tanpaTangan={sembunyikanTanganKanan} intensitas={s} />;
      case "kaca":
        // tangan menggenggam gagang di (352,428); tangan digambar ulang di atas gagang
        return <Lengan bahu={[302, 300]} siku={[356, 378]} tangan={[352, 428]} warnaBaju={baju} tanpaTangan putarBahu={putarLenganKanan} intensitas={s} />;
      default:
        return <Lengan bahu={[302, 300]} siku={[344, 386]} tangan={[328, 458]} warnaBaju={baju} putarBahu={putarLenganKanan} tanpaTangan={sembunyikanTanganKanan} intensitas={s} />;
    }
  })();

  return (
    <svg viewBox="0 0 420 580" width={width} height={(width * 580) / 420}
      style={{ transform: flip ? "scaleX(-1)" : undefined, overflow: "visible" }}>
      <defs>
        <clipPath id={`badan-${id}`}>
          <path d="M112 292 Q210 252 308 292 L322 430 Q210 462 98 430 Z" />
        </clipPath>
      </defs>

      {/* kaki pendek + sepatu; langkah mengayun kaki berlawanan dan kaki
          yang sedang maju TERANGKAT dari tanah (bukan meluncur), kaki kiri
          sedikit lebih gelap (kaki jauh) agar langkah bergantian terbaca */}
      <BayanganTanah cx={210} cy={556} rx={122} ry={20} intensitas={s} />
      <g transform={`translate(0 ${geserBadanY})`}>
      <g transform={`translate(0 ${-Math.max(0, langkah) * 15}) rotate(${langkah * amplitudoLangkah} 172 430)`}>
        <rect x={146} y={424} width={52} height={96} rx={16} fill="#2b3850" stroke={INK} strokeWidth={7} />
        <ShadingBentuk d="M146 440 Q146 424 162 424 L182 424 Q198 424 198 440 L198 504 Q198 520 182 520 L162 520 Q146 520 146 504 Z"
          kotak={{ x: 146, y: 424, w: 52, h: 96 }} intensitas={s} kekuatanSorot={0.4} grain={false} />
        <ellipse cx={162} cy={532} rx={44} ry={21} fill="#c94a26" stroke={INK} strokeWidth={7} />
        <ShadingBentuk d="M118 532 A44 21 0 1 0 206 532 A44 21 0 1 0 118 532 Z"
          kotak={{ x: 118, y: 511, w: 88, h: 42 }} intensitas={s} kekuatanSorot={0.45} grain={false} />
        <path d="M120 532 Q162 520 204 532" stroke="#fff" strokeWidth={7} fill="none" />
      </g>
      <g transform={`translate(0 ${-Math.max(0, -langkah) * 15}) rotate(${-langkah * amplitudoLangkah} 248 430)`}>
        <rect x={222} y={424} width={52} height={96} rx={16} fill="#33415e" stroke={INK} strokeWidth={7} />
        <ShadingBentuk d="M222 440 Q222 424 238 424 L258 424 Q274 424 274 440 L274 504 Q274 520 258 520 L238 520 Q222 520 222 504 Z"
          kotak={{ x: 222, y: 424, w: 52, h: 96 }} intensitas={s} kekuatanSorot={0.4} grain={false} />
        <ellipse cx={258} cy={532} rx={44} ry={21} fill="#e4572e" stroke={INK} strokeWidth={7} />
        <ShadingBentuk d="M214 532 A44 21 0 1 0 302 532 A44 21 0 1 0 214 532 Z"
          kotak={{ x: 214, y: 511, w: 88, h: 42 }} intensitas={s} kekuatanSorot={0.45} grain={false} />
        <path d="M216 532 Q258 520 300 532" stroke="#fff" strokeWidth={7} fill="none" />
      </g>

      {/* lengan kiri di belakang badan bila pose menguap digambar ulang di depan wajah */}
      {pose !== "menguap" && lenganKiri}

      {/* torso pendek; bahu mulai di y=292, chin kepala sampai y=275 menimpanya */}
      <path d="M112 292 Q210 252 308 292 L322 430 Q210 462 98 430 Z" fill={baju} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      {varian === "si" && (
        <g clipPath={`url(#badan-${id})`} fill="#9fd0ff" opacity={0.85}>
          {[140, 210, 280].map((x) =>
            [322, 372, 422].map((y) => (
              <path key={`${x}-${y}`} d={`M${x} ${y - 17} L${x + 17} ${y} L${x} ${y + 17} L${x - 17} ${y} Z`} />
            )),
          )}
        </g>
      )}
      {varian === "teman" && (
        <g clipPath={`url(#badan-${id})`}>
          <rect x={98} y={356} width={224} height={26} fill="#f6d743" />
        </g>
      )}
      {/* shading baju di atas motif batik (motif tetap terbaca, volume dapat),
          lalu bayangan dagu kepala jatuh ke dada */}
      <ShadingBentuk d="M112 292 Q210 252 308 292 L322 430 Q210 462 98 430 Z"
        kotak={{ x: 98, y: 252, w: 224, h: 210 }} intensitas={s} jangkauan={0.42} />
      <BidangBayang d="M132 290 Q210 326 288 290 Q282 318 210 328 Q138 318 132 290 Z"
        intensitas={s} opacity={0.17} blur={6} />
      <path d="M178 272 L210 322 L242 272" fill="none" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      {[348, 388, 424].map((y) => (
        <circle key={y} cx={210} cy={y} r={7} fill="#123c6e" stroke={INK} strokeWidth={4} />
      ))}

      {lenganKanan}

      {/* kaca pembesar di atas objek, tangan menggenggam gagang digambar terakhir */}
      {pose === "kaca" && (
        <>
          <KacaPembesar cx={322} cy={318} r={80} sudutGagang={52} shading={s}>{objekKaca}</KacaPembesar>
          <Tangan x={352} y={428} mode="genggam" putar={52} intensitas={s} />
        </>
      )}

      {/* telinga + kepala besar; putar/geser kepala untuk gesture */}
      <g transform={`translate(${geserKepala[0]} ${geserKepala[1]}) rotate(${putarKepala} 210 270)`}>
      <circle cx={76} cy={196} r={27} fill={KULIT} stroke={INK} strokeWidth={7} />
      <circle cx={344} cy={196} r={27} fill={KULIT} stroke={INK} strokeWidth={7} />
      <ellipse cx={210} cy={150} rx={136} ry={126} fill={KULIT} stroke={INK} strokeWidth={8} />
      <ellipse cx={108} cy={228} rx={24} ry={15} fill="#f2a18a" opacity={0.75} />
      <ellipse cx={312} cy={228} rx={24} ry={15} fill="#f2a18a" opacity={0.75} />
      {s > 0 && (
        <>
          <ellipse cx={74} cy={198} rx={8} ry={13} fill={gelapkan(KULIT, 0.45)} opacity={0.38 * s} />
          <ellipse cx={346} cy={198} rx={8} ry={13} fill={gelapkan(KULIT, 0.55)} opacity={0.45 * s} />
        </>
      )}
      {/* shading wajah: hanya crescent tepi kanan-bawah + sorot dahi kiri,
          tengah wajah (mata/hidung/mulut) tidak disentuh, tanpa grain */}
      <ShadingBentuk d="M74 150 A136 126 0 1 0 346 150 A136 126 0 1 0 74 150 Z"
        kotak={{ x: 74, y: 24, w: 272, h: 252 }} intensitas={s} jangkauan={0.02}
        kekuatanBayang={0.55} kekuatanSorot={0.3} grain={false} />

      {/* rambut: Si pendek rapi berponi; teman keriting sebagai pembeda */}
      {varian === "si" ? (
        <>
          <path d="M74 168 Q66 30 210 24 Q354 30 346 168 Q330 104 288 118 Q262 84 210 96 Q150 82 122 120 Q88 106 74 168 Z"
            fill="#1c1a24" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <ShadingBentuk d="M74 168 Q66 30 210 24 Q354 30 346 168 Q330 104 288 118 Q262 84 210 96 Q150 82 122 120 Q88 106 74 168 Z"
            kotak={{ x: 66, y: 24, w: 288, h: 144 }} intensitas={s} jangkauan={0.42}
            kekuatanSorot={0.45} grain={false} />
          <GarisSorot d="M98 130 Q94 64 158 42" intensitas={s} lebar={9} opacity={0.28}
            warna={terangkan("#1c1a24", 0.6)} />
          <GarisSorot d="M122 108 Q128 66 176 52" intensitas={s} lebar={7} opacity={0.3}
            warna={terangkan("#1c1a24", 0.6)} />
        </>
      ) : (
        <g fill="#3a2417" stroke={INK} strokeWidth={6}>
          {[118, 164, 210, 256, 302].map((cx, i) => (
            <circle key={cx} cx={cx} cy={i % 2 ? 52 : 66} r={37} />
          ))}
          <path d="M78 150 Q90 70 210 66 Q330 70 342 150 L322 150 Q318 96 210 94 Q102 96 98 150 Z" />
          {s > 0 && (
            <g fill="none" stroke={terangkan("#3a2417", 0.55)} strokeWidth={8} strokeLinecap="round" opacity={0.55 * s}>
              <path d="M96 52 Q108 36 128 34" />
              <path d="M146 38 Q160 24 182 26" />
              <path d="M196 34 Q210 20 232 24" />
            </g>
          )}
        </g>
      )}

      <Alis ekspresi={eks} />
      <Mata ekspresi={eks} />
      <path d="M210 196 Q222 214 208 224" stroke={KULIT_GELAP} strokeWidth={7} strokeLinecap="round" fill="none" />
      <Mulut ekspresi={eks} />
      </g>

      {/* lengan menguap: tangan menutup mulut, paling atas */}
      {pose === "menguap" && (
        <>
          {lenganKiri}
          {eks === "ngantuk" && (
          <g fontFamily="'Poppins', sans-serif" fontWeight={700} fill="#5b7fb8">
            <text x={330} y={120} fontSize={44}>Z</text>
            <text x={362} y={84} fontSize={58}>Z</text>
          </g>
          )}
        </>
      )}
      </g>
    </svg>
  );
};
