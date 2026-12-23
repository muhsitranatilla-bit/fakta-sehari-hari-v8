// Komposisi uji library latar + ikon gambar ulang (bukan video produksi).
// Parent: daftarkan di Root.tsx (file ini tidak mengubah Root):
//   import { UjiLatarDapur, UjiLatarTeras, UjiLatarWarung, UjiIkonBaru } from "./fakta/latar/UjiLatar";
//   <Composition id="UjiLatarDapur" component={UjiLatarDapur} fps={30} durationInFrames={90} width={720} height={1280} />
//   <Composition id="UjiLatarTeras" component={UjiLatarTeras} fps={30} durationInFrames={90} width={720} height={1280} />
//   <Composition id="UjiLatarWarung" component={UjiLatarWarung} fps={30} durationInFrames={90} width={720} height={1280} />
//   <Composition id="UjiIkonBaru" component={UjiIkonBaru} fps={30} durationInFrames={90} width={720} height={1280} />
// Tiap UjiLatar: latar penuh + OverlayShortsQA (cek zona aman) + label.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { LatarDapur, LatarTeras, LatarWarung, type WaktuHari } from "./index";
import { Atap, Matahari, Motor, Mulut, NasiPiring, PompaAir, TanganIkon, Telinga } from "../ikon";
import { FONT_TEKS, OverlayShortsQA, useFontFakta } from "../teks";

const Label: React.FC<{ teks: string }> = ({ teks }) => (
  <div
    style={{
      position: "absolute", left: 24, top: 24, background: "rgba(38,34,31,0.82)",
      color: "#ffffff", fontFamily: FONT_TEKS, fontWeight: 800, fontSize: 30,
      padding: "8px 18px", borderRadius: 14,
    }}
  >
    {teks}
  </div>
);

const buatUji = (Latar: React.FC<{ waktu?: WaktuHari }>, nama: string): React.FC => {
  const Uji: React.FC = () => {
    useFontFakta();
    const frame = useCurrentFrame();
    const waktu: WaktuHari = frame < 30 ? "siang" : frame < 60 ? "sore" : "malam";
    return (
      <AbsoluteFill>
        <Latar waktu={waktu} />
        <OverlayShortsQA />
        <Label teks={`${nama} — ${waktu}`} />
      </AbsoluteFill>
    );
  };
  return Uji;
};

export const UjiLatarDapur = buatUji(LatarDapur, "LatarDapur");
export const UjiLatarTeras = buatUji(LatarTeras, "LatarTeras");
export const UjiLatarWarung = buatUji(LatarWarung, "LatarWarung");

const IKON_BARU = [
  { nama: "Motor", komponen: Motor },
  { nama: "Atap", komponen: Atap },
  { nama: "Matahari", komponen: Matahari },
  { nama: "TanganIkon", komponen: TanganIkon },
  { nama: "Mulut", komponen: Mulut },
  { nama: "Telinga", komponen: Telinga },
  { nama: "PompaAir", komponen: PompaAir },
  { nama: "NasiPiring", komponen: NasiPiring },
];

/** Ikon gambar ulang: besar (objek utama) + uji terbaca 48px semua. */
export const UjiIkonBaru: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  const fase = (frame % 45) / 45;
  return (
    <AbsoluteFill style={{ background: "#fdf6e9", padding: 28 }}>
      <div style={{ fontFamily: FONT_TEKS, fontWeight: 800, fontSize: 34, color: "#26221f", marginBottom: 16 }}>
        Ikon gambar ulang 2026-12-23
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "18px 8px" }}>
        {IKON_BARU.map(({ nama, komponen: Ikon }) => (
          <div key={nama} style={{ textAlign: "center" }}>
            <Ikon size={140} animasi={fase} />
            <div style={{ fontFamily: FONT_TEKS, fontSize: 19, fontWeight: 700, color: "#4a4238" }}>{nama}</div>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: FONT_TEKS, fontWeight: 800, fontSize: 26, color: "#26221f", margin: "30px 0 12px" }}>
        Uji 48px (semua ikon baru):
      </div>
      <div style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap" }}>
        {IKON_BARU.map(({ nama, komponen: Ikon }) => (
          <div key={nama} style={{ textAlign: "center" }}>
            <Ikon size={48} />
            <div style={{ fontFamily: FONT_TEKS, fontSize: 14, fontWeight: 700, color: "#4a4238" }}>{nama}</div>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: FONT_TEKS, fontWeight: 800, fontSize: 26, color: "#26221f", margin: "30px 0 8px" }}>
        Motor sebagai objek utama:
      </div>
      <div style={{ textAlign: "center" }}>
        <Motor size={420} animasi={fase} />
      </div>
    </AbsoluteFill>
  );
};
