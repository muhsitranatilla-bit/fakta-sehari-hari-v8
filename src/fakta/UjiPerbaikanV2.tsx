// Komposisi uji pasca-perbaikan cacat wajib (audit ikon-gerak 2026-12-23).
// Bukan video produksi.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SiBergerak, Gesture } from "./gesture";
import { Ember } from "./ikon";
import { SubtitleChunk, OverlayShortsQA, useFontFakta } from "./teks";
import { LatarDapur, LatarTeras, LatarWarung } from "./latar";

const GESTURE_SISA: { gesture: Gesture; kata: string[]; benda?: boolean }[] = [
  { gesture: "angkatBenda", kata: ["DIANGKAT", "DULU!"], benda: true },
  { gesture: "geleng", kata: ["BUKAN", "BEGITU"] },
  { gesture: "angguk", kata: ["IYA,", "BETUL!"] },
  { gesture: "kaget", kata: ["HAH?!", "KOK BISA"] },
  { gesture: "menguap", kata: ["NGANTUK", "BANGET"] },
  { gesture: "berpikir", kata: ["HMM,", "KENAPA YA"] },
];

export const UjiGestureSisa: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  const idx = Math.min(5, Math.floor(frame / 45));
  const g = GESTURE_SISA[idx];
  return (
    <AbsoluteFill>
      <LatarTeras waktu="siang" />
      <div style={{ position: "absolute", left: 150, top: 430 }}>
        <SiBergerak
          gesture={g.gesture}
          mulai={idx * 45}
          width={400}
          benda={g.benda ? <Ember size={128} /> : undefined}
        />
      </div>
      <SubtitleChunk kata={g.kata} keyword={0} />
    </AbsoluteFill>
  );
};

export const UjiLatarSi: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  const idx = Math.min(2, Math.floor(frame / 30));
  return (
    <AbsoluteFill>
      {idx === 0 ? <LatarDapur waktu="pagi" /> : idx === 1 ? <LatarTeras waktu="sore" /> : <LatarWarung waktu="siang" />}
      <div style={{ position: "absolute", left: 170, top: 440 }}>
        <SiBergerak gesture="sapa" mulai={idx * 30} width={380} />
      </div>
      <SubtitleChunk kata={["HALO,", "PENASARAN!"]} keyword={1} />
      <OverlayShortsQA />
    </AbsoluteFill>
  );
};
