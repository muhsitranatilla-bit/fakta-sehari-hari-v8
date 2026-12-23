// Fakta Sehari-hari video 02 cast: Si Penasaran + benda-benda berwajah
// (stop kontak, mobil, rumah, awan, emotikon) sebagai kartu datar berlit di adegan 3D.
// Machinery (Pool / Actor / Fx / person / blob / blinks / idle) follows video 01
// (sungkan/cast.ts); staging is pareidolia-only. Fase 1: pose statis per adegan +
// idle/kedip dasar. Struktur pose dibuat siap gestur untuk Fase 2 (tambah keyframe
// seperti SI_KEYS di sungkan/cast.ts + lip-sync dari words.json).
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, SI_PENASARAN, fxShadow, fxContact,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { drawOutlet, drawCar, drawHouse, drawCloud, drawEmoticon } from "./props";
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
const obj = (key: string, designW: number, designH: number, draw: (p: Pen) => void,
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

// ---------------- pareidolia staging + gestur hidup (Fase 2) ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

/** Sistem gestur pola video 01 v8-v2: keyframe pose per adegan diikat beat kata
 *  words.json; field numerik interpolasi di span-nya sendiri, lengan easeOutBack
 *  (anticipation -> overshoot -> spring settle), wajah berganti 1-3 f SEBELUM kata
 *  pemicu + kedip menutupi pergantian, idle tidak pernah berhenti. */
type ArmL = "hang" | "raise" | "pointUp" | "pointDown" | "wave";
type Pose = {
  x: number; y: number; z: number; mode: "march" | "stroll" | "stand";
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
    // transisi berdurasi tetap SELESAI di frame kunci (beat kata): lengan 15f
    // (0,5 dtk, easeOutBack), badan/kepala 21f; x/y (jalan/lompat) sepanjang span.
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
/** lip-sync per suku kata dari words.json (pola video 01). */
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
/** anggukan kecil di kata punch (mulai 3 f sebelum kata). */
const PUNCH = [52, 141, 322, 397, 541, 595, 701, 874, 948, 1078, 1152, 1205, 1288, 1436, 1486, 1712];
const punchBob = (f: number) => {
  for (const p of PUNCH) if (f >= p - 3 && f <= p + 12) return 3 * Math.sin((Math.PI * (f - p + 3)) / 15);
  return 0;
};

const BASE: Record<number, Pose> = {
  1: { x: -0.6, y: 0, z: 0.3, mode: "stand", tilt: 0, headTilt: 0, look: 0, magLift: -0.6, magOut: 0, armL: "hang", waveL: 0, expr: "smile" },
  2: { x: -1.7, y: 0, z: 0.75, mode: "stroll", tilt: 0, headTilt: 0, look: 1, magLift: -0.3, magOut: 0, armL: "hang", waveL: 0, expr: "smile" },
  3: { x: -0.55, y: 0, z: 0.3, mode: "stand", tilt: 0, headTilt: 0, look: 0, magLift: -0.2, magOut: 0, armL: "hang", waveL: 0, expr: "smile" },
  4: { x: 0.28, y: 0, z: 1.1, mode: "stand", tilt: 0, headTilt: 0, look: -1, magLift: -0.2, magOut: 0, armL: "hang", waveL: 0, expr: "smile" },
  5: { x: -0.38, y: 0, z: 0.3, mode: "stand", tilt: 0, headTilt: 0, look: 0, magLift: -0.2, magOut: 0, armL: "hang", waveL: 0, expr: "grin" },
};
/** Beat kata (frame): S1 stop18 menatapmu52 lubang83 mata141 Tenang170 aneh195;
 *  S2 jalan237 Mobil273 tersenyum322 Rumah352 mata397 Wajan426 awan496 mengantuk541;
 *  S3 pareidolia595 pendeteksi684 wajah701 teman848 ancaman874 cepat948 titik975 garis999 wajah1078;
 *  S4 mobil1121 marah1152 melotot1205 emotikon1238 hidup1288 Otakmu1316 salah1344 asli1436;
 *  S5 hitung1486 menatapmu1544 Follow1604 alasannya1712. */
const SI_KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, p: { magLift: -0.6, look: 0 } },
    { f: 14, p: { magLift: -0.7, headTilt: -2 } }, // anticipation
    { f: 30, p: { magLift: 0.55, magOut: 0.5, look: 1, headTilt: 6, tilt: -2 } }, // kaca naik ke stop kontak
    { f: 49, p: { expr: "shock" } }, // face-first sebelum "menatapmu" f52
    { f: 80, p: { magLift: 0.55, magOut: 0.5, headTilt: 6 } },
    { f: 83, p: { tilt: 3, headTilt: 9, look: 1 } }, // "Dua lubang" condong mendekat
    { f: 126, p: { tilt: 3, headTilt: 9 } },
    { f: 129, p: { headTilt: 3, tilt: 0 } }, // "seperti mata" angguk
    { f: 167, p: { expr: "relief" } }, // face-first sebelum "Tenang" f170
    { f: 170, p: { magLift: 0.05, magOut: 0, look: 0, headTilt: 0, armL: "raise" } }, // telapak menenangkan
    { f: 200, p: { armL: "hang", expr: "smile" } },
    { f: 211, p: { magLift: 0.05 } },
  ],
  2: [
    { f: 212, p: { x: -1.7, mode: "stroll", look: 1 } },
    { f: 258, p: { x: -0.6, mode: "stand", headTilt: 3 } }, // jalan masuk, berhenti
    { f: 270, p: { magLift: -0.38 } }, // anticipation
    { f: 285, p: { magLift: 0.35, magOut: 0.6, look: 1, headTilt: 6, tilt: 2 } }, // tunjuk mobil
    { f: 319, p: { expr: "grin" } },
    { f: 322, p: { headTilt: 2 } }, // "tersenyum" angguk
    { f: 349, p: { expr: "smile" } },
    { f: 352, p: { magLift: 0.75, magOut: 0.3, headTilt: -5, tilt: -2, look: 1 } }, // berbalik tunjuk rumah
    { f: 394, p: { magLift: 0.75, headTilt: -5 } },
    { f: 397, p: { headTilt: 0 } },
    { f: 423, p: { expr: "shock" } }, // face-first "Wajan" f426 (wajan belum divisualkan)
    { f: 426, p: { magLift: 0.1, magOut: 0, look: 0, headTilt: 8, tilt: 4, armL: "raise" } }, // angkat bahu
    { f: 466, p: { expr: "smile", armL: "hang" } },
    { f: 493, p: { headTilt: 2 } }, // anticipation menunduk
    { f: 496, p: { magLift: 0.85, headTilt: -11, look: 0, tilt: -2 } }, // menengadah ke awan
    { f: 538, p: { expr: "relief" } },
    { f: 541, p: { headTilt: -4, magLift: 0.4 } }, // "mengantuk" kepala ikut berat
    { f: 566, p: { magLift: 0.4 } },
  ],
  3: [
    { f: 567, p: { magLift: -0.2, look: 0 } },
    { f: 589, p: { headTilt: -3 } },
    { f: 592, p: { armL: "pointUp", headTilt: -6 } }, // tunjuk kartu "pareidolia"
    { f: 638, p: { armL: "pointUp" } },
    { f: 641, p: { armL: "hang", magLift: 0.3, headTilt: 0 } }, // "Otak kita"
    { f: 681, p: { headTilt: -3 } },
    { f: 684, p: { armL: "pointUp", headTilt: -6, look: 1 } }, // "pendeteksi wajah"
    { f: 726, p: { armL: "hang", headTilt: 0, look: 0 } },
    { f: 729, p: { look: -1, headTilt: 5, tilt: -3 } }, // "Sejak dulu" menoleh kiri
    { f: 845, p: { look: -1, headTilt: 5 } },
    { f: 848, p: { look: -1, expr: "smile" } }, // "teman"
    { f: 871, p: { expr: "shock" } }, // face-first "ancaman" f874
    { f: 874, p: { look: 1, headTilt: 7, tilt: 4, magLift: 0.6, magOut: 0.5 } }, // kaget menoleh kanan
    { f: 897, p: { expr: "grin" } },
    { f: 900, p: { armL: "raise", look: 0, headTilt: -2, tilt: 0, magOut: 0 } }, // "super cepat"
    { f: 945, p: { armL: "raise" } },
    { f: 948, p: { armL: "pointUp", headTilt: -8, magLift: 0.5 } },
    { f: 972, p: { headTilt: -8 } },
    { f: 975, p: { headTilt: -5 } }, // "Dua titik" muncul
    { f: 999, p: { headTilt: -2 } }, // "satu garis"
    { f: 1068, p: { expr: "grin" } },
    { f: 1071, p: { magLift: 0.85, armL: "raise", headTilt: -4, y: 0.06 } }, // "Itu wajah!" lompat kecil
    { f: 1086, p: { y: 0, armL: "hang" } },
    { f: 1100, p: { magLift: 0.85 } },
  ],
  4: [
    { f: 1101, p: { look: -1, headTilt: 5, tilt: -3, magLift: 0.2 } }, // ke mobil marah (kiri)
    { f: 1118, p: { magLift: 0.12 } },
    { f: 1121, p: { magLift: 0.55, magOut: 0, headTilt: 7 } },
    { f: 1149, p: { expr: "laugh" } }, // face-first "marah" f1152
    { f: 1177, p: { look: 1, headTilt: -5, tilt: 3 } }, // berbalik ke rumah/mobil senyum
    { f: 1235, p: { look: 0, headTilt: -9, magLift: 0.8 } }, // menengadah emotikon
    { f: 1285, p: { headTilt: -9 } },
    { f: 1313, p: { expr: "smile" } },
    { f: 1316, p: { look: 0, headTilt: 2, tilt: 0, magLift: 0.25, armL: "raise" } }, // "Otakmu" serius
    { f: 1344, p: { armL: "hang" } },
    { f: 1433, p: { expr: "grin" } },
    { f: 1436, p: { magLift: 0.6, headTilt: 0 } }, // "wajah asli" angguk
    { f: 1456, p: { magLift: 0.6 } },
  ],
  5: [
    { f: 1457, p: { armL: "wave", magLift: 0.1, look: 0 } }, // melambai
    { f: 1541, p: { look: 1, headTilt: 5 } }, // "menatapmu" lirik stop kontak
    { f: 1601, p: { look: 0, headTilt: -2 } },
    { f: 1604, p: { armL: "wave", magLift: -0.55, headTilt: 6 } }, // kaca turun menunjuk panel SUBSCRIBE (pointDown tertutup panel)
    { f: 1709, p: { headTilt: -2 } },
    { f: 1712, p: { headTilt: 3 } }, // "alasannya" angguk penutup
    { f: 1738, p: { armL: "wave", magLift: -0.55 } },
  ],
};
const SI_SWAPS = [49, 167, 200, 319, 349, 423, 466, 538, 871, 897, 1068, 1149, 1313, 1433];

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  findSun(cam, SUN);
  const f = Math.round(t * FPS);
  const front = { side: false, mirror: false };
  const pose = poseAt(SI_KEYS[id] ?? [], f, BASE[id] ?? BASE[1]);
  idle(pose, f, 1);
  pose.look = Math.max(-1.2, Math.min(1.2, pose.look + dartOffset(f, id * 7 + 1)));
  pose.headTilt += punchBob(f);
  // anggukan beruntun penjelasan + geleng "salah lihat"
  if (id === 3 && f >= 641 && f <= 700) pose.headTilt += 3 * Math.sin((2 * Math.PI * (f - 641)) / 20);
  if (id === 4 && f >= 1344 && f <= 1390) pose.headTilt += 5 * Math.sin((2 * Math.PI * (f - 1344)) / 16);
  if (id === 4) { // tertawa: tilt bergantian + bob (resep video 01)
    const env = smooth((f - 1145) / 15) * (1 - smooth((f - 1300) / 30));
    if (env > 0) {
      const w = (2 * Math.PI * (f - 1145)) / 15;
      pose.y += 0.08 * env * (0.5 - 0.5 * Math.cos(w));
      pose.tilt += 3.5 * env * Math.sin(w);
      pose.headTilt += -4 * env * (0.5 - 0.5 * Math.cos(w)) + 2 * env * Math.sin(w);
    }
  }
  if (id === 5 && f >= 1457) { // lambaian 2x/dtk sepanjang CTA
    const env = smooth((f - 1457) / 12);
    pose.waveL = Math.sin((2 * Math.PI * (f - 1457)) / 15) * env;
  }
  const expr = pose.expr ?? "smile";
  const siFo: FrontOpts = { mode: pose.mode, phase: pose.mode === "stand" ? 0 : (f - 212) / 30,
    expr, prop: "magnifier", blink: swapBlinkAt(f, SI_SWAPS) ?? lidAt(t, 1), look: pose.look,
    tilt: pose.tilt, headTilt: pose.headTilt, magLift: pose.magLift, magOut: pose.magOut,
    armL: pose.armL, waveL: pose.waveL, mouthOpen: mouthAt(t, expr) };
  out.places.push(person(cam, { i: 1, o: SI_PENASARAN, okey: "si" }, pose.x, pose.y, pose.z, front, siFo, {}, 1.2));
  blob(out, pose.x, 0, pose.z, 1.2);

  // ---- benda berwajah: kedip sendiri, pupil mengikuti, dunia ikut bergerak ----
  if (id === 1) {
    const lid = lidAt(t, 11);
    const bobY = 0.012 * Math.sin((2 * Math.PI * f) / 60); // stop kontak "hidup"
    out.places.push(obj(`outlet|${lid}`, 600, 600, (p) => drawOutlet(p, { lid, look: -0.7 }),
      0.35, 1.1 + bobY, -1.95, 1.15, 1.15));
  } else if (id === 2) {
    const carLid = lidAt(t, 12), houseLid = lidAt(t, 13);
    const cloudX = -0.7 + 0.45 * Math.sin(t * 0.22); // awan melintas pelan
    out.places.push(obj(`house|${houseLid}`, 700, 700, (p) => drawHouse(p, { lid: houseLid, look: -0.3 }),
      1.15, 0.3, -3.8, 2.0, 2.0));
    blob(out, 1.15, 0.3, -3.75, 1.6, 0.8, 2.2);
    const carBob = 0.015 * Math.sin((2 * Math.PI * f) / 45); // mobil berdenyut idle
    out.places.push(obj(`car-smile|${carLid}`, 800, 520, (p) => drawCar(p, { lid: carLid, look: -0.6, mood: "smile" }),
      0.0, carBob, -1.15, 1.85, 1.2));
    blob(out, 0.0, 0, -1.1, 1.1, 0.9, 2.6);
    out.places.push(obj("cloud", 700, 360, (p) => drawCloud(p),
      cloudX, 2.75 + 0.05 * Math.sin(t * 0.5), -3.6, 1.9, 0.98));
  } else if (id === 3) {
    const lid = lidAt(t, 11);
    out.places.push(obj(`outlet|${lid}`, 600, 600, (p) => drawOutlet(p, { lid, look: -0.5 }),
      0.85, 1.0 + 0.01 * Math.sin((2 * Math.PI * f) / 60), -1.95, 0.85, 0.85));
  } else if (id === 4) {
    const angryLid = lidAt(t, 14), smileLid = lidAt(t, 12);
    const shake = f >= 1152 && f <= 1180 ? 0.012 * Math.sin((2 * Math.PI * (f - 1152)) / 5) : 0; // mobil marah bergetar
    out.places.push(obj(`car-angry|${angryLid}`, 800, 520,
      (p) => drawCar(p, { lid: angryLid, look: 0.5, mood: "angry", body: "#D23B3B" }),
      -0.85 + shake, 0.012 * Math.sin((2 * Math.PI * f) / 40), -1.0, 1.45, 0.94));
    blob(out, -0.85, 0, -0.95, 1.0, 0.9, 2.4);
    out.places.push(obj(`car-smile|${smileLid}`, 800, 520,
      (p) => drawCar(p, { lid: smileLid, look: -0.3, mood: "smile" }),
      0.85, 0.015 * Math.sin((2 * Math.PI * f) / 45 + 2), -1.0, 1.4, 0.91));
    blob(out, 0.85, 0, -0.95, 1.0, 0.9, 2.4);
    const popK = Math.max(0.01, easeOutBack((f - 1235) / 10, 1.6)); // emotikon pop-in di kata "emotikon"
    out.places.push(obj("emoticon", 520, 520, (p) => drawEmoticon(p),
      0, 2.35 + 0.04 * Math.sin(t * 2), -2.4, 1.25 * popK, 1.25 * popK));
  } else if (id === 5) {
    const lid = lidAt(t, 11);
    out.places.push(obj(`outlet|${lid}`, 600, 600, (p) => drawOutlet(p, { lid, look: -0.6 }),
      0.45, 1.08 + 0.012 * Math.sin((2 * Math.PI * f) / 60), -1.95, 0.95, 0.95));
  }
  return out;
};
export { FPS };
