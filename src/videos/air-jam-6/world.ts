// Dua lingkungan video 02 dalam satu adegan three.js:
// - Dalam kamar (S1/S3/S5): lantai papan, dinding krem tinggi (6,4 m — pelajaran
//   pita langit video 01), jendela + tirai, gambar dinding, karpet, ranjang,
//   meja samping + lampu, tanaman. Stop kontak adalah kartu di cast.ts.
// - Jalan pagi (S2/S4): langit pagi, rumput, trotoar, jalan aspal bergaris,
//   rumah-rumah jauh, pohon. Mobil/rumah/awan/emotikon adalah kartu di cast.ts.
// Semua prop dari kode (Box/Cylinder/Sphere + Batch + lam + ctex). Tanpa GLB.
// update(id, f, camera) mempose semuanya untuk shot `id` di frame f.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam } from "./build";
import { ctex, planksHD, beamHD, grass } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, BODY } from "./cast";
import { FPS, D0, camAt } from "./story";

// Matahari tetap: pagi dari kiri-atas (masuk lewat jendela saat di dalam kamar).
const SUN_DIR = V(-0.35, 0.75, -0.55).normalize();

const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// ---------------- painted textures ----------------
const rugTex = () => ctex("mguRug", 512, 320, (g) => {
  g.fillStyle = "#2E6DB4"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#245A94"; g.fillRect(0, 0, 512, 18); g.fillRect(0, 302, 512, 18);
  g.fillRect(0, 0, 18, 320); g.fillRect(494, 0, 18, 320);
  g.fillStyle = "#4A86C4"; g.fillRect(28, 28, 456, 264);
  g.strokeStyle = "#FFC53D"; g.lineWidth = 4; g.strokeRect(48, 48, 416, 224);
});
const windowSkyTex = () => ctex("mguWindowSky", 512, 384, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 384);
  gr.addColorStop(0, "#5E93D9"); gr.addColorStop(0.7, "#9CBFEA"); gr.addColorStop(1, "#FFE9C9");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#FFF3C4"; g.beginPath(); g.arc(120, 300, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#FFE9A8"; g.beginPath(); g.arc(120, 300, 32, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath(); g.ellipse(330, 120, 74, 27, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(372, 102, 50, 22, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(180, 180, 56, 21, 0, 0, Math.PI * 2); g.fill();
});
const mountainTex = () => ctex("mguPaintMountain", 256, 192, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 192);
  gr.addColorStop(0, "#7FB2E8"); gr.addColorStop(1, "#D8EAFB");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#FFF3C4"; g.beginPath(); g.arc(200, 40, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#4E9A51"; g.beginPath(); g.moveTo(0, 192); g.lineTo(70, 70); g.lineTo(150, 192); g.fill();
  g.fillStyle = "#3E7D4E"; g.beginPath(); g.moveTo(90, 192); g.lineTo(180, 55); g.lineTo(256, 192); g.fill();
});
const batikTex = () => ctex("mguPaintBatik", 256, 192, (g) => {
  g.fillStyle = "#F7EFDD"; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#2E6DB4";
  for (let yy = 24; yy < 192; yy += 48) {
    for (let xx = 24; xx < 256; xx += 48) {
      const ox = (Math.round(yy / 48) % 2) ? 24 : 0;
      g.beginPath(); g.moveTo(xx + ox, yy - 14); g.lineTo(xx + ox + 14, yy); g.lineTo(xx + ox, yy + 14); g.lineTo(xx + ox - 14, yy); g.closePath(); g.fill();
    }
  }
  g.fillStyle = "#FF8A00"; g.beginPath(); g.arc(128, 96, 16, 0, Math.PI * 2); g.fill();
});
/** muka jam dinding: krem, titik jam, jarum ke jam 6 pagi */
const clockTex = () => ctex("mguClock", 256, 256, (g) => {
  g.fillStyle = "#FFF6E8"; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#0F2A44";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.arc(128 + 102 * Math.sin(a), 128 - 102 * Math.cos(a), i % 3 === 0 ? 9 : 5, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "#0F2A44"; g.lineCap = "round";
  // jam 6 pagi TEGAS: jarum jam pendek-tebal lurus ke bawah (angka 6),
  // jarum menit panjang lurus ke atas (angka 12). Jarum detik oranye tipis
  // adalah mesh terpisah yang berputar (clockSec) — versi Fase 1 jarum
  // detiknya panjang miring ke kanan-bawah sehingga terbaca seperti jam 4.
  g.lineWidth = 17; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 128 + 58); g.stroke(); // jam 6
  g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 128 - 90); g.stroke(); // menit 00
  g.fillStyle = "#FF8A00"; g.beginPath(); g.arc(128, 128, 11, 0, Math.PI * 2); g.fill();
});
/** jendela malam S2: langit gelap, bulan sabit, bintang */
const windowNightTex = () => ctex("mguWindowNight", 512, 384, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 384);
  gr.addColorStop(0, "#101E3E"); gr.addColorStop(0.7, "#1D3560"); gr.addColorStop(1, "#2A4A7A");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#FFF3C4";
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 340; g.beginPath(); g.arc(x, y, r() < 0.15 ? 3 : 1.8, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.arc(390, 90, 42, 0, Math.PI * 2); g.fill(); // bulan
  g.fillStyle = "#16294E"; g.beginPath(); g.arc(416, 78, 38, 0, Math.PI * 2); g.fill(); // sabit
});
/** muka jam malam S2: jarum jam ke angka 10, menit ke 12 */
const clockNightTex = () => ctex("mguClockNight", 256, 256, (g) => {
  g.fillStyle = "#FFF6E8"; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#0F2A44";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.arc(128 + 102 * Math.sin(a), 128 - 102 * Math.cos(a), i % 3 === 0 ? 9 : 5, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "#0F2A44"; g.lineCap = "round";
  const a10 = (10 / 12) * Math.PI * 2; // jam 10 malam
  g.lineWidth = 17; g.beginPath(); g.moveTo(128, 128);
  g.lineTo(128 + 58 * Math.sin(a10), 128 - 58 * Math.cos(a10)); g.stroke();
  g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 128 - 90); g.stroke(); // menit 00
  g.fillStyle = "#FF8A00"; g.beginPath(); g.arc(128, 128, 11, 0, Math.PI * 2); g.fill();
});
/** aspal jalan dengan garis putus-putus kuning di tengah (tile sepanjang x) */
const roadTex = () => ctex("mguRoad", 512, 256, (g, r) => {
  g.fillStyle = "#4A4A52"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.12)";
    g.fillRect(r() * 512, r() * 256, 3, 3);
  }
  g.fillStyle = "#FFC53D"; g.fillRect(30, 118, 150, 18);
  g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(0, 8, 512, 10); g.fillRect(0, 238, 512, 10);
});
/** trotoar: slab abu terang dengan garis sambungan */
const sidewalkTex = () => ctex("mguSidewalk", 512, 256, (g, r) => {
  g.fillStyle = "#CFC8BC"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(90,80,60,0.10)";
    g.fillRect(r() * 512, r() * 256, 4, 4);
  }
  g.strokeStyle = "#A79E8E"; g.lineWidth = 5;
  for (const x of [0, 128, 256, 384, 512]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
});

type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private indoor = new THREE.Group();
  private outdoor = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private bulbMat: THREE.MeshBasicMaterial; private cloudWin: THREE.Mesh;
  private clockSec: THREE.Mesh;
  private glassMat: THREE.MeshBasicMaterial; private clockMat: THREE.MeshBasicMaterial;
  private emberS1 = new THREE.Group(); private emberS2 = new THREE.Group(); private emberS5 = new THREE.Group();
  private drops = new THREE.Group(); private pumpGroup = new THREE.Group(); private flowDots: THREE.Mesh[] = [];
  private puffs: THREE.Mesh[] = []; private branchDots: THREE.Mesh[][] = []; private houseDrops: THREE.Mesh[] = [];
  private boreBubbles: THREE.Mesh[] = []; private gwBubbles: THREE.Mesh[] = [];
  private fogIn = new THREE.Fog("#f5e9d0", 25, 300);
  private fogOut = new THREE.Fog("#d8eafb", 16, 55);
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
    R.add(this.indoor, this.outdoor);

    // ================= INDOOR (kamar) =================
    const b = new Batch();
    M.floor = lam("mguFloor", () => ({ map: planksHD() }));
    // dinding sengaja peach hangat: shading kebiruan membuatnya ter-render krem
    // hangat (sejalan brand #FFF3E0), bukan keabu-unguan seperti #F5E9D0
    M.wall = lam("mguWall", () => ({ color: "#F9CE9B" }));
    M.wallLeft = lam("mguWallLeft", () => ({ color: "#F4C48C" }));
    M.wallLow = lam("mguWallLow", () => ({ color: "#F2B978" }));
    M.trim = lam("mguTrim", () => ({ color: "#E08A3C" }));
    M.base = lam("mguBase", () => ({ color: "#5A3B2A" }));
    M.rug = lam("mguRug", () => ({ map: rugTex() }));
    M.wood = lam("mguWood", () => ({ map: beamHD() }));
    M.curtain = lam("mguCurtain", () => ({ color: "#FF8A00" }));
    M.terra = lam("mguTerra", () => ({ color: "#B5651D" }));
    M.leaf = lam("mguLeaf", () => ({ color: "#3E7D4E" }));
    M.bedding = lam("mguBedding", () => ({ color: "#7FB3E8" }));
    M.blanket = lam("mguBlanket", () => ({ color: "#FFC53D" }));
    M.pillow = lam("mguPillow", () => ({ color: "#FFF6E8" }));
    const bookCols: [string, string][] = [["mguBookBlue", "#3F6FB5"], ["mguBookRed", "#D23B3B"], ["mguBookOrange", "#F08A2C"],
      ["mguBookGreen", "#2F8A4F"], ["mguBookPurple", "#7B5AC9"]];
    for (const [k, c] of bookCols) M[k] = lam(k, () => ({ color: c }));

    // floor + rug
    b.add(quad(V(-3.2, D0, 3.2), V(3.2, D0, 3.2), V(3.2, D0, -2), V(-3.2, D0, -2), 3.2, 2.6), M.floor);
    b.add(quad(V(-1.3, 0.012, 1.5), V(1.3, 0.012, 1.5), V(1.3, 0.012, -0.1), V(-1.3, 0.012, -0.1)), M.rug);
    // back wall z = -2 setinggi 5,2 m, dibangun mengelilingi lubang jendela (x -2.6..-1.5, y 1.3..2.4)
    const wallZ = -2;
    b.add(quad(V(-3.2, 0, wallZ), V(-2.6, 0, wallZ), V(-2.6, 6.4, wallZ), V(-3.2, 6.4, wallZ)), M.wall);
    b.add(quad(V(-1.5, 0, wallZ), V(3.2, 0, wallZ), V(3.2, 6.4, wallZ), V(-1.5, 6.4, wallZ)), M.wall);
    b.add(quad(V(-2.6, 0, wallZ), V(-1.5, 0, wallZ), V(-1.5, 1.3, wallZ), V(-2.6, 1.3, wallZ)), M.wall);
    b.add(quad(V(-2.6, 2.4, wallZ), V(-1.5, 2.4, wallZ), V(-1.5, 6.4, wallZ), V(-2.6, 6.4, wallZ)), M.wall);
    b.add(quad(V(-3.2, 0, 3.2), V(-3.2, 0, -2), V(-3.2, 6.4, -2), V(-3.2, 6.4, 3.2)), M.wallLeft);
    // panel bawah dinding belakang (y 0..1,1) + lis oranye tipis: menghangatkan
    // bidang dinding besar yang terlihat di S1/S3/S5
    b.add(quad(V(-3.2, 0, -1.99), V(3.2, 0, -1.99), V(3.2, 1.1, -1.99), V(-3.2, 1.1, -1.99)), M.wallLow);
    b.add(boxGeo(V(-3.2, 1.1, -2), V(3.2, 1.16, -1.96)), M.trim);
    b.add(boxGeo(V(-3.2, 0, -2), V(3.2, 0.09, -1.96)), M.base);
    b.add(boxGeo(V(-3.2, 0, -2), V(-3.16, 0.09, 3.2)), M.base);
    // window frame + mullions + curtains + rod
    b.add(boxGeo(V(-2.66, 1.3, -2), V(-2.6, 2.4, -1.94)), M.wood);
    b.add(boxGeo(V(-1.5, 1.3, -2), V(-1.44, 2.4, -1.94)), M.wood);
    b.add(boxGeo(V(-2.66, 2.34, -2), V(-1.44, 2.4, -1.94)), M.wood);
    b.add(boxGeo(V(-2.66, 1.3, -2), V(-1.44, 1.36, -1.94)), M.wood);
    b.add(boxGeo(V(-2.08, 1.36, -2), V(-2.02, 2.34, -1.94)), M.wood);
    b.add(boxGeo(V(-2.6, 1.82, -2), V(-1.5, 1.88, -1.94)), M.wood);
    b.add(boxGeo(V(-2.78, 1.15, -1.97), V(-2.58, 2.5, -1.88)), M.curtain);
    b.add(boxGeo(V(-1.52, 1.15, -1.97), V(-1.32, 2.5, -1.88)), M.curtain);
    const rod = new THREE.CylinderGeometry(0.02, 0.02, 1.7, 8); rod.rotateZ(Math.PI / 2);
    b.add(rod, M.base, M4(-2.05, 2.52, -1.92));
    // batik picture (x -1.2..-0.5, y 1.9..2.35) + mountain picture (x 1.45..2.15, y 1.9..2.4)
    for (const [x0, x1, y0, y1] of [[-0.45, 0.45, 2.62, 3.17], [1.4, 2.2, 1.85, 2.45]] as const) {
      b.add(boxGeo(V(x0, y0, -2), V(x1, y0 + 0.05, -1.94)), M.wood);
      b.add(boxGeo(V(x0, y1 - 0.05, -2), V(x1, y1, -1.94)), M.wood);
      b.add(boxGeo(V(x0, y0, -2), V(x0 + 0.05, y1, -1.94)), M.wood);
      b.add(boxGeo(V(x1 - 0.05, y0, -2), V(x1, y1, -1.94)), M.wood);
    }
    // wall shelf + books (kanan atas, x 1.5..2.5, y 2.62)
    b.add(boxGeo(V(1.15, 2.5, -2), V(2.15, 2.55, -1.78)), M.wood);
    let bx = 1.21;
    for (let i = 0; i < 7; i++) {
      const w = 0.06 + (i % 3) * 0.015, h = 0.3 + ((i * 7) % 3) * 0.04;
      b.add(boxGeo(V(bx, 2.55, -1.96), V(bx + w, 2.55 + h, -1.82)), M[bookCols[i % bookCols.length][0]]);
      bx += w + 0.02;
    }
    // kabinet dapur + wastafel (kanan): keran adalah bintang S1
    M.cabinet = lam("airCabinet", () => ({ color: "#2E6DB4" }));
    M.counter = lam("airCounter", () => ({ color: "#FFF3E0" }));
    M.steel = lam("airSteel", () => ({ color: "#B9C4CC" }));
    M.pipeBlue = lam("airPipeBlue", () => ({ color: "#3E9BE9" }));
    M.emberBlue = lam("airEmber", () => ({ color: "#2E7FC9" }));
    M.emberOrange = lam("airEmberOr", () => ({ color: "#FF8A00" }));
    b.add(boxGeo(V(0.15, 0, -1.75), V(1.95, 0.82, -0.85)), M.cabinet);
    b.add(boxGeo(V(0.09, 0.82, -1.8), V(2.01, 0.9, -0.8)), M.counter);
    for (const dx of [0.3, 0.92, 1.5]) b.add(boxGeo(V(dx, 0.12, -0.86), V(dx + 0.52, 0.7, -0.845)), M.pipeBlue);
    b.add(boxGeo(V(0.67, 0.86, -1.62), V(1.37, 0.93, -1.02)), M.steel);
    b.add(boxGeo(V(0.73, 0.9, -1.56), V(1.31, 0.94, -1.08)), M.base);
    // keran diperbesar (perbaikan Fase 1): sumbu x tetap 1,02 agar pointer label tetap kena
    const keranBase = new THREE.CylinderGeometry(0.095, 0.11, 0.07, 18);
    b.add(keranBase, M.steel, M4(1.02, 0.94, -1.52));
    const keranV = new THREE.CylinderGeometry(0.055, 0.068, 0.58, 16);
    b.add(keranV, M.steel, M4(1.02, 1.22, -1.52));
    const keranH = new THREE.CylinderGeometry(0.05, 0.05, 0.56, 16); keranH.rotateX(Math.PI / 2);
    b.add(keranH, M.steel, M4(1.02, 1.5, -1.27));
    const keranN = new THREE.CylinderGeometry(0.062, 0.075, 0.2, 16);
    b.add(keranN, M.steel, M4(1.02, 1.42, -1.02));
    const handle = new THREE.CylinderGeometry(0.03, 0.03, 0.46, 12); handle.rotateZ(Math.PI / 2);
    b.add(handle, M.trim, M4(1.02, 1.6, -1.52));
    const handle2 = new THREE.CylinderGeometry(0.03, 0.03, 0.46, 12); handle2.rotateX(Math.PI / 2);
    b.add(handle2, M.trim, M4(1.02, 1.6, -1.52));
    const knobGeo = new THREE.SphereGeometry(0.05, 14, 12);
    for (const [kx, kz] of [[0.79, -1.52], [1.25, -1.52], [1.02, -1.75], [1.02, -1.29]] as const)
      b.add(knobGeo, M.trim, M4(kx, 1.6, kz));
    const feed = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12); feed.rotateX(Math.PI / 2);
    b.add(feed, M.pipeBlue, M4(1.02, 0.95, -1.78));
    // side table + lamp (kiri)
    b.add(boxGeo(V(-2.45, 0, -1.45), V(-1.95, 0.55, -0.95)), M.wood);
    b.add(boxGeo(V(-2.5, 0.55, -1.5), V(-1.9, 0.6, -0.9)), M.wood);
    const lampStem = new THREE.CylinderGeometry(0.025, 0.04, 0.34, 10);
    b.add(lampStem, M.base, M4(-2.2, 0.77, -1.2));
    const lampShade = new THREE.ConeGeometry(0.17, 0.2, 20, 1, true);
    b.add(lampShade, M.blanket, M4(-2.2, 1.0, -1.2));
    // floor plant (kanan, di belakang ranjang)
    const pot = new THREE.CylinderGeometry(0.16, 0.12, 0.35, 16);
    b.add(pot, M.terra, M4(2.8, 0.175, -1.75));
    const leafGeo = new THREE.SphereGeometry(1, 12, 10);
    const leaves: [number, number, number, number, number, number][] = [
      [0, 0, 0.95, 0, 0, 0.11], [-0.16, 0.08, 0.72, 0.25, -0.5, 0.1], [0.16, -0.06, 0.78, -0.2, 0.55, 0.1],
      [-0.08, -0.16, 0.62, 0.45, -0.25, 0.09], [0.1, 0.14, 0.58, -0.4, 0.3, 0.09],
    ];
    for (const [dx, dz, h, rx, rz, w] of leaves)
      b.add(leafGeo, M.leaf, M4(2.8 + dx, 0.35 + h / 2, -1.75 + dz, rx, 0, rz, w, h / 2, w * 0.55));
    b.build(this.indoor);


    // ember: S1 samping kabinet, S2 dua ember kosong, S5 ember penuh
    const emberGeo = new THREE.CylinderGeometry(0.27, 0.21, 0.44, 24, 1, true);
    const emberBot = new THREE.CylinderGeometry(0.21, 0.21, 0.03, 24);
    const rimGeo = new THREE.TorusGeometry(0.27, 0.022, 10, 32); rimGeo.rotateX(Math.PI / 2);
    const mkEmber = (mat: THREE.Material, x: number, z: number, full: boolean) => {
      // koordinat lokal (origin di dasar ember) agar grup bisa diangkat/dimiringkan Fase 2
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const body = new THREE.Mesh(emberGeo, mat); body.position.set(0, 0.22, 0);
      (body.material as THREE.MeshLambertMaterial).side = THREE.DoubleSide;
      const bot = new THREE.Mesh(emberBot, mat); bot.position.set(0, 0.015, 0);
      const rim = new THREE.Mesh(rimGeo, mat); rim.position.set(0, 0.44, 0);
      g.add(body, bot, rim);
      if (full) {
        const water = new THREE.Mesh(new THREE.CircleGeometry(0.255, 28),
          new THREE.MeshBasicMaterial({ color: "#7FC4F2" }));
        water.rotation.x = -Math.PI / 2; water.position.set(0, 0.4, 0); water.layers.set(NOINK);
        const shine = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20),
          new THREE.MeshBasicMaterial({ color: "#D8F0FF", transparent: true, opacity: 0.85 }));
        shine.rotation.x = -Math.PI / 2; shine.position.set(-0.07, 0.405, -0.05); shine.layers.set(NOINK);
        g.add(water, shine);
      }
      return g;
    };
    this.emberS1.add(mkEmber(M.emberBlue, 0.62, -0.28, false));
    this.emberS2.add(mkEmber(M.emberBlue, -0.05, 0.75, false));
    this.emberS2.add(mkEmber(M.emberOrange, 1.08, 0.75, false));
    this.emberS5.add(mkEmber(M.emberBlue, 0.32, 1.0, true));
    this.emberS5.add(mkEmber(M.emberOrange, 1.02, 0.7, true));
    this.indoor.add(this.emberS1, this.emberS2, this.emberS5);
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.048 - i * 0.009, 14, 12),
        new THREE.MeshBasicMaterial({ color: "#5FB8F0" }));
      d.scale.y = 1.45; d.position.set(1.02, 1.22 - i * 0.17, -1.02); d.layers.set(NOINK);
      this.drops.add(d);
    }
    this.indoor.add(this.drops);
    // hembusan angin "sssst" dari nozzle keran (S1, f>=175)
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0 }));
      puff.position.set(1.02, 1.3, -1.0); puff.layers.set(NOINK); puff.visible = false;
      this.puffs.push(puff); this.indoor.add(puff);
    }

    const basic = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map });
    this.glassMat = basic(windowSkyTex());
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), this.glassMat);
    glass.position.set(-2.05, 1.85, -1.99); glass.layers.set(NOINK); this.indoor.add(glass);
    const batik = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), basic(batikTex()));
    batik.position.set(0, 2.9, -1.99); batik.layers.set(NOINK); this.indoor.add(batik);
    // jam dinding kiri-atas (x -1,1, y 3,08): mengisi area kosong S1/S5,
    // di kiri kartu diagram S3, tidak menutupi karakter/label
    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 36),
      new THREE.MeshBasicMaterial({ color: "#E08A3C" }));
    clockRim.rotation.x = Math.PI / 2; clockRim.position.set(-1.02, 3.0, -1.97);
    clockRim.layers.set(NOINK); this.indoor.add(clockRim);
    this.clockMat = basic(clockTex());
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.325, 36), this.clockMat);
    clockFace.position.set(-1.02, 3.0, -1.94); clockFace.layers.set(NOINK); this.indoor.add(clockFace);
    // jarum detik oranye tipis, berputar melangkah tiap detik (dunia ikut bergerak)
    const secGeo = new THREE.PlaneGeometry(0.014, 0.27); secGeo.translate(0, 0.1, 0);
    this.clockSec = new THREE.Mesh(secGeo, new THREE.MeshBasicMaterial({ color: "#FF8A00", side: THREE.DoubleSide }));
    this.clockSec.position.set(-1.02, 3.0, -1.935); this.clockSec.layers.set(NOINK); this.indoor.add(this.clockSec);
    const mountain = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), basic(mountainTex()));
    mountain.position.set(1.8, 2.15, -1.99); mountain.layers.set(NOINK); this.indoor.add(mountain);
    const cloudGeo = new THREE.CircleGeometry(0.16, 24); cloudGeo.scale(1.7, 0.55, 1);
    this.cloudWin = new THREE.Mesh(cloudGeo, new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.95 }));
    this.cloudWin.position.set(-2.05, 2.05, -1.96); this.cloudWin.layers.set(NOINK); this.indoor.add(this.cloudWin);
    this.bulbMat = new THREE.MeshBasicMaterial({ color: "#FFE9A8" });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), this.bulbMat);
    bulb.position.set(-2.2, 0.94, -1.2); bulb.layers.set(NOINK); this.indoor.add(bulb);

    // ================= BAWAH TANAH (S3/S4): potongan tanah =================
    const o = new Batch();
    // Perbaikan Fase 1: potongan tanah adalah diagram flat — material basic
    // (tanpa shading two-tone yang membuat cokelat jadi mauve-ungu dan lantai
    // depan jadi bidang kuning berbayangan aneh). Warna tampil apa adanya:
    // tanah cokelat hangat, atas terang -> makin dalam makin gelap.
    const flat = (c: string) => new THREE.MeshBasicMaterial({ color: c });
    M.soilTop = flat("#BE8448");
    M.soilMid = flat("#9C6836");
    M.soilDeep = flat("#7A4E26");
    M.grassTop = flat("#4E9A51");
    M.groundWater = flat("#2E7FC9");
    M.rock = flat("#A08B74");
    M.pumpRed = flat("#D23B3B");
    M.pumpMotor = flat("#0F2A44");
    // lantai depan: tanah lapang cokelat polos, tanpa bayangan matahari kuning
    o.add(quad(V(-6, -0.01, 6), V(6, -0.01, 6), V(6, -0.01, -1.5), V(-6, -0.01, -1.5), 6, 4),
      flat("#77563A"));
    o.add(boxGeo(V(-4.2, 2.05, -1.9), V(4.2, 2.62, -1.5)), M.soilTop);
    o.add(boxGeo(V(-4.2, 1.15, -1.9), V(4.2, 2.05, -1.5)), M.soilMid);
    o.add(boxGeo(V(-4.2, 0.42, -1.9), V(4.2, 1.15, -1.5)), M.soilDeep);
    o.add(boxGeo(V(-4.2, 0, -1.9), V(4.2, 0.42, -1.5)), M.groundWater);
    o.add(boxGeo(V(-4.2, 2.62, -1.95), V(4.2, 2.78, -1.42)), M.grassTop);
    const rockGeo = new THREE.SphereGeometry(1, 10, 8);
    for (const [rx, ry, rs] of [[-2.9, 2.3, 0.13], [-1.7, 1.5, 0.1], [0.4, 2.35, 0.09], [2.2, 1.45, 0.12], [3.1, 2.3, 0.1], [-3.4, 0.8, 0.11], [1.2, 0.75, 0.09]] as const)
      o.add(rockGeo, M.rock, M4(rx, ry, -1.46, 0, 0, 0, rs, rs * 0.75, rs * 0.5));
    const rootGeo = new THREE.CylinderGeometry(0.02, 0.008, 0.7, 6);
    for (const rz of [-0.5, -0.25, 0, 0.3, 0.55])
      o.add(rootGeo, M.soilDeep, M4(-3.35 + rz * 0.4, 2.35, -1.44, 0, 0, rz));
    const leafG2 = () => new THREE.SphereGeometry(1, 14, 12);
    // tiap rumah warna dinding/atap/pintu sendiri (perbaikan Fase 1)
    const houses: [number, number, string, string, string][] = [
      [-2.55, 1.15, "#FFF3E0", "#C94F38", "#8A5A33"],
      [-0.85, 1.0, "#F7C8D8", "#2E7D7B", "#2E6DB4"],
      [0.85, 1.1, "#BFE3F2", "#E07B2A", "#C94F38"],
      [2.55, 1.0, "#D9EBC0", "#B03A48", "#3E7D4E"],
    ];
    const winFrame = flat("#FFFFFF"), winPane = flat("#7FC4F2"), knobM = flat("#FFC53D");
    for (const [hx, hw, wallC, roofC, doorC] of houses) {
      const wallM = flat(wallC), roofM = flat(roofC);
      o.add(boxGeo(V(hx - hw / 2, 2.78, -1.85), V(hx + hw / 2, 3.62, -1.5)), wallM);
      const ry = 3.62 + hw * 0.34;
      o.add(quad(V(hx - hw / 2 - 0.14, 3.62, -1.38), V(hx + hw / 2 + 0.14, 3.62, -1.38), V(hx + hw / 2 + 0.14, ry, -1.68), V(hx - hw / 2 - 0.14, ry, -1.68)), roofM);
      o.add(quad(V(hx - hw / 2 - 0.14, 3.62, -1.44), V(hx + hw / 2 + 0.14, 3.62, -1.44), V(hx, ry + 0.12, -1.44), V(hx, ry + 0.12, -1.44)), roofM);
      // pintu berwarna + gagang kuning + undakan
      o.add(boxGeo(V(hx - 0.14, 2.78, -1.52), V(hx + 0.14, 3.3, -1.46)), flat(doorC));
      o.add(new THREE.SphereGeometry(0.03, 10, 8), knobM, M4(hx + 0.08, 3.04, -1.44));
      o.add(boxGeo(V(hx - 0.2, 2.78, -1.46), V(hx + 0.2, 2.84, -1.36)), M.rock);
      // jendela berbingkai putih + palang silang
      for (const wx of [hx - hw / 2 + 0.27, hx + hw / 2 - 0.27]) {
        o.add(boxGeo(V(wx - 0.16, 3.12, -1.52), V(wx + 0.16, 3.46, -1.47)), winFrame);
        o.add(boxGeo(V(wx - 0.125, 3.155, -1.475), V(wx + 0.125, 3.425, -1.455)), winPane);
        o.add(boxGeo(V(wx - 0.018, 3.155, -1.46), V(wx + 0.018, 3.425, -1.45)), winFrame);
        o.add(boxGeo(V(wx - 0.125, 3.272, -1.46), V(wx + 0.125, 3.308, -1.45)), winFrame);
      }
    }
    // pagar kayu krem di tepi rumput depan rumah
    const fenceM = flat("#FFF6E8");
    o.add(boxGeo(V(-3.6, 2.92, -1.43), V(3.6, 2.97, -1.4)), fenceM);
    for (let fx = -3.55; fx <= 3.55; fx += 0.24)
      o.add(boxGeo(V(fx - 0.035, 2.78, -1.43), V(fx + 0.035, 3.06, -1.4)), fenceM);
    // pohon kecil di antara rumah
    const leafM = flat("#3E9A51"), leafM2 = flat("#57B25E");
    for (const [tx, ts] of [[-1.7, 1], [0, 0.85], [3.45, 0.9]] as const) {
      const tr = new THREE.CylinderGeometry(0.045 * ts, 0.065 * ts, 0.5 * ts, 8);
      o.add(tr, M.soilDeep, M4(tx, 2.78 + 0.25 * ts, -1.58));
      o.add(leafG2(), leafM, M4(tx, 2.78 + 0.72 * ts, -1.58, 0, 0, 0, 0.34 * ts, 0.32 * ts, 0.26 * ts));
      o.add(leafG2(), leafM2, M4(tx + 0.2 * ts, 2.78 + 0.55 * ts, -1.54, 0, 0, 0, 0.24 * ts, 0.22 * ts, 0.2 * ts));
    }
    const mainPipe = new THREE.CylinderGeometry(0.14, 0.14, 8.4, 20); mainPipe.rotateZ(Math.PI / 2);
    o.add(mainPipe, M.pipeBlue, M4(0, 1.32, -1.38));
    const mainPipeIn = new THREE.CylinderGeometry(0.095, 0.095, 8.4, 16); mainPipeIn.rotateZ(Math.PI / 2);
    o.add(mainPipeIn, lam("airPipeIn", () => ({ color: "#BFE3FA" })), M4(0, 1.32, -1.36));
    for (const [hx] of houses) {
      const branch = new THREE.CylinderGeometry(0.055, 0.055, 1.55, 14);
      o.add(branch, M.pipeBlue, M4(hx, 2.05, -1.38));
      const joint = new THREE.SphereGeometry(0.1, 14, 12);
      o.add(joint, M.pipeBlue, M4(hx, 1.32, -1.38));
    }
    const trunk = new THREE.CylinderGeometry(0.07, 0.1, 0.75, 10);
    o.add(trunk, M.soilDeep, M4(-3.55, 3.1, -1.6));
    const leafG = new THREE.SphereGeometry(1, 14, 12);
    o.add(leafG, M.grassTop, M4(-3.55, 3.85, -1.6, 0, 0, 0, 0.55, 0.5, 0.4));
    o.build(this.outdoor);
    for (let i = 0; i < 9; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#2E7FC9" }));
      d.position.set(-3.4 + i * 0.85, 1.32, -1.24); d.layers.set(NOINK);
      this.flowDots.push(d); this.outdoor.add(d);
    }
    // titik aliran naik di pipa cabang tiap rumah + tetes keran di muka rumah
    for (const [hx] of houses) {
      const col: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10),
          new THREE.MeshBasicMaterial({ color: "#2E7FC9" }));
        d.position.set(hx, 1.5 + i * 0.45, -1.24); d.layers.set(NOINK); d.visible = false;
        col.push(d); this.outdoor.add(d);
      }
      this.branchDots.push(col);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#5FB8F0" }));
      hd.scale.y = 1.5; hd.position.set(hx + 0.38, 3.0, -1.36); hd.layers.set(NOINK); hd.visible = false;
      this.houseDrops.push(hd); this.outdoor.add(hd);
    }
    // gelembung naik di pipa bor + gelembung air tanah tersedot ke pompa (S4)
    for (let i = 0; i < 5; i++) {
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#D8F0FF" }));
      b2.position.set(1.6, 0.5 + i * 0.45, -1.2); b2.layers.set(NOINK); b2.visible = false;
      this.boreBubbles.push(b2); this.outdoor.add(b2);
    }
    for (let i = 0; i < 6; i++) {
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#BFE3FA" }));
      b2.position.set(0.4 + i * 0.45, 0.2, -1.42); b2.layers.set(NOINK); b2.visible = false;
      this.gwBubbles.push(b2); this.outdoor.add(b2);
    }
    const pb = new Batch();
    const bore = new THREE.CylinderGeometry(0.09, 0.09, 2.5, 16);
    pb.add(bore, M.pipeBlue, M4(1.6, 1.55, -1.3));
    const boreIn = new THREE.CylinderGeometry(0.055, 0.055, 2.5, 12);
    pb.add(boreIn, lam("airBoreIn", () => ({ color: "#BFE3FA" })), M4(1.6, 1.55, -1.27));
    pb.add(boxGeo(V(1.27, 2.78, -1.62), V(1.93, 3.3, -1.05)), M.pumpRed);
    const motor = new THREE.CylinderGeometry(0.17, 0.17, 0.42, 18); motor.rotateZ(Math.PI / 2);
    pb.add(motor, M.pumpMotor, M4(1.6, 3.48, -1.34));
    const outlet = new THREE.CylinderGeometry(0.05, 0.05, 0.85, 12); outlet.rotateZ(Math.PI / 2);
    pb.add(outlet, M.pipeBlue, M4(2.3, 3.05, -1.3));
    const bub = new THREE.SphereGeometry(1, 10, 8);
    for (const [bx2, by2, bs] of [[1.62, 0.3, 0.06], [2.05, 0.22, 0.045], [1.85, 0.5, 0.05], [1.7, 0.62, 0.04]] as const)
      pb.add(bub, lam("airBubble", () => ({ color: "#D8F0FF" })), M4(bx2, by2, -1.28, 0, 0, 0, bs, bs, bs * 0.6));
    pb.build(this.pumpGroup);
    this.outdoor.add(this.pumpGroup);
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
    const indoor = id === 1 || id === 2 || id === 5;
    const night = false;
    this.emberS1.visible = id === 1;
    this.emberS2.visible = id === 2;
    this.emberS5.visible = id === 5;
    this.drops.visible = id === 1;
    this.pumpGroup.visible = id === 4;
    this.glassMat.map = windowSkyTex();
    this.clockMat.map = clockTex();
    this.cloudWin.visible = true;
    this.indoor.visible = indoor;
    this.outdoor.visible = !indoor;
    this.clockSec.rotation.z = -((Math.floor(f / FPS) % 60) / 60) * Math.PI * 2;
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 80; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const L = LIGHTS["day"], K = LOOK["day"];
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI * (night ? 0.72 : 1);
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI * (night ? 0.68 : 1);
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 15); this.sun.target.position.copy(focus);
    this.sun.position.x += 0.15 * Math.sin(t * 0.1);
    this.sun.position.y += 0.1 * Math.sin(t * 0.07 + 1);
    // world idle: awan lewat jendela, lampu meja berdenyut pelan
    this.cloudWin.position.x = -2.05 + 0.22 * Math.sin(t * 0.12);
    this.cloudWin.position.y = 2.05 + 0.03 * Math.sin(t * 0.09);
    const bk = 0.94 + 0.06 * Math.sin(t * 0.8);
    this.bulbMat.color.setRGB(1.0 * bk, 0.91 * bk, 0.66 * bk);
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
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    scene.fog = indoor ? this.fogIn : this.fogOut; scene.background = null;
    // ---- animasi dunia Fase 2 (dunia ikut bergerak, diikat beat kata) ----
    const clamp01w = (x: number) => Math.max(0, Math.min(1, x));
    const smoothw = (x: number) => { const u = clamp01w(x); return u * u * (3 - 2 * u); };
    // S1 tetes keran: menetes deras -> melambat -> BERHENTI di "menghilang" f91
    // -> tersendat kecil "keluar cuma" f154 -> habis, tinggal hembusan sssst f179
    if (id === 1) {
      this.drops.children.forEach((d, i) => {
        const m = d as THREE.Mesh;
        if (f < 91) { // tetes jatuh berurutan, makin jarang mendekati f91
          const period = 14 + 26 * smoothw(f / 91);
          const u = ((f + i * period / 3) % period) / period;
          m.visible = u < 0.75;
          m.position.y = 1.3 - 0.36 * (u / 0.75) ** 2;
          const sc = 1 - 0.45 * smoothw(f / 91); m.scale.set(sc, sc * 1.45, sc);
        } else if (f < 154) { // berhenti: satu tetes menggantung membesar lalu jatuh sekali f140
          m.visible = i === 0;
          if (f < 140) { m.position.y = 1.29; const g = 0.5 + 0.5 * smoothw((f - 91) / 49); m.scale.set(g, g * 1.6, g); }
          else { const u = (f - 140) / 10; m.visible = u < 1; m.position.y = 1.29 - 0.35 * u * u; m.scale.set(1, 1.6, 1); }
        } else if (f < 179) { // tersendat: tetes kecil jarang
          const u = ((f + i * 9) % 27) / 27;
          m.visible = u < 0.5; m.position.y = 1.3 - 0.36 * (u / 0.5) ** 2; m.scale.set(0.55, 0.85, 0.55);
        } else m.visible = false;
      });
      this.puffs.forEach((p, i) => { // hembusan angin putih membesar-memudar bergantian
        const on = f >= 175;
        p.visible = on;
        if (on) {
          const u = ((f - 175 + i * 7) % 28) / 28;
          p.position.set(1.02 + 0.05 * Math.sin(i * 2.1 + f * 0.2), 1.3 - 0.22 * u, -0.98 + 0.1 * u);
          const sc = 0.5 + 1.6 * u; p.scale.set(sc, sc * 0.8, sc);
          (p.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - u);
        }
      });
    }
    // S2 ember kosong terangkat menunjukkan kosong: Si f275-320, tetangga f346-395
    if (id === 2) {
      const lift = (a: number, b: number) => smoothw((f - a) / 14) * (1 - smoothw((f - (b - 14)) / 14));
      const e0 = this.emberS2.children[0], e1 = this.emberS2.children[1];
      if (e0) { const k = lift(275, 330); e0.position.y = 0.24 * k; e0.rotation.z = 0.3 * k; }
      if (e1) { const k = lift(346, 402); e1.position.y = 0.24 * k; e1.rotation.z = -0.3 * k; }
    }
    // S5 ember penuh berdenyut pelan (air berkilau)
    if (id === 5) this.emberS5.children.forEach((e, i) => { e.position.y = 0.008 * Math.sin(f * 0.25 + i * 2); });
    // S3/S4 aliran pipa utama: titik biru mengalir, mengecil saat tekanan ambruk
    if (id === 3 || id === 4) {
      const pressure = id === 4 ? 0.4 : 1 - 0.55 * smoothw((f - 659) / 71); // dibagi f659 -> ambruk f730
      this.flowDots.forEach((d, i) => {
        d.position.x = -3.7 + ((f * 0.045 + i * 0.85) % 7.4);
        d.position.y = 1.32 + 0.02 * Math.sin(f * 0.4 + i * 1.7);
        const sc = 0.45 + 0.55 * pressure; d.scale.set(sc, sc, sc);
      });
      // keran rumah menyala bersamaan: rumah menyala bergantian mandi/masak/
      // menyiram (f528/542/567/591), aliran cabang Si (rumah ke-2, x -0,85)
      // mengecil setelah "dibagi" f659, nyaris berhenti "ambruk" f730
      const houseOn = [528, 542, 567, 591];
      this.branchDots.forEach((col, hi) => {
        const on = id === 4 || f >= houseOn[hi];
        const siHouse = hi === 1;
        const flow = id === 4 ? (siHouse ? 0.25 : 0.8)
          : siHouse ? 1 - 0.85 * smoothw((f - 659) / 71) : 1;
        col.forEach((d, i) => {
          d.visible = on && flow > 0.08;
          const u = ((f * (0.012 + 0.02 * flow) + i / 3 + hi * 0.17) % 1);
          d.position.y = 1.38 + 1.32 * u;
          const sc = (0.4 + 0.6 * flow) * (1 - 0.3 * u); d.scale.set(sc, sc, sc);
        });
        const hd = this.houseDrops[hi];
        if (hd) {
          hd.visible = on && flow > 0.08;
          const u = ((f + hi * 6) % (siHouse && flow < 0.5 ? 42 : 18)) / (siHouse && flow < 0.5 ? 42 : 18);
          hd.position.y = 3.02 - 0.24 * u * u;
          const sc = 0.4 + 0.6 * flow; hd.scale.set(sc, sc * 1.5, sc);
        }
      });
    }
    // S4 pompa bergetar + gelembung tersedot naik sejak "menyala" f828
    if (id === 4) {
      const on = smoothw((f - 828) / 10);
      this.pumpGroup.position.x = on * 0.014 * Math.sin(f * 2.3);
      this.pumpGroup.position.y = on * 0.01 * Math.abs(Math.sin(f * 2.3));
      this.boreBubbles.forEach((b2, i) => {
        b2.visible = on > 0;
        const u = ((f * 0.03 + i / 5) % 1);
        b2.position.y = 0.35 + 2.35 * u;
        b2.position.x = 1.6 + 0.03 * Math.sin(f * 0.9 + i * 2.4);
        const sc = (0.6 + 0.7 * u) * on; b2.scale.set(sc, sc, sc);
      });
      this.gwBubbles.forEach((b2, i) => {
        b2.visible = on > 0;
        const u = ((f * 0.014 + i / 6) % 1); // mengalir menuju pipa bor x=1,6
        b2.position.x = 3.6 - 2.0 * u;
        b2.position.y = 0.16 + 0.14 * Math.sin(f * 0.35 + i * 1.9) + 0.1 * u;
        const sc = on; b2.scale.set(sc, sc, sc);
      });
    } else {
      this.pumpGroup.position.set(0, 0, 0);
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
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
