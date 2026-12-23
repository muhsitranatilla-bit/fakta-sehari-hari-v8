// Air jam 6 — Fakta Sehari-hari ("Setiap Jam 6 Air Selalu Menghilang,
// Ternyata Pelakunya di Bawah Tanah").
// Satu lingkungan kamar 3D (world.ts) dipose per frame dari timeline story.ts.
// Post chain sama seperti video 01-03: InkPass -> lens blur (DOF) -> bloom +
// NEUTRAL tone map + grade, MSAA 4. Overlay HTML ala Harinesia: subtitle 1 baris
// kata kunci kuning, label pil (AIR MENGHILANG?! / DICURI JAM 6? /
// PELAKUNYA DI BAWAH TANAH), teks hero "KALAH REBUTAN!" (S4), panel CTA (S5).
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
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, OVERLAYS, Label, subAt } from "./story";

export const AIRJAM6_FRAMES = TOTAL;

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
const SUB_SHADOW = "0 2px 0 #0F2A44, 2px 0 0 #0F2A44, -2px 0 0 #0F2A44, 0 -2px 0 #0F2A44, 2px 2px 0 #0F2A44, -2px -2px 0 #0F2A44, 2px -2px 0 #0F2A44, -2px 2px 0 #0F2A44, 0 4px 10px rgba(0,0,0,0.45)";
const Subtitle: React.FC<{ sub: string; subKey: string }> = ({ sub, subKey }) => {
  const i = sub.indexOf(subKey);
  const before = i >= 0 ? sub.slice(0, i) : sub, key = i >= 0 ? subKey : "", after = i >= 0 ? sub.slice(i + subKey.length) : "";
  return (
    <div style={{ position: "absolute", left: 20, right: 20, bottom: 54, textAlign: "center",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 32, fontWeight: 900, lineHeight: 1.15, whiteSpace: "nowrap",
      color: "#FFFFFF", textShadow: SUB_SHADOW }}>
      {before}<span style={{ color: "#FFC53D" }}>{key}</span>{after}
    </div>
  );
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const pop = (f: number, start: number, dur = 8) => easeOutBack((f - start) / dur);

/** white pill + dotted pointer line down to the object (pop-in di awal adegan) */
const NameLabel: React.FC<{ label: Label; f: number; start: number }> = ({ label, f, start }) => (
  <div style={{ position: "absolute", left: `${label.x}%`, top: `${label.y}%`,
    transform: `scale(${pop(f, start, 8)})`, transformOrigin: "50% 0" }}>
    <div style={{ display: "inline-block", background: "#FFFFFF", color: "#0F2A44",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 30, fontWeight: 900,
      padding: "10px 22px", borderRadius: 999, boxShadow: "0 3px 10px rgba(0,0,0,0.35)" }}>{label.text}</div>
    <div style={{ marginLeft: label.px ?? 52, width: 0, height: label.pointer, borderLeft: "3px dotted #FFFFFF",
      filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }} />
  </div>
);


/** Teks hero twist S4. */
const Hero: React.FC<{ f: number }> = ({ f }) => {
  const a = 928; // kata "kalah"
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 56, textAlign: "center",
      fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 900, lineHeight: 1.05,
      transform: `scale(${pop(f, a, 10)})` }}>
      <div style={{ fontSize: 82, color: "#FFFFFF",
        textShadow: "0 3px 0 #0F2A44, 3px 0 0 #0F2A44, -3px 0 0 #0F2A44, 0 -3px 0 #0F2A44, 0 6px 14px rgba(0,0,0,0.4)" }}>
        KALAH <span style={{ color: "#FFC53D" }}>REBUTAN!</span></div>
      <div style={{ fontSize: 36, color: "#FFF3E0", marginTop: 12,
        textShadow: "0 2px 0 #0F2A44, 2px 0 0 #0F2A44, -2px 0 0 #0F2A44, 0 -2px 0 #0F2A44, 0 4px 10px rgba(0,0,0,0.4)",
        opacity: clamp01((f - 968) / 10) }}>di bawah tanah</div>
    </div>
  );
};


const CtaPanel: React.FC<{ f: number }> = ({ f }) => f < 1166 ? null : (
  <div style={{ position: "absolute", left: 60, right: 60, top: 760,
    transform: `scale(${pop(f, 1166, 10)})`, transformOrigin: "50% 100%",
    background: "#FF8A00", borderRadius: 26, padding: "34px 20px 30px",
    display: "flex", flexDirection: "column", alignItems: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.3)" }}>
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 42, fontWeight: 900,
      color: "#FFFFFF", textAlign: "center", lineHeight: 1.15 }}>Follow Fakta Sehari-hari</div>
    <div style={{ marginTop: 20, background: "#FFFFFF", color: "#FF8A00",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 30, fontWeight: 900,
      padding: "10px 30px", borderRadius: 999,
      transform: `scale(${1 + 0.03 * Math.sin((2 * Math.PI * (f - 1166)) / 45)})` }}>SUBSCRIBE</div>
  </div>
);

const Overlays: React.FC<{ id: number; f: number }> = ({ id, f }) => {
  const o = OVERLAYS[id];
  if (!o) return null;
  const sub = subAt(f);
  return (
    <>
      {(o.labels ?? []).filter((l) => f >= l.at).map((l) => <NameLabel key={l.text} label={l} f={f} start={l.at} />)}
      {o.cta ? <CtaPanel f={f} /> : null}
      {o.hero ? <Hero f={f} /> : null}
      {sub ? <Subtitle sub={sub.text} subKey={sub.key} /> : null}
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

export const AirJam6Short: React.FC = () => {
  const f = useCurrentFrame();
  const world = useMemo(() => new World(), []);
  const layers = layersAt(f);
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  const shotId = layers[layers.length - 1].id;
  return (
    <AbsoluteFill style={{ background: "#f5e9d0" }}>
      {layers.map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} world={world} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Overlays id={shotId} f={f} />
    </AbsoluteFill>
  );
};
