// Timeline Fakta Sehari-hari video 04 ("Bagaimana Cara Membuat Rumah?").
// Fase 2: narasi 44,64 dtk -> 1339 frame @30fps. Batas adegan mengikuti
// jeda kalimat asli words.json (91 kata): S1 0-189, S2 189-454, S3 454-701,
// S4 701-967, S5 967-1339.
// Kamera push-in pelan + drift, hard cut antar adegan, TANPA crossfade.
// Koordinat: tanah y=0; rumah di x~0,55 z~-1,7; Si foreground kiri x~-0,62 z~0,55;
// kamera dari +z menatap -z. Si scale 1,2 (~2,35 m di layar ~65% tinggi frame).
export const FPS = 30;
export const TOTAL = 1339;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

export const SI_EYES: Record<number, V3> = {
  1: [-0.36, 2.15, 0.9],
  2: [-0.36, 2.15, 0.9],
  3: [-0.36, 2.15, 0.9],
  4: [-0.36, 2.15, 0.9],
  5: [-0.36, 2.15, 0.9],
};

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 189, light: "day", tau: (t) => t },
  { id: 2, a: 189, b: 454, light: "day", tau: (t) => t },
  { id: 3, a: 454, b: 701, light: "day", tau: (t) => t },
  { id: 4, a: 701, b: 967, light: "day", tau: (t) => t },
  { id: 5, a: 967, b: TOTAL, light: "day", tau: (t) => t },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- overlay HTML ala Harinesia ----------------
export type Label = { text: string; x: number; y: number; tx: number; ty: number; at: number; until: number };
export type Overlay = { labels?: Label[]; cta?: boolean; sequence?: boolean };
// Label v2 (perbaikan audit 2026-12-23): koordinat px frame 720x1280,
// (x,y)=kiri-atas pill, (tx,ty)=titik sasaran pointer yang HARUS mendarat
// di objeknya. Timing mengikuti kata narasi words.json: label pop saat
// katanya disebut, hilang saat beat berganti (tidak telat/basi).
export const OVERLAYS: Record<number, Overlay> = {
  // TANAH KOSONG hanya sebelum rumah pop-up muncul (f39 "jadi rumah"),
  // pointer ke tanah kosong tapak, bukan ke genteng pop-up.
  1: { labels: [{ text: "TANAH KOSONG", x: 330, y: 150, tx: 445, ty: 765, at: 4, until: 39 }] },
  2: { labels: [
    { text: "1. FONDASI", x: 350, y: 470, tx: 560, ty: 825, at: 222, until: 370 },
    { text: "2. RANGKA", x: 380, y: 130, tx: 580, ty: 545, at: 370, until: 454 },
  ] },
  3: { labels: [
    { text: "3. DINDING", x: 390, y: 290, tx: 540, ty: 700, at: 475, until: 565 },
    { text: "4. ATAP", x: 430, y: 140, tx: 540, ty: 500, at: 577, until: 701 },
  ] },
  // 5. FINISHING tidak lagi muncul di awal S4: pop saat "dinding dicat"
  // (f859), setelah pipa/kabel/lantai disebut satu-satu.
  4: { labels: [{ text: "5. FINISHING", x: 400, y: 150, tx: 540, ty: 760, at: 859, until: 967 }] },
  5: { cta: true, sequence: true },
};
/** Subtitle 1 baris timing asli per frasa dari words.json, kata kunci kuning. */
export type Sub = { a: number; b: number; text: string; key: string };
export const SUBS: Sub[] = [
  { a: 0, b: 66, text: "Tanah kosong ini bisa jadi rumah.", key: "jadi rumah" },
  { a: 66, b: 145, text: "Tapi urutannya nggak boleh kebalik!", key: "nggak boleh kebalik" },
  { a: 145, b: 189, text: "Pertama apa dulu, ya?", key: "apa dulu" },
  { a: 189, b: 287, text: "Pertama, fondasi digali dan dicor,", key: "fondasi" },
  { a: 287, b: 338, text: "ini kaki rumah.", key: "kaki rumah" },
  { a: 338, b: 403, text: "Di atasnya berdiri kolom dan balok", key: "kolom dan balok" },
  { a: 403, b: 454, text: "beton sebagai rangkanya.", key: "rangkanya" },
  { a: 454, b: 554, text: "Baru dinding bata atau hebel disusun,", key: "dinding bata" },
  { a: 554, b: 614, text: "lalu rangka atap dipasang", key: "rangka atap" },
  { a: 614, b: 643, text: "dan ditutup genteng,", key: "genteng" },
  { a: 643, b: 701, text: "supaya hujan nggak masuk.", key: "hujan" },
  { a: 701, b: 755, text: "Setelah itu pipa air", key: "pipa air" },
  { a: 755, b: 802, text: "dan kabel listrik ditanam,", key: "kabel listrik" },
  { a: 802, b: 859, text: "lantai dipasang,", key: "lantai" },
  { a: 859, b: 894, text: "dinding dicat,", key: "dicat" },
  { a: 894, b: 967, text: "pintu dan jendela dipasang terakhir.", key: "pintu dan jendela" },
  { a: 967, b: 1055, text: "Jadi rumah dibangun dari bawah ke atas:", key: "bawah ke atas" },
  { a: 1055, b: 1151, text: "fondasi, rangka, dinding, atap,", key: "fondasi" },
  { a: 1151, b: 1188, text: "baru finishing.", key: "finishing" },
  { a: 1188, b: 1258, text: "Salah urutan, bongkar lagi!", key: "bongkar lagi" },
  { a: 1258, b: 1295, text: "Follow Fakta Sehari-hari", key: "Follow" },
  { a: 1295, b: TOTAL, text: "buat fakta berikutnya.", key: "fakta berikutnya" },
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
const drift = (f: number, f0: number) => 0.04 * Math.sin((2 * Math.PI * (f - f0)) / 180);

const base = (f0: number) => (f: number) =>
  dolly([0, 1.85, 6.4], [drift(f, f0), 1.5, -0.3], pushK(f, f0, 0.0006), { fov: 42 });
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: base(0) }],
  2: [{ f: 189, s: base(189) }],
  3: [{ f: 454, s: base(454) }],
  4: [{ f: 701, s: base(701) }],
  5: [{ f: 967, s: base(967) }],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: () => SI_EYES[1] },
  { f: 189, cInf: 9, focus: () => SI_EYES[2] },
  { f: 454, cInf: 9, focus: () => SI_EYES[3] },
  { f: 701, cInf: 9, focus: () => SI_EYES[4] },
  { f: 967, cInf: 9, focus: () => SI_EYES[5] },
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
