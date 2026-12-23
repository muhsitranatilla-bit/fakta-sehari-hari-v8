// Komposisi uji perbaikan jalur B 2026-12-23: ThoughtBubble scene mini
// (3 beat air jam 6) + timing pose/genggaman. Bukan video produksi.
// Render lewat src/uji-perbaikan-b-entry.tsx (Root.tsx tidak disentuh;
// koordinator yang menggabungkan ke Root bila perlu).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BeatScene, LabelSceneMini, LatarSceneMini, ThoughtBubble } from "./ThoughtBubble";
import { SiBergerak, type Gesture } from "./gesture";
import { Daun, Ember, GrafikTurun, KeranAir, PompaAir, TandaTanya } from "./ikon";
import { SubtitleChunk, useFontFakta } from "./teks";

const INK = "#26221f";

/** Aliran air deras dari mulut keran ke bawah (garis putus bergerak). */
const AliranDeras: React.FC<{ x: number; y: number; tinggi: number; frame: number; tipis?: boolean }> = ({
  x, y, tinggi, frame, tipis = false,
}) => (
  <svg width={70} height={tinggi} style={{ position: "absolute", left: x - 35, top: y, overflow: "visible" }}>
    <path d={`M35 0 Q30 ${tinggi / 2} 35 ${tinggi}`} fill="none" stroke={INK}
      strokeWidth={tipis ? 13 : 25} strokeLinecap="round" />
    <path d={`M35 0 Q30 ${tinggi / 2} 35 ${tinggi}`} fill="none" stroke="#2ea3e8"
      strokeWidth={tipis ? 7 : 16} strokeLinecap="round"
      strokeDasharray="16 12" strokeDashoffset={-(frame * 3.2) % 28} />
    <path d={`M28 4 Q24 ${tinggi / 2} 28 ${tinggi - 4}`} fill="none" stroke="#a8dcf5"
      strokeWidth={tipis ? 3 : 5} strokeLinecap="round" strokeDasharray="10 14"
      strokeDashoffset={-(frame * 3.2 + 8) % 24} />
    {/* percikan di dasar */}
    {[0, 1, 2].map((i) => {
      const f = ((frame + i * 9) % 27) / 27;
      return (
        <circle key={i} cx={35 + (i - 1) * 22 * f} cy={tinggi - 6 - Math.sin(f * Math.PI) * 20}
          r={5 - f * 2} fill="#2ea3e8" opacity={1 - f * 0.7} />
      );
    })}
  </svg>
);

/** Pot tanaman yang disiram. */
const PotTanaman: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x, top: y }}>
    <div style={{ position: "absolute", left: 6, top: -86 }}>
      <Daun size={96} />
    </div>
    <div style={{ position: "absolute", left: 52, top: -104, transform: "scaleX(-1) rotate(24deg)" }}>
      <Daun size={80} warna="#57c256" warna2="#2e7d32" />
    </div>
    <svg width={120} height={92}>
      <path d="M14 14 L106 14 L94 84 Q92 90 84 90 L36 90 Q28 90 26 84 Z"
        fill="#c85a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <rect x={6} y={0} width={108} height={20} rx={7} fill="#a8432a" stroke={INK} strokeWidth={6} />
      <ellipse cx={60} cy={10} rx={44} ry={7} fill="#5b3a22" />
    </svg>
  </div>
);

/**
 * Uji ThoughtBubble scene mini: 3 beat topik air jam 6.
 * Beat 1 (0-49): tetangga menyiram, keran mengalir deras.
 * Beat 2 (50-99): pompa + ember rebutan tekanan.
 * Beat 3 (100-149): keran Si kering, tetes terakhir.
 */
export const UjiBubbleSceneMini: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  const kata =
    frame < 50 ? ["TETANGGA", "NYIRAM!"] : frame < 100 ? ["SEMUA", "NYEDOT", "BARENG"] : ["KERANKU", "KERING…"];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#ffe9c4 0%,#ffd9a0 58%,#f7b267 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 990, bottom: 0, background: "#7ec850", borderTop: `8px solid ${INK}` }} />
      <div style={{ position: "absolute", left: 30, top: 500 }}>
        <SiBergerak gesture="tunjuk" mulai={0} width={320} />
      </div>
      <ThoughtBubble x={148} y={66} lebar={524} tinggi={404} ekorX={252} ekorY={640} muncul={0}>
        {/* BEAT 1 — tetangga menyiram, keran mengalir deras */}
        <BeatScene mulai={0}>
          <LatarSceneMini warnaDinding="#ffe0b2" warnaTanah="#7ec850" garisTanah={0.78}>
            {/* jendela rumah di dinding */}
            <svg width={118} height={132} style={{ position: "absolute", left: 196, top: 42 }}>
              <rect x={6} y={6} width={106} height={120} rx={10} fill="#a8dcf5" stroke={INK} strokeWidth={7} />
              <path d="M59 6 L59 126 M6 66 L112 66" stroke={INK} strokeWidth={6} />
              <path d="M18 108 L52 22" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" opacity={0.8} />
            </svg>
            <LabelSceneMini teks="JAM 6 PAGI" x={66} y={30} warna="#f28c28" />
            <div style={{ position: "absolute", left: 44, bottom: 40 }}>
              <SiBergerak gesture="tunjuk" mulai={0} varian="teman" ekspresi="senyum" width={178} />
            </div>
            <PotTanaman x={238} y={292} />
            <div style={{ position: "absolute", left: 338, top: 88 }}>
              <KeranAir size={142} animasi={(frame % 30) / 30} />
            </div>
            <AliranDeras x={338 + 81} y={88 + 100} tinggi={104} frame={frame} />
            <div style={{ position: "absolute", left: 352, bottom: 42 }}>
              <Ember size={128} />
            </div>
          </LatarSceneMini>
        </BeatScene>
        {/* BEAT 2 — pompa + ember rebutan tekanan */}
        <BeatScene mulai={50}>
          <LatarSceneMini warnaLangit="#cdeffd" warnaTanah="#8fd45e" garisTanah={0.8} awan>
            <LabelSceneMini teks="SEMUA NYEDOT BARENG" x={58} y={28} warna="#1d6fd1" ukuran={25} />
            <div style={{ position: "absolute", right: 48, top: 96 }}>
              <GrafikTurun size={80} />
            </div>
            <div style={{ position: "absolute", left: 168, top: 74 }}>
              <PompaAir size={238} animasi={(frame % 36) / 36} />
            </div>
            <div style={{ position: "absolute", left: 30, bottom: 42 }}>
              <SiBergerak gesture="tunjuk" mulai={50} varian="teman" ekspresi="penasaran" width={158} />
            </div>
            <div style={{ position: "absolute", right: 34, bottom: 42 }}>
              <SiBergerak gesture="diam" mulai={50} ekspresi="penasaran" width={158} flip />
            </div>
            <div style={{ position: "absolute", left: 150, bottom: 30 }}>
              <Ember size={104} warna="#1d6fd1" />
            </div>
            <div style={{ position: "absolute", right: 152, bottom: 30 }}>
              <Ember size={104} warna="#f2a71b" />
            </div>
          </LatarSceneMini>
        </BeatScene>
        {/* BEAT 3 — keran Si kering, tetes terakhir */}
        <BeatScene mulai={100}>
          <LatarSceneMini warnaDinding="#bfe3ea" ubin warnaTanah="#9db8c9" garisTanah={0.82} rumput={false}>
            <LabelSceneMini teks="KERANKU KERING…" x={62} y={28} warna="#e23b4e" />
            <div style={{ position: "absolute", left: 58, bottom: 38 }}>
              <SiBergerak gesture="diam" mulai={100} ekspresi="penasaran" width={182} />
            </div>
            <div style={{ position: "absolute", left: 196, top: 96 }}>
              <TandaTanya size={76} />
            </div>
            <div style={{ position: "absolute", left: 286, top: 80 }}>
              <KeranAir size={186} warna="#b9c6cf" animasi={0.15} />
            </div>
            {/* satu tetes terakhir jatuh pelan dari mulut keran */}
            {(() => {
              const f = ((frame - 100) % 42) / 42;
              return (
                <svg width={44} height={150} style={{ position: "absolute", left: 286 + 104 - 22, top: 80 + 128, overflow: "visible" }}>
                  <path
                    d={`M22 ${f * 118} Q34 ${f * 118 + 16} 30 ${f * 118 + 26}
                        A11 11 0 1 1 14 ${f * 118 + 26} Q10 ${f * 118 + 16} 22 ${f * 118} Z`}
                    fill="#2ea3e8" stroke={INK} strokeWidth={4} opacity={1 - f * 0.45}
                  />
                  <ellipse cx={22} cy={140} rx={8 + f * 22} ry={3 + f * 4} fill="none"
                    stroke="#2ea3e8" strokeWidth={4} opacity={f * 0.8} />
                </svg>
              );
            })()}
            {/* ember kosong miring */}
            <div style={{ position: "absolute", right: 84, bottom: 44, transform: "rotate(-16deg)" }}>
              <Ember size={122} warna="#8a8f98" warna2="#c9d4dc" />
            </div>
          </LatarSceneMini>
        </BeatScene>
      </ThoughtBubble>
      <SubtitleChunk kata={kata} keyword={kata.length - 1} />
    </AbsoluteFill>
  );
};

const SEGMEN_TIMING: { gesture: Gesture; mulai: number; kata: string[]; benda?: boolean }[] = [
  { gesture: "tawarkan", mulai: 0, kata: ["NIH,", "EMBERNYA!"], benda: true },
  { gesture: "geleng", mulai: 60, kata: ["BUKAN", "BEGITU"] },
  { gesture: "angguk", mulai: 105, kata: ["IYA,", "BETUL!"] },
  { gesture: "angkatBenda", mulai: 150, kata: ["DIANGKAT", "TINGGI!"], benda: true },
];

/**
 * Uji timing pose + genggaman: tawarkan ember besar 2 dtk (pose tidak
 * ditahan statis), geleng 1,5 dtk, angguk 1,5 dtk, angkat 2 dtk.
 * Ember dipanggil gaya lama size={128} — harus ikut membesar otomatis.
 * Latar polos supaya motion-diff mengukur karakter, bukan latar.
 */
export const UjiTimingPose: React.FC = () => {
  useFontFakta();
  const frame = useCurrentFrame();
  const seg = [...SEGMEN_TIMING].reverse().find((s) => frame >= s.mulai) ?? SEGMEN_TIMING[0];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#ffe3b3 0%,#ffd08a 62%,#f7b267 100%)" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 990, bottom: 0, background: "#7ec850", borderTop: `8px solid ${INK}` }} />
      <div style={{ position: "absolute", left: 142, top: 318 }}>
        <SiBergerak
          gesture={seg.gesture}
          mulai={seg.mulai}
          width={436}
          benda={seg.benda ? <Ember size={128} /> : undefined}
        />
      </div>
      <SubtitleChunk kata={seg.kata} keyword={seg.kata.length - 1} />
    </AbsoluteFill>
  );
};
