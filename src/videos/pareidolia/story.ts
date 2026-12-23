// Timeline of Fakta Sehari-hari video 02 ("Kenapa Otak Kita Suka Melihat Wajah di
// Benda Mati?" — pareidolia). Fase 1: durasi mengikuti narasi 57,96 dtk (1739 frame),
// batas adegan + timing kata dari words.json Fase 2 (faster-whisper, 133 kata).
// Same camera grammar as video 01: smootherstep glides, slow push-ins on holds,
// hard cuts on big reframes, no hand-held float, NO crossfade (dua canvas berbagi
// satu World = canvas kosong — pelajaran video 01).
// Coordinates: floor y = 0; indoor back wall z = -2; camera looks from +z toward -z.
// Si Penasaran ~2.02 m tall (scale 1.2 in cast.ts), head centre ~1.73 m.
export const FPS = 30;
export const TOTAL = 1739;
export const D0 = 0; // floor level (also satisfies build.ts's `import { D0 } from "./story"`)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

/** Si Penasaran's eyes (head centre) per shot, for DOF focus (posisi Si beda tiap adegan). */
export const SI_EYES: Record<number, V3> = {
  1: [-0.6, 1.73, 0.3],
  2: [-0.6, 1.73, 0.75],
  3: [-0.55, 1.73, 0.3],
  4: [0.28, 1.73, 1.1],
  5: [-0.38, 1.73, 0.3],
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 212, light: "day", tau: (t) => t }, // Hook 0-7.5s: close-up Si + stop kontak menatap
  { id: 2, a: 212, b: 567, light: "day", tau: (t) => t }, // Cerita 7.5-18.6s: jalan pagi, mobil/rumah/awan berwajah
  { id: 3, a: 567, b: 1101, light: "day", tau: (t) => t }, // Penjelasan 18.6-36s: kartu diagram PAREIDOLIA
  { id: 4, a: 1101, b: 1457, light: "day", tau: (t) => t }, // Twist 36-47.2s: mobil marah vs senyum + emotikon
  { id: 5, a: 1457, b: TOTAL, light: "day", tau: (t) => t }, // CTA 47.2-58s: follow panel
];
export const XFADE: Record<number, number> = {}; // NO crossfade (lihat catatan di atas)
export const FLASH_AT = 212;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- HTML overlays (Harinesia-style) ----------------
export type Label = { text: string; x: number; y: number; pointer: number; px?: number; at: number }; // pill top-left % + pointer + frame pop-in (kata pemicu)
export type Overlay = {
  labels?: Label[];
  diagram?: boolean;
  cta?: boolean;
};
export const OVERLAYS: Record<number, Overlay> = {
  1: { labels: [{ text: "STOP KONTAK", x: 58, y: 4, pointer: 360, px: 185, at: 18 }] },
  2: { labels: [
      { text: "MOBIL", x: 43, y: 45, pointer: 95, at: 273 },
      { text: "RUMAH", x: 64, y: 17, pointer: 240, px: 110, at: 352 },
    ] },
  3: { diagram: true },
  4: {},
  5: { cta: true },
};
/** subtitle 1 baris timing asli words.json; kata kunci kuning. a/b = frame. */
export type Sub = { a: number; b: number; text: string; key: string };
export const SUBS: Sub[] = [
  { a: 0, b: 44, text: "Pernah merasa stop kontak", key: "stop kontak" },
  { a: 44, b: 83, text: "sedang menatapmu?", key: "menatapmu" },
  { a: 83, b: 170, text: "Dua lubang kecil itu... seperti mata.", key: "mata" },
  { a: 170, b: 212, text: "Tenang, kamu tidak aneh.", key: "aneh" },
  { a: 212, b: 273, text: "Si Penasaran jalan pagi.", key: "jalan pagi" },
  { a: 273, b: 322, text: "Mobil di depan rumah", key: "Mobil" },
  { a: 322, b: 352, text: "seperti sedang tersenyum.", key: "tersenyum" },
  { a: 352, b: 397, text: "Rumah tetangga seperti", key: "Rumah" },
  { a: 397, b: 426, text: "punya dua mata.", key: "mata" },
  { a: 426, b: 469, text: "Wajan di dapur pun seperti", key: "Wajan" },
  { a: 469, b: 496, text: "ikut tersenyum.", key: "tersenyum" },
  { a: 496, b: 567, text: "Bahkan awan seperti wajah mengantuk.", key: "mengantuk" },
  { a: 567, b: 641, text: "Ini namanya pareidolia.", key: "pareidolia" },
  { a: 641, b: 684, text: "Otak kita punya area khusus", key: "Otak" },
  { a: 684, b: 729, text: "pendeteksi wajah.", key: "wajah" },
  { a: 729, b: 764, text: "Sejak dulu, mengenali wajah", key: "wajah" },
  { a: 764, b: 793, text: "dengan cepat", key: "cepat" },
  { a: 793, b: 843, text: "itu soal bertahan hidup.", key: "bertahan hidup" },
  { a: 843, b: 900, text: "Ini teman, atau ancaman?", key: "ancaman" },
  { a: 900, b: 975, text: "Jadi otak bekerja super cepat.", key: "super cepat" },
  { a: 975, b: 1025, text: "Dua titik dan satu garis saja", key: "Dua titik" },
  { a: 1025, b: 1071, text: "sudah cukup untuk bilang:", key: "cukup" },
  { a: 1071, b: 1101, text: "Itu wajah!", key: "wajah" },
  { a: 1101, b: 1152, text: "Makanya mobil bisa terlihat", key: "mobil" },
  { a: 1152, b: 1180, text: "marah,", key: "marah" },
  { a: 1180, b: 1236, text: "rumah bisa terlihat melotot,", key: "melotot" },
  { a: 1236, b: 1279, text: "dan emotikon sederhana pun", key: "emotikon" },
  { a: 1279, b: 1316, text: "terasa hidup.", key: "hidup" },
  { a: 1316, b: 1391, text: "Otakmu lebih suka salah lihat wajah,", key: "salah lihat" },
  { a: 1391, b: 1457, text: "daripada melewatkan satu wajah asli.", key: "wajah asli" },
  { a: 1457, b: 1507, text: "Besok coba hitung:", key: "hitung" },
  { a: 1507, b: 1544, text: "ada berapa wajah yang", key: "wajah" },
  { a: 1544, b: 1604, text: "menatapmu di rumahmu sendiri?", key: "menatapmu" },
  { a: 1604, b: 1658, text: "Follow Fakta Sehari-hari,", key: "Follow" },
  { a: 1658, b: TOTAL, text: "karena hal kecil ternyata ada alasannya.", key: "alasannya" },
];
export const subAt = (f: number): Sub | null => SUBS.find((x) => f >= x.a && f < x.b) ?? null;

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const drift = (f: number, f0: number) => 0.05 * Math.sin((2 * Math.PI * (f - f0)) / 180);
// S1 hook close-up: Si kiri (~68% tinggi frame, badan sampai tepi bawah), stop kontak besar kanan
const S1a = (f: number) => dolly([0.05, 1.78, 4.6], [-0.2 + drift(f, 0), 1.6, 0.1], pushK(f, 0, 0.001), { fov: 38 });
const S1b = (f: number) => dolly([-0.1, 1.74, 4.3], [-0.3 + drift(f, 83), 1.6, 0.1], pushK(f, 83, 0.0008), { fov: 37 });
// S2 jalan pagi wide: Si foreground kiri, mobil kanan-tengah, rumah kiri-belakang, awan atas
const S2a = (f: number) => dolly([0, 1.72, 5.3], [drift(f, 212), 1.42, -0.6], pushK(f, 212, 0.0004), { fov: 44 });
// S3 diagram: kamera menengadah (look y 1.85) supaya Si di paruh bawah, kepala di bawah kartu
const S3a = (f: number) => dolly([0.2, 1.55, 5.6], [drift(f, 567), 1.85, 0], pushK(f, 567, 0.0005), { fov: 44 });
const S3b = (f: number) => dolly([0.2, 1.55, 5.6], [drift(f, 960), 2.05, 0], pushK(f, 960, 0.0005), { fov: 44 });
// S4 twist: dua mobil + emotikon di atas, Si tertawa di depan tengah
const laughEnv = (f: number) => smooth((f - 1145) / 15) * (1 - smooth((f - 1310) / 30));
const S4a = (f: number) => dolly([0, 1.7, 5.7], [drift(f, 1101), 1.55, -0.6], pushK(f, 1101, 0.0004),
  { fov: 44, roll: 0.03 * laughEnv(f) * Math.sin((2 * Math.PI * (f - 1145)) / 15) });
// S5 CTA medium: Si melambai, stop kontak tersenyum di kanan
const S5a = (f: number) => dolly([-0.15, 1.72, 4.5], [-0.2 + drift(f, 1457), 1.58, 0.15], pushK(f, 1457, 0.0008), { fov: 38 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 83, dur: 30, s: S1b },
  ],
  2: [{ f: 212, s: S2a }],
  3: [
    { f: 567, s: S3a },
    { f: 960, dur: 24, s: S3b }, // menengadah ke diagram saat dua titik+satu garis muncul
  ],
  4: [{ f: 1101, s: S4a }],
  5: [{ f: 1457, s: S5a }],
};
export const KICKS: [number, number][] = [[1101, 0.8], [1071, 0.6]];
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
  { f: 0, cInf: 12, focus: () => SI_EYES[1] }, // hook close-up: Si tajam, dinding lembut
  { f: 212, cInf: 5, focus: () => SI_EYES[2] }, // jalan pagi: latar sedikit lembut
  { f: 567, cInf: 8, focus: () => SI_EYES[3] }, // diagram: lembut ringan
  { f: 1101, cInf: 5, focus: () => SI_EYES[4] }, // twist: mobil tetap terbaca
  { f: 1457, cInf: 10, focus: () => SI_EYES[5] }, // CTA: Si tajam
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
