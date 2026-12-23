// Komposisi uji perbaikan jalur B 2026-12-23: ThoughtBubble scene mini
// (3 beat air jam 6) + timing pose/genggaman. Bukan video produksi.
//
// Perbaikan audit shading-bubble bagian 2 (2026-12-23 malam): karakter
// di dalam bubble MENYEBABKAN kejadian — beat 1 tetangga BENAR menyiram
// (ember miring di tangannya, air melengkung kena tanaman basah
// berkilau), beat 2 tetangga BENAR memompa (tangan di gagang tuas
// bergerak naik-turun, air mengalir di pipa bawah tanah ke pompa dan
// corong menuang ke bak), beat 3 keran kering. Label bubble hanya info
// baru (06.00 PAGI / TEKANAN TURUN / 06.10), tidak mengulang subtitle.
// Si utama di kiri-bawah menunjuk ke kanan-atas ke arah bubble
// (lengan tunjuk diputar -42 derajat terangkat + bubble di kanan-atas;
// pose langsung SiPenasaran agar arah tunjuk tidak berputar ke arah
// lain oleh siklus gesture).
//
// BubbleTestScene (90 frame, 3 beat x 30) diekspor untuk didaftarkan
// parent sebagai BubbleTestShort di Root.tsx:
//   <Composition id="BubbleTestShort" component={BubbleTestScene}
//     fps={30} durationInFrames={90} width={720} height={1280} />
// UjiBubbleSceneMini = scene sama versi lambat 150 frame (3 beat x 50)
// untuk still/QA. Root.tsx tidak disentuh dari file ini.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  AliranAirMelengkung, BeatScene, EmberMenyiram, LabelSceneMini,
  LatarSceneMini, LenganAktorMini, PompaTuasMini, ThoughtBubble,
  titikBibirEmberMenyiram, titikGagangPompaTuas,
} from "./ThoughtBubble";
import { SiBergerak, type Gesture } from "./gesture";
import { SiPenasaran } from "./SiPenasaran";
import { Daun, Ember, KeranAir, TandaTanya } from "./ikon";
import { SubtitleChunk, useFontFakta } from "./teks";

const INK = "#26221f";
/** Kotak bubble scene uji; primitif aksi memakai koordinat kotak ini. */
const BUBBLE = { x: 178, y: 52, lebar: 512, tinggi: 396 };

/** Pot tanaman yang BENAR basah: tanah gelap basah, daun berkilau + tetes, genangan. */
const PotTanamanBasah: React.FC<{ x: number; y: number; frame: number }> = ({ x, y, frame }) => {
  const goyang = Math.sin((frame / 26) * Math.PI * 2) * 2.2;
  return (
    <>
      {/* genangan air di kaki pot + riak */}
      <svg width={200} height={48} style={{ position: "absolute", left: x - 34, top: y + 58, overflow: "visible" }}>
        <ellipse cx={100} cy={24} rx={88} ry={17} fill="#54b9e8" stroke={INK} strokeWidth={5} opacity={0.9} />
        <ellipse cx={100} cy={24} rx={26 + ((frame % 24) / 24) * 44} ry={5 + ((frame % 24) / 24) * 8}
          fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.85 - ((frame % 24) / 24) * 0.55} />
        <ellipse cx={66} cy={18} rx={26} ry={5} fill="#ffffff" opacity={0.65} />
      </svg>
      <div style={{ position: "absolute", left: x, top: y }}>
        <div style={{ position: "absolute", left: 2, top: -92, transform: `rotate(${goyang}deg)`, transformOrigin: "50% 100%" }}>
          <Daun size={102} />
        </div>
        <div style={{ position: "absolute", left: 54, top: -112, transform: `scaleX(-1) rotate(${24 - goyang}deg)`, transformOrigin: "50% 100%" }}>
          <Daun size={86} warna="#57c256" warna2="#2e7d32" />
        </div>
        {/* kilau basah + tetes air menempel di daun */}
        <svg width={170} height={130} style={{ position: "absolute", left: -8, top: -118, overflow: "visible" }}>
          <path d="M34 78 Q52 44 92 30 M96 92 Q118 58 150 48" fill="none" stroke="#ffffff"
            strokeWidth={7} strokeLinecap="round" opacity={0.75} />
          {[[52, 66], [88, 44], [124, 70], [104, 92], [66, 96]].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={7} fill="#54b9e8" stroke={INK} strokeWidth={3.5} />
              <circle cx={cx - 2.5} cy={cy - 2.5} r={2.2} fill="#ffffff" />
            </g>
          ))}
          {/* tetes jatuh dari ujung daun ke tanah pot */}
          {[0, 1].map((i) => {
            const f = ((frame + i * 13) % 26) / 26;
            return (
              <circle key={i} cx={58 + i * 62} cy={104 + f * 26} r={5 - f * 1.6}
                fill="#2ea3e8" opacity={1 - f * 0.5} />
            );
          })}
        </svg>
        <svg width={124} height={94}>
          <path d="M14 14 L110 14 L98 86 Q96 92 88 92 L36 92 Q28 92 26 86 Z"
            fill="#c85a3a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <rect x={6} y={0} width={112} height={20} rx={7} fill="#a8432a" stroke={INK} strokeWidth={6} />
          {/* tanah basah gelap berkilau (kena siraman) */}
          <ellipse cx={62} cy={10} rx={46} ry={7.5} fill="#3d2413" />
          <ellipse cx={48} cy={8} rx={20} ry={3.4} fill="#54b9e8" opacity={0.85} />
          <path d="M30 44 Q62 54 94 44" fill="none" stroke="#7c3a22" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
        </svg>
      </div>
    </>
  );
};

/** Bak penampung air di bawah corong pompa: permukaan beriak, tanpa gagang. */
const BakPenampung: React.FC<{ x: number; y: number; frame: number }> = ({ x, y, frame }) => (
  <svg width={124} height={86} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <path d="M8 12 L116 12 L106 76 Q104 82 96 82 L28 82 Q20 82 18 76 Z"
      fill="#1d6fd1" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <ellipse cx={62} cy={12} rx={54} ry={10} fill="#2ea3e8" stroke={INK} strokeWidth={5} />
    <ellipse cx={62} cy={12} rx={12 + ((frame % 22) / 22) * 34} ry={2.6 + ((frame % 22) / 22) * 5.4}
      fill="none" stroke="#ffffff" strokeWidth={3.6} opacity={0.9 - ((frame % 22) / 22) * 0.6} />
    <path d="M24 46 L100 46" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.5} />
  </svg>
);

/**
 * Scene uji bubble air jam 6, 3 beat sama panjang (`durasiBeat` frame):
 * beat 1 tetangga menyiram tanaman, beat 2 memompa (tekanan turun),
 * beat 3 keran Si kering. Si utama menunjuk ke arah bubble, subtitle
 * zona aman (SubtitleChunk terkunci di atas UI Shorts).
 */
const SceneBubbleAirJam6: React.FC<{ durasiBeat: number }> = ({ durasiBeat }) => {
  useFontFakta();
  const frame = useCurrentFrame();
  const beat = Math.min(2, Math.floor(frame / durasiBeat));
  const kata =
    beat === 0 ? ["TETANGGA", "NYIRAM!"] : beat === 1 ? ["SEMUA", "NYEDOT", "BARENG"] : ["KERANKU", "KERING…"];

  // Beat 1: ayunan siraman — ember makin miring, air makin deras, badan ikut
  const ayunSiram = Math.sin((frame / 26) * Math.PI * 2);
  const sudutEmber = 40 + ayunSiram * 7;
  const genggamEmber: [number, number] = [262, 150];
  const bibirEmber = titikBibirEmberMenyiram(genggamEmber[0], genggamEmber[1], 104, sudutEmber);

  // Beat 2: ayunan tuas pompa periode 24 frame; aliran deras saat tuas turun
  const ayunPompa = Math.sin(((frame - durasiBeat) / 24) * Math.PI * 2);
  const sudutTuas = ayunPompa * 20;
  const pivotPompa: [number, number] = [306, 168];
  const gagangPompa = titikGagangPompaTuas(pivotPompa[0], pivotPompa[1], 172, sudutTuas);
  const faktorTurun = (1 - ayunPompa) / 2;

  // Beat 3: tetes terakhir jatuh pelan berulang
  const fTetes = Math.max(0, frame - durasiBeat * 2) % 42 / 42;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#ffe9c4 0%,#ffd9a0 58%,#f7b267 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 884, bottom: 0, background: "#7ec850", borderTop: `8px solid ${INK}` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1010, bottom: 0, background: "rgba(0,0,0,0.10)" }} />
      {/* Si utama kiri-bawah MENUNJUK KE ARAH BUBBLE (kanan-atas):
          lengan tunjuk terangkat -42 derajat, jari mengarah ke bubble. */}
      <div style={{
        position: "absolute", left: 36, top: 462,
        transform: `translateY(${Math.sin((frame / 34) * Math.PI * 2) * 3}px) rotate(${Math.sin((frame / 34) * Math.PI * 2) * 0.8}deg)`,
        transformOrigin: "50% 100%",
      }}>
        <SiPenasaran pose="tunjuk" ekspresi="penasaran" width={332}
          putarLenganKanan={-42 + Math.sin((frame / 25) * Math.PI * 2) * 5}
          putarKepala={-5 + Math.sin((frame / 34) * Math.PI * 2) * 2} geserKepala={[9, -4]} />
      </div>
      <ThoughtBubble x={BUBBLE.x} y={BUBBLE.y} lebar={BUBBLE.lebar} tinggi={BUBBLE.tinggi}
        ekorX={218} ekorY={468} muncul={0}>
        {/* BEAT 1 — tetangga BENAR menyiram: ember miring di tangannya,
            air melengkung dari bibir ember KENA tanaman basah berkilau */}
        <BeatScene mulai={0}>
          <LatarSceneMini warnaDinding="#ffe0b2" warnaTanah="#7ec850" garisTanah={0.78}>
            <svg width={80} height={80} style={{ position: "absolute", left: 352, top: 34 }}>
              <circle cx={40} cy={40} r={33} fill="#ffffff" stroke={INK} strokeWidth={7} />
              <path d="M40 14 L40 22 M40 58 L40 66 M14 40 L22 40 M58 40 L66 40" stroke={INK} strokeWidth={5} strokeLinecap="round" />
              <path d="M40 40 L40 20 M40 40 L40 58" stroke="#e4572e" strokeWidth={7} strokeLinecap="round" />
              <circle cx={40} cy={40} r={5} fill={INK} />
            </svg>
            <LabelSceneMini teks="06.00 PAGI" x={80} y={32} warna="#f28c28" />
            <PotTanamanBasah x={330} y={258} frame={frame} />
            <div style={{
              position: "absolute", left: 34, bottom: 36,
              transform: `translateY(${-ayunSiram * 2}px) rotate(${2.5 + ayunSiram * 1.4}deg)`,
              transformOrigin: "50% 100%",
            }}>
              <SiPenasaran varian="teman" pose="tunjuk" ekspresi="senyum" width={182}
                putarLenganKanan={-46 - ayunSiram * 7} />
            </div>
            <EmberMenyiram x={genggamEmber[0]} y={genggamEmber[1]} ukuran={104}
              sudut={sudutEmber} lebar={BUBBLE.lebar} tinggi={BUBBLE.tinggi} />
            <AliranAirMelengkung dari={bibirEmber} ke={[388, 254]} frame={frame}
              kuat={0.72 + ayunSiram * 0.28} lebar={BUBBLE.lebar} tinggi={BUBBLE.tinggi} />
            <LenganAktorMini bahu={[158, 236]} tangan={genggamEmber} tekuk={[0, 34]}
              warnaBaju="#2e9e5b" lebar={BUBBLE.lebar} tinggi={BUBBLE.tinggi} />
          </LatarSceneMini>
        </BeatScene>
        {/* BEAT 2 — tetangga BENAR memompa: tangan di gagang tuas naik-
            turun, badan ikut berayun, air pipa bawah tanah mengalir ke
            pompa, corong menuang ke bak beriak */}
        <BeatScene mulai={durasiBeat}>
          <LatarSceneMini warnaLangit="#cdeffd" warnaTanah="#8fd45e" garisTanah={0.8} awan>
            <LabelSceneMini teks="TEKANAN TURUN" x={74} y={32} warna="#1d6fd1" ukuran={24} />
            {/* tanah bawah: pipa terlihat di dalam tanah */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 328, bottom: 0, background: "#7c4a26" }} />
            <div style={{
              position: "absolute", left: 30, bottom: 62,
              transform: `translateY(${-ayunPompa * 5}px) rotate(${-ayunPompa * 2.5}deg)`,
              transformOrigin: "50% 100%",
            }}>
              <SiPenasaran varian="teman" pose="tunjuk" ekspresi="penasaran" width={188}
                putarLenganKanan={-38 - sudutTuas * 1.2} />
            </div>
            <PompaTuasMini x={pivotPompa[0]} y={pivotPompa[1]} ukuran={172}
              sudutTuas={sudutTuas} frame={frame} aliran={0.4 + faktorTurun * 0.6}
              bakY={282} pipaY={352} lebar={BUBBLE.lebar} tinggi={BUBBLE.tinggi} />
            <BakPenampung x={340} y={272} frame={frame} />
            <LenganAktorMini bahu={[158, 212]} tangan={gagangPompa}
              tekuk={[-40 * faktorTurun, 8 + 34 * faktorTurun]}
              warnaBaju="#2e9e5b" lebar={BUBBLE.lebar} tinggi={BUBBLE.tinggi} />
          </LatarSceneMini>
        </BeatScene>
        {/* BEAT 3 — keran Si kering: tetes terakhir, ember kosong miring,
            tanah kering retak (tanpa genangan) */}
        <BeatScene mulai={durasiBeat * 2}>
          <LatarSceneMini warnaDinding="#bfe3ea" ubin warnaTanah="#9db8c9" garisTanah={0.82} rumput={false}>
            <LabelSceneMini teks="06.10" x={74} y={32} warna="#e23b4e" />
            <div style={{ position: "absolute", left: 52, bottom: 38 }}>
              <SiPenasaran pose="diam" ekspresi="penasaran" width={186} />
            </div>
            <div style={{ position: "absolute", left: 240, top: 88 }}>
              <TandaTanya size={72} />
            </div>
            <div style={{
              position: "absolute", left: 282, top: 68,
              transform: `rotate(${Math.sin((frame / 30) * Math.PI * 2) * 1.6}deg)`,
              transformOrigin: "56% 14%",
            }}>
              <KeranAir size={168} warna="#b9c6cf" animasi={0.12} />
            </div>
            <svg width={44} height={132} style={{ position: "absolute", left: 355, top: 190, overflow: "visible" }}>
              <path
                d={`M22 ${fTetes * 64} Q34 ${fTetes * 64 + 16} 30 ${fTetes * 64 + 26}
                    A11 11 0 1 1 14 ${fTetes * 64 + 26} Q10 ${fTetes * 64 + 16} 22 ${fTetes * 64} Z`}
                fill="#2ea3e8" stroke={INK} strokeWidth={4} opacity={1 - fTetes * 0.45}
              />
            </svg>
            {/* ember kosong miring: permukaan dalam pucat kering, bukan air */}
            <div style={{ position: "absolute", right: 84, bottom: 46, transform: "rotate(-16deg)" }}>
              <Ember size={120} warna="#8a8f98" warna2="#eef1f4" />
            </div>
            {/* tanah kering retak di bawah keran */}
            <svg width={190} height={44} style={{ position: "absolute", left: 288, top: 340, overflow: "visible" }}>
              <ellipse cx={95} cy={20} rx={86} ry={15} fill="none" stroke="#5f7684" strokeWidth={4} strokeDasharray="9 8" opacity={0.8} />
              <path d="M34 20 L66 14 L92 22 L124 13 L156 20 M66 14 L58 28 M92 22 L100 33 M124 13 L132 27"
                fill="none" stroke="#5f7684" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
            </svg>
          </LatarSceneMini>
        </BeatScene>
      </ThoughtBubble>
      <SubtitleChunk kata={kata} keyword={kata.length - 1} />
    </AbsoluteFill>
  );
};

/**
 * Scene uji bubble untuk BubbleTestShort parent: 90 frame (3 beat x 30
 * frame @30fps), Si menunjuk bubble + bubble 3 beat penyebab kejadian
 * + subtitle zona aman. Daftarkan di Root.tsx (parent) sebagai
 * BubbleTestShort durationInFrames=90, 720x1280.
 */
export const BubbleTestScene: React.FC = () => <SceneBubbleAirJam6 durasiBeat={30} />;

/** Versi lambat scene sama (150 frame, 3 beat x 50) untuk still/QA. */
export const UjiBubbleSceneMini: React.FC = () => <SceneBubbleAirJam6 durasiBeat={50} />;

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
