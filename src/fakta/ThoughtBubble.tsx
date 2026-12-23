// Thought-bubble per beat — library bersama Fakta Sehari-hari (src/fakta/).
// Pengganti kartu slide statis (audit 2026-12-23: slide 12-19 dtk membunuh
// retensi). Bubble di samping kepala Si, ekor gelembung ke kepala, isi
// diagram/ikon BERTAMBAH satu elemen per beat narasi lewat <Beat> — tidak
// tampil sekaligus. Aturan pakai di KATALOG-ASET.md: maks 4 dtk setup sama
// tanpa elemen/aksi baru, scene penjelasan maks 8 dtk sebelum ganti sudut.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const INK = "#26221f";

/**
 * Gelembung pikiran: awan putih outline tebal + ekor lingkaran mengecil
 * menuju kepala karakter (ekorX, ekorY dalam koordinat frame).
 * Pop-in 0,15 dtk + settle dari frame `muncul`.
 * Anak-anaknya diposisikan absolut di dalam kotak bubble; bungkus tiap
 * elemen diagram dengan <Beat mulai={frame}> agar muncul per beat.
 */
export const ThoughtBubble: React.FC<{
  x: number;
  y: number;
  lebar: number;
  tinggi: number;
  /** titik kepala karakter yang dituju ekor gelembung (koordinat frame) */
  ekorX: number;
  ekorY: number;
  /** frame bubble mulai muncul */
  muncul?: number;
  warna?: string;
  children?: React.ReactNode;
}> = ({ x, y, lebar, tinggi, ekorX, ekorY, muncul = 0, warna = "#ffffff", children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - muncul, fps, config: { damping: 14, stiffness: 220, mass: 0.7 } });
  const skala = interpolate(pop, [0, 1], [0.55, 1]);
  const opasitas = interpolate(frame - muncul, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Awan: gabungan elips di sekeliling kotak, outline digambar dua lapis
  // (hitam tebal di bawah, putih di atas) agar sambungan elips tertutup.
  const benjolan: Array<[number, number, number, number]> = [
    [0.5, 0.5, 0.46, 0.42],
    [0.24, 0.34, 0.24, 0.3],
    [0.76, 0.32, 0.25, 0.31],
    [0.18, 0.66, 0.22, 0.28],
    [0.82, 0.68, 0.23, 0.29],
    [0.5, 0.2, 0.3, 0.26],
    [0.5, 0.82, 0.32, 0.24],
  ];
  const awan = (isi: string, garis: number) => (
    <g fill={isi} stroke={INK} strokeWidth={garis}>
      {benjolan.map(([cx, cy, rx, ry], i) => (
        <ellipse key={i} cx={cx * lebar} cy={cy * tinggi} rx={rx * lebar} ry={ry * tinggi} />
      ))}
    </g>
  );

  // Ekor: 3 lingkaran mengecil dari tepi bubble ke kepala.
  const pusatX = x + lebar / 2;
  const pusatY = y + tinggi / 2;
  const ekor = [0.6, 0.79, 0.93].map((t, i) => ({
    cx: pusatX + (ekorX - pusatX) * t,
    cy: pusatY + (ekorY - pusatY) * t,
    r: [27, 19, 12][i],
  }));

  return (
    <>
      <svg
        width={720}
        height={1280}
        style={{ position: "absolute", left: 0, top: 0, opacity: opasitas, overflow: "visible" }}
      >
        {ekor.map((e, i) => (
          <circle key={i} cx={e.cx} cy={e.cy} r={e.r} fill={warna} stroke={INK} strokeWidth={7} />
        ))}
      </svg>
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: lebar,
          height: tinggi,
          opacity: opasitas,
          transform: `scale(${skala})`,
          transformOrigin: `${((ekorX - x) / lebar) * 100}% ${((ekorY - y) / tinggi) * 100}%`,
        }}
      >
        <svg width={lebar} height={tinggi} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {awan(INK, 0)}
          <g transform="translate(0 0) scale(0.985) translate(4 4)">{awan(warna, 0)}</g>
          {/* outline luar saja: elips terbesar digambar ulang tanpa isi */}
          <ellipse cx={lebar / 2} cy={tinggi / 2} rx={lebar * 0.495} ry={tinggi * 0.485}
            fill="none" stroke={INK} strokeWidth={8} />
        </svg>
        {children}
      </div>
    </>
  );
};

/**
 * Satu elemen diagram di dalam ThoughtBubble yang muncul pada beat-nya:
 * pop-in 0,12 dtk + settle 0,5 dtk (timing Harinesia), lalu diam terbaca.
 * Posisi x,y relatif terhadap kotak bubble.
 */
export const Beat: React.FC<{
  /** frame elemen ini muncul (samakan dengan kata narasi di words.json) */
  mulai: number;
  x: number;
  y: number;
  /** label kecil di bawah elemen, mis. "POMPA" */
  label?: string;
  warnaLabel?: string;
  children?: React.ReactNode;
}> = ({ mulai, x, y, label, warnaLabel = "#26221f", children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - mulai, fps, config: { damping: 12, stiffness: 260, mass: 0.6 } });
  const skala = interpolate(pop, [0, 1], [0.3, 1]);
  const opasitas = interpolate(frame - mulai, [0, 3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: opasitas,
        transform: `translate(-50%, -50%) scale(${skala})`,
        textAlign: "center",
      }}
    >
      {children}
      {label && (
        <div
          style={{
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 700,
            fontSize: 25,
            color: warnaLabel,
            letterSpacing: 0.5,
            marginTop: 2,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
