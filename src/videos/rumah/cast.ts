// Fakta Sehari-hari video 04 cast: Si Penasaran berhelm proyek di lahan rumah.
// Machinery (Pool / Actor / Fx / person / blob / blinks / idle) disalin dari
// tidur/cast.ts. Fase 2: gestur hidup keyframe per beat kata words.json +
// lip-sync (pola video 02/03).
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, SI_HELM, fxShadow, fxContact,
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

// ---------------- rumah staging + gestur hidup (Fase 2) ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

/** Sistem gestur pola video 02/03: keyframe pose per adegan diikat beat kata
 *  words.json; lengan easeOutBack 15f (0,5 dtk) selesai tepat di beat,
 *  badan/kepala 21f; wajah berganti 1-3f SEBELUM kata pemicu + kedip
 *  menutupi; anticipation; idle + lirikan + anggukan punch + lip-sync per
 *  suku kata tidak pernah berhenti. */
type ArmL = "hang" | "raise" | "pointUp" | "pointDown" | "wave" | "rub";
type Pose = {
  x: number; y: number; z: number; tilt: number; headTilt: number; look: number;
  magLift: number; magOut: number; armL: ArmL; waveL: number; expr?: Expr;
  prop: "magnifier" | "key";
};
type Key = { f: number; p: Partial<Pose> };
const NUM: (keyof Pose)[] = ["x", "y", "tilt", "headTilt", "look", "magLift", "magOut", "waveL"];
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
/** lip-sync per suku kata dari words.json (pola video 01/02/03). */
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
const PUNCH = [47, 110, 222, 292, 427, 475, 628, 680, 740, 772, 866, 937, 1055, 1158, 1222, 1258];
const punchBob = (f: number) => {
  for (const p of PUNCH) if (f >= p - 3 && f <= p + 12) return 3 * Math.sin((Math.PI * (f - p + 3)) / 15);
  return 0;
};

const BASE: Record<number, Pose> = {
  1: { x: -0.36, y: 0, z: 0.9, tilt: -2, headTilt: 6, look: 0.8, magLift: -0.9, magOut: 0.4, armL: "pointDown", waveL: 0, expr: "neutral", prop: "magnifier" },
  2: { x: -0.36, y: 0, z: 0.9, tilt: 2, headTilt: 8, look: 0.7, magLift: -1.2, magOut: 0.45, armL: "raise", waveL: 0, expr: "neutral", prop: "magnifier" },
  3: { x: -0.36, y: 0, z: 0.9, tilt: -2, headTilt: 2, look: 0.8, magLift: 0.2, magOut: 0.3, armL: "pointUp", waveL: 0, expr: "neutral", prop: "magnifier" },
  4: { x: -0.36, y: 0, z: 0.9, tilt: 0, headTilt: 0, look: 0.7, magLift: 0.1, magOut: 0.4, armL: "pointUp", waveL: 0, expr: "neutral", prop: "magnifier" },
  5: { x: -0.36, y: 0, z: 0.9, tilt: 0, headTilt: 2, look: 0.4, magLift: 0.45, magOut: 0.25, armL: "pointUp", waveL: 0, expr: "neutral", prop: "key" },
};
/** Beat kata (frame, words.json): S1 Tanah0 kosong8 jadi39 rumah47 tapi66
 *  urutannya76 nggak95 kebalik110 Pertama145 apa158 ya172; S2 Pertama200
 *  fondasi222 digali235 dicor260 kaki292 atasnya342 berdiri362 kolom370
 *  balok392 beton403 rangkanya427; S3 Baru463 dinding475 bata486 hebel509
 *  disusun519 lalu554 rangka565 atap577 ditutup614 genteng628 hujan664
 *  masuk680; S4 Setelah712 pipa740 kabel764 listrik772 ditanam784
 *  lantai802 dinding859 dicat866 pintu894 jendela913 terakhir937;
 *  S5 Jadi968 dibangun991 bawah1013 atas1031 fondasi1055 rangka1088
 *  dinding1110 atap1130 finishing1158 Salah1188 bongkar1222 lagi1231
 *  Follow1258 berikutnya1318. */
const SI_KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, p: { armL: "pointDown", headTilt: 8, magLift: -0.9, look: 0.8 } }, // menunjuk tanah kosong
    { f: 36, p: { expr: "grin" } }, // face-first "jadi rumah" f39
    { f: 39, p: { armL: "raise", headTilt: -6, tilt: -3, magLift: 0.55 } }, // rumah pop-up memantul, Si menunjuk ke atas
    { f: 63, p: { expr: "neutral" } },
    { f: 66, p: { armL: "raise", headTilt: 2, tilt: 2, magLift: 0.2, look: 0 } }, // "Tapi" telapak peringatan
    { f: 92, p: { expr: "shock" } }, // face-first "nggak boleh kebalik" f95
    { f: 95, p: { armL: "raise", headTilt: -4, tilt: -2, magLift: 0.7 } }, // angkat bahu kaget + geleng (di stage)
    { f: 142, p: { expr: "neutral" } },
    { f: 145, p: { armL: "pointDown", headTilt: 7, magLift: -0.7, look: 0.8 } }, // "Pertama apa dulu" menunjuk tanah lagi, pop-up menyusut
    { f: 172, p: { headTilt: 3, look: 0.3 } }, // "ya?" angguk tanya
    { f: 188, p: { magLift: -0.7 } },
  ],
  2: [
    { f: 189, p: { armL: "raise", headTilt: 8, magLift: -1.2, look: 0.7 } }, // kaca rendah ke galian
    { f: 219, p: { expr: "grin" } }, // face-first "fondasi" f222
    { f: 222, p: { armL: "pointDown", headTilt: 11, tilt: 3, magLift: -1.6, magOut: 0.5 } }, // menunjuk fondasi + label 1. FONDASI pop
    { f: 260, p: { headTilt: 8 } }, // "dicor" angguk
    { f: 289, p: { expr: "neutral" } },
    { f: 292, p: { armL: "pointDown", headTilt: 12, magLift: -1.4 } }, // "kaki rumah" tunjuk plat fondasi
    { f: 342, p: { armL: "pointUp", headTilt: -2, tilt: 0, magLift: 0.0, look: 0.8 } }, // "Di atasnya" mulai menengadah
    { f: 362, p: { headTilt: -8, magLift: 0.5 } }, // "berdiri": kolom/balok naik, Si mengikuti ke atas
    { f: 392, p: { headTilt: -11, magLift: 0.85 } }, // "balok"
    { f: 424, p: { expr: "grin" } }, // face-first "rangkanya" f427
    { f: 427, p: { armL: "pointUp", headTilt: -9, magLift: 0.9 } }, // label 2. RANGKA pop
    { f: 453, p: { magLift: 0.9 } },
  ],
  3: [
    { f: 454, p: { armL: "pointUp", headTilt: 2, magLift: 0.2, look: 0.8 } }, // "Baru" siap mengikuti dinding
    { f: 472, p: { expr: "grin" } }, // face-first "dinding" f475
    { f: 475, p: { headTilt: 6, magLift: -0.2 } }, // dinding bata mulai naik + label 3. DINDING
    { f: 509, p: { headTilt: -2, magLift: 0.3 } }, // "hebel" kepala mengikuti bata naik
    { f: 519, p: { headTilt: -6, magLift: 0.55 } }, // "disusun"
    { f: 554, p: { headTilt: -9, magLift: 0.75 } }, // "lalu" dinding penuh, menengadah
    { f: 565, p: { armL: "pointUp", headTilt: -11, magLift: 0.9 } }, // "rangka atap" atap turun + label 4. ATAP f577
    { f: 614, p: { headTilt: -8 } }, // "ditutup"
    { f: 625, p: { expr: "shock" } }, // face-first "genteng" f628
    { f: 628, p: { armL: "raise", headTilt: -12, tilt: -3, magLift: 0.85 } }, // genteng menutup, hujan di atas kepala
    { f: 664, p: { headTilt: -6, look: 0.4 } }, // "hujan" melirik hujan
    { f: 680, p: { headTilt: 0, look: 0, magLift: 0.5 } }, // "masuk" angguk lega
    { f: 700, p: { magLift: 0.5 } },
  ],
  4: [
    { f: 701, p: { armL: "pointUp", headTilt: 0, magLift: 0.1, look: 0.7 } }, // "Setelah itu"
    { f: 737, p: { expr: "grin" } }, // face-first "pipa" f740
    { f: 740, p: { armL: "pointUp", headTilt: 4, tilt: 2, magLift: 0.35 } }, // menunjuk pipa air
    { f: 764, p: { headTilt: -7, magLift: 0.7 } }, // "kabel listrik" menunjuk kabel+lampu
    { f: 802, p: { armL: "pointDown", headTilt: 10, magLift: -0.8 } }, // "lantai" menunjuk keramik teras
    { f: 856, p: { expr: "neutral" } },
    { f: 859, p: { armL: "pointUp", headTilt: -2, tilt: -2, magLift: 0.3 } }, // "dinding dicat" sapuan cat + rol bergerak
    { f: 894, p: { headTilt: 3, magLift: 0.1, look: 0.8 } }, // "pintu"
    { f: 913, p: { headTilt: -3, magLift: 0.45 } }, // "jendela"
    { f: 934, p: { expr: "grin" } }, // face-first "terakhir" f937
    { f: 937, p: { armL: "raise", headTilt: 0, magLift: 0.6 } }, // telapak selesai
    { f: 966, p: { magLift: 0.6 } },
  ],
  5: [
    { f: 967, p: { armL: "pointUp", headTilt: 4, magLift: 0.2, look: 0.4, prop: "key" } }, // "Jadi rumah dibangun"
    { f: 1013, p: { armL: "pointDown", headTilt: 10, magLift: -0.3 } }, // "dari bawah"
    { f: 1031, p: { armL: "pointUp", headTilt: -9, magLift: 0.8 } }, // "ke atas"
    { f: 1055, p: { headTilt: -4, magLift: 0.5 } }, // chip 1 FONDASI pop
    { f: 1088, p: { headTilt: -7, magLift: 0.65 } }, // chip 2 RANGKA
    { f: 1110, p: { headTilt: -3, magLift: 0.55 } }, // chip 3 DINDING
    { f: 1130, p: { headTilt: -8, magLift: 0.75 } }, // chip 4 ATAP
    { f: 1155, p: { expr: "grin" } }, // face-first "finishing" f1158
    { f: 1158, p: { armL: "raise", headTilt: -2, magLift: 0.7 } }, // chip 5 FINISHING
    { f: 1185, p: { expr: "shock" } }, // face-first "Salah urutan" f1188
    { f: 1188, p: { armL: "raise", headTilt: 2, tilt: 3, magLift: 0.4, look: 0 } }, // geleng (di stage)
    { f: 1219, p: { expr: "laugh" } }, // face-first "bongkar lagi" f1222
    { f: 1222, p: { headTilt: -4, tilt: -3 } }, // tertawa (di stage)
    { f: 1255, p: { expr: "grin" } }, // face-first "Follow" f1258
    { f: 1258, p: { armL: "wave", headTilt: 2, tilt: 0, look: 0, magLift: 0.45 } }, // melambai + panel CTA pop, kunci bergoyang
    { f: 1318, p: { headTilt: 4 } }, // "berikutnya" angguk penutup
    { f: 1338, p: { armL: "wave", magLift: 0.45 } },
  ],
};
const SI_SWAPS = [36, 63, 92, 142, 219, 289, 424, 472, 625, 737, 856, 934, 1155, 1185, 1219, 1255];

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  findSun(cam, SUN);
  const f = Math.round(t * FPS);
  const pose = poseAt(SI_KEYS[id] ?? [], f, BASE[id] ?? BASE[1]);
  idle(pose, f, 1);
  pose.look = Math.max(-1.2, Math.min(1.2, pose.look + dartOffset(f, id * 7 + 1)));
  pose.headTilt += punchBob(f);
  // geleng: "nggak boleh kebalik" S1, "Salah urutan" S5
  if (id === 1 && f >= 95 && f <= 140) pose.headTilt += 5 * Math.sin((2 * Math.PI * (f - 95)) / 15);
  if (id === 5 && f >= 1188 && f <= 1220) pose.headTilt += 5 * Math.sin((2 * Math.PI * (f - 1188)) / 15);
  // anggukan beruntun mengikuti chip urutan S5
  if (id === 5 && f >= 1055 && f <= 1180) pose.headTilt += 2.5 * Math.sin((2 * Math.PI * (f - 1055)) / 24);
  if (id === 5) { // tertawa "bongkar lagi" + kunci bergoyang di CTA
    const env = smooth((f - 1219) / 12) * (1 - smooth((f - 1245) / 18));
    if (env > 0) {
      const w = (2 * Math.PI * (f - 1219)) / 15;
      pose.y += 0.06 * env * (0.5 - 0.5 * Math.cos(w));
      pose.tilt += 3.5 * env * Math.sin(w);
      pose.headTilt += -4 * env * (0.5 - 0.5 * Math.cos(w)) + 2 * env * Math.sin(w);
    }
    if (f >= 1258) {
      pose.waveL = Math.sin((2 * Math.PI * (f - 1258)) / 15) * smooth((f - 1258) / 12);
      pose.magLift += 0.06 * Math.sin((2 * Math.PI * (f - 1258)) / 20);
      pose.magOut += 0.05 * Math.sin((2 * Math.PI * (f - 1258)) / 20 + 1.2);
    }
  }
  const expr = pose.expr ?? "neutral";
  const blink = swapBlinkAt(f, SI_SWAPS) ?? lidAt(t, 1);
  const fo: FrontOpts = { mode: "stand", phase: 0, expr, prop: pose.prop,
    blink, look: pose.look, tilt: pose.tilt, headTilt: pose.headTilt,
    magLift: pose.magLift, magOut: pose.magOut, armL: pose.armL, waveL: pose.waveL,
    mouthOpen: mouthAt(t, expr) };
  out.places.push(person(cam, { i: 1, o: SI_HELM, okey: "sihelm" }, pose.x, pose.y, pose.z,
    { side: false, mirror: false }, fo, {}, 1.35));
  blob(out, pose.x, 0, pose.z, 1.35);
  return out;
};
export { FPS };
