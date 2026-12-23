// Timeline Fakta Sehari-hari video air jam 6 ("Setiap Jam 6 Air Selalu
// Menghilang, Ternyata Pelakunya di Bawah Tanah").
// Fase 2: durasi mengikuti narasi 40,60 dtk (1218 frame @30fps); batas adegan
// mengikuti jeda kalimat asli words.json (88 kata): S1 0-220, S2 220-412,
// S3 412-754, S4 754-993, S5 993-1218.
// Kamera: push-in pelan + drift, hard cut antar adegan, TANPA crossfade
// (pelajaran video 01: dua canvas berbagi satu World = canvas kosong).
// Koordinat: lantai y=0; dinding belakang z=-2; kamera dari +z menatap -z.
// Si Penasaran ~2,02 m (scale 1.2), pusat kepala ~1,73 m saat berdiri.
export const FPS = 30;
export const TOTAL = 1218;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

/** Mata Si per adegan untuk fokus DOF. */
export const SI_EYES: Record<number, V3> = {
  1: [-0.35, 1.73, 0.3],
  2: [-0.62, 1.73, 0.3],
  3: [-1.02, 1.62, 0.6],
  4: [-1.02, 1.62, 0.6],
  5: [-0.38, 1.73, 0.3],
};

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 220, light: "day", tau: (t) => t },
  { id: 2, a: 220, b: 412, light: "day", tau: (t) => t },
  { id: 3, a: 412, b: 754, light: "day", tau: (t) => t },
  { id: 4, a: 754, b: 993, light: "day", tau: (t) => t },
  { id: 5, a: 993, b: TOTAL, light: "day", tau: (t) => t },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 412;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- overlay HTML ala Harinesia ----------------
export type Label = { text: string; x: number; y: number; pointer: number; px?: number; at: number };
export type Overlay = { labels?: Label[]; diagram?: boolean; hero?: boolean; cta?: boolean };
export const OVERLAYS: Record<number, Overlay> = {
  1: { labels: [{ text: "AIR MENGHILANG?!", x: 26, y: 3, pointer: 640, px: 395, at: 91 }] },
  2: { labels: [{ text: "DICURI JAM 6?", x: 38, y: 3, pointer: 920, px: 60, at: 346 }] },
  3: { labels: [{ text: "PELAKUNYA DI BAWAH TANAH", x: 8, y: 3, pointer: 612, px: 350, at: 433 }] },
  4: { hero: true },
  5: { cta: true },
};
/** Subtitle 1 baris timing asli per frasa dari words.json, kata kunci kuning. */
export type Sub = { a: number; b: number; text: string; key: string };
export const SUBS: Sub[] = [
  { a: 0, b: 53, text: "Setiap jam enam pagi,", key: "jam enam" },
  { a: 53, b: 119, text: "air di rumahku selalu menghilang.", key: "menghilang" },
  { a: 119, b: 151, text: "Keran dibuka,", key: "Keran dibuka" },
  { a: 151, b: 220, text: "yang keluar cuma bunyi sssst!", key: "sssst" },
  { a: 220, b: 275, text: "Anehnya jam tujuh,", key: "jam tujuh" },
  { a: 275, b: 320, text: "airnya normal lagi.", key: "normal" },
  { a: 320, b: 373, text: "Seolah ada yang mencuri airku,", key: "mencuri" },
  { a: 373, b: 412, text: "tepat jam enam.", key: "jam enam" },
  { a: 412, b: 502, text: "Ternyata pelakunya di bawah tanah.", key: "bawah tanah" },
  { a: 502, b: 542, text: "Jam enam, semua orang", key: "Jam enam" },
  { a: 542, b: 640, text: "mandi, masak, dan menyiram bersamaan.", key: "bersamaan" },
  { a: 640, b: 707, text: "Satu pipa dibagi puluhan rumah,", key: "puluhan rumah" },
  { a: 707, b: 754, text: "tekanannya langsung ambruk.", key: "ambruk" },
  { a: 754, b: 828, text: "Ditambah pompa sumur bor tetangga", key: "pompa sumur bor" },
  { a: 828, b: 866, text: "yang menyala jam enam juga.", key: "menyala" },
  { a: 866, b: 924, text: "Airnya bukan hilang,", key: "bukan hilang" },
  { a: 924, b: 993, text: "dia kalah rebutan di bawah tanah.", key: "kalah rebutan" },
  { a: 993, b: 1049, text: "Solusinya, tampung air", key: "tampung air" },
  { a: 1049, b: 1091, text: "sebelum jam enam.", key: "sebelum jam enam" },
  { a: 1091, b: 1166, text: "Di rumahmu, air hilang jam berapa?", key: "jam berapa" },
  { a: 1166, b: TOTAL, text: "Follow Fakta Sehari-hari!", key: "Follow" },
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

const S1a = (f: number) => dolly([0.2, 1.85, 5.4], [0.15 + drift(f, 0), 1.6, 0], pushK(f, 0, 0.0008), { fov: 44 });
const S2a = (f: number) => dolly([0.1, 1.85, 5.8], [0.05 + drift(f, 220), 1.62, 0], pushK(f, 220, 0.0006), { fov: 46 });
const S3a = (f: number) => dolly([0, 1.75, 7.6], [drift(f, 412), 1.62, -0.6], pushK(f, 412, 0.0005), { fov: 47 });
const S4a = (f: number) => dolly([0.15, 1.75, 7.6], [0.1 + drift(f, 754), 1.62, -0.6], pushK(f, 754, 0.0006), { fov: 47 });
const S5a = (f: number) => dolly([-0.1, 1.82, 5.6], [-0.1 + drift(f, 993), 1.58, 0.15], pushK(f, 993, 0.0008), { fov: 42 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 220, s: S2a }],
  3: [{ f: 412, s: S3a }],
  4: [{ f: 754, s: S4a }],
  5: [{ f: 993, s: S5a }],
};
export const KICKS: [number, number][] = [[928, 0.8]]; // hero KALAH REBUTAN pop di kata "kalah"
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
  { f: 220, cInf: 10, focus: () => SI_EYES[2] },
  { f: 412, cInf: 7, focus: () => SI_EYES[3] },
  { f: 754, cInf: 7, focus: () => SI_EYES[4] },
  { f: 993, cInf: 10, focus: () => SI_EYES[5] },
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
