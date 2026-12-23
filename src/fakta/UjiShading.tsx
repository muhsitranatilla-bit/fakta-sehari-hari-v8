// Komposisi uji sistem shading ilustrasi (bukan video produksi).
// Koordinator: daftarkan di Root.tsx (file ini tidak mengubah Root):
//   import { UjiShadingSi, UjiShadingIkon, UjiShadingLatar } from "./fakta/UjiShading";
//   <Composition id="UjiShadingSi" component={UjiShadingSi} fps={30} durationInFrames={30} width={1440} height={1280} />
//   <Composition id="UjiShadingIkon" component={UjiShadingIkon} fps={30} durationInFrames={30} width={1440} height={1280} />
//   <Composition id="UjiShadingLatar" component={UjiShadingLatar} fps={30} durationInFrames={30} width={1440} height={1280} />
// Tiap komposisi side-by-side: kiri shading={false} (flat lama),
// kanan shading nyala — pose/ikon/latar persis sama, hanya shading beda.
import React from "react";
import { AbsoluteFill } from "remotion";
import { SiPenasaran } from "./SiPenasaran";
import {
  Atap, Buku, Ember, JamDinding, KeranjangPasar, KeranAir, Kopi, Motor,
  NasiPiring, Otak, Pohon, PompaAir, Rumah, TasSekolah, UangKoin,
  type KomponenIkon,
} from "./ikon";
import { LatarDapur, LatarTeras, LatarWarung } from "./latar";
import { FONT_TEKS, useFontFakta } from "./teks";

const Label: React.FC<{ teks: string; kanan?: boolean }> = ({ teks, kanan }) => (
  <div
    style={{
      position: "absolute", left: kanan ? 744 : 24, top: 24, zIndex: 5,
      background: kanan ? "#1d6fd1" : "rgba(38,34,31,0.85)",
      color: "#ffffff", fontFamily: FONT_TEKS, fontWeight: 800, fontSize: 32,
      padding: "10px 22px", borderRadius: 16,
    }}
  >
    {teks}
  </div>
);

const PanelSi: React.FC<{ shading: boolean }> = ({ shading }) => (
  <div style={{ position: "relative", width: 720, height: 1280, overflow: "hidden", background: "#fdf0d5" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 880, background: "#fbe3ae" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 880, bottom: 0, background: "#e8c98a" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 874, height: 10, background: "#c9a86a" }} />
    <div style={{ position: "absolute", left: 118, top: 196 }}>
      <SiPenasaran pose="tunjuk" ekspresi="penasaran" width={484} shading={shading} />
    </div>
    <div style={{ position: "absolute", left: 452, top: 884 }}>
      <SiPenasaran pose="menguap" width={238} shading={shading} />
    </div>
    <div style={{
      position: "absolute", left: 36, top: 1030, fontFamily: FONT_TEKS,
      fontWeight: 700, fontSize: 27, color: "#6e4525", width: 380,
    }}>
      pose tunjuk + menguap, batik biru sama
    </div>
  </div>
);

export const UjiShadingSi: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill style={{ flexDirection: "row" }}>
      <PanelSi shading={false} />
      <PanelSi shading />
      <Label teks="SEBELUM — flat" />
      <Label teks="SESUDAH — shading" kanan />
    </AbsoluteFill>
  );
};

const IKON_UTAMA: { nama: string; komponen: KomponenIkon }[] = [
  { nama: "KeranAir", komponen: KeranAir },
  { nama: "Ember", komponen: Ember },
  { nama: "PompaAir", komponen: PompaAir },
  { nama: "Otak", komponen: Otak },
  { nama: "JamDinding", komponen: JamDinding },
  { nama: "NasiPiring", komponen: NasiPiring },
  { nama: "Kopi", komponen: Kopi },
  { nama: "Motor", komponen: Motor },
  { nama: "Rumah", komponen: Rumah },
  { nama: "Pohon", komponen: Pohon },
  { nama: "UangKoin", komponen: UangKoin },
  { nama: "Atap", komponen: Atap },
  { nama: "KeranjangPasar", komponen: KeranjangPasar },
  { nama: "TasSekolah", komponen: TasSekolah },
  { nama: "Buku", komponen: Buku },
];

const PanelIkon: React.FC<{ shading: boolean }> = ({ shading }) => (
  <div style={{ width: 720, height: 1280, background: "#fdf6e9", padding: "96px 30px 0" }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "26px 10px" }}>
      {IKON_UTAMA.map(({ nama, komponen: Ikon }) => (
        <div key={nama} style={{ textAlign: "center" }}>
          <Ikon size={168} shading={shading} />
          <div style={{ fontFamily: FONT_TEKS, fontSize: 22, fontWeight: 700, color: "#4a4238" }}>{nama}</div>
        </div>
      ))}
    </div>
  </div>
);

export const UjiShadingIkon: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill style={{ flexDirection: "row" }}>
      <PanelIkon shading={false} />
      <PanelIkon shading />
      <Label teks="SEBELUM — flat" />
      <Label teks="SESUDAH — shading" kanan />
    </AbsoluteFill>
  );
};

const LATAR_UJI: { nama: string; komponen: React.FC<{ gerak?: boolean; shading?: boolean }>; geserY: number }[] = [
  { nama: "DAPUR", komponen: LatarDapur, geserY: 300 },
  { nama: "TERAS", komponen: LatarTeras, geserY: 350 },
  { nama: "WARUNG", komponen: LatarWarung, geserY: 250 },
];

/** Satu sel latar 720x426: crop pita tengah latar 720x1280 skala 1. */
const SelLatar: React.FC<{ shading: boolean; nama: string; geserY: number; children: React.ReactNode }> = ({
  shading, nama, geserY, children,
}) => (
  <div style={{ position: "relative", width: 720, height: 426, overflow: "hidden", flexShrink: 0 }}>
    <div style={{ position: "absolute", left: 0, top: -geserY, width: 720, height: 1280 }}>
      {children}
    </div>
    <div style={{
      position: "absolute", left: 16, bottom: 12, zIndex: 5,
      background: shading ? "#1d6fd1" : "rgba(38,34,31,0.85)",
      color: "#ffffff", fontFamily: FONT_TEKS, fontWeight: 800, fontSize: 24,
      padding: "6px 16px", borderRadius: 12,
    }}>
      {nama} — {shading ? "SESUDAH" : "SEBELUM"}
    </div>
  </div>
);

export const UjiShadingLatar: React.FC = () => {
  useFontFakta();
  return (
    <AbsoluteFill style={{ flexDirection: "column" }}>
      {LATAR_UJI.map(({ nama, komponen: Latar, geserY }) => (
        <div key={nama} style={{ display: "flex", flexDirection: "row" }}>
          <SelLatar shading={false} nama={nama} geserY={geserY}>
            <Latar gerak={false} shading={false} />
          </SelLatar>
          <SelLatar shading nama={nama} geserY={geserY}>
            <Latar gerak={false} shading />
          </SelLatar>
        </div>
      ))}
    </AbsoluteFill>
  );
};
