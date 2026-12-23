// Timeline Fakta Sehari-hari video 04 ("Bagaimana Cara Membuat Rumah?").
// Fase 2: narasi 44,64 dtk -> 1339 frame @30fps. Batas adegan mengikuti
// jeda kalimat asli words.json (91 kata): S1 0-189, S2 189-454, S3 454-701,
// S4 701-967, S5 967-1339.
// Kamera push-in pelan + drift, hard cut antar adegan, TANPA crossfade.
// Koordinat: tanah y=0; rumah di x~0,55 z~-1,7; Si foreground kiri x~-0,62 z~0,55;
// kamera dari +z menatap -z. Si scale 1,2 (~2,35 m di layar ~65% tinggi frame).
export const FPS = 30;
// Suara baru 2026-12-24 (Sitran: suara lama terlalu bapak-bapak ->
// avocado_v2:vg_id_m22 "ID 1 enerjik"): narasi 38,00 dtk -> 1140 frame.
// Timeline internal tetap timeline v3.2 yang disetujui (1339 frame);
// frame nyata dipetakan ke timeline lama lewat anchor awal frasa
// words-v3-suara-baru.json, jadi framing/gestur/label/subtitle persis
// sama, hanya timing mengikuti kata suara baru.
export const TOTAL = 1140;
export const TOTAL_LAMA = 1339;
const ANCHOR: [number, number][] = [ // [frame nyata, frame timeline lama]
  [0, 0], [53, 66], [115, 145], [164, 189], [235, 287], [274, 338],
  [331, 403], [382, 454], [462, 554], [500, 614], [533, 643], [592, 701],
  [629, 755], [688, 802], [721, 859], [752, 894], [805, 967], [892, 1055],
  [973, 1151], [1010, 1188], [1067, 1258], [1102, 1295], [1140, 1339],
];
const petakan = (f: number, dari: 0 | 1) => {
  const ke = dari === 0 ? 1 : 0;
  if (f <= ANCHOR[0][dari]) return ANCHOR[0][ke];
  for (let i = 1; i < ANCHOR.length; i++) {
    if (f <= ANCHOR[i][dari]) {
      const [a0, a1] = [ANCHOR[i - 1], ANCHOR[i]];
      return a0[ke] + ((f - a0[dari]) / (a1[dari] - a0[dari])) * (a1[ke] - a0[ke]);
    }
  }
  return ANCHOR[ANCHOR.length - 1][ke];
};
/** Frame nyata (suara baru) -> frame timeline v3.2. */
export const warpFrame = (f: number) => petakan(f, 0);
/** Frame timeline v3.2 -> frame nyata (untuk mulai gestur Si). */
export const unwarpFrame = (f: number) => petakan(f, 1);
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
  { id: 5, a: 967, b: TOTAL_LAMA, light: "day", tau: (t) => t },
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
    { text: "2. RANGKA", x: 380, y: 130, tx: 415, ty: 335, at: 370, until: 454 },
  ] },
  3: { labels: [
    { text: "3. DINDING", x: 390, y: 290, tx: 540, ty: 700, at: 475, until: 565 },
    { text: "4. ATAP", x: 430, y: 140, tx: 540, ty: 500, at: 577, until: 701 },
  ] },
  // 5. FINISHING tidak lagi muncul di awal S4: pop saat "dinding dicat"
  // (f859), setelah pipa/kabel/lantai disebut satu-satu.
  4: { labels: [
    { text: "PIPA AIR", x: 90, y: 300, tx: 525, ty: 600, at: 701, until: 755 },
    { text: "KABEL LISTRIK", x: 330, y: 210, tx: 405, ty: 560, at: 755, until: 802 },
    { text: "LANTAI", x: 380, y: 300, tx: 470, ty: 700, at: 802, until: 859 },
    { text: "5. FINISHING", x: 400, y: 150, tx: 540, ty: 760, at: 859, until: 967 },
  ] },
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
  { a: 1295, b: TOTAL_LAMA, text: "buat fakta berikutnya.", key: "fakta berikutnya" },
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

// v3 (Sitran 2026-12-23): kamera FOKUS ke bagian yang dijelaskan, bukan
// ke orang. Tiap beat narasi = close-up subjeknya (tanah tapak, fondasi,
// rangka, dinding, atap, pipa, kabel, lantai, cat, pintu/jendela, rumah
// jadi) memenuhi frame; Si kecil di pinggir sebagai overlay penunjuk.
// Transisi antar beat glide halus ~26 frame; hard cut hanya antar adegan.
const K = (pos: V3, look: V3, fov = 42): Shot => ({ pos, look, fov });
// orbit recap S5: kamera mengelilingi rumah jadi dari kiri ke kanan
const orbit = (f: number): Shot => {
  const u = glide((f - 967) / 291);
  const ang = (-0.62 + 1.24 * u);
  const r = 8.4 - 0.5 * Math.sin(u * Math.PI);
  return K([0.45 + Math.sin(ang) * r, 2.2, -1.6 + Math.cos(ang) * r], [0.45, 1.05, -1.6]);
};
const CAMS: Record<number, Key[]> = {
  // S1: tapak tanah penuh frame -> rumah pop-up close -> tarik untuk urutan
  1: [
    { f: 0, s: () => K([1.15, 2.45, 2.9], [0.3, 0.25, -1.7]) },
    { f: 39, dur: 24, s: () => K([-0.15, 1.8, 2.75], [0.45, 0.85, -1.75]) },
    { f: 145, dur: 26, s: () => K([-0.5, 2.0, 3.4], [0.45, 0.8, -1.7]) },
  ],
  // S2: fondasi close rendah -> rangka/kolom naik memenuhi frame
  2: [
    { f: 189, s: () => K([2.1, 1.55, 1.7], [0.35, 0.22, -1.35]) },
    { f: 338, dur: 28, s: () => K([1.9, 1.95, 2.3], [0.45, 1.12, -1.55]) },
  ],
  // S3: dinding bata close -> atap/genteng close -> hujan tarik sedikit
  3: [
    { f: 454, s: () => K([-0.75, 1.5, 1.95], [0.25, 1.0, -1.15]) },
    { f: 565, dur: 26, s: () => K([1.8, 2.95, 1.8], [0.45, 2.28, -1.65]) },
    { f: 643, dur: 24, s: () => K([1.15, 2.2, 3.55], [0.45, 1.45, -1.55]) },
  ],
  // S4: tiap finishing close-up bagiannya sendiri
  4: [
    { f: 701, s: () => K([2.35, 1.35, 1.15], [1.18, 0.82, -1.05]) },
    { f: 755, dur: 24, s: () => K([1.45, 1.5, 0.7], [0.58, 1.4, -1.05]) },
    { f: 802, dur: 24, s: () => K([-1.05, 2.1, 2.7], [0.35, 0.05, -0.7]) },
    { f: 859, dur: 24, s: () => K([-0.65, 1.55, 1.85], [0.55, 1.02, -1.12]) },
    { f: 894, dur: 24, s: () => K([2.0, 1.55, 1.95], [0.62, 0.95, -1.12]) },
  ],
  // S5: orbit keliling rumah jadi saat recap, lalu tarik untuk CTA
  5: [
    { f: 967, s: orbit },
    { f: 1258, dur: 26, s: () => K([-0.35, 1.9, 5.3], [0.45, 1.1, -1.55]) },
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 7 },
  { f: 189, cInf: 7 },
  { f: 454, cInf: 7 },
  { f: 701, cInf: 7 },
  { f: 967, cInf: 7 },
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
