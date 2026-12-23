// Komposisi uji perbaikan gesture + ThoughtBubble (audit ikon-gerak
// 2026-12-23) — bukan video produksi. Registrasi di Root.tsx oleh parent:
//   import { UjiPerbaikanA, UjiPerbaikanBubble } from "./fakta/UjiPerbaikanA";
//   <Composition id="UjiPerbaikanA" component={UjiPerbaikanA} fps={30} durationInFrames={180} width={720} height={1280} />
//   <Composition id="UjiPerbaikanBubble" component={UjiPerbaikanBubble} fps={30} durationInFrames={150} width={720} height={1280} />
//
// UjiPerbaikanA (180f): jalanMasuk dari kiri (0-45, posisiX diberi agar
// mulai separuh di tepi) -> tawarkan Ember default tanpa geserBenda
// (45-105) -> angkatBenda Ember (105-180). Cek: kaki melangkah bergantian
// + terangkat, tidak ada irisan vertikal di tengah, jari melingkari
// gagang ember di atas benda, benda menempel persis di tangan.
// UjiPerbaikanBubble (150f): Si tunjuk idle hidup + bubble tumbuh per
// beat (keran saja = bubble kecil pas -> +pompa -> +ember -> +teks),
// tanpa label pengulang. Cek: tidak ada area kosong besar di beat 1,
// awan satu outline, Si tidak nyaris diam saat bubble bertambah.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThoughtBubble, Beat } from "./ThoughtBubble";
import { SiBergerak } from "./gesture";
import { Ember, KeranAir, PompaAir } from "./ikon";
import { SubtitleChunk, useFontFakta } from "./teks";

const LatarPolos: React.FC = () => (
  <AbsoluteFill
    style={{ background: "linear-gradient(180deg,#bfe3f7 0%,#e8f6fd 52%,#f7e3bd 52.2%,#eccd93 100%)" }}
  />
);

export const UjiPerbaikanA: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <LatarPolos />
      <div style={{ position: "absolute", left: 44, top: 468 }}>
        {frame < 45 ? (
          <SiBergerak gesture="jalanMasuk" mulai={0} width={372} arahMasuk="kiri" posisiX={44} />
        ) : frame < 105 ? (
          <SiBergerak gesture="tawarkan" mulai={45} width={372} benda={<Ember size={128} />} />
        ) : (
          <SiBergerak gesture="angkatBenda" mulai={105} width={372} benda={<Ember size={128} />} />
        )}
      </div>
      <SubtitleChunk
        kata={frame < 45 ? ["AKU", "DATANG!"] : frame < 105 ? ["PAKAI", "EMBER", "INI"] : ["EMBERNYA", "DIANGKAT!"]}
        keyword={1}
      />
    </AbsoluteFill>
  );
};

export const UjiPerbaikanBubble: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <LatarPolos />
      <ThoughtBubble x={238} y={96} lebar={452} tinggi={330} ekorX={238} ekorY={470} muncul={10}>
        <Beat mulai={14} x={118} y={128} label="KERAN">
          <KeranAir size={128} animasi={(frame % 36) / 36} />
        </Beat>
        <Beat mulai={54} x={248} y={104} label="POMPA">
          <PompaAir size={128} />
        </Beat>
        <Beat mulai={94} x={366} y={140} label="EMBER">
          <Ember size={122} />
        </Beat>
        <Beat mulai={124} x={238} y={252}>
          <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 30, color: "#c73e2e" }}>
            JAM 6!
          </div>
        </Beat>
      </ThoughtBubble>
      <div style={{ position: "absolute", left: 26, top: 452 }}>
        <SiBergerak gesture="tunjuk" mulai={0} width={360} />
      </div>
      <SubtitleChunk kata={["KENAPA", "AIR", "HABIS?"]} keyword={2} />
    </AbsoluteFill>
  );
};
