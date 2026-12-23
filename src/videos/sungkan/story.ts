// Timeline of the Fakta Sehari-hari video 01 rebuild ("Kenapa Orang Indonesia Susah Bilang
// Tidak Kalau Ditawari Makan?") — 5 scenes, 48.24 s, timed to video-01/narration.mp3
// (words.json: 141 words). Same camera grammar as the bridge skill: smootherstep glides,
// slow push-ins on holds, hard cuts on big reframes, no hand-held float.
// Room coordinates: floor y = 0, back wall z = -2, camera looks from +z toward -z.
// Si Penasaran stands at (-0.5, 0, 0.3), Bu RT at (0.5, 0, 0.1). Characters are
// ~2.02 m tall (toon.ts design space 600x1000, soles at y=975, SU 0.00216 m/unit,
// scale 1.2 in cast.ts: crown 1.68 m x 1.2, head centre 1.44 m x 1.2).
export const FPS = 30;
export const TOTAL = 1448;
export const D0 = 0; // floor level (also satisfies build.ts's `import { D0 } from "./story"`)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** easeOutBack: cepat masuk, overshoot kecil (~4% pada s=1.2), lalu settle.
 *  Dipakai untuk lengan/aksen (pop-in ala Harinesia: gelembung "ROKOK!" Vape 84 dtk),
 *  BUKAN untuk posisi badan (itu tetap smoothstep). */
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

export const SI_POS: V3 = [-0.5, 0, 0.3];
export const BU_POS: V3 = [0.5, 0, 0.1];
/** Si Penasaran's eyes (head centre), for DOF focus.
 *  Measured from the design: chin ~1.20 m, head centre ~1.44 m, crown ~1.68 m
 *  (design y 420 / 309 / 198 above soles at 975, SU 0.00216). At scale 1.2 the
 *  head centre is ~1.73 m — the old comment saying 1.20 m was the CHIN, not the head centre. */
export const SI_EYES: V3 = [-0.5, 1.73, 0.3];
export const BU_EYES: V3 = [0.5, 1.73, 0.1];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 168, light: "day", tau: (t) => t }, // Hook 0-5.59s: close-up Si Penasaran
  { id: 2, a: 168, b: 472, light: "day", tau: (t) => t }, // Cerita 5.59-15.73s: wide two-shot, plate offered
  { id: 3, a: 472, b: 965, light: "day", tau: (t) => t }, // Penjelasan 15.73-32.16s: medium + SUNGKAN diagram
  { id: 4, a: 965, b: 1259, light: "day", tau: (t) => t }, // Twist 32.16-41.95s: both laughing
  { id: 5, a: 1259, b: TOTAL, light: "day", tau: (t) => t }, // CTA 41.95-48.24s: follow panel
];
/** crossfades (frames) at scene changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = {}; // NO crossfade: DUA ShotView (dua WebGL canvas) berbagi SATU World -> setelah crossfade collapse, canvas 3D kosong ~29 frame (171-199, 476-499 terverifikasi). Hard cut di tiap pergantian adegan (sesuai gramatika skill + gaya Harinesia).
export const FLASH_AT = 168;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- HTML overlays (Harinesia-style; the bridge skill's "no captions"
// rule does NOT apply to Fakta) ----------------
export type Overlay = {
  sub: string; subKey: string; // 1-line subtitle + the keyword shown in yellow
  label?: { x: number; y: number }; // BU RT pill position, % of frame (pill top-left)
  diagram?: boolean; // SUNGKAN circle diagram card (scene 3)
  cta?: boolean; // orange Follow panel + SUBSCRIBE pill (scene 5)
};
export const OVERLAYS: Record<number, Overlay> = {
  1: { sub: "Ditawari makan, padahal baru makan?", subKey: "makan" },
  2: { sub: "Makan dulu, Nak!", subKey: "Makan", label: { x: 64, y: 15 } },
  3: { sub: "Ini budaya sungkan.", subKey: "sungkan", diagram: true },
  4: { sub: "Dua-duanya sungkan!", subKey: "sungkan", label: { x: 64, y: 15 } },
  5: { sub: "", subKey: "", cta: true },
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0: the subject grows ~rate per frame */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// ---- framings ----
// Push-in rates (fase 3 — resep skill 0,15–0,35%/frame, tapi disesuaikan framing kita:
// fase 1 membuktikan 0,0015–0,0025 memotong karakter di akhir adegan panjang, jadi
// S2/S4 memakai 0,0004 ≈ 13% per adegan — creep yang TERLIHAT tanpa memotong.
// Ditambah drift lateral pelan (±0,05 m, periode 6 dtk) supaya kamera tidak pernah diam:
// "every hold creeps, nothing is static for 4+ frames" (cartoon-audio-short §4.5).
const drift = (f: number, f0: number) => 0.05 * Math.sin((2 * Math.PI * (f - f0)) / 180);
const S1a = (f: number) => dolly([0.05, 1.75, 5.0], [-0.5, 1.6, 0.3], pushK(f, 0, 0.0012), { fov: 36 });
const S1b = (f: number) => dolly([-0.15, 1.72, 4.3], [-0.55, 1.6, 0.3], pushK(f, 84, 0.001), { fov: 34 });
// shot 2 (wide two-shot): both characters full bodies + sofa + wall; feet on the floor.
// Camera closer than phase 1 (z 4.6 vs 6.4) so the pair fills ~60% of the frame height.
const S2a = (f: number) => dolly([0, 1.6, 4.6], [drift(f, 168), 1.1, -0.2], pushK(f, 168, 0.0004), { fov: 42 });
// S2b: kamera bergeser ke Bu RT saat dia bicara ("Makan dulu, Nak!" f216-288) —
// Harinesia pan antar pembicara, bukan potong (Nelayan 14 dtk: pan ke Pengusaha).
const S2b = (f: number) => dolly([0.1, 1.6, 4.6], [0.25 + drift(f, 216), 1.1, -0.2], pushK(f, 216, 0.0004), { fov: 42 });
// shot 3 (medium, diagram scene): camera looks UP (look y 1.85) so both characters
// stand in the LOWER half, heads below the diagram card, feet whole just above the bottom edge
const S3a = (f: number) => dolly([0.2, 1.55, 5.6], [drift(f, 472), 1.85, 0], pushK(f, 472, 0.0005), { fov: 44 });
// S3b: kamera menengadah ke kartu diagram saat Si menunjuknya (f640-730)
const S3b = (f: number) => dolly([0.2, 1.55, 5.6], [drift(f, 640), 2.1, 0], pushK(f, 640, 0.0005), { fov: 44 });
// shot 4 (twist two-shot, slightly closer + lower): both laughing.
// Roll bergantian mengikuti lompatan tertawa (2 Hz, ±2°) — "laughs are an alternating
// tilt + bob" (cartoon-audio-short §4.5).
const laughEnv = (f: number) => smooth((f - 965) / 15) * (1 - smooth((f - 1130) / 30));
const S4a = (f: number) => dolly([-0.2, 1.6, 4.6], [drift(f, 965), 1.1, -0.2], pushK(f, 965, 0.0004),
  { fov: 41, roll: 0.035 * laughEnv(f) * Math.sin((2 * Math.PI * (f - 965)) / 15) });
// shot 5 (CTA medium): Si centred, smiling at the camera (he stands at x -0.5)
const S5a = (f: number) => dolly([-0.5, 1.7, 4.3], [-0.5 + drift(f, 1259), 1.55, 0.3], pushK(f, 1259, 0.0008), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 84, dur: 30, s: S1b }, // centred on ~99 ("padahal baru makan?")
  ],
  2: [
    { f: 168, s: S2a },
    { f: 216, dur: 30, s: S2b }, // pan ke Bu RT saat "Makan dulu, Nak!"
    { f: 360, dur: 30, s: S2a }, // kembali ke Si saat "sedikit saja, Bu"
  ],
  3: [
    { f: 472, s: S3a },
    { f: 640, dur: 24, s: S3b }, // menengadah ke diagram saat Si menunjuk
    { f: 730, dur: 24, s: S3a }, // kembali ke bawah
  ],
  4: [{ f: 965, s: S4a }],
  5: [{ f: 1259, s: S5a }],
};
/** 7-frame impact kicks (skill: "flip-shakes, alternating sign every frame, decaying to zero").
 *  f965 = tertawa mulai, f1091 = kata pukulan "dua-duanya". Amplitudo kecil (±0,7°) supaya
 *  tidak memotong karakter. */
export const KICKS: [number, number][] = [[965, 1], [1091, 0.8]];
const kickRoll = (f: number) => {
  let r = 0;
  for (const [kf, g] of KICKS) {
    const k = f - kf;
    if (k >= 0 && k < 7) r += g * 0.012 * (k % 2 === 0 ? 1 : -1) * (1 - k / 7);
  }
  return r;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  c.roll += kickRoll(f);
  return c;
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 14, focus: () => SI_EYES }, // hook close-up: Si sharp, room soft
  { f: 84, dur: 30, cInf: 14, focus: () => SI_EYES },
  { f: 168, cInf: 0 }, // wide two-shot: everything sharp
  { f: 472, cInf: 8, focus: () => SI_EYES }, // medium: mild background softness
  { f: 965, cInf: 0 }, // twist wide: sharp
  { f: 1259, cInf: 10, focus: () => SI_EYES }, // CTA: Si sharp, room soft
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
