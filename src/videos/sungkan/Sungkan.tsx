// "Sungkan" — Fakta Sehari-hari video 01 rebuilt with the code-animation pipeline.
// One three.js living room (world.ts) posed per frame from the story timeline (story.ts).
// Post chain (same as the bridge skill): InkPass -> lens blur pre + main (thin-lens DOF
// per shot from dofAt) -> [bloom + NEUTRAL tone mapping + colour grade], MSAA 4.
// HTML overlays (Harinesia-style, the bridge skill's "no captions" rule does NOT apply
// to Fakta): 1-line subtitle with a yellow keyword, BU RT pill label, SUNGKAN diagram
// card (scene 3), orange Follow panel + SUBSCRIBE pill (scene 5).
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
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, OVERLAYS } from "./story";

export const SUNGKAN_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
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
/** subtitle with the keyword in yellow; `sub` must contain `subKey` exactly once */
const Subtitle: React.FC<{ sub: string; subKey: string }> = ({ sub, subKey }) => {
  const i = sub.indexOf(subKey);
  const before = i >= 0 ? sub.slice(0, i) : sub, key = i >= 0 ? subKey : "", after = i >= 0 ? sub.slice(i + subKey.length) : "";
  return (
    <div style={{ position: "absolute", left: 20, right: 20, bottom: 54, textAlign: "center",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 34, fontWeight: 900, lineHeight: 1.15,
      color: "#FFFFFF", textShadow: SUB_SHADOW }}>
      {before}<span style={{ color: "#FFC53D" }}>{key}</span>{after}
    </div>
  );
};
/** white pill + dotted pointer line down to the character's head.
 *  Fase 3: pil pop-in di awal adegan (skala 0 -> 1,1 -> 1, 8 frame) seperti
 *  pop-in gelembung Harinesia. */
const NameLabel: React.FC<{ x: number; y: number; f: number; start: number }> = ({ x, y, f, start }) => (
  <div style={{ position: "absolute", left: `${x}%`, top: `${y}%`,
    transform: `scale(${pop(f, start, 8)})`, transformOrigin: "50% 0" }}>
    <div style={{ display: "inline-block", background: "#FFFFFF", color: "#0F2A44",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 30, fontWeight: 900,
      padding: "10px 22px", borderRadius: 999, boxShadow: "0 3px 10px rgba(0,0,0,0.35)" }}>BU RT</div>
    <div style={{ marginLeft: 52, width: 0, height: 70, borderLeft: "3px dotted #FFFFFF",
      filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" }} />
  </div>
);
/** SUNGKAN circle diagram card (scene 3). Labels are centred pills INSIDE the card —
 *  fixed widths, generous padding: the v7-hybrid bug was a label overflowing the card edge.
 *  Fase 3: kartu beranimasi seperti gelembung pikiran Harinesia (Nelayan 20-26 dtk —
 *  isi gelembung tumbuh elemen demi elemen, bukan muncul utuh): judul pop-in, panah
 *  lingkaran tergambar, label muncul satu per satu mengikuti kata narasi. */
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const pop = (f: number, start: number, dur = 8) => easeOutBack((f - start) / dur);
const Diagram: React.FC<{ f: number }> = ({ f }) => {
  const a = 472; // scene 3 starts here
  const draw = clamp01((f - (a + 12)) / 20); // circular arrow draws in
  const labels = [
    { t: "menawarkan", at: a + 38 }, // word "tawaran" (f513)
    { t: "takut menyinggung", at: a + 166 }, // word "takut" (f638)
    { t: "takut dibilang pelit", at: a + 308 }, // shrug beat (f780)
  ];
  return (
  <div style={{ position: "absolute", left: 80, right: 80, top: 110, height: 400,
    background: "#FFFFFF", border: "4px solid #0F2A44", borderRadius: 28, padding: "20px 20px",
    display: "flex", flexDirection: "column", alignItems: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.3)",
    transform: `scale(${0.97 + 0.03 * easeOut((f - a) / 10)})`, opacity: clamp01((f - a) / 6) }}>
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 48, fontWeight: 900,
      color: "#0F2A44", letterSpacing: 3, lineHeight: 1,
      transform: `scale(${pop(f, a + 4, 10)})` }}>SUNGKAN</div>
    <svg width={150} height={150} viewBox="0 0 180 180" style={{ marginTop: 12 }}>
      <circle cx={90} cy={90} r={70} fill="none" stroke="#FF8A00" strokeWidth={10}
        strokeDasharray={`${330 * draw} ${440 - 330 * draw}`} strokeLinecap="round" transform="rotate(-90 90 90)" />
      <path d="M 150 60 L 168 82 L 138 84 Z" fill="#FF8A00" opacity={clamp01((f - (a + 28)) / 6)} />
      <text x={90} y={102} textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif"
        fontSize={44} fontWeight={900} fill="#0F2A44" opacity={clamp01((f - (a + 30)) / 6)}>?</text>
    </svg>
    <div style={{ marginTop: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 9 }}>
      {labels.map(({ t, at }) => (
        <div key={t} style={{ maxWidth: 480, background: "#FFF3E0", color: "#0F2A44",
          fontFamily: "Arial, Helvetica, sans-serif", fontSize: 24, fontWeight: 700,
          padding: "7px 18px", borderRadius: 999, whiteSpace: "nowrap",
          transform: `scale(${pop(f, at, 8)})`, opacity: f < at ? 0 : 1 }}>{t}</div>
      ))}
    </div>
  </div>
  );
};
/** reaction accents, ala Harinesia: "!" pop di atas kepala saat terkejut (Nelayan
 *  14 dtk: "LHO!" + "!" muncul 1-2 frame), not musik mengambang saat tertawa
 *  (Nelayan 42 dtk). */
const Bang: React.FC<{ f: number }> = ({ f }) => {
  // S2 f260-285: Bu RT menyodorkan piring — Si terkejut ("!")
  if (f < 260 || f >= 285) return null;
  const s = pop(f, 260, 5);
  const fade = clamp01((285 - f) / 5);
  return (
    <div style={{ position: "absolute", left: "20%", top: "19%", fontFamily: "Arial, Helvetica, sans-serif",
      fontSize: 64, fontWeight: 900, color: "#E03131",
      textShadow: "0 2px 0 #FFFFFF, 2px 0 0 #FFFFFF, -2px 0 0 #FFFFFF, 0 -2px 0 #FFFFFF, 0 4px 8px rgba(0,0,0,0.4)",
      transform: `scale(${s})`, opacity: fade }}>!</div>
  );
};
const Notes: React.FC<{ f: number }> = ({ f }) => {
  // S4 f1000-1080: dua not musik mengambang naik saat berdua tertawa
  if (f < 1000 || f >= 1080) return null;
  const n1 = clamp01((f - 1000) / 60), n2 = clamp01((f - 1015) / 60);
  return (
    <>
      <div style={{ position: "absolute", left: "16%", top: `${44 - 16 * n1}%`,
        fontFamily: "Arial, Helvetica, sans-serif", fontSize: 44, fontWeight: 900, color: "#FFC53D",
        textShadow: "0 2px 0 #0F2A44, 0 3px 8px rgba(0,0,0,0.4)", opacity: 1 - n1 }}>♪</div>
      <div style={{ position: "absolute", left: "74%", top: `${40 - 16 * n2}%`,
        fontFamily: "Arial, Helvetica, sans-serif", fontSize: 36, fontWeight: 900, color: "#FFC53D",
        textShadow: "0 2px 0 #0F2A44, 0 3px 8px rgba(0,0,0,0.4)", opacity: 1 - n2 }}>♪</div>
    </>
  );
};
/** orange Follow panel + SUBSCRIBE pill (scene 5). Fase 3: pil SUBSCRIBE berdenyut
 *  pelan (skala 1 <-> 1.03) supaya CTA tidak beku. */
const CtaPanel: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 760,
    background: "#FF8A00", borderRadius: 26, padding: "34px 20px 30px",
    display: "flex", flexDirection: "column", alignItems: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.3)" }}>
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: 42, fontWeight: 900,
      color: "#FFFFFF", textAlign: "center", lineHeight: 1.15 }}>Follow Fakta Sehari-hari</div>
    <div style={{ marginTop: 20, background: "#FFFFFF", color: "#FF8A00",
      fontFamily: "Arial, Helvetica, sans-serif", fontSize: 30, fontWeight: 900,
      padding: "10px 30px", borderRadius: 999,
      transform: `scale(${1 + 0.03 * Math.sin((2 * Math.PI * (f - 1259)) / 45)})` }}>SUBSCRIBE</div>
  </div>
);

const Overlays: React.FC<{ id: number; f: number }> = ({ id, f }) => {
  const o = OVERLAYS[id];
  if (!o) return null;
  const start = SHOTS[id - 1].a;
  return (
    <>
      {o.label ? <NameLabel x={o.label.x} y={o.label.y} f={f} start={start} /> : null}
      {o.diagram ? <Diagram f={f} /> : null}
      {o.cta ? <CtaPanel f={f} /> : null}
      {id === 2 ? <Bang f={f} /> : null}
      {id === 4 ? <Notes f={f} /> : null}
      {o.sub ? <Subtitle sub={o.sub} subKey={o.subKey} /> : null}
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

export const SungkanShort: React.FC = () => {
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
