// Still uji Si Penasaran v2 + sistem teks (perbaikan prioritas 1+2 audit
// 2026-12-23). Bukan produksi video: hanya untuk verdict Sitran.
// Komposisi: UjiPose (4 pose di ruangan), UjiTeks (subtitle+label+kartu),
// UjiOverlay (UjiTeks + overlay UI Shorts QA).
import React from "react";
import { AbsoluteFill } from "remotion";
import { SiPenasaran, Pose } from "./SiPenasaran";
import { SubtitleChunk, PillLabel, KartuAngka, OverlayShortsQA, useFontFakta, FONT_TEKS } from "./teks";

const INK = "#26221f";

/** Ruangan dapur/ruang keluarga spesifik: jendela, jam, rak, meja, karpet. */
const Ruangan: React.FC = () => (
  <svg width={720} height={1280} style={{ position: "absolute", inset: 0 }}>
    <rect width={720} height={900} fill="#f7e3c3" />
    <rect y={900} width={720} height={380} fill="#b5794a" />
    {[950, 1020, 1090, 1160].map((y) => (
      <line key={y} x1={0} y1={y} x2={720} y2={y} stroke="#96603a" strokeWidth={5} />
    ))}
    <rect y={884} width={720} height={18} fill="#8a5a33" />
    {/* jendela + matahari + awan + tirai */}
    <g>
      <rect x={52} y={140} width={252} height={300} rx={14} fill="#bfe3ff" stroke={INK} strokeWidth={9} />
      <circle cx={238} cy={216} r={40} fill="#ffd21f" stroke={INK} strokeWidth={6} />
      <ellipse cx={140} cy={250} rx={56} ry={26} fill="#fff" />
      <ellipse cx={196} cy={338} rx={66} ry={28} fill="#fff" opacity={0.9} />
      <line x1={178} y1={140} x2={178} y2={440} stroke={INK} strokeWidth={7} />
      <path d="M52 140 h64 v300 q-32 -26 -64 0 Z" fill="#e4572e" stroke={INK} strokeWidth={6} />
      <path d="M304 140 h-64 v300 q32 -26 64 0 Z" fill="#e4572e" stroke={INK} strokeWidth={6} />
    </g>
    {/* jam dinding */}
    <g>
      <circle cx={520} cy={238} r={74} fill="#fff8ec" stroke={INK} strokeWidth={9} />
      <circle cx={520} cy={238} r={74} fill="none" stroke="#f2762e" strokeWidth={14} />
      <line x1={520} y1={238} x2={520} y2={186} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <line x1={520} y1={238} x2={560} y2={258} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <circle cx={520} cy={238} r={9} fill={INK} />
    </g>
    {/* lukisan gunung */}
    <g>
      <rect x={392} y={392} width={196} height={132} rx={10} fill="#dff2e4" stroke={INK} strokeWidth={8} />
      <path d="M392 524 L470 436 L528 496 L562 458 L588 524 Z" fill="#3d9970" />
      <circle cx={548} cy={428} r={20} fill="#ffd21f" />
    </g>
    {/* rak buku + tanaman */}
    <g>
      <rect x={56} y={560} width={240} height={16} rx={6} fill="#8a5a33" stroke={INK} strokeWidth={5} />
      {["#d64545", "#2e9e5b", "#1d6fd1", "#f2a71b", "#7b4fa6"].map((c, i) => (
        <rect key={c} x={72 + i * 34} y={492 + (i % 2) * 10} width={28} height={68 - (i % 2) * 10} rx={4} fill={c} stroke={INK} strokeWidth={4} />
      ))}
      <path d="M248 560 l8 -44 h44 l8 44 Z" fill="#c65a3a" stroke={INK} strokeWidth={5} />
      <path d="M278 516 q-30 -44 -52 -40 M278 516 q0 -52 18 -66 M278 516 q34 -38 54 -32" stroke="#2e9e5b" strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
    {/* karpet */}
    <ellipse cx={360} cy={1130} rx={318} ry={104} fill="#2e6fb7" stroke={INK} strokeWidth={7} />
    <ellipse cx={360} cy={1130} rx={238} ry={72} fill="#4a90d9" />
    <ellipse cx={360} cy={1130} rx={150} ry={42} fill="#7fb3e8" />
  </svg>
);

/** Keran air kecil: objek yang diperiksa kaca pembesar di pose "kaca". */
const KeranKecil: React.FC = () => (
  <g stroke={INK} strokeLinecap="round">
    <path d="M300 384 v-64 q0 -20 22 -20 h26" fill="none" stroke="#7d8a99" strokeWidth={16} />
    <rect x={332} y={298} width={32} height={28} rx={7} fill="#aeb9c6" strokeWidth={6} />
    <path d="M348 340 q13 19 0 30 q-13 -11 0 -30" fill="#4ab3ff" strokeWidth={5} />
    <line x1={282} y1={292} x2={318} y2={292} stroke="#d64545" strokeWidth={13} />
    <circle cx={300} cy={292} r={11} fill="#d64545" strokeWidth={5} />
  </g>
);

const TagPose: React.FC<{ x: number; y: number; teks: string }> = ({ x, y, teks }) => (
  <div style={{
    position: "absolute", left: x, top: y, background: "#1c1a17", color: "#ffd21f",
    fontFamily: FONT_TEKS, fontWeight: 700, fontSize: 25, padding: "6px 18px", borderRadius: 999,
  }}>{teks}</div>
);

export const UjiPose: React.FC = () => {
  useFontFakta();
  const poses: { pose: Pose; label: string; x: number; y: number }[] = [
    { pose: "sapa", label: "MENYAPA", x: 24, y: 292 },
    { pose: "tunjuk", label: "MENUNJUK", x: 356, y: 292 },
    { pose: "kaca", label: "KACA PEMBESAR", x: 24, y: 742 },
    { pose: "menguap", label: "MENGUAP", x: 356, y: 742 },
  ];
  return (
    <AbsoluteFill style={{ background: "#f7e3c3" }}>
      <Ruangan />
      <div style={{
        position: "absolute", top: 34, left: 0, right: 0, textAlign: "center",
        fontFamily: FONT_TEKS, fontWeight: 700, fontSize: 40, color: INK,
      }}>SI PENASARAN v2 — 4 POSE</div>
      {poses.map(({ pose, label, x, y }) => (
        <React.Fragment key={pose}>
          <div style={{ position: "absolute", left: x, top: y }}>
            <SiPenasaran pose={pose} width={312} objekKaca={<KeranKecil />} />
          </div>
          <TagPose x={x + 66} y={y + 428} teks={label} />
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};

const SceneTeks: React.FC = () => (
  <AbsoluteFill style={{ background: "#f7e3c3" }}>
    <Ruangan />
    {/* Si besar kiri-tengah, teman kanan — label wajib untuk keduanya */}
    <div style={{ position: "absolute", left: 6, top: 430 }}>
      <SiPenasaran pose="tunjuk" ekspresi="penasaran" width={400} />
    </div>
    <div style={{ position: "absolute", left: 404, top: 512 }}>
      <SiPenasaran pose="menguap" varian="teman" width={300} />
    </div>
    <PillLabel teks="SI PENASARAN" x={44} y={392} keX={206} keY={520} />
    <PillLabel teks="TEMAN" x={470} y={470} keX={554} keY={600} warna="#2e9e5b" />
    <KartuAngka angka="70%" satuan="TUBUH" keterangan="kita isinya air" sumber="sumber: contoh kartu fakta" x={52} y={128} lebar={300} />
    <SubtitleChunk kata={["KENAPA", "KITA", "MENGUAP?"]} keyword={2} />
  </AbsoluteFill>
);

export const UjiTeks: React.FC = () => {
  useFontFakta();
  return <SceneTeks />;
};

export const UjiOverlay: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill>
      <SceneTeks />
      <OverlayShortsQA />
    </AbsoluteFill>
  );
};
