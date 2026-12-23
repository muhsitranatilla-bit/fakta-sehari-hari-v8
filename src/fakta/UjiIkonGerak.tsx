// Komposisi uji perbaikan ikon + gerakan (bukan video produksi).
// UjiIkon: contact sheet semua ikon berlabel + uji ukuran kecil.
// UjiBubble: thought-bubble 3 beat + Si menunjuk + world-motion.
// UjiGerak: klip 6 dtk, 5 gesture berurutan + world-motion.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SiPenasaran } from "./SiPenasaran";
import { ThoughtBubble, Beat } from "./ThoughtBubble";
import { SiBergerak, type Gesture } from "./gesture";
import { AwanJalan, CahayaJendela, DaunBergoyang, JamBergerak, UapNaik } from "./dunia";
import { Ember, IKON_KATALOG, KeranAir, Kopi, PompaAir } from "./ikon";
import { SubtitleChunk, useFontFakta, FONT_TEKS } from "./teks";

export const UjiIkon: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill style={{ background: "#fdf6e9", padding: 26 }}>
      <div style={{ fontFamily: FONT_TEKS, fontWeight: 700, fontSize: 34, color: "#26221f", marginBottom: 14 }}>
        Library ikon Fakta Sehari-hari ({IKON_KATALOG.length})
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "10px 6px" }}>
        {IKON_KATALOG.map(({ nama, komponen: Ikon }) => (
          <div key={nama} style={{ textAlign: "center" }}>
            <Ikon size={96} />
            <div style={{ fontFamily: FONT_TEKS, fontSize: 17, fontWeight: 700, color: "#4a4238" }}>{nama}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 16 }}>
        <div style={{ fontFamily: FONT_TEKS, fontSize: 19, fontWeight: 700, color: "#4a4238" }}>
          Ukuran kecil 48px:
        </div>
        <KeranAir size={48} />
        <PompaAir size={48} />
        <Ember size={48} />
        <Kopi size={48} />
      </div>
    </AbsoluteFill>
  );
};

const LatarUji: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#bfe3f7 0%,#e8f6fd 52%,#f7e3bd 52.2%,#eccd93 100%)" }} />
    <AwanJalan x={0} y={36} ukuran={170} kecepatan={1.4} />
    <AwanJalan x={240} y={130} ukuran={120} kecepatan={1} fase={0.45} />
    <CahayaJendela x={430} y={210} lebar={270} tinggi={330} />
    <JamBergerak x={566} y={452} ukuran={122} jamMenit={[5, 58]} kecepatan={6} />
    <DaunBergoyang x={596} y={586} ukuran={118} />
    <div style={{ position: "absolute", left: 548, top: 716 }}>
      <Kopi size={110} />
      <UapNaik x={6} y={-86} ukuran={98} />
    </div>
  </>
);

export const UjiBubble: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill>
      <LatarUji />
      <ThoughtBubble x={238} y={96} lebar={452} tinggi={330} ekorX={238} ekorY={470} muncul={-30}>
        <Beat mulai={-26} x={118} y={128} label="KERAN">
          <KeranAir size={128} animasi={0.35} />
        </Beat>
        <Beat mulai={-18} x={248} y={104} label="POMPA">
          <PompaAir size={128} />
        </Beat>
        <Beat mulai={-10} x={366} y={140} label="EMBER">
          <Ember size={122} />
        </Beat>
        <Beat mulai={-4} x={238} y={252}>
          <div style={{ fontFamily: FONT_TEKS, fontWeight: 700, fontSize: 30, color: "#c73e2e" }}>JAM 6!</div>
        </Beat>
      </ThoughtBubble>
      <div style={{ position: "absolute", left: 26, top: 452 }}>
        <SiBergerak gesture="tunjuk" mulai={-30} width={360} />
      </div>
      <SubtitleChunk kata={["KENAPA", "AIR", "HABIS?"]} keyword={2} />
    </AbsoluteFill>
  );
};

const SEGMEN: Array<{ sampai: number; gesture: Gesture; mulai: number; kata: string[]; keyword: number }> = [
  { sampai: 45, gesture: "jalanMasuk", mulai: 0, kata: ["HALO,", "AKU", "SI!"], keyword: 2 },
  { sampai: 78, gesture: "sapa", mulai: 45, kata: ["HALO", "SEMUA!"], keyword: 1 },
  { sampai: 116, gesture: "tunjuk", mulai: 78, kata: ["LIHAT", "KERAN", "ITU!"], keyword: 1 },
  { sampai: 150, gesture: "tawarkan", mulai: 116, kata: ["PAKAI", "EMBER", "INI"], keyword: 1 },
  { sampai: 180, gesture: "tertawa", mulai: 150, kata: ["HAHA,", "KETAHUAN!"], keyword: 0 },
];

export const UjiGerak: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  const seg = SEGMEN.find((s) => frame < s.sampai) ?? SEGMEN[SEGMEN.length - 1];
  return (
    <AbsoluteFill>
      <LatarUji />
      {frame >= 78 && (
        <ThoughtBubble x={300} y={110} lebar={392} tinggi={300} ekorX={270} ekorY={470} muncul={80}>
          <Beat mulai={84} x={112} y={126} label="KERAN">
            <KeranAir size={124} animasi={(frame % 36) / 36} />
          </Beat>
          <Beat mulai={98} x={262} y={118} label="POMPA">
            <PompaAir size={124} />
          </Beat>
          <Beat mulai={110} x={196} y={238}>
            <div style={{ fontFamily: FONT_TEKS, fontWeight: 700, fontSize: 34, color: "#c73e2e" }}>06.00</div>
          </Beat>
        </ThoughtBubble>
      )}
      <div style={{ position: "absolute", left: 44, top: 468 }}>
        <SiBergerak
          key={seg.gesture}
          gesture={seg.gesture}
          mulai={seg.mulai}
          width={372}
          benda={seg.gesture === "tawarkan" ? <Ember size={128} /> : undefined}
        />
      </div>
      <SubtitleChunk kata={seg.kata} keyword={seg.keyword} />
    </AbsoluteFill>
  );
};

/** Si memeriksa keran dengan kaca pembesar: ikon di dalam lensa. */
export const UjiLensa: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill style={{ background: "#fdf6e9" }}>
      <div style={{ position: "absolute", left: 120, top: 330 }}>
        <SiPenasaran
          pose="kaca"
          width={480}
          objekKaca={
            <g transform="translate(280 276)">
              <foreignObject x={0} y={0} width={84} height={84}>
                <KeranAir size={84} animasi={0.4} />
              </foreignObject>
            </g>
          }
        />
      </div>
      <SubtitleChunk kata={["KERANNYA", "MENETES!"]} keyword={1} />
    </AbsoluteFill>
  );
};
