// Fakta Sehari-hari cast: Si Penasaran + Bu RT as lit flat sprites in the living room.
// Machinery (Pool / Actor / Fx / person / blob / blinks) follows the bridge skill;
// staging is Fakta-only: two characters, front-facing, expressions per scene.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, SI_PENASARAN, BU_RT, fxShadow, fxContact,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, SI_POS, BU_POS, clamp01, smooth, easeOutBack,
} from "./story";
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
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows, casts its silhouette
 *  when world.ts says so. Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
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
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so characters still share canvases where possible */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
const LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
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
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- life: blinks ----------------
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

// ---------------- contact shadows ----------------
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- Fakta staging ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

/** expressions per shot (land 0-3 f before the word in the full video; stills use the shot's main one) */
const EXPR: Record<number, { si: Expr; bu: Expr | null }> = {
  1: { si: "smile", bu: null }, // hook close-up: Si curious, magnifier up
  2: { si: "smile", bu: "smile_closed" }, // offered food: polite smile both
  3: { si: "smile", bu: "smile" }, // explanation: Si explains, Bu still holds the plate
  4: { si: "laugh", bu: "laugh" }, // twist: both laughing
  5: { si: "grin", bu: null }, // CTA: Si grins at the camera
};

// ---------------- gesture system (Fase 2) ----------------
/** one pose: everything that makes the character ACT (not just stand). Numeric fields
 *  interpolate between keys; discrete fields (mode, armL, expr) step at their key. */
type ArmL = "hang" | "raise" | "pointUp" | "pointDown" | "wave";
type Pose = {
  x: number; y: number; mode: "march" | "stroll" | "stand";
  tilt: number; headTilt: number; look: number;
  magLift: number; magOut: number; plateLift: number; armL: ArmL; waveL: number;
  expr?: Expr;
};
type Key = { f: number; p: Partial<Pose> };
const NUM: (keyof Pose)[] = ["x", "y", "tilt", "headTilt", "look", "magLift", "magOut", "plateLift", "waveL"];
/** arm fields ease with a small overshoot (anticipation -> back overshoot -> spring settle,
 *  ala pop-in Harinesia); body/position fields keep smoothstep so the torso never snaps. */
const ARM_FIELDS: (keyof Pose)[] = ["magLift", "magOut", "plateLift", "waveL"];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** pose at frame f from a per-shot key list. Discrete fields (mode, armL, expr) step at
 *  their key. Each NUMERIC field interpolates on its OWN span — from the last key that
 *  sets it to the next key that sets it — so an expr-only key (face-first) never freezes
 *  or snaps the numeric motion around it. */
const poseAt = (keys: Key[], f: number, base: Pose): Pose => {
  const cur: Pose = { ...base };
  for (const k of keys) if (k.f <= f) Object.assign(cur, k.p);
  const out = { ...cur };
  for (const field of NUM) {
    let a = base[field] as number, fA = -Infinity;
    for (const k of keys) {
      if (k.f <= f && k.p[field] !== undefined) { a = k.p[field] as number; fA = k.f; }
    }
    let b: number | null = null, fB = Infinity;
    for (const k of keys) {
      if (k.f > f && k.p[field] !== undefined) { b = k.p[field] as number; fB = k.f; break; }
    }
    if (b === null || fA === -Infinity || fB <= fA) continue;
    const u = (f - fA) / (fB - fA);
    const k = ARM_FIELDS.includes(field) ? easeOutBack(u, 1.2) : smooth(u);
    (out as any)[field] = lerp(a, b, k);
  }
  return out;
};

/** idle(f, seed) — "characters never freeze" (cartoon-audio-short §4.5): continuous
 *  breathing + head micro-drift + weight shift + prop micro-drift, applied EVERY frame
 *  on top of the keyframed pose. Amplitudes small (Harinesia: head bob 1-2% tinggi
 *  karakter) so it reads as alive, not wobbling. */
const idle = (pose: Pose, f: number, seed: number) => {
  pose.y += 0.004 * Math.sin((2 * Math.PI * f) / 75 + seed * 1.7); // breathing, ~2.5 s cycle
  pose.headTilt += 1.2 * Math.sin((2 * Math.PI * f) / 210 + seed); // head micro-drift, ~7 s
  pose.tilt += 0.8 * Math.sin((2 * Math.PI * f) / 150 + seed * 3); // weight shift, ~5 s
  pose.magLift += 0.015 * Math.sin((2 * Math.PI * f) / 90 + seed); // magnifier never freezes
};

/** eye darts: pupils shift every 15-45 f (Harinesia: mata melirik tiap ~1 dtk).
 *  Returns a small OFFSET (±0.5) added to the keyframed look — the dart never overrides
 *  the head turn, it rides on top of it. Deterministic hash schedule (like lidAt):
 *  dart targets blend over 6 f. */
const dartOffset = (f: number, seed: number) => {
  let s = Math.round(-30 * hh(seed, 4)), target = 0;
  for (let n = 0; s <= f && n < 400; n++) {
    const dur = Math.round(15 + 30 * hh(seed * 17 + n, 21)); // 15-45 f per look
    if (f < s + dur) {
      const v = (hh(seed * 31 + n, 33) - 0.5); // dart ±0.5
      const k = smooth((f - s) / 6);
      return target + (v - target) * k;
    }
    target = (hh(seed * 31 + n, 33) - 0.5);
    s += dur;
  }
  return 0;
};

/** lip-sync per SYLLABLE (Harinesia: mulut berubah tiap ~100 ms, bukan sekali per kata).
 *  Each word is split by its vowels (a/i/u/e/o); the mouth pulses once per syllable and
 *  never fully closes mid-word (floor 0.25); peak height follows the vowel (a/o wide,
 *  i/u narrow). Laugh/grin mouths are already open, so they return 0 (no override). */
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
      const env = Math.sin(Math.PI * u) ** 0.5; // soft at word edges, never slams shut
      const pulse = Math.sin(Math.PI * sp) ** 0.7;
      return Math.max(0.12, env * (0.25 + 0.75 * pulse) * (VOWEL_H[vowels[syl]] ?? 0.8));
    }
  }
  return 0;
};

/** forced blink across an expression swap (skill: "expression swaps land 0-3 f before
 *  the word, with a blink across the swap to hide it"). Returns the lid value or null. */
const swapBlinkAt = (f: number, swaps: number[]): number | null => {
  for (const s of swaps) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
  }
  return null;
};

/** head bob on stressed (punch) words — kepala mengangguk kecil tepat di kata yang
 *  ditekankan, 0-3 frame sebelum kata (skill: reactions land 0-3 f before the word). */
const PUNCH: { id: number; f0: number; f1: number }[] = [
  { id: 1, f0: 73, f1: 86 }, // "makan?" (f76)
  { id: 3, f0: 454, f1: 469 }, // "sungkan." (f457)
  { id: 4, f0: 1088, f1: 1110 }, // "dua-duanya sungkan!" (f1091)
  { id: 5, f0: 1292, f1: 1310 }, // "Berani" (f1295)
];
const punchBob = (id: number, f: number) => {
  for (const p of PUNCH) {
    if (p.id === id && f >= p.f0 && f <= p.f1) return 3 * Math.sin(Math.PI * (f - p.f0) / (p.f1 - p.f0));
  }
  return 0;
};

/** gesture keys per shot (frames, tied to words.json beats — see REPORT.md "Gestur — Fase 2").
 *  Fase 3 rules (resep skill + studi Harinesia):
 *  - face-first: ekspresi berganti 0-3 f SEBELUM kata pemicu (expr key mendahului arm key);
 *  - anticipation: kunci kecil berlawanan arah 4 f sebelum gerak utama (magLift/plateLift
 *    turun sedikit dulu, kepala menunduk sebelum lengan naik);
 *  - arm fields ease dengan overshoot (easeOutBack di poseAt), badan tetap smoothstep.
 *  S1: magnifier rises toward the camera, head turns left-right, quizzical tilt on "makan?".
 *  S2: Si walks in from off-frame left (stroll), Bu RT offers the plate up, Si leans back and
 *  raises his palm on "sedikit saja, Bu".
 *  S3: Si nods (override, f495-545), points up at the diagram, shrugs on "tidak jujur".
 *  S4: both laugh-bounce (override), Si points the magnifier at Bu RT on "dibilang pelit".
 *  S5: Si waves (override wobble), then points down at the SUBSCRIBE pill. */
const SI_KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, p: { magLift: -0.7, headTilt: 0, look: 0 } },
    { f: 26, p: { magLift: -0.78, headTilt: -2 } }, // anticipation: kaca turun sedikit dulu
    { f: 30, p: { magLift: 0.6, headTilt: -5, look: -1 } },
    { f: 73, p: { expr: "shock" } }, // face-first 3 f sebelum "makan?" (f76)
    { f: 75, p: { magLift: 0.6, headTilt: 5, look: 1 } },
    { f: 100, p: { magLift: 0.3, headTilt: 10, look: 0, expr: "smile" } },
    { f: 130, p: { magLift: 0.15, headTilt: -6, look: -1 } },
    { f: 160, p: { magLift: 0.15, headTilt: 0, look: 0 } },
  ],
  2: [
    { f: 168, p: { x: -2.2, mode: "stroll", magLift: 0, look: 1, headTilt: 0, tilt: 0 } },
    { f: 228, p: { x: -0.5, mode: "stand", look: 1, headTilt: 4 } },
    { f: 370, p: { tilt: -4, headTilt: 2 } },
    { f: 388, p: { headTilt: -2, tilt: -2 } }, // anticipation: kepala menunduk sebelum telapak naik
    { f: 389, p: { expr: "shock" } }, // face-first 3 f sebelum "sedikit" (f392)
    { f: 392, p: { x: -0.35, tilt: -6, armL: "raise", headTilt: 6 } }, // steps toward Bu RT while raising his palm — keeps the raised hand inside the frame edge
    { f: 425, p: { x: -0.5, tilt: 0, armL: "hang", headTilt: 2, expr: "smile" } },
    { f: 460, p: { tilt: 0, headTilt: 0, look: 0 } },
  ],
  3: [
    { f: 472, p: { tilt: 0, headTilt: 0, look: 0, armL: "hang" } },
    { f: 635, p: { expr: "nervous" } }, // face-first 3 f sebelum "takut" (f638)
    { f: 636, p: { headTilt: -6 } }, // kepala menengadah ke diagram mendahului telunjuk
    { f: 640, p: { armL: "pointUp", headTilt: -4 } },
    { f: 670, p: { expr: "smile" } },
    { f: 700, p: { armL: "pointUp", headTilt: -4 } },
    { f: 730, p: { armL: "hang", headTilt: 0 } },
    { f: 780, p: { armL: "raise", tilt: 4, headTilt: 10 } },
    { f: 830, p: { armL: "hang", tilt: 0, headTilt: 0 } },
    { f: 927, p: { tilt: 3 } },
    { f: 960, p: { tilt: 0 } },
  ],
  4: [
    { f: 965, p: { tilt: 0, headTilt: 0, armL: "hang", magOut: 0 } },
    { f: 1045, p: { headTilt: -3 } }, // kepala menoleh dulu sebelum kaca menunjuk
    { f: 1049, p: { magOut: 0.7, headTilt: 8 } },
    { f: 1130, p: { magOut: 0, headTilt: 0 } },
    { f: 1250, p: { tilt: 0 } },
  ],
  5: [
    { f: 1259, p: { armL: "hang", magLift: 0 } },
    { f: 1290, p: { headTilt: -3 } }, // anticipation: kepala miring dulu sebelum melambai
    { f: 1294, p: { armL: "wave" } },
    { f: 1382, p: { armL: "pointDown" } },
    { f: 1440, p: { armL: "pointDown" } },
  ],
};
const BU_KEYS: Record<number, Key[]> = {
  2: [
    { f: 168, p: { plateLift: 0, tilt: 0 } },
    { f: 256, p: { plateLift: -0.05 } }, // anticipation: piring turun sedikit dulu
    { f: 260, p: { plateLift: 1, tilt: -5 } },
    { f: 300, p: { plateLift: 1, tilt: -5 } },
    { f: 330, p: { plateLift: 0.4, tilt: 0 } },
    { f: 460, p: { plateLift: 0, tilt: 0 } },
  ],
  3: [
    { f: 472, p: { headTilt: 0, plateLift: 0 } },
    { f: 850, p: { headTilt: 4 } },
    { f: 900, p: { headTilt: 0 } },
  ],
  4: [
    { f: 965, p: { headTilt: 0, tilt: 0 } },
    { f: 1000, p: { headTilt: 6 } },
    { f: 1200, p: { headTilt: 0 } },
  ],
};
/** frames where Si/Bu swap expression (face-first keys) — a blink is forced across each
 *  swap to hide it (skill: "with a blink across the swap"). */
const SI_SWAPS = [73, 100, 389, 425, 635, 670];
const BU_SWAPS: number[] = [];

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  findSun(cam, SUN);
  const f = Math.round(t * FPS);
  const e = EXPR[id] ?? { si: "smile", bu: null };
  const front = { side: false, mirror: false };
  const siBase: Pose = { x: SI_POS[0], y: 0, mode: "stand", tilt: 0, headTilt: 0, look: 0,
    magLift: 0, magOut: 0, plateLift: 0, armL: "hang", waveL: 0 };
  const buBase: Pose = { ...siBase, x: BU_POS[0] };
  const siP = poseAt(SI_KEYS[id] ?? [], f, siBase);
  const buP = poseAt(BU_KEYS[id] ?? [], f, buBase);
  // ---- continuous life (fase 3): idle never stops, on every card, every frame ----
  idle(siP, f, 1); idle(buP, f, 2);
  // eye darts ride on top of the keyframed look (never override the head turn)
  siP.look = Math.max(-1.2, Math.min(1.2, siP.look + dartOffset(f, id * 7 + 1)));
  buP.look = Math.max(-1.2, Math.min(1.2, buP.look + dartOffset(f, id * 7 + 2)));
  // head bob on stressed words (0-3 f before the punch word)
  siP.headTilt += punchBob(id, f);
  // ---- periodic motions (not keyframes) ----
  if (id === 3 && f >= 495 && f <= 545) siP.headTilt += 4 * Math.sin((2 * Math.PI * (f - 495)) / 18); // nod x2
  if (id === 4) { // laugh = ALTERNATING tilt + bob (resep skill, bukan bounce vertikal saja):
    // tilt kiri-kanan bergantian (2 Hz) TIDAK sefase dengan bob; bob 0,08 m (dari 0,05);
    // kepala menengadah ke belakang di puncak lompatan
    const env = smooth((f - 965) / 15) * (1 - smooth((f - 1130) / 30));
    if (env > 0) {
      const w = (2 * Math.PI * (f - 965)) / 15;
      const b = 0.08 * env * (0.5 - 0.5 * Math.cos(w));
      siP.y += b; buP.y += b;
      siP.tilt += 3.5 * env * Math.sin(w); buP.tilt += 3.5 * env * Math.sin(w + Math.PI);
      siP.headTilt += -4 * env * (0.5 - 0.5 * Math.cos(w)) + 2 * env * Math.sin(w);
      buP.headTilt += -4 * env * (0.5 - 0.5 * Math.cos(w)) + 2 * env * Math.sin(w + Math.PI);
    }
  }
  if (id === 5 && f >= 1294 && f <= 1380) { // wave wobble, 2 waves/s
    const env = smooth((f - 1294) / 12) * (1 - smooth((f - 1368) / 12));
    siP.waveL = Math.sin((2 * Math.PI * (f - 1294)) / 15) * env;
  }
  // Si Penasaran — in every shot, magnifier in hand (scale 1.2: ~2.02 m tall, target 60-70% of frame height in wides)
  // expression comes from the pose keys (face-first swaps); a blink is forced across each swap.
  const siExpr = siP.expr ?? e.si;
  const siBlink = swapBlinkAt(f, SI_SWAPS) ?? lidAt(t, 1);
  const siFo: FrontOpts = { mode: siP.mode, phase: siP.mode === "stand" ? 0 : (f - 168) / 30,
    expr: siExpr, prop: "magnifier", blink: siBlink, look: siP.look,
    tilt: siP.tilt, headTilt: siP.headTilt, magLift: siP.magLift, magOut: siP.magOut,
    armL: siP.armL, waveL: siP.waveL, mouthOpen: mouthAt(t, siExpr) };
  out.places.push(person(cam, { i: 1, o: SI_PENASARAN, okey: "si" }, siP.x, siP.y, SI_POS[2], front, siFo, {}, 1.2));
  blob(out, siP.x, 0, SI_POS[2], 1.2);
  // Bu RT — shots 2-4, holding the plate (scale 1.2, same as Si so the pair stays in proportion)
  if (e.bu) {
    const buExpr = buP.expr ?? e.bu;
    const buBlink = swapBlinkAt(f, BU_SWAPS) ?? lidAt(t, 2);
    // Bu RT speaks exactly one line — "Makan dulu, Nak!" (f216-288) — and her mouth
    // moves on it (Harinesia: the speaker's mouth moves). Outside her line the
    // narration is Si's, so her mouth stays in its expression.
    const buMouth = f >= 216 && f <= 288 ? mouthAt(t, buExpr) : 0;
    const buFo: FrontOpts = { mode: "stand", expr: buExpr, prop: "plate", blink: buBlink, look: buP.look,
      tilt: buP.tilt, headTilt: buP.headTilt, plateLift: buP.plateLift, mouthOpen: buMouth };
    out.places.push(person(cam, { i: 2, o: BU_RT, okey: "bu" }, buP.x, buP.y, BU_POS[2], front, buFo, {}, 1.2));
    blob(out, buP.x, 0, BU_POS[2], 1.2);
  }
  return out;
};
export { FPS };
