// Fakta Sehari-hari video 03 cast: Si Penasaran di kamar (semua adegan indoor).
// Machinery (Pool / Actor / Fx / person / blob / blinks / idle) disalin dari
// pareidolia/cast.ts; staging khusus tidur. Fase 2: gestur hidup keyframe
// per beat kata words.json + lip-sync (pola video 02 pareidolia).
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, SI_PENASARAN, fxShadow, fxContact,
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

// ---------------- tidur staging + gestur hidup (Fase 2) ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

/** Sistem gestur pola video 01 v8-v2 / video 02: keyframe pose per adegan
 *  diikat beat kata words.json; lengan easeOutBack 15f (0,5 dtk) selesai
 *  tepat di beat, badan/kepala 21f; wajah berganti 1-3f SEBELUM kata pemicu
 *  + kedip menutupi; anticipation sebelum gerak utama; idle + lirikan +
 *  anggukan punch + lip-sync per suku kata tidak pernah berhenti. */
type ArmL = "hang" | "raise" | "pointUp" | "pointDown" | "wave" | "rub";
type Pose = {
  x: number; y: number; z: number; mode: "stand" | "sit";
  tilt: number; headTilt: number; look: number;
  magLift: number; magOut: number; armL: ArmL; waveL: number; expr?: Expr;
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
/** lip-sync per suku kata dari words.json (pola video 01/02). */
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
const PUNCH = [83, 146, 212, 289, 395, 490, 599, 687, 809, 926, 1019, 1046, 1152];
const punchBob = (f: number) => {
  for (const p of PUNCH) if (f >= p - 3 && f <= p + 12) return 3 * Math.sin((Math.PI * (f - p + 3)) / 15);
  return 0;
};

const BASE: Record<number, Pose> = {
  1: { x: 0.7, y: 0.32, z: -0.12, mode: "sit", tilt: 4, headTilt: 16, look: 0, magLift: -0.6, magOut: 0, armL: "hang", waveL: 0, expr: "relief" },
  2: { x: -0.35, y: 0, z: 0.3, mode: "stand", tilt: 2, headTilt: 10, look: -0.6, magLift: -0.5, magOut: 0, armL: "rub", waveL: 0, expr: "dazed" },
  3: { x: -0.55, y: 0, z: 0.3, mode: "stand", tilt: 0, headTilt: -6, look: 0.4, magLift: 0.3, magOut: 0.2, armL: "pointUp", waveL: 0, expr: "neutral" },
  4: { x: -0.45, y: 0, z: 0.3, mode: "stand", tilt: -2, headTilt: -4, look: -0.8, magLift: 0.8, magOut: 0.5, armL: "raise", waveL: 0, expr: "grin" },
  5: { x: -0.38, y: 0, z: 0.3, mode: "stand", tilt: 0, headTilt: 2, look: 0, magLift: 0.1, magOut: 0, armL: "wave", waveL: 0, expr: "grin" },
};
/** Beat kata (frame): S1 sepuluh26 malam41 bangun63 sudah77 pagi83 rasanya109
 *  merem127 lima139 menit146; S2 Padahal168 delapan202 jam212 Kemana242
 *  semalam277 itu289; S3 Otak321 ingatan370 terekam395 bangun434 kejadian469
 *  penanda490 Tapi522 nyenyak550 berhenti584 merekam599 penanda640 lama687;
 *  S4 Makanya720 paling746 nyenyak758 terasa792 sebentar809 Bukan842
 *  cepat874 ingatanmu886 kosong926; S5 Nanti955 perhatikan984 bangun1019
 *  Follow1046 kecil1117 alasannya1152. */
const SI_KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, p: { headTilt: 16, tilt: 4, magLift: -0.6 } }, // tertidur duduk, kepala terkulai
    { f: 26, p: { headTilt: 19 } }, // "sepuluh malam" makin terkulai
    { f: 57, p: { headTilt: 21, tilt: 6 } }, // anticipation sebelum tersentak
    { f: 60, p: { expr: "shock" } }, // face-first sebelum "bangun" f63
    { f: 63, p: { y: 0.4, headTilt: -8, tilt: -3, magLift: 0.5, look: -1 } }, // TERSENTAK bangun
    { f: 78, p: { y: 0.32 } }, // mendarat lagi di tepi ranjang
    { f: 83, p: { magLift: 0.9, headTilt: -11 } }, // "sudah pagi": kaca naik ke jam + label pop
    { f: 106, p: { expr: "dazed" } },
    { f: 109, p: { headTilt: 6, tilt: 2, magLift: 0.3, look: 0, armL: "raise" } }, // "rasanya" telapak heran
    { f: 127, p: { headTilt: 13, armL: "hang", magLift: 0.0 } }, // "merem" kepala berat lagi
    { f: 139, p: { headTilt: 8 } }, // "lima menit" geleng kecil (di stage)
    { f: 167, p: { magLift: 0.0 } },
  ],
  2: [
    { f: 168, p: { armL: "rub", headTilt: 10, magLift: -0.5, look: -0.6 } }, // mengucek mata sungguhan
    { f: 199, p: { expr: "shock" } }, // face-first "delapan" f202
    { f: 202, p: { armL: "hang", headTilt: -9, tilt: -2, magLift: 0.75, look: -1 } }, // berhenti mengucek, menatap jam + label 8 JAM?!
    { f: 239, p: { expr: "dazed" } },
    { f: 242, p: { armL: "raise", headTilt: 8, tilt: 4, magLift: 0.1, look: 0 } }, // "Ke mana" angkat bahu
    { f: 277, p: { headTilt: -7, tilt: -2, look: -1, magLift: 0.55, armL: "hang" } }, // "semalam" lirik jam lagi
    { f: 289, p: { headTilt: 2 } }, // "itu?" angguk bingung
    { f: 320, p: { magLift: 0.55 } },
  ],
  3: [
    { f: 321, p: { armL: "pointUp", headTilt: -6, magLift: 0.3, look: 0.4 } }, // tunjuk diagram "Otak kita"
    { f: 370, p: { magLift: 0.6, headTilt: -8 } }, // "ingatan"
    { f: 427, p: { headTilt: -4 } },
    { f: 434, p: { armL: "pointUp", headTilt: -7 } }, // "Saat bangun" penanda muncul satu-satu
    { f: 490, p: { magLift: 0.85 } }, // "penanda" baris bangun penuh
    { f: 519, p: { expr: "relief" } },
    { f: 522, p: { armL: "hang", headTilt: 6, tilt: 2, magLift: 0.3, look: 0 } }, // "Tapi saat tidur"
    { f: 550, p: { headTilt: 13 } }, // "nyenyak" kepala terkulai
    { f: 581, p: { expr: "shock" } }, // face-first "berhenti" f584
    { f: 584, p: { headTilt: 0, tilt: 0, armL: "raise", magLift: 0.5 } }, // telapak: berhenti merekam, penanda hilang
    { f: 627, p: { expr: "neutral" } },
    { f: 630, p: { armL: "raise", headTilt: 2 } }, // "Tidak ada penanda" geleng (di stage)
    { f: 687, p: { headTilt: 9, magLift: 0.2, armL: "hang" } }, // "rasa lama" kepala berat
    { f: 719, p: { magLift: 0.2 } },
  ],
  4: [
    { f: 720, p: { armL: "raise", magLift: 0.8, headTilt: -4, look: -0.8 } }, // "Makanya" hero pop
    { f: 743, p: { expr: "laugh" } }, // face-first "paling nyenyak" f746
    { f: 792, p: { armL: "pointUp", headTilt: -11, magLift: 0.9 } }, // "terasa" tunjuk teks hero
    { f: 839, p: { expr: "neutral" } },
    { f: 842, p: { armL: "raise", headTilt: 2, tilt: 0, look: 0, magLift: 0.4 } }, // "Bukan waktunya" geleng (di stage)
    { f: 886, p: { armL: "hang", headTilt: 7, magLift: 0.6 } }, // "ingatanmu"
    { f: 923, p: { expr: "grin" } },
    { f: 926, p: { magLift: 0.85, headTilt: 0 } }, // "kosong" angguk
    { f: 954, p: { magLift: 0.85 } },
  ],
  5: [
    { f: 955, p: { armL: "wave", magLift: 0.1, look: 0, headTilt: 2 } }, // melambai sepanjang CTA
    { f: 1019, p: { look: -1, headTilt: -7 } }, // "saat bangun" lirik jam
    { f: 1043, p: { look: 0 } },
    { f: 1046, p: { magLift: -0.55, headTilt: 7 } }, // "Follow": kaca turun menunjuk panel + panel pop
    { f: 1103, p: { headTilt: 0 } },
    { f: 1152, p: { headTilt: 4 } }, // "alasannya" angguk penutup
    { f: 1178, p: { armL: "wave", magLift: -0.55 } },
  ],
};
const SI_SWAPS = [60, 106, 199, 239, 519, 581, 627, 743, 839, 923];

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  findSun(cam, SUN);
  const f = Math.round(t * FPS);
  const pose = poseAt(SI_KEYS[id] ?? [], f, BASE[id] ?? BASE[1]);
  idle(pose, f, 1);
  pose.look = Math.max(-1.2, Math.min(1.2, pose.look + dartOffset(f, id * 7 + 1)));
  pose.headTilt += punchBob(f);
  // mengucek mata S2: kepalan bergeser kiri-kanan 3x/dtk selama armL rub
  if (id === 2 && pose.armL === "rub") {
    const env = smooth((f - 168) / 10) * (1 - smooth((f - 192) / 10));
    pose.waveL = Math.sin((2 * Math.PI * (f - 168)) / 10) * env;
    pose.headTilt += 2 * Math.sin((2 * Math.PI * (f - 168)) / 10) * env;
  }
  // geleng: "lima menit" S1, "Tidak ada penanda" S3, "Bukan waktunya" S4
  if (id === 1 && f >= 139 && f <= 165) pose.headTilt += 4 * Math.sin((2 * Math.PI * (f - 139)) / 14);
  if (id === 3 && f >= 630 && f <= 680) pose.headTilt += 5 * Math.sin((2 * Math.PI * (f - 630)) / 16);
  if (id === 4 && f >= 842 && f <= 886) pose.headTilt += 5 * Math.sin((2 * Math.PI * (f - 842)) / 16);
  // anggukan beruntun penjelasan S3 saat penanda muncul
  if (id === 3 && f >= 434 && f <= 500) pose.headTilt += 3 * Math.sin((2 * Math.PI * (f - 434)) / 20);
  if (id === 4) { // tertawa: tilt bergantian + bob (resep video 01/02)
    const env = smooth((f - 743) / 15) * (1 - smooth((f - 830) / 30));
    if (env > 0) {
      const w = (2 * Math.PI * (f - 743)) / 15;
      pose.y += 0.07 * env * (0.5 - 0.5 * Math.cos(w));
      pose.tilt += 3.5 * env * Math.sin(w);
      pose.headTilt += -4 * env * (0.5 - 0.5 * Math.cos(w)) + 2 * env * Math.sin(w);
    }
  }
  if (id === 5 && f >= 955) { // lambaian 2x/dtk sepanjang CTA
    const env = smooth((f - 955) / 12);
    pose.waveL = Math.sin((2 * Math.PI * (f - 955)) / 15) * env;
  }
  const expr = pose.expr ?? "neutral";
  // mata tertutup saat tertidur (S1 sebelum tersentak, S3 "nyenyak")
  let blink = swapBlinkAt(f, SI_SWAPS) ?? lidAt(t, 1);
  if (id === 1 && f < 60) blink = 1;
  if (id === 3 && f >= 550 && f < 584) blink = Math.max(0.65, blink);
  if (id === 2 && f < 202) blink = Math.max(0.5, blink);
  const siFo: FrontOpts = { mode: pose.mode, phase: 0, expr, prop: "magnifier",
    blink, look: pose.look, tilt: pose.tilt, headTilt: pose.headTilt,
    magLift: pose.magLift, magOut: pose.magOut, armL: pose.armL, waveL: pose.waveL,
    mouthOpen: mouthAt(t, expr) };
  out.places.push(person(cam, { i: 1, o: SI_PENASARAN, okey: "si" }, pose.x, pose.y, pose.z,
    { side: false, mirror: false }, siFo, {}, 1.2));
  if (pose.mode === "stand") blob(out, pose.x, 0, pose.z, 1.2);
  return out;
};
export { FPS };
