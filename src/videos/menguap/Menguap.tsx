// "Menguap" — Fakta Sehari-hari video 05 ("Kenapa Kita Menguap Saat Mengantuk?").
// Satu lingkungan kamar 3D (world.ts) dipose per frame dari timeline story.ts.
// Post chain sama seperti video 01-03: InkPass -> lens blur (DOF) -> bloom +
// NEUTRAL tone map + grade, MSAA 4. Overlay HTML ala Harinesia: subtitle 1 baris
// kata kunci kuning, label pil (MENGUAP LAGI?! / IKUT-IKUTAN), kartu diagram
// pendingin otak (S3), teks hero "BUKAN MALAS!" (S4), panel CTA (S5).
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

export const MENGUAP_FRAMES = TOTAL;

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
const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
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

/** Kartu diagram PENDINGIN OTAK (S3): otak + termometer suhu naik (merah)
 *  lalu panah udara sejuk (biru) mendinginkan — inti penjelasan video. */
const Diagram: React.FC<{ f: number }> = ({ f }) => {
  const a = 361;
  // panas otak: naik di "suhunya naik" f536, turun di "udara sejuk" f649-703
  const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
  const heat = 0.25 + 0.75 * smooth((f - 536) / 36) * (1 - smooth((f - 649) / 54));
  const fillH = 34 + 82 * heat; // tinggi isi termometer
  const fillCol = heat > 0.55 ? "#E03131" : heat > 0.35 ? "#F08A2C" : "#3E9BE9";
  const cool = smooth((f - 649) / 30); // panah udara sejuk muncul
  return (
  <div style={{ position: "absolute", left: 70, right: 70, top: 100, height: 440,
    background: "#FFFFFF", border: "4px solid #0F2A44", borderRadius: 28, padding: "22px 26px",
    display: "flex", flexDirection: "column", alignItems: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.3)",
    transform: `scale(${0.97 + 0.03 * easeOut((f - a) / 10)})`, opacity: clamp01((f - a) / 6) }}>
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 42, fontWeight: 900,
      color: "#0F2A44", letterSpacing: 2, lineHeight: 1,
      transform: `scale(${pop(f, a + 4, 10)})` }}>PENDINGIN OTAK</div>
    <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 16 }}>
      <svg width={170} height={140} viewBox="0 0 200 160">
        <path d="M60 128 a34 30 0 1 1 8-59 a40 34 0 1 1 64-14 a38 32 0 1 1 10 73 z"
          fill="#F6B8C9" stroke="#0F2A44" strokeWidth={6} strokeLinejoin="round" />
        <path d="M100 30 q-14 26 0 48 q12 20 2 44" fill="none" stroke="#D97E9B" strokeWidth={6} strokeLinecap="round" />
        <path d="M58 66 q18-12 30 2 M112 60 q20-8 28 8" fill="none" stroke="#D97E9B" strokeWidth={6} strokeLinecap="round" />
        {/* uap panas naik dari otak, makin kuat saat suhu naik */}
        <g opacity={0.15 + 0.85 * heat} transform={`translate(0 ${-4 * Math.sin((2 * Math.PI * f) / 30)})`}>
          <path d="M70 22 q6-10 0-20 M105 18 q6-10 0-20 M138 24 q6-10 0-20" fill="none"
            stroke="#E03131" strokeWidth={6} strokeLinecap="round" />
        </g>
        {/* panah udara sejuk masuk saat menguap */}
        <g opacity={cool} stroke="#3E9BE9" strokeWidth={7} strokeLinecap="round" fill="none">
          <path d={`M18 ${34 + 6 * Math.sin((2 * Math.PI * f) / 24)} q22 10 40 26`} />
          <path d="M44 44 l16 16 l-20 4" />
          <path d={`M182 ${34 - 6 * Math.sin((2 * Math.PI * f) / 24)} q-22 10 -40 26`} />
          <path d="M156 44 l-16 16 l20 4" />
        </g>
      </svg>
      {/* termometer: merah tinggi -> biru turun */}
      <svg width={70} height={170} viewBox="0 0 70 170">
        <rect x={26} y={8} width={18} height={118} rx={9} fill="#EAF2FA" stroke="#0F2A44" strokeWidth={5} />
        <rect x={31} y={126 - fillH} width={8} height={fillH} fill={fillCol} />
        <circle cx={35} cy={142} r={20} fill={fillCol} stroke="#0F2A44" strokeWidth={5} />
        <path d="M52 40 l12 10 l-12 10" fill="none" stroke="#E03131" strokeWidth={6} strokeLinecap="round" opacity={heat} />
        <path d="M52 110 l12 -10 l-12 -10" fill="none" stroke="#3E9BE9" strokeWidth={6} strokeLinecap="round" opacity={cool} />
      </svg>
    </div>
    <div style={{ width: "100%", marginTop: 18, fontFamily: "Arial, Helvetica, sans-serif",
      fontSize: 27, fontWeight: 900, color: "#0F2A44", textAlign: "center", lineHeight: 1.35 }}>
      mengantuk = otak <span style={{ color: "#E03131", fontSize: heat > 0.55 ? 32 : 27 }}>panas</span><br />
      menguap = udara <span style={{ color: "#3E9BE9", fontSize: cool > 0.5 ? 32 : 27 }}>sejuk</span> masuk
    </div>
  </div>
  );
};

/** Teks hero twist S4. */
const Hero: React.FC<{ f: number }> = ({ f }) => {
  const a = 742;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 56, textAlign: "center",
      fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 900, lineHeight: 1.05,
      transform: `scale(${pop(f, a + 50, 10)})` }}>
      <div style={{ fontSize: 82, color: "#FFFFFF",
        textShadow: "0 3px 0 #0F2A44, 3px 0 0 #0F2A44, -3px 0 0 #0F2A44, 0 -3px 0 #0F2A44, 0 6px 14px rgba(0,0,0,0.4)" }}>
        BUKAN <span style={{ color: "#FFC53D" }}>MALAS!</span></div>
      <div style={{ fontSize: 36, color: "#FFF3E0", marginTop: 12,
        textShadow: "0 2px 0 #0F2A44, 2px 0 0 #0F2A44, -2px 0 0 #0F2A44, 0 -2px 0 #0F2A44, 0 4px 10px rgba(0,0,0,0.4)",
        opacity: clamp01((f - 830) / 10) }}>itu pendingin otakmu</div>
    </div>
  );
};

/** "Zzz" melayang di S1/S2 dekat kepala yang menguap. */
const Zzz: React.FC<{ f: number; left: string; start: number }> = ({ f, left, start }) => {
  if (f < start) return null;
  const u = ((f - start) % 90) / 90;
  return (
    <div style={{ position: "absolute", left, top: `${34 - 10 * u}%`,
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 46, fontWeight: 900, color: "#7FB3E8",
      textShadow: "0 2px 0 #0F2A44, 0 3px 8px rgba(0,0,0,0.35)", opacity: 1 - u * 0.8 }}>Zzz</div>
  );
};

const CtaPanel: React.FC<{ f: number }> = ({ f }) => f < 967 ? null : (
  <div style={{ position: "absolute", left: 60, right: 60, top: 760,
    transform: `scale(${pop(f, 967, 10)})`, transformOrigin: "50% 100%",
    background: "#FF8A00", borderRadius: 26, padding: "34px 20px 30px",
    display: "flex", flexDirection: "column", alignItems: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.3)" }}>
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 42, fontWeight: 900,
      color: "#FFFFFF", textAlign: "center", lineHeight: 1.15 }}>Follow Fakta Sehari-hari</div>
    <div style={{ marginTop: 20, background: "#FFFFFF", color: "#FF8A00",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 30, fontWeight: 900,
      padding: "10px 30px", borderRadius: 999,
      transform: `scale(${1 + 0.03 * Math.sin((2 * Math.PI * (f - 967)) / 45)})` }}>SUBSCRIBE</div>
  </div>
);

const Overlays: React.FC<{ id: number; f: number }> = ({ id, f }) => {
  const o = OVERLAYS[id];
  if (!o) return null;
  const sub = subAt(f);
  return (
    <>
      {(o.labels ?? []).filter((l) => f >= l.at).map((l) => <NameLabel key={l.text} label={l} f={f} start={l.at} />)}
      {o.diagram ? <Diagram f={f} /> : null}
      {o.cta ? <CtaPanel f={f} /> : null}
      {o.hero ? <Hero f={f} /> : null}
      {id === 1 ? <Zzz f={f} left="72%" start={56} /> : null}
      {id === 2 ? <Zzz f={f} left="84%" start={289} /> : null}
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

export const MenguapShort: React.FC = () => {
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
