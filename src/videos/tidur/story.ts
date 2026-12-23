// Timeline Fakta Sehari-hari video 03 ("Kenapa Waktu Terasa Cepat Saat Tidur?").
// Fase 2: durasi mengikuti narasi 39,28 dtk (1179 frame @30fps); batas adegan
// mengikuti jeda kalimat asli words.json (84 kata): S1 0-168, S2 168-321,
// S3 321-720, S4 720-955, S5 955-1179.
// Kamera: push-in pelan + drift, hard cut antar adegan, TANPA crossfade
// (pelajaran video 01: dua canvas berbagi satu World = canvas kosong).
// Koordinat: lantai y=0; dinding belakang z=-2; kamera dari +z menatap -z.
// Si Penasaran ~2,02 m (scale 1.2), pusat kepala ~1,73 m saat berdiri.
export const FPS = 30;
export const TOTAL = 1179;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

/** Mata Si per adegan untuk fokus DOF. */
export const SI_EYES: Record<number, V3> = {
  1: [0.7, 1.9, -0.12],
  2: [-0.35, 1.73, 0.3],
  3: [-0.55, 1.73, 0.3],
  4: [-0.45, 1.73, 0.3],
  5: [-0.38, 1.73, 0.3],
};

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 168, light: "day", tau: (t) => t },
  { id: 2, a: 168, b: 321, light: "day", tau: (t) => t },
  { id: 3, a: 321, b: 720, light: "day", tau: (t) => t },
  { id: 4, a: 720, b: 955, light: "day", tau: (t) => t },
  { id: 5, a: 955, b: TOTAL, light: "day", tau: (t) => t },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 168;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- overlay HTML ala Harinesia ----------------
export type Label = { text: string; x: number; y: number; pointer: number; px?: number; at: number };
export type Overlay = { labels?: Label[]; diagram?: boolean; hero?: boolean; cta?: boolean };
export const OVERLAYS: Record<number, Overlay> = {
  1: { labels: [{ text: "JAM 6 PAGI", x: 6, y: 3, pointer: 185, px: 96, at: 77 }] },
  2: { labels: [{ text: "8 JAM?!", x: 6, y: 3, pointer: 150, px: 80, at: 202 }] },
  3: { diagram: true },
  4: { hero: true },
  5: { cta: true },
};
/** Subtitle 1 baris timing asli per frasa dari words.json, kata kunci kuning. */
export type Sub = { a: number; b: number; text: string; key: string };
export const SUBS: Sub[] = [
  { a: 0, b: 63, text: "Pernah tidur jam sepuluh malam,", key: "sepuluh malam" },
  { a: 63, b: 109, text: "bangun-bangun sudah pagi?", key: "sudah pagi" },
  { a: 109, b: 168, text: "Rasanya baru merem lima menit!", key: "lima menit" },
  { a: 168, b: 242, text: "Padahal kamu tidur delapan jam.", key: "delapan jam" },
  { a: 242, b: 277, text: "Ke mana perginya waktu", key: "Ke mana" },
  { a: 277, b: 321, text: "semalam itu?", key: "semalam" },
  { a: 321, b: 358, text: "Otak kita mengukur waktu", key: "mengukur waktu" },
  { a: 358, b: 427, text: "dari ingatan yang terekam.", key: "ingatan" },
  { a: 427, b: 459, text: "Saat bangun, setiap kejadian", key: "bangun" },
  { a: 459, b: 522, text: "jadi penanda.", key: "penanda" },
  { a: 522, b: 575, text: "Tapi saat tidur nyenyak,", key: "tidur nyenyak" },
  { a: 575, b: 630, text: "otak berhenti merekam.", key: "berhenti merekam" },
  { a: 630, b: 670, text: "Tidak ada penanda,", key: "penanda" },
  { a: 670, b: 720, text: "tidak ada rasa lama.", key: "rasa lama" },
  { a: 720, b: 773, text: "Makanya tidur yang paling nyenyak", key: "paling nyenyak" },
  { a: 773, b: 842, text: "justru terasa paling sebentar.", key: "sebentar" },
  { a: 842, b: 886, text: "Bukan waktunya yang cepat,", key: "cepat" },
  { a: 886, b: 955, text: "ingatanmu yang kosong.", key: "kosong" },
  { a: 955, b: 999, text: "Nanti malam, perhatikan rasanya", key: "Nanti malam" },
  { a: 999, b: 1046, text: "saat bangun.", key: "bangun" },
  { a: 1046, b: 1103, text: "Follow Fakta Sehari-hari,", key: "Follow" },
  { a: 1103, b: 1129, text: "karena hal kecil", key: "hal kecil" },
  { a: 1129, b: TOTAL, text: "ternyata ada alasannya.", key: "alasannya" },
];
export const subAt = (f: number): Sub | null => SUBS.find((x) => f >= x.a && f < x.b) ?? null;

// ---------------- kamera ----------------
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
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const drift = (f: number, f0: number) => 0.05 * Math.sin((2 * Math.PI * (f - f0)) / 180);

const S1a = (f: number) => dolly([0.15, 1.82, 6.3], [0.15 + drift(f, 0), 1.66, -0.4], pushK(f, 0, 0.001), { fov: 46 });
const S2a = (f: number) => dolly([0, 1.78, 4.9], [-0.25 + drift(f, 168), 1.7, -0.2], pushK(f, 168, 0.0008), { fov: 42 });
const S3a = (f: number) => dolly([0.2, 1.55, 5.6], [drift(f, 321), 1.85, 0], pushK(f, 321, 0.0005), { fov: 44 });
const S4a = (f: number) => dolly([-0.1, 1.78, 4.9], [-0.2 + drift(f, 720), 1.72, -0.2], pushK(f, 720, 0.0008), { fov: 42 });
const S5a = (f: number) => dolly([-0.15, 1.72, 4.5], [-0.2 + drift(f, 955), 1.58, 0.15], pushK(f, 955, 0.0008), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 168, s: S2a }],
  3: [{ f: 321, s: S3a }],
  4: [{ f: 720, s: S4a }],
  5: [{ f: 955, s: S5a }],
};
export const KICKS: [number, number][] = [[720, 0.8]];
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

// ---------------- DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: () => SI_EYES[1] },
  { f: 168, cInf: 10, focus: () => SI_EYES[2] },
  { f: 321, cInf: 8, focus: () => SI_EYES[3] },
  { f: 720, cInf: 10, focus: () => SI_EYES[4] },
  { f: 955, cInf: 10, focus: () => SI_EYES[5] },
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
