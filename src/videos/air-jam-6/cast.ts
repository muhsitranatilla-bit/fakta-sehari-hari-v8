// Fakta Sehari-hari video 05 cast: Si Penasaran menguap di kamar (semua indoor).
// Machinery (Pool / Actor / Fx / person / blob / blinks / idle) disalin dari
// tidur/cast.ts; Fase 2 = gestur hidup keyframe per beat kata words.json.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, SI_PENASARAN, PARENT, fxShadow, fxContact,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, clamp01, smooth, easeOutBack } from "./story";
import { WORDS } from "./words";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

/** lit flat card: cardShade() material, receives shadows. Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card (contact blobs) */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; size?: [number, number, number];
  /** object cards: plane size in metres [w, h], origin at bottom-centre (characters use BODY geo) */
  plane?: [number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- life: blinks + idle ----------------
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** object card (stop kontak / mobil / rumah / awan / emotikon) in its own design space */
export const obj = (key: string, designW: number, designH: number, draw: (p: Pen) => void,
  x: number, y: number, z: number, planeW: number, planeH: number): Place => ({
  key, draw, x, y, z, plane: [planeW, planeH],
  size: [designW * 2, designH * 2, 2],
});

// ---------------- contact shadows ----------------
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1, wide = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
  const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
  const tc = hexOf(TAIL, k);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
    w: 0.72 * sc * wide, h, flat: true, rot });
  const cc = hexOf(CONTACT, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc * wide, h: 0.4 * sc, flat: true, rot });
};

// ---------------- air jam 6 staging + gestur hidup (Fase 2) ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

/** Tetangga S2: kemeja hijau, rambut cokelat, ikut membawa ember kosong. */
const TETANGGA = { ...PARENT, jacket: "#3E8E5A", hair: "#4a3020" };

/** Sistem gestur pola menguap/tidur: keyframe pose per adegan diikat beat kata
 *  words.json; lengan easeOutBack 15f selesai tepat di beat, badan/kepala 21f;
 *  wajah berganti 1-3f SEBELUM kata pemicu + kedip menutupi; idle + lirikan +
 *  anggukan punch + lip-sync tidak pernah berhenti. */
type ArmL = "hang" | "raise" | "pointUp" | "pointDown" | "wave" | "cover";
type Pose = {
  x: number; y: number; z: number;
  tilt: number; headTilt: number; look: number;
  magLift: number; magOut: number; armL: ArmL; waveL: number; expr?: Expr; scale: number;
};
type Key = { f: number; p: Partial<Pose> };
const NUM: (keyof Pose)[] = ["x", "y", "z", "tilt", "headTilt", "look", "magLift", "magOut", "waveL"];
const ARM_FIELDS: (keyof Pose)[] = ["magLift", "magOut", "waveL"];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const poseAt = (keys: Key[], f: number, base: Pose): Pose => {
  const cur: Pose = { ...base };
  for (const k of keys) if (k.f <= f) Object.assign(cur, k.p);
  const out = { ...cur };
  for (const field of NUM) {
    let a = base[field] as number, fA = -Infinity;
    for (const k of keys) if (k.f <= f && k.p[field] !== undefined) { a = k.p[field] as number; fA = k.f; }
    let b: number | null = null, fB = Infinity;
    for (const k of keys) if (k.f > f && k.p[field] !== undefined) { b = k.p[field] as number; fB = k.f; break; }
    if (b === null || fA === -Infinity || fB <= fA) continue;
    const dur = field === "x" || field === "y" ? fB - fA : Math.min(fB - fA, ARM_FIELDS.includes(field) ? 15 : 21);
    const u = clamp01((f - (fB - dur)) / dur);
    const k = ARM_FIELDS.includes(field) ? easeOutBack(u, 1.2) : smooth(u);
    (out as any)[field] = lerp(a, b, k);
  }
  return out;
};
const idle = (pose: Pose, f: number, seed: number) => {
  pose.y += 0.004 * Math.sin((2 * Math.PI * f) / 75 + seed * 1.7);
  pose.headTilt += 1.2 * Math.sin((2 * Math.PI * f) / 210 + seed);
  pose.tilt += 0.8 * Math.sin((2 * Math.PI * f) / 150 + seed * 3);
  pose.magLift += 0.015 * Math.sin((2 * Math.PI * f) / 90 + seed);
};
const dartOffset = (f: number, seed: number) => {
  let s = Math.round(-30 * hh(seed, 4)), target = 0;
  for (let n = 0; s <= f && n < 400; n++) {
    const dur = Math.round(15 + 30 * hh(seed * 17 + n, 21));
    if (f < s + dur) {
      const v = hh(seed * 31 + n, 33) - 0.5;
      return target + (v - target) * smooth((f - s) / 6);
    }
    target = hh(seed * 31 + n, 33) - 0.5;
    s += dur;
  }
  return 0;
};
/** lip-sync per suku kata dari words.json (pola menguap/tidur). */
const VOWEL_H: Record<string, number> = { a: 1, o: 0.95, e: 0.8, u: 0.7, i: 0.6 };
const mouthAt = (t: number, expr: Expr): number => {
  if (expr === "laugh" || expr === "grin") return 0;
  for (const w of WORDS) {
    if (t >= w.start && t <= w.end) {
      const vowels = w.word.toLowerCase().replace(/[^aiueo]/g, "") || "a";
      const n = Math.min(4, vowels.length);
      const dur = Math.max(0.05, w.end - w.start);
      const u = (t - w.start) / dur;
      const syl = Math.min(n - 1, Math.floor(u * n));
      const sp = (u * n) % 1;
      const env = Math.sin(Math.PI * u) ** 0.5;
      const pulse = Math.sin(Math.PI * sp) ** 0.7;
      return Math.max(0.12, env * (0.25 + 0.75 * pulse) * (VOWEL_H[vowels[syl]] ?? 0.8));
    }
  }
  return 0;
};
const swapBlinkAt = (f: number, swaps: number[]): number | null => {
  for (const s of swaps) { const k = f - s; if (k >= 0 && k < 4) return LID[k]; }
  return null;
};
/** anggukan kecil di kata punch (mulai 3f sebelum kata). */
const PUNCH = [19, 91, 129, 179, 256, 346, 394, 433, 509, 607, 668, 730, 828, 928, 1031, 1139];
const punchBob = (f: number) => {
  for (const p of PUNCH) if (f >= p - 3 && f <= p + 12) return 3 * Math.sin((Math.PI * (f - p + 3)) / 15);
  return 0;
};

const BASE: Record<number, Pose> = {
  1: { x: -0.35, y: 0, z: 0.3, tilt: 0, headTilt: -6, look: -0.8, magLift: 0.1, magOut: 0, armL: "pointUp", waveL: 0, expr: "neutral", scale: 1.2 },
  2: { x: -0.62, y: 0, z: 0.3, tilt: 0, headTilt: 4, look: 0.6, magLift: 0.0, magOut: 0, armL: "hang", waveL: 0, expr: "neutral", scale: 1.2 },
  3: { x: -1.02, y: 0, z: 0.6, tilt: 0, headTilt: -4, look: 0.9, magLift: 0.35, magOut: 0.0, armL: "pointUp", waveL: 0, expr: "grin", scale: 1.15 },
  4: { x: -1.02, y: 0, z: 0.6, tilt: 0, headTilt: 2, look: 1.0, magLift: 0.3, magOut: 0.0, armL: "pointUp", waveL: 0, expr: "neutral", scale: 1.15 },
  5: { x: -0.38, y: 0, z: 0.3, tilt: 0, headTilt: 2, look: 0, magLift: 0.1, magOut: 0, armL: "wave", waveL: 0, expr: "grin", scale: 1.2 },
};
/** Beat kata (frame): S1 Setiap0 jam12 6=19 pagi28 air53 rumahku64 selalu76
 *  menghilang91 Keran119 dibuka129 keluar154 cuma161 bunyi168 sssst179;
 *  S2 Anehnya223 jam243 7=256 airnya275 normal285 lagi290 Seolah320
 *  mencuri346 airku358 tepat373 jam387 6=394; S3 Ternyata421 pelakunya433
 *  bawah467 tanah473 Jam502 6=509 semua528 mandi542 masak567 menyiram591
 *  bersamaan607 Satu640 pipa649 dibagi659 puluhan668 rumah683 tekanannya707
 *  langsung721 ambruk730; S4 Ditambah763 pompa778 sumur792 bor799 tetangga806
 *  menyala828 jam842 6=850 juga856 Airnya866 bukan896 hilang901 kalah928
 *  rebutan949 bawah968 tanah974; S5 Solusinya999 tampung1031 air1042
 *  sebelum1049 jam1061 6=1066 rumahmu1096 hilang1124 jam1134 berapa1139
 *  Follow1166. */
const SI_KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, p: { armL: "pointUp", headTilt: -6, look: -0.8, magLift: 0.1 } }, // menatap jam dinding jam 6
    { f: 19, p: { headTilt: -9, tilt: -2 } }, // "6" angguk ke jam
    { f: 53, p: { armL: "pointUp", headTilt: 4, tilt: 3, look: 1.0, magLift: 0.35, magOut: 0.4 } }, // "air" menoleh ke keran, tetes melambat
    { f: 88, p: { expr: "shock" } }, // face-first sebelum "menghilang" f91
    { f: 91, p: { headTilt: 8, tilt: 5, magLift: 0.6, magOut: 0.7 } }, // tetes BERHENTI, kaget + label pop
    { f: 119, p: { armL: "pointUp", headTilt: 2, tilt: 4, magOut: 0.9 } }, // "Keran" tunjuk keran
    { f: 129, p: { headTilt: -3, magLift: 0.75 } }, // "dibuka" gerakan memutar (waveL di stage)
    { f: 151, p: { expr: "nervous" } },
    { f: 154, p: { armL: "raise", headTilt: 6, tilt: 2, magOut: 0.3 } }, // "keluar cuma" angkat bahu, tetes tersendat
    { f: 179, p: { armL: "cover", headTilt: 10, look: 1.1 } }, // "sssst" condong dengar bunyi angin keran
    { f: 219, p: { magLift: 0.6 } },
  ],
  2: [
    { f: 220, p: { armL: "hang", headTilt: 4, look: 0.6 } }, // menoleh ke tetangga
    { f: 223, p: { armL: "raise", headTilt: 8, tilt: 3, expr: "nervous" } }, // "Anehnya" angkat bahu
    { f: 256, p: { headTilt: -6, look: -0.7 } }, // "7" lirikan ke jam
    { f: 275, p: { armL: "raise", headTilt: 12, look: 0.3, tilt: 2 } }, // "airnya" tunjuk ember kosong (ember terangkat di world)
    { f: 320, p: { armL: "raise", headTilt: 6, look: 0.9 } }, // "Seolah" angkat bahu curiga
    { f: 343, p: { expr: "shock" } }, // face-first "mencuri" f346
    { f: 346, p: { armL: "pointUp", headTilt: -4, tilt: -3, magLift: 0.7, magOut: 0.6 } }, // label DICURI JAM 6? pop
    { f: 373, p: { headTilt: 4 } }, // "tepat jam enam" geleng (di stage)
    { f: 411, p: { magLift: 0.7 } },
  ],
  3: [
    { f: 412, p: { armL: "pointUp", headTilt: -4, look: 0.9, magLift: 0.35, expr: "grin" } }, // tunjuk potongan tanah
    { f: 433, p: { headTilt: -8, tilt: -2, magLift: 0.65 } }, // "pelakunya" label pop, tunjuk pipa utama
    { f: 473, p: { headTilt: 6, tilt: 2 } }, // "tanah" angguk ke bawah
    { f: 502, p: { headTilt: -10, look: 1.0, magOut: 0.5 } }, // "Jam enam" tunjuk deretan rumah
    { f: 528, p: { magLift: 0.85, headTilt: -12 } }, // "semua orang" sapuan kaca ke rumah-rumah
    { f: 542, p: { headTilt: -6 } }, // "mandi" hitung satu (angguk di stage)
    { f: 567, p: { headTilt: -9, tilt: -3 } }, // "masak" dua
    { f: 591, p: { headTilt: -5, tilt: 2 } }, // "menyiram" tiga, keran rumah menyala bersamaan
    { f: 607, p: { armL: "raise", headTilt: 0, magOut: 0.2 } }, // "bersamaan" angkat bahu
    { f: 640, p: { armL: "pointUp", headTilt: 4, look: 0.9 } }, // "Satu pipa" tunjuk pipa lagi
    { f: 659, p: { headTilt: 8, tilt: 3 } }, // "dibagi" aliran ke rumah Si mengecil
    { f: 683, p: { magLift: 0.5, headTilt: 10 } }, // "rumah" terkulai
    { f: 704, p: { expr: "shock" } }, // face-first "tekanannya" f707
    { f: 707, p: { armL: "raise", headTilt: 14, tilt: 5, magLift: 0.1 } }, // tekanan ambruk, badan merosot
    { f: 730, p: { headTilt: 17 } }, // "ambruk"
    { f: 753, p: { headTilt: 17 } },
  ],
  4: [
    { f: 754, p: { armL: "pointUp", headTilt: 2, look: 1.0, magLift: 0.3, expr: "neutral" } }, // tunjuk pompa bor
    { f: 778, p: { headTilt: -6, tilt: -2, magLift: 0.65, magOut: 0.4 } }, // "pompa" tunjuk pompa
    { f: 806, p: { headTilt: -2, look: 1.1 } }, // "tetangga"
    { f: 825, p: { expr: "shock" } }, // face-first "menyala" f828
    { f: 828, p: { headTilt: 6, tilt: 4, magLift: 0.8 } }, // pompa MENYALA bergetar menyedot
    { f: 856, p: { armL: "raise", headTilt: 8 } }, // "juga" angkat bahu
    { f: 896, p: { headTilt: 2 } }, // "bukan hilang" geleng (di stage)
    { f: 901, p: { armL: "raise", tilt: 3 } },
    { f: 925, p: { expr: "grin" } }, // face-first hero
    { f: 928, p: { armL: "raise", headTilt: -6, tilt: -2, magLift: 0.85, magOut: 0.4 } }, // hero KALAH REBUTAN! pop
    { f: 949, p: { armL: "pointUp", headTilt: -12, magLift: 0.95 } }, // "rebutan" tunjuk teks hero
    { f: 968, p: { headTilt: 4, tilt: 2 } }, // "bawah tanah" angguk ke tanah
    { f: 992, p: { magLift: 0.85 } },
  ],
  5: [
    { f: 993, p: { armL: "wave", headTilt: 2, look: 0, magLift: 0.1, expr: "grin" } }, // melambai
    { f: 999, p: { headTilt: -3 } }, // "Solusinya"
    { f: 1031, p: { armL: "raise", headTilt: 10, look: 0.6, tilt: 3 } }, // "tampung" tunjuk ember penuh
    { f: 1049, p: { headTilt: 6 } }, // "sebelum jam enam"
    { f: 1091, p: { armL: "raise", headTilt: 4, look: 0 } }, // "Di rumahmu" tanya ke penonton
    { f: 1139, p: { headTilt: 8, tilt: 3 } }, // "berapa?" angkat bahu
    { f: 1166, p: { armL: "wave", magLift: -0.55, headTilt: 7, tilt: 0 } }, // "Follow": kaca menunjuk panel + panel pop
    { f: 1217, p: { armL: "wave", magLift: -0.55 } },
  ],
};
const SI_SWAPS = [88, 151, 223, 343, 704, 825, 925];

const TETANGGA_BASE: Pose = { x: 0.72, y: 0, z: 0.3, tilt: 0, headTilt: 6, look: -0.8, magLift: 0, magOut: 0, armL: "hang", waveL: 0, expr: "nervous", scale: 1.2 };
const TETANGGA_KEYS: Key[] = [
  { f: 220, p: { headTilt: 6, look: -0.8 } }, // menatap Si bingung
  { f: 256, p: { armL: "raise", headTilt: 9, tilt: 3 } }, // ikut angkat bahu "jam tujuh"
  { f: 290, p: { headTilt: 12, look: 0.2 } }, // menatap ember kosongnya
  { f: 320, p: { armL: "pointDown", headTilt: 14 } }, // tunjuk ember oranye (terangkat di world f346)
  { f: 346, p: { expr: "shock", headTilt: 4, tilt: -3 } }, // kaget "mencuri", embernya terangkat
  { f: 373, p: { headTilt: 8 } }, // geleng "tepat jam enam" (di stage)
  { f: 411, p: { headTilt: 8 } },
];

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  findSun(cam, SUN);
  const f = Math.round(t * FPS);
  const pose = poseAt(SI_KEYS[id] ?? [], f, BASE[id] ?? BASE[1]);
  idle(pose, f, 1);
  pose.look = Math.max(-1.2, Math.min(1.2, pose.look + dartOffset(f, id * 7 + 1) * 0.35));
  pose.headTilt += punchBob(f);
  // memutar keran S1 "dibuka": tangan menunjuk berputar kecil
  if (id === 1 && f >= 119 && f <= 160) pose.waveL = Math.sin((2 * Math.PI * (f - 119)) / 12);
  // geleng: S2 "tepat jam enam", S4 "bukan hilang"
  if (id === 2 && f >= 373 && f <= 411) pose.headTilt += 4 * Math.sin((2 * Math.PI * (f - 373)) / 14);
  if (id === 4 && f >= 896 && f <= 928) pose.headTilt += 4 * Math.sin((2 * Math.PI * (f - 896)) / 14);
  // anggukan menghitung S3 mandi/masak/menyiram
  if (id === 3 && f >= 542 && f <= 625) pose.headTilt += 3 * Math.sin((2 * Math.PI * (f - 542)) / 18);
  // badan merosot S3 tekanan ambruk
  if (id === 3 && f >= 707 && f <= 753) pose.y -= 0.035 * smooth((f - 707) / 23);
  if (id === 5 && (f < 1031 || f >= 1166)) { // lambaian, jeda saat menunjuk ember/tanya
    const start = f >= 1166 ? 1166 : 993;
    pose.waveL = Math.sin((2 * Math.PI * (f - start)) / 15) * smooth((f - start) / 12);
  }
  const expr = pose.expr ?? "neutral";
  const blink = swapBlinkAt(f, SI_SWAPS) ?? lidAt(t, 1);
  const siFo: FrontOpts = { mode: "stand", phase: 0, expr, prop: "magnifier",
    blink, look: pose.look, tilt: pose.tilt, headTilt: pose.headTilt,
    magLift: pose.magLift, magOut: pose.magOut, armL: pose.armL, waveL: pose.waveL,
    mouthOpen: mouthAt(t, expr) };
  const siPlace = person(cam, { i: 1, o: SI_PENASARAN, okey: "si" }, pose.x, pose.y, pose.z,
    { side: false, mirror: false }, siFo, {}, pose.scale);
  if (id === 3 || id === 4) siPlace.mirror = true; // tangan menunjuk ke pipa/pompa di kanan
  out.places.push(siPlace);
  blob(out, pose.x, 0, pose.z, pose.scale);
  if (id === 2) {
    const tp = poseAt(TETANGGA_KEYS, f, TETANGGA_BASE);
    idle(tp, f, 2);
    tp.look = Math.max(-1.2, Math.min(1.2, tp.look + dartOffset(f, 23) * 0.35));
    if (f >= 373 && f <= 411) tp.headTilt += 4 * Math.sin((2 * Math.PI * (f - 373)) / 14 + 1);
    const texpr = tp.expr ?? "neutral";
    const fo: FrontOpts = { mode: "stand", phase: 0, expr: texpr, prop: null,
      blink: swapBlinkAt(f, [346]) ?? lidAt(t, 2), look: tp.look, tilt: tp.tilt, headTilt: tp.headTilt,
      armL: tp.armL, mouthOpen: 0 };
    out.places.push(person(cam, { i: 2, o: TETANGGA, okey: "tetangga" }, tp.x, tp.y, tp.z,
      { side: false, mirror: false }, fo, {}, tp.scale));
    blob(out, tp.x, 0, tp.z, tp.scale);
  }
  return out;
};
export { FPS };
