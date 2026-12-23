// Lingkungan video 04: lahan proyek rumah di pagi hari, satu adegan three.js.
// Lima tahap bangunan dalam grup terpisah (S1 tanah kosong+rumah pop-up,
// S2 fondasi+rangka, S3 dinding bata+atap genteng+hujan, S4 finishing,
// S5 rumah jadi+taman). Latar bersama: langit, matahari, awan, pohon, pagar
// proyek, rumah jauh, tumpukan bata/pasir, karung semen, gerobak, peralatan.
// Semua prop dari kode (Box/Cylinder/Sphere/Cone + Batch + lam + ctex).
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, V, lam } from "./build";
import { ctex, grassHD, brick, roofHD, beamHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, BODY, type Place, type FxPlace } from "./cast";
import { FPS, camAt, clamp01, easeOutBack, smooth } from "./story";

const SUN_DIR = V(-0.35, 0.75, -0.55).normalize();
const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// Rumah: x -0,55..1,45 (lebar 2,0), depan z=-1,15, belakang z=-2,35,
// dinding setinggi 1,85, bubungan y=2,75 di z=-1,75.
const HX0 = -0.55, HX1 = 1.45, HZf = -1.15, HZb = -2.35, WALL_H = 1.85, RIDGE_Y = 2.75, RIDGE_Z = -1.75;

// ---------------- painted textures ----------------
const dirtTex = () => ctex("rmDirt", 512, 512, (g, r) => {
  g.fillStyle = "#B07B4F"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(140,95,55,0.35)" : "rgba(205,160,105,0.35)";
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 70, 16 + r() * 34, r() * 3, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(90,60,35,0.25)" : "rgba(230,195,150,0.3)";
    g.fillRect(r() * 512, r() * 512, 4, 3);
  }
});
const tileTex = () => ctex("rmTile", 256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = (x + y) % 2 ? "#F3E3C2" : "#C96F4A";
    g.fillRect(x * 64, y * 64, 64, 64);
    g.strokeStyle = "#8A6A4F"; g.lineWidth = 3; g.strokeRect(x * 64, y * 64, 64, 64);
  }
});
const signTex = () => ctex("rmSign", 256, 192, (g) => {
  g.fillStyle = "#FFF6E8"; g.fillRect(0, 0, 256, 192);
  g.strokeStyle = "#0F2A44"; g.lineWidth = 10; g.strokeRect(6, 6, 244, 180);
  // ikon rumah sederhana
  g.fillStyle = "#B5651D";
  g.beginPath(); g.moveTo(48, 92); g.lineTo(128, 34); g.lineTo(208, 92); g.closePath(); g.fill();
  g.fillStyle = "#F5D9A8"; g.fillRect(70, 92, 116, 66);
  g.fillStyle = "#7A4A2A"; g.fillRect(112, 116, 32, 42);
  g.fillStyle = "#7FB3E8"; g.fillRect(82, 104, 22, 22); g.fillRect(152, 104, 22, 22);
});
const cementTex = () => ctex("rmCement", 128, 128, (g) => {
  g.fillStyle = "#C9C2B4"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#2E6DB4"; g.fillRect(0, 44, 128, 40);
  g.fillStyle = "#FFFFFF"; g.font = "900 26px Arial"; g.textAlign = "center";
  g.fillText("SEMEN", 64, 72);
});

type Mats = Record<string, THREE.Material>;
type B = Batch;
const box = (b: B, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) =>
  b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile), m);
const cyl = (b: B, m: THREE.Material, x: number, y: number, z: number, r: number, h: number, rx = 0, ry = 0, rz = 0, r2?: number) =>
  b.add(new THREE.CylinderGeometry(r2 ?? r, r, h, 14), m, M4(x, y, z, rx, ry, rz));
const sph = (b: B, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) =>
  b.add(new THREE.SphereGeometry(1, 14, 12), m, M4(x, y, z, 0, 0, 0, sx, sy, sz));
const cone = (b: B, m: THREE.Material, x: number, y: number, z: number, r: number, h: number) =>
  b.add(new THREE.ConeGeometry(r, h, 18), m, M4(x, y, z));
/** balok miring (kaso atap / tangga / tiang) dari titik a ke b, penampang s */
const beam = (b: B, m: THREE.Material, ax: number, ay: number, az: number, bx: number, by: number, bz: number, s = 0.05) => {
  const d = V(bx - ax, by - ay, bz - az), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  const g = boxGeo(V(-s / 2, -0.5, -s / 2), V(s / 2, 0.5, s / 2));
  b.add(g, m, new THREE.Matrix4().compose(V((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), q, V(1, len, 1)));
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private groups: THREE.Group[] = [];
  private proyek = new THREE.Group();
  private popup = new THREE.Group();
  private rain = new THREE.Group();
  private clouds: THREE.Mesh[] = [];
  private cloudBase: number[] = [];
  // grup animasi Fase 2 (dunia ikut bergerak per beat kata)
  private frameG = new THREE.Group(); // S2 kolom/balok naik
  private drum: THREE.Mesh | null = null; // S2 molen berputar
  private wallG = new THREE.Group(); // S3 dinding bata naik
  private roofG = new THREE.Group(); // S3 atap turun menutup
  private paintG = new THREE.Group(); // S4 sapuan cat melebar
  private rollerG = new THREE.Group(); // S4 rol cat naik-turun
  private lampGlow: THREE.Mesh | null = null; // S4 lampu teras berdenyut
  // S4 finishing berurutan mengikuti narasi (tidak jadi duluan):
  private roofRightG = new THREE.Group(); // genteng kanan turun f600-640 (atap utuh saat hujan)
  private barrowG = new THREE.Group(); // gerobak foreground dikecilkan/digeser (audit v3.1)
  private sunDisc: THREE.Mesh | null = null;
  private sunHalo: THREE.Mesh | null = null;
  private pipeG = new THREE.Group(); // pipa air f701
  private cableG = new THREE.Group(); // kabel + lampu f755
  private floorG = new THREE.Group(); // lantai/teras f802
  private doorG = new THREE.Group(); // pintu + jendela terakhir f894
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#d8eafb", 16, 55);
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private geoCache = new Map<string, THREE.PlaneGeometry>();

  constructor() {
    const R = this.root, M: Mats = {};
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    // ---- materials ----
    const lamC = (k: string, c: string) => (M[k] = lam("rm" + k, () => ({ color: c })));
    M.grass = lam("rmGrass", () => ({ map: grassHD() }));
    M.dirt = lam("rmDirtM", () => ({ map: dirtTex() }));
    M.brick = lam("rmBrick", () => ({ map: brick() }));
    M.roof = lam("rmRoof", () => ({ map: roofHD("#C46A35") }));
    M.wood = lam("rmWood", () => ({ map: beamHD() }));
    M.tile = lam("rmTileM", () => ({ map: tileTex() }));
    M.cement = lam("rmCementM", () => ({ map: cementTex() }));
    lamC("concrete", "#E2DACB"); lamC("concreteDark", "#BDB2A0"); lamC("trench", "#6B4A2F");
    lamC("plaster", "#EAE2D0"); lamC("paintCream", "#F6C177"); lamC("paintPeach", "#F2B978");
    lamC("white", "#FFF6E8"); lamC("doorBrown", "#7A4A2A"); lamC("glass", "#7FB3E8");
    lamC("curtain", "#FF8A00"); lamC("trunk", "#6B4226"); lamC("leaf", "#3E7D4E");
    lamC("leafLight", "#5FA85F"); lamC("sand", "#E3C493"); lamC("brickSolid", "#B44F35");
    lamC("orange", "#FF8A00"); lamC("yellow", "#FFC53D"); lamC("blue", "#2E6DB4");
    lamC("pipeBlue", "#7FA8B8"); lamC("cable", "#2B2B33"); lamC("steel", "#8D949C");
    lamC("red", "#D23B3B"); lamC("pink", "#F2A7C3"); lamC("purple", "#7B5AC9");
    lamC("fencePanel", "#F2E3BC"); lamC("farCream", "#F5E9D0"); lamC("farPink", "#F2C9D4");
    lamC("farBlue", "#BFD9EE"); lamC("roofFar", "#A85A28"); lamC("stone", "#B9B0A0"); M.garden = lam("rmGarden", () => ({ map: grassHD(), color: "#8FB573" })); lamC("interior", "#4A3428");

    // ================= props bersama =================
    const tree = (b: B, tx: number, tz: number, s: number) => {
      cyl(b, M.trunk, tx, 0.65 * s, tz, 0.13 * s, 1.3 * s, 0, 0, 0, 0.09 * s);
      sph(b, M.leaf, tx, 1.8 * s, tz, 0.85 * s, 0.8 * s, 0.85 * s);
      sph(b, M.leafLight, tx - 0.52 * s, 1.38 * s, tz + 0.15, 0.55 * s, 0.5 * s, 0.55 * s);
      sph(b, M.leafLight, tx + 0.54 * s, 1.45 * s, tz - 0.1, 0.6 * s, 0.52 * s, 0.6 * s);
      // buah oranye kecil
      for (const [dx, dy] of [[-0.4, 1.7], [0.35, 1.95], [0.05, 1.45], [-0.15, 2.05]] as const)
        sph(b, M.orange, tx + dx * s, dy * s, tz + 0.62 * s, 0.07 * s, 0.07 * s, 0.07 * s);
    };
    const bush = (b: B, x: number, z: number, s = 1) => {
      sph(b, M.leafLight, x, 0.24 * s, z, 0.42 * s, 0.3 * s, 0.36 * s);
      sph(b, M.leaf, x + 0.3 * s, 0.18 * s, z + 0.08, 0.3 * s, 0.22 * s, 0.28 * s);
    };
    const brickStack = (b: B, x: number, z: number) => {
      for (let layer = 0; layer < 4; layer++)
        for (let i = 0; i < 3; i++)
          box(b, M.brickSolid, x - 0.27 + i * 0.19 + (layer % 2) * 0.05, layer * 0.11, z - 0.14,
            x - 0.1 + i * 0.19 + (layer % 2) * 0.05, layer * 0.11 + 0.1, z + 0.14);
      box(b, M.wood, x - 0.34, -0.02, z - 0.2, x + 0.34, 0.03, z + 0.2); // palet
    };
    const cementSacks = (b: B, x: number, z: number) => {
      box(b, M.cement, x - 0.3, 0, z - 0.18, x + 0.3, 0.22, z + 0.18);
      box(b, M.cement, x - 0.28, 0.22, z - 0.16, x + 0.32, 0.44, z + 0.2);
      box(b, M.cement, x - 0.24, 0.44, z - 0.14, x + 0.26, 0.64, z + 0.16);
    };
    const wheelbarrow = (b: B, x: number, z: number) => {
      box(b, M.orange, x - 0.34, 0.34, z - 0.24, x + 0.34, 0.52, z + 0.24);
      sph(b, M.sand, x, 0.52, z, 0.3, 0.13, 0.2);
      cyl(b, M.cable, x - 0.3, 0.17, z, 0.17, 0.07, Math.PI / 2);
      cyl(b, M.steel, x - 0.3, 0.17, z, 0.055, 0.1, Math.PI / 2);
      beam(b, M.steel, x - 0.3, 0.17, z - 0.12, x - 0.3, 0.17, z + 0.12, 0.04);
      beam(b, M.steel, x - 0.3, 0.2, z, x - 0.12, 0.4, z, 0.04);
      beam(b, M.wood, x + 0.3, 0.42, z - 0.18, x + 0.72, 0.5, z - 0.24, 0.045);
      beam(b, M.wood, x + 0.3, 0.42, z + 0.18, x + 0.72, 0.5, z + 0.24, 0.045);
      beam(b, M.steel, x + 0.24, 0.36, z - 0.15, x + 0.3, 0, z - 0.15, 0.04);
      beam(b, M.steel, x + 0.24, 0.36, z + 0.15, x + 0.3, 0, z + 0.15, 0.04);
    };
    const bucket = (b: B, x: number, z: number, m: THREE.Material) =>
      cyl(b, m, x, 0.16, z, 0.15, 0.32, 0, 0, 0, 0.18);
    const shovel = (b: B, x: number, z: number) => {
      beam(b, M.wood, x, 0.05, z, x + 0.22, 0.85, z, 0.04);
      box(b, M.steel, x - 0.09, -0.02, z - 0.03, x + 0.09, 0.2, z + 0.03);
    };
    const planks = (b: B, x: number, z: number) => {
      for (let i = 0; i < 3; i++)
        box(b, M.wood, x - 0.55, i * 0.07, z - 0.16 + i * 0.03, x + 0.55, i * 0.07 + 0.06, z + 0.02 + i * 0.03);
    };
    const ladder = (b: B, x: number, z: number, h: number) => {
      beam(b, M.wood, x - 0.2, 0, z + 0.42, x - 0.2, h, z, 0.05);
      beam(b, M.wood, x + 0.2, 0, z + 0.42, x + 0.2, h, z, 0.05);
      for (let i = 1; i <= 5; i++) {
        const y = (h * i) / 6, zz = z + 0.42 * (1 - i / 6);
        cyl(b, M.wood, x, y, zz, 0.028, 0.4, 0, 0, Math.PI / 2);
      }
    };

    // ================= latar bersama =================
    const common = new THREE.Group(); R.add(common); R.add(this.proyek);
    {
      const b = new Batch();
      b.add(quad(V(-30, -0.02, 30), V(30, -0.02, 30), V(30, -0.02, -30), V(-30, -0.02, -30), 15, 15), M.grass);
      b.build(common);
      const b2 = new Batch();
      // lahan tanah proyek (disembunyikan di S5, diganti taman)
      b2.add(quad(V(-2.5, 0.005, 5), V(2.9, 0.005, 5), V(2.9, 0.005, -3.3), V(-2.5, 0.005, -3.3), 3, 4), M.dirt);
      // pagar proyek belakang + samping
      for (let x = -3.2; x <= 3.2; x += 0.8) box(b, M.wood, x - 0.04, 0, -3.45, x + 0.04, 1.15, -3.37);
      box(b2, M.fencePanel, -3.2, 0.18, -3.44, 3.2, 1.05, -3.4);
      box(b2, M.orange, -3.2, 0.92, -3.39, 3.2, 1.05, -3.38);
      for (const sx of [-2.75, 3.05]) {
        for (let z = -3.4; z <= 0.6; z += 0.8) box(b2, M.wood, sx - 0.04, 0, z - 0.04, sx + 0.04, 1.15, z + 0.04);
        box(b2, M.fencePanel, sx - 0.02, 0.18, -3.4, sx + 0.02, 1.05, 0.6);
      }
      // rumah-rumah jauh di balik pagar
      const far: [number, number, number, number, string][] = [
        [-5.2, -8.5, 2.8, 1.8, "farPink"], [-1.8, -9.5, 3.0, 2.0, "farBlue"],
        [2.2, -8.8, 2.6, 1.7, "farCream"], [5.6, -9.4, 3.0, 1.9, "farPink"],
      ];
      for (const [hx, hz, hw, hh, mk] of far) {
        box(b, M[mk], hx - hw / 2, 0, hz - 1, hx + hw / 2, hh, hz + 1);
        const ry = hh + hw * 0.3;
        b.add(quad(V(hx - hw / 2 - 0.25, hh, hz + 1.25), V(hx + hw / 2 + 0.25, hh, hz + 1.25), V(hx + hw / 2 + 0.25, ry, hz), V(hx - hw / 2 - 0.25, ry, hz)), M.roofFar);
        b.add(quad(V(hx + hw / 2 + 0.25, hh, hz - 1.25), V(hx - hw / 2 - 0.25, hh, hz - 1.25), V(hx - hw / 2 - 0.25, ry, hz), V(hx + hw / 2 + 0.25, ry, hz)), M.roofFar);
        b.add(tri(V(hx - hw / 2, hh, hz + 1), V(hx - hw / 2, hh, hz - 1), V(hx - hw / 2, ry, hz)), M[mk]);
        b.add(tri(V(hx + hw / 2, hh, hz - 1), V(hx + hw / 2, hh, hz + 1), V(hx + hw / 2, ry, hz)), M[mk]);
      }
      tree(b, -2.05, -2.95, 1.05); tree(b, 2.3, -3.05, 1.15); tree(b, -4.4, -4.6, 1.5); tree(b, 4.7, -4.8, 1.45);
      bush(b, -1.72, -0.7, 0.95); bush(b, 1.95, -0.55, 0.9); bush(b, -1.85, 1.0, 0.8);
      // peralatan proyek di tepi lahan (semua adegan konstruksi; S5 ditimpa taman)
      brickStack(b2, 1.58, -1.18);
      cone(b2, M.sand, 1.78, 0.3, -2.05, 0.48, 0.6);
      cementSacks(b2, -1.32, -1.35);
      { const bb = new Batch(); wheelbarrow(bb, 0.62, 0.5); bb.build(this.barrowG);
        this.barrowG.scale.setScalar(0.7); this.barrowG.position.set(0.95, 0, -0.42);
        R.add(this.barrowG); }
      bucket(b2, -1.02, -0.35, M.blue); bucket(b2, 1.62, -0.85, M.red);
      shovel(b2, 1.58, -1.25);
      planks(b2, -1.28, 0.35);
      b.build(common);
      b2.build(this.proyek);
      // matahari + awan
      const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40),
        new THREE.MeshBasicMaterial({ color: "#FFF3C4", fog: false }));
      sunDisc.position.set(-6.2, 7.9, -24); sunDisc.layers.set(NOINK); common.add(sunDisc); this.sunDisc = sunDisc;
      const halo = new THREE.Mesh(new THREE.CircleGeometry(2.0, 40),
        new THREE.MeshBasicMaterial({ color: "#FFE9A8", transparent: true, opacity: 0.3, fog: false }));
      halo.position.set(-6.2, 7.9, -24.5); halo.layers.set(NOINK); common.add(halo); this.sunHalo = halo;
      for (const [cx, cy, cz, cs] of [[-4.6, 10.0, -22, 1.15], [4.8, 10.8, -24, 1.35], [0.4, 12.2, -28, 1.6], [2.4, 9.2, -20, 0.85]] as const) {
        const cg = new THREE.CircleGeometry(1, 28); cg.scale(1.9, 0.55, 1);
        const cm = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.94, fog: false }));
        cm.position.set(cx, cy, cz); cm.scale.setScalar(cs); cm.layers.set(NOINK);
        common.add(cm); this.clouds.push(cm); this.cloudBase.push(cx);
      }
    }

    // ================= bagian rumah =================
    const foundation = (b: B, clean = false) => {
      // galian: parit tanah gelap mengelilingi tapak (tidak di S5 rumah jadi)
      if (!clean) {
      box(b, M.trench, HX0 - 0.28, -0.06, HZf + 0.02, HX1 + 0.28, 0.03, HZf + 0.34);
      box(b, M.trench, HX0 - 0.28, -0.06, HZb - 0.34, HX1 + 0.28, 0.03, HZb - 0.02);
      box(b, M.trench, HX0 - 0.34, -0.06, HZb, HX0 - 0.02, 0.03, HZf);
      box(b, M.trench, HX1 + 0.02, -0.06, HZb, HX1 + 0.34, 0.03, HZf);
      }
      // fondasi beton: strip keliling + plat lantai
      box(b, M.concrete, HX0 - 0.1, 0, HZf - 0.02, HX1 + 0.1, 0.3, HZf + 0.16);
      box(b, M.concrete, HX0 - 0.1, 0, HZb - 0.16, HX1 + 0.1, 0.3, HZb + 0.02);
      box(b, M.concrete, HX0 - 0.1, 0, HZb, HX0 + 0.08, 0.3, HZf);
      box(b, M.concrete, HX1 - 0.08, 0, HZb, HX1 + 0.1, 0.3, HZf);
      box(b, M.concreteDark, HX0, 0.16, HZb, HX1, 0.3, HZf);
      // besi tulangan mencuat di sudut
      if (!clean) for (const [rx, rz] of [[HX0 + 0.02, HZf + 0.05], [HX1 - 0.02, HZf + 0.05], [0.45, HZf + 0.05]] as const)
        for (const dx of [-0.05, 0.05]) cyl(b, M.steel, rx + dx, 0.55, rz, 0.016, 0.55);
      // gundukan tanah galian di depan
      if (!clean) {
        cone(b, M.trench, -0.95, 0.22, -0.55, 0.5, 0.45);
        cone(b, M.dirt, 1.85, 0.18, -0.95, 0.42, 0.36);
      }
    };
    const frame = (b: B) => {
      // kolom beton: 4 sudut + tengah depan/belakang
      for (const cx of [HX0 + 0.02, 0.45, HX1 - 0.02])
        for (const cz of [HZf + 0.02, HZb - 0.02])
          box(b, M.concrete, cx - 0.09, 0.3, cz - 0.09, cx + 0.09, WALL_H, cz + 0.09);
      // balok atas keliling
      box(b, M.concrete, HX0 - 0.08, WALL_H - 0.16, HZf - 0.07, HX1 + 0.08, WALL_H, HZf + 0.11);
      box(b, M.concrete, HX0 - 0.08, WALL_H - 0.16, HZb - 0.11, HX1 + 0.08, WALL_H, HZb + 0.07);
      box(b, M.concrete, HX0 - 0.07, WALL_H - 0.16, HZb, HX0 + 0.11, WALL_H, HZf);
      box(b, M.concrete, HX1 - 0.11, WALL_H - 0.16, HZb, HX1 + 0.07, WALL_H, HZf);
      // balok tengah lantai (sloof terlihat) + perancah kayu sederhana
      ladder(b, 1.15, HZf + 0.05, WALL_H + 0.25);
    };
    // dinding dengan lubang pintu (x 0,75..1,15) & jendela (x -0,32..0,34, y 0,8..1,5)
    const walls = (b: B, m: THREE.Material, gable: THREE.Material) => {
      const z0 = HZf - 0.06, z1 = HZf + 0.06;
      box(b, m, HX0, 0.3, z0, -0.32, WALL_H, z1, 0.9);
      box(b, m, 0.34, 0.3, z0, 0.75, WALL_H, z1, 0.9);
      box(b, m, 1.15, 0.3, z0, HX1, WALL_H, z1, 0.9);
      box(b, m, -0.32, 0.3, z0, 0.34, 0.8, z1, 0.9);
      box(b, m, -0.32, 1.5, z0, 0.34, WALL_H, z1, 0.9);
      box(b, m, 0.75, 1.42, z0, 1.15, WALL_H, z1, 0.9);
      box(b, m, HX0, 0.3, HZb - 0.06, HX1, WALL_H, HZb + 0.06, 0.9);
      box(b, m, HX0 - 0.06, 0.3, HZb, HX0 + 0.06, WALL_H, HZf, 0.9);
      box(b, m, HX1 - 0.06, 0.3, HZb, HX1 + 0.06, WALL_H, HZf, 0.9);
      // segitiga gable kiri/kanan (bubungan sejajar sumbu x, lereng genteng
      // depan menghadap kamera agar genteng terbaca)
      b.add(tri(V(HX0, WALL_H, HZb), V(HX0, WALL_H, HZf), V(HX0, RIDGE_Y - 0.06, RIDGE_Z)), gable);
      b.add(tri(V(HX1, WALL_H, HZf), V(HX1, WALL_H, HZb), V(HX1, RIDGE_Y - 0.06, RIDGE_Z)), gable);
    };
    const roofTiles = (b: B) => {
      const ex0 = HX0 - 0.28, ex1 = HX1 + 0.28;
      // lereng genteng depan (menghadap kamera) + belakang
      b.add(quad(V(ex0, WALL_H - 0.04, HZf + 0.26), V(ex1, WALL_H - 0.04, HZf + 0.26), V(ex1, RIDGE_Y, RIDGE_Z), V(ex0, RIDGE_Y, RIDGE_Z), 2.4, 1.5), M.roof);
      b.add(quad(V(ex1, WALL_H - 0.04, HZb - 0.26), V(ex0, WALL_H - 0.04, HZb - 0.26), V(ex0, RIDGE_Y, RIDGE_Z), V(ex1, RIDGE_Y, RIDGE_Z), 2.4, 1.5), M.roof);
      cyl(b, M.roofFar, 0.45, RIDGE_Y + 0.03, RIDGE_Z, 0.07, 2.6, 0, 0, Math.PI / 2);
      // lisplang putih di tepi bawah lereng depan
      box(b, M.white, ex0, WALL_H - 0.1, HZf + 0.22, ex1, WALL_H - 0.02, HZf + 0.3);
    };
    const doorWindow = (b: B, curtain: boolean) => {
      // pintu kayu + kusen + gagang
      box(b, M.white, 0.72, 0.3, HZf + 0.02, 1.18, 1.45, HZf + 0.08);
      box(b, M.doorBrown, 0.77, 0.32, HZf + 0.05, 1.13, 1.4, HZf + 0.1);
      box(b, M.wood, 0.83, 0.85, HZf + 0.1, 1.07, 1.3, HZf + 0.12);
      sph(b, M.yellow, 1.06, 0.88, HZf + 0.14, 0.035, 0.035, 0.035);
      // jendela: kusen putih, kaca biru, palang, tirai oranye
      box(b, M.white, -0.36, 0.76, HZf + 0.02, 0.38, 1.54, HZf + 0.08);
      box(b, M.glass, -0.3, 0.82, HZf + 0.06, 0.32, 1.48, HZf + 0.09);
      box(b, M.white, -0.02, 0.82, HZf + 0.09, 0.04, 1.48, HZf + 0.11);
      box(b, M.white, -0.3, 1.12, HZf + 0.09, 0.32, 1.18, HZf + 0.11);
      if (curtain) {
        box(b, M.curtain, -0.3, 0.82, HZf + 0.1, -0.12, 1.48, HZf + 0.12);
        box(b, M.curtain, 0.14, 0.82, HZf + 0.1, 0.32, 1.48, HZf + 0.12);
      }
      // ventilasi bundar di gable
      cyl(b, M.white, 0.45, 1.68, HZf + 0.08, 0.11, 0.06, Math.PI / 2);
      cyl(b, M.blue, 0.45, 1.68, HZf + 0.12, 0.075, 0.04, Math.PI / 2);
    };
    const terrace = (b: B) => {
      box(b, M.tile, HX0 - 0.15, 0.02, HZf + 0.1, HX1 + 0.15, 0.16, HZf + 0.85, 0.55);
      box(b, M.concrete, HX0 - 0.15, 0, HZf + 0.85, HX1 + 0.15, 0.08, HZf + 1.0);
    };

    // ================= S1 tanah kosong =================
    {
      const g = new THREE.Group(); const b = new Batch();
      // patok + tali penanda tapak rumah
      for (const [px, pz] of [[HX0, HZf], [HX1, HZf], [HX0, HZb], [HX1, HZb]] as const)
        cyl(b, M.wood, px, 0.22, pz, 0.035, 0.45);
      beam(b, M.red, HX0, 0.4, HZf, HX1, 0.4, HZf, 0.02);
      beam(b, M.red, HX0, 0.4, HZb, HX1, 0.4, HZb, 0.02);
      beam(b, M.red, HX0, 0.4, HZf, HX0, 0.4, HZb, 0.02);
      beam(b, M.red, HX1, 0.4, HZf, HX1, 0.4, HZb, 0.02);
      // rumput liar di lahan
      for (const [gx, gz, gs] of [[-0.2, -0.5, 0.8], [0.9, -0.35, 0.7], [0.2, -2.0, 0.9], [1.2, -1.9, 0.75], [-1.3, -1.6, 0.85]] as const)
        bush(b, gx, gz, gs);
      // papan tanda bergambar rumah
      cyl(b, M.wood, 1.2, 0.55, -0.5, 0.04, 1.1);
      box(b, M.wood, 0.88, 0.82, -0.54, 1.52, 1.34, -0.48);
      b.build(g);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46),
        new THREE.MeshBasicMaterial({ map: signTex() }));
      sign.position.set(1.2, 1.08, -0.47); sign.layers.set(NOINK); g.add(sign);
      R.add(g); this.groups[1] = g;
      // rumah pop-up kecil (skala dianimasikan di update)
      const pb = new Batch();
      box(pb, M.paintCream, -0.8, 0, -0.5, 0.8, 1.05, 0.5);
      pb.add(quad(V(-0.95, 1.05, 0.64), V(0.95, 1.05, 0.64), V(0.95, 1.62, 0), V(-0.95, 1.62, 0), 1.9, 1.1), M.roof);
      pb.add(quad(V(0.95, 1.05, -0.64), V(-0.95, 1.05, -0.64), V(-0.95, 1.62, 0), V(0.95, 1.62, 0), 1.9, 1.1), M.roof);
      pb.add(tri(V(-0.8, 1.05, -0.5), V(-0.8, 1.05, 0.5), V(-0.8, 1.56, 0)), M.paintCream);
      pb.add(tri(V(0.8, 1.05, 0.5), V(0.8, 1.05, -0.5), V(0.8, 1.56, 0)), M.paintCream);
      box(pb, M.doorBrown, 0.18, 0, 0.5, 0.52, 0.72, 0.56);
      box(pb, M.white, -0.58, 0.42, 0.5, -0.08, 0.88, 0.55);
      box(pb, M.glass, -0.52, 0.48, 0.55, -0.14, 0.82, 0.57);
      pb.build(this.popup);
      this.popup.position.set(0.45, 0.02, -1.75);
      R.add(this.popup);
    }
    // ================= S2 fondasi + rangka =================
    {
      const g = new THREE.Group(); const b = new Batch();
      foundation(b);
      const fb = new Batch(); frame(fb); fb.build(this.frameG); g.add(this.frameG);
      // molen semen kecil di kanan (drum mesh terpisah, berputar di update)
      this.drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.55, 14), M.orange);
      this.drum.position.set(2.0, 0.62, -2.15); this.drum.castShadow = true; g.add(this.drum);
      beam(b, M.steel, 1.8, 0.45, -2.3, 1.7, 0, -2.45, 0.05);
      beam(b, M.steel, 2.2, 0.45, -2.0, 2.32, 0, -1.9, 0.05);
      cyl(b, M.cable, 1.78, 0.14, -2.0, 0.14, 0.06, Math.PI / 2);
      cyl(b, M.cable, 2.24, 0.14, -2.32, 0.14, 0.06, Math.PI / 2);
      b.build(g); R.add(g); this.groups[2] = g;
    }
    // ================= S3 dinding + atap + hujan =================
    {
      const g = new THREE.Group(); const b = new Batch();
      foundation(b);
      frame(b); // rangka dari S2 tetap berdiri; dinding naik di antaranya
      const wb = new Batch();
      box(wb, M.interior, HX0 + 0.08, 0.3, HZb + 0.1, HX1 - 0.08, WALL_H - 0.05, HZf - 0.14);
      walls(wb, M.brick, M.brick);
      // kolom/balok beton tetap terlihat di sudut (rangka)
      for (const cx of [HX0 + 0.02, HX1 - 0.02])
        box(wb, M.concrete, cx - 0.09, 0.3, HZf - 0.05, cx + 0.09, WALL_H, HZf + 0.13);
      box(wb, M.concrete, HX0 - 0.08, WALL_H - 0.16, HZf - 0.07, HX1 + 0.08, WALL_H, HZf + 0.11);
      wb.build(this.wallG); g.add(this.wallG);
      const rb = new Batch();
      // atap separuh jadi: lereng depan kiri sudah genteng, kanan kaso kayu
      const ex0 = HX0 - 0.28, ex1 = HX1 + 0.28;
      rb.add(quad(V(ex0, WALL_H - 0.04, HZf + 0.26), V(0.5, WALL_H - 0.04, HZf + 0.26), V(0.5, RIDGE_Y, RIDGE_Z), V(ex0, RIDGE_Y, RIDGE_Z), 1.5, 1.5), M.roof);
      rb.add(quad(V(ex1, WALL_H - 0.04, HZb - 0.26), V(ex0, WALL_H - 0.04, HZb - 0.26), V(ex0, RIDGE_Y, RIDGE_Z), V(ex1, RIDGE_Y, RIDGE_Z), 2.4, 1.5), M.roof);
      for (let i = 0; i < 5; i++) {
        const x = 0.62 + i * 0.28;
        beam(rb, M.wood, x, RIDGE_Y - 0.03, RIDGE_Z, x, WALL_H - 0.02, HZf + 0.24, 0.055);
      }
      beam(rb, M.wood, ex0, RIDGE_Y, RIDGE_Z, ex1, RIDGE_Y, RIDGE_Z, 0.08);
      beam(rb, M.wood, 0.5, WALL_H - 0.02, HZf + 0.24, ex1, WALL_H - 0.02, HZf + 0.24, 0.07);
      rb.build(this.roofG); g.add(this.roofG);
      const rrb = new Batch();
      rrb.add(quad(V(0.5, WALL_H - 0.04, HZf + 0.26), V(ex1, WALL_H - 0.04, HZf + 0.26), V(ex1, RIDGE_Y, RIDGE_Z), V(0.5, RIDGE_Y, RIDGE_Z), 1.4, 1.5), M.roof);
      box(rrb, M.white, 0.5, WALL_H - 0.1, HZf + 0.22, ex1, WALL_H - 0.02, HZf + 0.3);
      rrb.build(this.roofRightG); g.add(this.roofRightG);
      ladder(b, -0.15, HZf + 0.05, WALL_H + 0.3);
      // tumpukan genteng di tanah + ember
      for (let i = 0; i < 4; i++) box(b, M.roofFar, 1.62, i * 0.09, -0.72, 2.02, i * 0.09 + 0.08, -0.34);
      b.build(g); R.add(g); this.groups[3] = g;
      // hujan: garis miring biru muda + percikan di atap/tanah
      const rainMat = new THREE.MeshBasicMaterial({ color: "#BFE0F7", transparent: true, opacity: 0.75 });
      const dropGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.34, 5);
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 90; i++) {
        const d = new THREE.Mesh(dropGeo, rainMat);
        d.position.set(-2.2 + rnd() * 4.8, 0.4 + rnd() * 3.4, -2.8 + rnd() * 3.6);
        d.rotation.z = 0.22; d.layers.set(NOINK);
        this.rain.add(d);
      }
      const splashMat = new THREE.MeshBasicMaterial({ color: "#DFF2FF", transparent: true, opacity: 0.85 });
      for (let i = 0; i < 26; i++) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.05 + rnd() * 0.05, 12), splashMat);
        const onRoof = false;
        const ry2 = 1.95 + rnd() * 0.65;
        s.position.set(onRoof ? -0.7 + rnd() * 1.1 : -1.6 + rnd() * 3.6,
          onRoof ? ry2 : 0.03, onRoof ? HZf + 0.3 - (ry2 - WALL_H) * 0.95 : -0.9 + rnd() * 1.6);
        if (!onRoof) s.rotation.x = -Math.PI / 2;
        s.layers.set(NOINK);
        this.rain.add(s);
      }
      R.add(this.rain);
    }
    // ================= S4 finishing =================
    {
      const g = new THREE.Group(); const b = new Batch();
      foundation(b);
      // interior gelap di balik lubang pintu/jendela: lubang terbaca
      // lubang sungguhan sebelum pintu/jendela dipasang (v3)
      box(b, M.interior, HX0 + 0.08, 0.3, HZb + 0.1, HX1 - 0.08, WALL_H - 0.05, HZf - 0.14);
      // dinding: kiri masih plester abu, kanan sudah dicat krem (sedang dicat)
      walls(b, M.plaster, M.plaster);
      // kusen kayu gelap mengelilingi lubang pintu (x0,75-1,15) &
      // jendela (x-0,32-0,34, y0,8-1,5) sejak awal S4
      box(b, M.doorBrown, 0.7, 0.3, HZf + 0.03, 0.77, 1.47, HZf + 0.09);
      box(b, M.doorBrown, 1.13, 0.3, HZf + 0.03, 1.2, 1.47, HZf + 0.09);
      box(b, M.doorBrown, 0.7, 1.4, HZf + 0.03, 1.2, 1.47, HZf + 0.09);
      box(b, M.doorBrown, -0.39, 0.74, HZf + 0.03, -0.32, 1.56, HZf + 0.09);
      box(b, M.doorBrown, 0.34, 0.74, HZf + 0.03, 0.41, 1.56, HZf + 0.09);
      box(b, M.doorBrown, -0.39, 1.49, HZf + 0.03, 0.41, 1.56, HZf + 0.09);
      box(b, M.doorBrown, -0.39, 0.74, HZf + 0.03, 0.41, 0.81, HZf + 0.09);
      const pb2 = new Batch();
      box(pb2, M.paintCream, 0, 0.3, HZf + 0.055, HX1 - 0.34, WALL_H, HZf + 0.075);
      pb2.build(this.paintG); this.paintG.position.x = 0.34; g.add(this.paintG);
      box(b, M.paintCream, HX1 - 0.075, 0.3, HZb, HX1 - 0.055, WALL_H, HZf);
      b.add(tri(V(HX1 + 0.02, WALL_H, HZf), V(HX1 + 0.02, WALL_H, HZb), V(HX1 + 0.02, RIDGE_Y - 0.06, RIDGE_Z)), M.paintCream);
      roofTiles(b);
      // finishing muncul berurutan sesuai kata narasi, bukan jadi duluan:
      const doorB = new Batch(); doorWindow(doorB, false); doorB.build(this.doorG); g.add(this.doorG);
      const floorB = new Batch(); terrace(floorB); floorB.build(this.floorG); g.add(this.floorG);
      const pipeB = new Batch();
      cyl(pipeB, M.pipeBlue, 1.32, 0.85, HZf + 0.12, 0.03, 1.5);
      cyl(pipeB, M.pipeBlue, 1.08, 0.32, HZf + 0.12, 0.03, 0.52, 0, 0, Math.PI / 2);
      sph(pipeB, M.pipeBlue, 1.32, 0.32, HZf + 0.12, 0.04, 0.04, 0.04);
      for (const cy of [0.55, 1.15]) box(pipeB, M.steel, 1.27, cy, HZf + 0.05, 1.37, cy + 0.05, HZf + 0.13);
      cyl(pipeB, M.steel, 1.32, 1.45, HZf + 0.15, 0.028, 0.09, Math.PI / 2);
      cyl(pipeB, M.red, 1.32, 1.45, HZf + 0.2, 0.05, 0.035, Math.PI / 2);
      pipeB.build(this.pipeG); g.add(this.pipeG);
      const cableB = new Batch();
      // alur kabel tertanam di dinding (galian gelap) vertikal + horizontal
      box(cableB, M.concreteDark, 0.495, 0.5, HZf + 0.05, 0.605, 1.86, HZf + 0.075);
      box(cableB, M.concreteDark, 0.55, 1.735, HZf + 0.05, 1.34, 1.845, HZf + 0.075);
      beam(cableB, M.cable, 0.55, 1.82, HZf + 0.09, 0.55, 0.62, HZf + 0.09, 0.04);
      beam(cableB, M.cable, 0.55, 1.79, HZf + 0.09, 1.32, 1.79, HZf + 0.09, 0.04);
      // kotak sambung + stopkontak di ujung alur
      box(cableB, M.white, 0.465, 1.68, HZf + 0.07, 0.635, 1.88, HZf + 0.13);
      box(cableB, M.white, 0.48, 0.52, HZf + 0.07, 0.62, 0.68, HZf + 0.12);
      box(cableB, M.cable, 0.515, 0.585, HZf + 0.12, 0.54, 0.615, HZf + 0.13);
      box(cableB, M.cable, 0.56, 0.585, HZf + 0.12, 0.585, 0.615, HZf + 0.13);
      // lampu gantung berkap di cabang kabel
      beam(cableB, M.cable, 0.55, 1.79, HZf + 0.09, 0.55, 1.42, HZf + 0.22, 0.03);
      cone(cableB, M.orange, 0.55, 1.38, HZf + 0.24, 0.14, 0.13);
      sph(cableB, M.yellow, 0.55, 1.29, HZf + 0.24, 0.075, 0.09, 0.075);
      cableB.build(this.cableG); g.add(this.cableG);
      // rol cat bertiang (grup terpisah, naik-turun saat "dicat") + kaleng cat
      const rolb = new Batch();
      cyl(rolb, M.paintCream, 0.41, 1.56, HZf + 0.13, 0.07, 0.3, 0, 0, Math.PI / 2);
      rolb.build(this.rollerG); g.add(this.rollerG);
      this.lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12),
        new THREE.MeshBasicMaterial({ color: "#FFE9A8", transparent: true, opacity: 0.35, depthWrite: false }));
      this.lampGlow.position.set(0.55, 1.29, HZf + 0.24); this.lampGlow.layers.set(NOINK); g.add(this.lampGlow);
      cyl(b, M.blue, 0.12, 0.17, HZf + 0.72, 0.16, 0.34, 0, 0, 0, 0.18);
      cyl(b, M.paintCream, 0.12, 0.35, HZf + 0.72, 0.15, 0.03);
      b.build(g); R.add(g); this.groups[4] = g;
    }
    // ================= S5 rumah jadi =================
    {
      const g = new THREE.Group(); const b = new Batch();
      // taman rumput menimpa lahan tanah + jalan setapak batu
      b.add(quad(V(-2.5, 0.02, 5), V(2.9, 0.02, 5), V(2.9, 0.02, -3.3), V(-2.5, 0.02, -3.3), 3, 4), M.garden);
      for (let i = 0; i < 4; i++)
        cyl(b, M.stone, 0.95, 0.035, HZf + 1.25 + i * 0.42, 0.24, 0.05);
      foundation(b, true);
      walls(b, M.paintCream, M.paintCream);
      box(b, M.paintPeach, HX0, 0.3, HZf + 0.055, HX1, 0.62, HZf + 0.075); // lis bawah peach
      roofTiles(b);
      doorWindow(b, true);
      terrace(b);
      // pagar putih rendah + bunga-bunga
      for (let x = -1.9; x <= 2.5; x += 0.34) {
        if (x > 0.55 && x < 1.35) continue; // celah gerbang
        if (x > -1.05 && x < -0.2) continue; // celah depan Si: sepatu terlihat
        box(b, M.white, x - 0.05, 0.02, 0.98, x + 0.05, 0.3, 1.04);
        cone(b, M.white, x, 0.35, 1.01, 0.075, 0.12);
      }
      box(b, M.white, -1.95, 0.18, 0.99, -1.05, 0.24, 1.03);
      box(b, M.white, -0.2, 0.18, 0.99, 0.55, 0.24, 1.03);
      box(b, M.white, 1.35, 0.18, 0.99, 2.55, 0.24, 1.03);
      const flowerCols = [M.red, M.pink, M.yellow, M.purple, M.orange];
      let fi = 0;
      for (const [fx, fz] of [[-0.75, -0.55], [-0.35, -0.45], [1.65, -0.5], [2.0, -0.65], [-1.5, 0.9], [2.25, 0.85], [-1.15, -0.7], [1.9, 0.15]] as const) {
        bush(b, fx, fz, 0.62);
        for (const [dx, dy] of [[-0.14, 0.3], [0.1, 0.36], [0.0, 0.24]] as const)
          sph(b, flowerCols[fi++ % flowerCols.length], fx + dx, dy, fz + 0.2, 0.055, 0.055, 0.055);
      }
      tree(b, 2.35, -2.2, 0.95);
      // kotak surat
      cyl(b, M.wood, 1.62, 0.4, 1.05, 0.035, 0.8);
      box(b, M.red, 1.47, 0.8, 0.92, 1.77, 1.02, 1.18);
      b.build(g); R.add(g); this.groups[5] = g;
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  private planeGeo(w: number, h: number) {
    const key = `${w}x${h}`;
    let g = this.geoCache.get(key);
    if (!g) { g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); this.geoCache.set(key, g); }
    return g;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS;
    for (let i = 1; i <= 5; i++) if (this.groups[i]) this.groups[i].visible = i === id;
    this.proyek.visible = id !== 5;
    this.barrowG.visible = id !== 5;
    this.rain.visible = id === 3 && f >= 628; // hujan hanya saat disebut
    if (id === 3) this.rain.position.y = -(((f - 454) * 0.14) % 1.1);
    // rumah pop-up S1: pop memantul di "jadi rumah" f39, menyusut di "Pertama" f145
    if (id === 1) {
      const up = easeOutBack((f - 39) / 20, 1.7);
      const down = 1 - clamp01((f - 150) / 22);
      const bounce = f > 59 && f < 145 ? 1 + 0.02 * Math.sin((2 * Math.PI * (f - 59)) / 36) : 1;
      const s = Math.max(0.001, Math.min(1.08, up) * down * bounce);
      this.popup.visible = s > 0.01;
      this.popup.scale.set(s, s, s);
    } else this.popup.visible = false;
    // awan melayang deterministik (semua adegan)
    this.clouds.forEach((c, i) => { c.position.x = this.cloudBase[i] + 0.35 * Math.sin(t * 0.07 + i * 2.1); });
    // S2: kolom/balok naik dari tanah "berdiri" f362 -> "rangkanya" f427; molen berputar
    if (id === 2) {
      this.frameG.position.y = -1.95 * (1 - smooth((f - 362) / 75));
      if (this.drum) this.drum.rotation.set(0.9, f * 0.14, 0.5);
    }
    // S3: dinding naik "dinding" f475 -> "lalu" f554; atap turun "rangka atap" f565 -> "genteng" f628
    if (id === 3) {
      this.wallG.position.y = -1.8 * (1 - smooth((f - 475) / 79));
      // atap TIDAK melayang sebelum disebut: baru turun saat "rangka atap"
      // (f565), mendarat tanpa overshoot saat "genteng" (f628).
      this.roofG.visible = f >= 565;
      this.roofG.position.y = 0.4 * (1 - smooth((f - 565) / 63));
      // genteng kanan menyusul turun "genteng" f614-643: atap UTUH
      // melindungi saat hujan, bukan rumah rusak separuh rangka.
      this.roofRightG.visible = f >= 600;
      this.roofRightG.position.y = 0.32 * (1 - smooth((f - 600) / 43));
    }
    // S4: sapuan cat melebar + rol naik-turun "dicat" f859 -> "pintu" f894; lampu berdenyut
    if (id === 4) {
      this.paintG.scale.x = Math.max(0.001, smooth((f - 855) / 45));
      const env = smooth((f - 855) / 10) * (1 - smooth((f - 900) / 15));
      this.rollerG.position.y = 0.14 * Math.sin((2 * Math.PI * (f - 855)) / 18) * env;
      this.pipeG.visible = f >= 701;
      this.cableG.visible = f >= 755;
      this.floorG.visible = f >= 802;
      this.doorG.visible = f >= 894;
      this.rollerG.visible = false; // rol dipegang Si overlay (audit v3.1)
      if (this.lampGlow) { this.lampGlow.visible = f >= 755; const p = 1 + 0.25 * Math.sin((2 * Math.PI * f) / 40); this.lampGlow.scale.setScalar(p); }
    }
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 80; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const L = LIGHTS["day"], K = LOOK["day"];
    // mendung saat hujan S3: matahari tertutup, awan abu, cahaya redup
    const mendung = id === 3 ? smooth((f - 614) / 26) : 0;
    if (this.sunDisc) this.sunDisc.visible = mendung < 0.5;
    if (this.sunHalo) this.sunHalo.visible = mendung < 0.5;
    for (const c of this.clouds) (c.material as THREE.MeshBasicMaterial).color.setRGB(
      1 - 0.38 * mendung, 1 - 0.36 * mendung, 1 - 0.3 * mendung);
    this.fog.color.set(mendung > 0.5 ? "#aebfd0" : "#d8eafb");
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI * (1 - 0.25 * mendung);
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI * (1 - 0.5 * mendung);
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 15); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 30; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky + fog ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value);
      const v = su["c" + i].value, gr = (v.r + v.g + v.b) / 3;
      v.setRGB(v.r + (gr - v.r) * 0.75 * mendung, v.g + (gr - v.g) * 0.75 * mendung,
        v.b + (gr - v.b) * 0.75 * mendung).multiplyScalar(1 - 0.45 * mendung); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    scene.fog = this.fog; scene.background = null;
    // ---- cast + effects ----
    const st: { places: Place[]; fx: FxPlace[] } = { places: [], fx: [] }; // v3: Si overlay, bukan cast 3D
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      const cy = p.y + (p.plane ? p.plane[1] / 2 : 1.1 * sc2);
      const rad = p.plane ? Math.max(p.plane[0], p.plane[1]) * 0.8 : 3.5;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, cy, p.z), rad))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.geometry = p.plane ? this.planeGeo(p.plane[0], p.plane[1]) : BODY;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = false;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
