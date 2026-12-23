// "Rumah" — Fakta Sehari-hari video 04 ("Bagaimana Cara Membuat Rumah?").
// Satu lahan proyek 3D (world.ts) dipose per frame dari timeline story.ts.
// Post chain sama seperti video 01/02/03: InkPass -> lens blur (DOF) -> bloom +
// NEUTRAL tone map + grade, MSAA 4. Overlay HTML ala Harinesia: subtitle 1 baris
// kata kunci kuning, label pil bernomor urutan bangun, strip urutan
// fondasi->rangka->dinding->atap->finishing + panel CTA (S5).
import React, { useMemo, useEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, SHOTS, layersAt, dofAt, OVERLAYS, Label, subAt, Sub } from "./story";
import { SubtitleChunk, PillLabel, useFontFakta, FONT_TEKS } from "../../fakta/teks";

export const RUMAH_FRAMES = TOTAL;

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

// ---------------- HTML overlays (720x1280 space) ----------------
// v2 perbaikan audit: subtitle chunk library (zona aman Shorts, tepi
// bawah <=1000px), pill label library dengan pointer ke titik sasaran
// eksplisit, font Poppins/Noto Display (bukan Arial lagi).
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const pop = (f: number, start: number, dur = 8) => easeOutBack((f - start) / dur);

/** Pecah frasa subtitle lama jadi chunk 2-3 kata mengikuti timing frasa
 *  aslinya (narasi/timing kata tidak berubah); keyword kuning di chunk
 *  yang memuat kata kuncinya. */
const chunkAt = (sub: Sub, f: number): { kata: string[]; keyword: number; pop: number } => {
  const words = sub.text.replace(/[.,!?:]/g, "").split(" ").filter(Boolean);
  const chunks: string[][] = [];
  for (let i = 0; i < words.length;) {
    const sisa = words.length - i;
    const n = sisa === 4 ? 2 : Math.min(3, sisa); // hindari chunk 4 kata / 1 kata
    chunks.push(words.slice(i, i + n));
    i += n;
  }
  const total = Math.max(1, sub.b - sub.a);
  const idx = Math.min(chunks.length - 1, Math.floor(((f - sub.a) / total) * chunks.length));
  const kata = chunks[idx];
  const keyWords = sub.key.toLowerCase().split(" ");
  const keyword = kata.findIndex((w) => keyWords.includes(w.toLowerCase()));
  const chunkStart = sub.a + (idx * total) / chunks.length;
  return { kata, keyword, pop: clamp01((f - chunkStart) / 4) };
};

const NameLabel: React.FC<{ label: Label; f: number }> = ({ label, f }) => (
  <div style={{ position: "absolute", inset: 0, transform: `scale(${pop(f, label.at, 8)})`, transformOrigin: `${label.tx}px ${label.ty}px` }}>
    <PillLabel teks={label.text} x={label.x} y={label.y} keX={label.tx} keY={label.ty} warna="#f2762e" />
  </div>
);

/** Strip urutan bangun S5: chip pop mengikuti narasi urutan (f1055+).
 *  Digeser ke bawah UI atas Shorts (y>=110). */
const Sequence: React.FC<{ f: number }> = ({ f }) => {
  const steps = ["1 FONDASI", "2 RANGKA", "3 DINDING", "4 ATAP", "5 FINISHING"];
  const at = [1055, 1088, 1110, 1130, 1158];
  return (
    <div style={{ position: "absolute", left: 14, right: 110, top: 122, display: "flex",
      alignItems: "center", justifyContent: "center", gap: 4 }}>
      {steps.map((st, i) => (
        <React.Fragment key={st}>
          {i > 0 ? <div style={{ fontFamily: FONT_TEKS, fontSize: 17,
            fontWeight: 700, color: "#FFFFFF", textShadow: "0 2px 0 #0F2A44, 0 3px 8px rgba(0,0,0,0.4)",
            opacity: clamp01((f - at[i]) / 6) }}>{"\u2192"}</div> : null}
          <div style={{ background: i === 4 ? "#FF8A00" : "#FFFFFF", color: i === 4 ? "#FFFFFF" : "#0F2A44",
            fontFamily: FONT_TEKS, fontSize: 16, fontWeight: 700,
            padding: "7px 8px", borderRadius: 999, whiteSpace: "nowrap",
            border: "3px solid #1c1a17", boxShadow: "0 3px 0 #1c1a17",
            transform: `scale(${pop(f, at[i], 9)})` }}>{st}</div>
        </React.Fragment>
      ))}
    </div>
  );
};
const CtaPanel: React.FC<{ f: number }> = ({ f }) => f < 1258 ? null : (
  <div style={{ position: "absolute", left: 290, right: 125, top: 690,
    transform: `scale(${pop(f, 1258, 10)})`, transformOrigin: "50% 100%",
    background: "#FF8A00", borderRadius: 26, padding: "24px 14px 22px",
    border: "4px solid #1c1a17",
    display: "flex", flexDirection: "column", alignItems: "center", boxShadow: "0 6px 0 #1c1a17" }}>
    <div style={{ fontFamily: FONT_TEKS, fontSize: 32, fontWeight: 700,
      color: "#FFFFFF", textAlign: "center", lineHeight: 1.15 }}>Follow Fakta Sehari-hari</div>
    <div style={{ marginTop: 18, background: "#FFFFFF", color: "#FF8A00",
      fontFamily: FONT_TEKS, fontSize: 27, fontWeight: 700,
      padding: "9px 28px", borderRadius: 999,
      transform: `scale(${1 + 0.03 * Math.sin((2 * Math.PI * (f - 1235)) / 45)})` }}>SUBSCRIBE</div>
  </div>
);

const Overlays: React.FC<{ id: number; f: number }> = ({ id, f }) => {
  useFontFakta();
  const o = OVERLAYS[id];
  if (!o) return null;
  const sub = subAt(f);
  const chunk = sub ? chunkAt(sub, f) : null;
  return (
    <>
      {(o.labels ?? []).filter((l) => f >= l.at && f < l.until).map((l) => <NameLabel key={l.text} label={l} f={f} />)}
      {o.sequence ? <Sequence f={f} /> : null}
      {o.cta ? <CtaPanel f={f} /> : null}
      {chunk ? <SubtitleChunk kata={chunk.kata} keyword={chunk.keyword} ukuran={38} bawah={992} pop={chunk.pop} /> : null}
    </>
  );
};

// ---------------- 3D view ----------------
const Inner: React.FC<{ id: number; world: World }> = ({ id, world }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const ShotView: React.FC<{ id: number; world: World; alpha: number }> = ({ id, world, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={720} height={1280} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} world={world} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const RumahShort: React.FC = () => {
  const f = useCurrentFrame();
  const world = useMemo(() => new World(), []);
  const layers = layersAt(f);
  const flash = 0;
  const shotId = layers[layers.length - 1].id;
  return (
    <AbsoluteFill style={{ background: "#f5e9d0" }}>
      {layers.map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} world={world} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Overlays id={shotId} f={f} />
    </AbsoluteFill>
  );
};
