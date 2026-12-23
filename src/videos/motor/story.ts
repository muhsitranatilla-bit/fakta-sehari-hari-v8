// Timeline video 05 "Kenapa Motor Bisa Jalan?" — gaya NutriToon ID:
// objek motor besar di tengah, kamera orbit/close-up per langkah,
// subtitle potongan kata putih tebal, TANPA label pill.
// Narasi 54,08 dtk -> 1622 frame @30fps. Batas langkah proporsi kata.
export const FPS = 30;
export const TOTAL = 1622;
export const D0 = 0;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOutBack = (u: number, s = 1.2) => { const x = clamp01(u), c1 = s, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };

export type Light = "day";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 171, light: "day" },
  { id: 2, a: 171, b: 498, light: "day" },
  { id: 3, a: 498, b: 825, light: "day" },
  { id: 4, a: 825, b: 1095, light: "day" },
  { id: 5, a: 1095, b: 1351, light: "day" },
  { id: 6, a: 1351, b: TOTAL, light: "day" },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// Subtitle potongan kata pendek ala NutriToon (placeholder proporsi kata).
export type Sub = { a: number; b: number; text: string };
export const SUBS: Sub[] = [
  { a: 0, b: 62, text: "Motor ini beratnya" },
  { a: 62, b: 112, text: "seratus kilo lebih." },
  { a: 112, b: 171, text: "Kok bisa jalan cuma diputar gasnya?" },
  { a: 171, b: 228, text: "Rahasianya di dalam mesin." },
  { a: 228, b: 300, text: "Bensin dari tangki dicampur udara," },
  { a: 300, b: 372, text: "lalu masuk ke ruang bakar." },
  { a: 372, b: 438, text: "Makin besar gas dibuka," },
  { a: 438, b: 498, text: "makin banyak campuran yang masuk." },
  { a: 498, b: 562, text: "Busi memercikkan api," },
  { a: 562, b: 640, text: "campuran itu meledak kecil," },
  { a: 640, b: 722, text: "ledakannya mendorong piston ke bawah." },
  { a: 722, b: 778, text: "Sisa asapnya dibuang lewat knalpot," },
  { a: 778, b: 825, text: "lalu ruang bakar terisi lagi." },
  { a: 825, b: 905, text: "Piston naik turun ribuan kali semenit." },
  { a: 905, b: 995, text: "Gerakan naik turun itu diubah" },
  { a: 995, b: 1095, text: "poros engkol menjadi putaran," },
  { a: 1095, b: 1175, text: "Putarannya diteruskan gir dan rantai" },
  { a: 1175, b: 1245, text: "ke roda belakang." },
  { a: 1245, b: 1351, text: "roda depan tinggal ikut menggelinding." },
  { a: 1351, b: 1445, text: "Jadi motor jalan karena" },
  { a: 1445, b: 1525, text: "ledakan kecil yang diatur rapi," },
  { a: 1525, b: 1575, text: "bukan karena rodanya ajaib." },
  { a: 1575, b: TOTAL, text: "Follow Fakta Sehari-hari" },
];
export const subAt = (f: number): Sub | null => SUBS.find((x) => f >= x.a && f < x.b) ?? null;

// Kamera per langkah: sudut bervariasi meniru orbit NutriToon + drift pelan.
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const CAMS: Record<number, { pos: V3; look: V3; fov: number }> = {
  1: { pos: [0.2, 1.55, 7.0], look: [-0.35, 0.85, 0], fov: 50 },
  2: { pos: [3.5, 2.0, 4.5], look: [0.05, 0.82, 0], fov: 50 },
  3: { pos: [0.35, 1.75, 4.9], look: [0, 1.32, 0], fov: 48 },
  4: { pos: [-3.3, 1.85, 4.3], look: [0, 1.22, 0], fov: 48 },
  5: { pos: [-2.45, 0.78, 3.5], look: [-0.78, 0.5, 0], fov: 48 },
  6: { pos: [0.5, 1.45, 5.9], look: [0, 0.92, 0], fov: 50 },
};
export const camAt = (id: number, f: number): Cam => {
  const c = CAMS[id];
  const a = 0.045 * Math.sin((2 * Math.PI * (f - SHOTS[id - 1].a)) / 240);
  const dx = c.pos[0] - c.look[0], dz = c.pos[2] - c.look[2];
  const cos = Math.cos(a), sin = Math.sin(a);
  return {
    pos: [c.look[0] + dx * cos - dz * sin, c.pos[1] + 0.03 * Math.sin((2 * Math.PI * f) / 200), c.look[2] + dx * sin + dz * cos],
    look: c.look, fov: c.fov, roll: 0,
  };
};
export const dofAt = (_f: number) => ({ cInf: 7, focus: undefined as ((f: number) => V3) | undefined });
