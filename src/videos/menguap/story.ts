// Timeline Fakta Sehari-hari video 05 ("Kenapa Kita Menguap Saat Mengantuk?").
// Fase 2: durasi mengikuti narasi 36,76 dtk (1103 frame @30fps); batas adegan
// mengikuti jeda kalimat asli words.json (84 kata): S1 0-162, S2 162-361,
// S3 361-742, S4 742-890, S5 890-1103.
// Kamera: push-in pelan + drift, hard cut antar adegan, TANPA crossfade
// (pelajaran video 01: dua canvas berbagi satu World = canvas kosong).
// Koordinat: lantai y=0; dinding belakang z=-2; kamera dari +z menatap -z.
// Si Penasaran ~2,02 m (scale 1.2), pusat kepala ~1,73 m saat berdiri.
export const FPS = 30;
export const TOTAL = 1103;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

/** Mata Si per adegan untuk fokus DOF. */
export const SI_EYES: Record<number, V3> = {
  1: [0.25, 1.73, 0.3],
  2: [-0.58, 1.73, 0.3],
  3: [-0.55, 1.73, 0.3],
  4: [-0.4, 1.73, 0.3],
  5: [-0.38, 1.73, 0.3],
};

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 162, light: "day", tau: (t) => t },
  { id: 2, a: 162, b: 361, light: "day", tau: (t) => t },
  { id: 3, a: 361, b: 742, light: "day", tau: (t) => t },
  { id: 4, a: 742, b: 890, light: "day", tau: (t) => t },
  { id: 5, a: 890, b: TOTAL, light: "day", tau: (t) => t },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 162;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- overlay HTML ala Harinesia ----------------
export type Label = { text: string; x: number; y: number; pointer: number; px?: number; at: number };
export type Overlay = { labels?: Label[]; diagram?: boolean; hero?: boolean; cta?: boolean };
export const OVERLAYS: Record<number, Overlay> = {
  1: { labels: [{ text: "MENGUAP LAGI?!", x: 38, y: 3, pointer: 365, px: 130, at: 56 }] },
  2: { labels: [{ text: "IKUT-IKUTAN", x: 56, y: 3, pointer: 355, px: 145, at: 321 }] },
  3: { diagram: true },
  4: { hero: true },
  5: { cta: true },
};
/** Subtitle 1 baris timing asli per frasa dari words.json, kata kunci kuning. */
export type Sub = { a: number; b: number; text: string; key: string };
export const SUBS: Sub[] = [
  { a: 0, b: 34, text: "Baru bangun tidur,", key: "bangun tidur" },
  { a: 34, b: 92, text: "kok sudah menguap lagi?", key: "menguap lagi" },
  { a: 92, b: 127, text: "Padahal baru saja tidur", key: "tidur" },
  { a: 127, b: 162, text: "delapan jam!", key: "delapan jam" },
  { a: 162, b: 207, text: "Menguap itu aneh.", key: "aneh" },
  { a: 207, b: 242, text: "Makin ditahan, makin pengin.", key: "Makin ditahan" },
  { a: 242, b: 289, text: "Lihat orang lain", key: "orang lain" },
  { a: 289, b: 321, text: "menguap saja,", key: "menguap" },
  { a: 321, b: 361, text: "kita ikut-ikutan.", key: "ikut-ikutan" },
  { a: 361, b: 404, text: "Ternyata menguap itu cara", key: "menguap" },
  { a: 404, b: 461, text: "otak mendinginkan diri.", key: "mendinginkan" },
  { a: 461, b: 515, text: "Saat mengantuk, otak melambat", key: "mengantuk" },
  { a: 515, b: 577, text: "dan suhunya naik.", key: "suhunya naik" },
  { a: 577, b: 636, text: "Tarikan napas panjang menguap", key: "napas panjang" },
  { a: 636, b: 687, text: "membawa udara sejuk,", key: "udara sejuk" },
  { a: 687, b: 742, text: "otak jadi segar lagi.", key: "segar" },
  { a: 742, b: 784, text: "Jadi menguap bukan tanda", key: "menguap" },
  { a: 784, b: 830, text: "malas. Itu tombol", key: "malas" },
  { a: 830, b: 890, text: "pendingin otakmu yang bekerja.", key: "pendingin otakmu" },
  { a: 890, b: 935, text: "Baru saja kamu ikut", key: "ikut" },
  { a: 935, b: 967, text: "menguap, kan?", key: "menguap" },
  { a: 967, b: 1023, text: "Follow Fakta Sehari-hari,", key: "Follow" },
  { a: 1023, b: 1066, text: "karena hal kecil", key: "hal kecil" },
  { a: 1066, b: TOTAL, text: "ternyata ada alasannya.", key: "alasannya" },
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

const S1a = (f: number) => dolly([0.1, 1.78, 4.7], [0.05 + drift(f, 0), 1.68, 0], pushK(f, 0, 0.0008), { fov: 42 });
const S2a = (f: number) => dolly([0.05, 1.78, 5.6], [0.0 + drift(f, 162), 1.66, 0], pushK(f, 162, 0.0006), { fov: 44 });
const S3a = (f: number) => dolly([0.2, 1.55, 5.6], [drift(f, 361), 1.85, 0], pushK(f, 361, 0.0005), { fov: 44 });
const S4a = (f: number) => dolly([-0.1, 1.78, 4.9], [-0.2 + drift(f, 742), 1.72, -0.2], pushK(f, 742, 0.0008), { fov: 42 });
const S5a = (f: number) => dolly([-0.15, 1.72, 4.5], [-0.2 + drift(f, 890), 1.58, 0.15], pushK(f, 890, 0.0008), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 162, s: S2a }],
  3: [{ f: 361, s: S3a }],
  4: [{ f: 742, s: S4a }],
  5: [{ f: 890, s: S5a }],
};
export const KICKS: [number, number][] = [[792, 0.8]]; // hero BUKAN MALAS pop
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
  { f: 162, cInf: 10, focus: () => SI_EYES[2] },
  { f: 361, cInf: 8, focus: () => SI_EYES[3] },
  { f: 742, cInf: 10, focus: () => SI_EYES[4] },
  { f: 890, cInf: 10, focus: () => SI_EYES[5] },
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
