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
  private tableGroup = new THREE.Group();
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
    // bed corner (kanan bawah): frame, kasur, selimut, bantal
    b.add(boxGeo(V(0.55, 0.08, -1.7), V(2.35, 0.3, -0.45)), M.wood);
    b.add(boxGeo(V(0.55, 0.3, -1.7), V(2.35, 0.5, -0.45)), M.bedding);
    b.add(boxGeo(V(0.55, 0.5, -1.05), V(2.35, 0.56, -0.45)), M.blanket);
    b.add(boxGeo(V(1.85, 0.5, -1.62), V(2.28, 0.64, -1.18)), M.pillow);
    b.add(boxGeo(V(2.22, 0.08, -1.75), V(2.35, 0.95, -0.4)), M.wood); // headboard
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


    // meja S2 (di depan dua karakter, y meja 0,78): hanya tampil adegan 2
    const tb = new Batch();
    tb.add(boxGeo(V(-1.35, 0.72, 0.62), V(1.55, 0.8, 1.25)), M.wood);
    // panel depan meja (Fase 2): menutupi kaki karakter di bawah meja
    tb.add(boxGeo(V(-1.35, 0.02, 1.14), V(1.55, 0.72, 1.25)), M.wood);
    tb.add(boxGeo(V(-1.35, 0.62, 1.13), V(1.55, 0.72, 1.14)), M.trim);
    for (const [lx, lz] of [[-1.25, 0.7], [1.45, 0.7], [-1.25, 1.15], [1.45, 1.15]] as const)
      tb.add(boxGeo(V(lx, 0, lz), V(lx + 0.09, 0.72, lz + 0.09)), M.base);
    // dua cangkir kopi di meja
    const cupGeo = new THREE.CylinderGeometry(0.07, 0.055, 0.1, 16);
    tb.add(cupGeo, M.pillow, M4(-0.62, 0.85, 0.95));
    tb.add(cupGeo, M.blanket, M4(0.72, 0.85, 0.95));
    tb.build(this.tableGroup);
    this.indoor.add(this.tableGroup);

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

    // ================= OUTDOOR (jalan pagi) =================
    const o = new Batch();
    M.grass = lam("mguGrass", () => ({ map: grass() }));
    M.road = lam("mguRoad", () => ({ map: roadTex() }));
    M.sidewalk = lam("mguSidewalk", () => ({ map: sidewalkTex() }));
    M.trunk = lam("mguTrunk", () => ({ color: "#6B4226" }));
    M.leafLight = lam("mguLeafLight", () => ({ color: "#5FA85F" }));
    M.roofFar = lam("mguRoofFar", () => ({ color: "#B5651D" }));
    const farWalls: [string, string][] = [["mguFarCream", "#F5E9D0"], ["mguFarPink", "#F2C9D4"], ["mguFarBlue", "#BFD9EE"], ["mguFarMint", "#C9E8D4"]];
    for (const [k, c] of farWalls) M[k] = lam(k, () => ({ color: c }));

    // tanah: rumput luas, trotoar (z 0.1..1.9, tempat Si berdiri), jalan (z -2.3..0.1),
    // rumput belakang jalan (z -2.3..-14)
    o.add(quad(V(-30, -0.02, 30), V(30, -0.02, 30), V(30, -0.02, -30), V(-30, -0.02, -30), 30, 30), M.grass);
    o.add(quad(V(-14, 0.0, 1.9), V(14, 0.0, 1.9), V(14, 0.0, 0.1), V(-14, 0.0, 0.1), 14, 1), M.sidewalk);
    o.add(quad(V(-14, -0.005, 0.1), V(14, -0.005, 0.1), V(14, -0.005, -2.3), V(-14, -0.005, -2.3), 14, 1), M.road);
    // rumah-rumah jauh di seberang jalan (siluet sederhana, z ~ -7..-9)
    const farHouses: [number, number, number, number][] = [
      // x, z, lebar, tinggi dinding
      [-7.5, -10.5, 3.0, 1.9], [-3.9, -9.6, 2.5, 1.65], [0.4, -11, 3.0, 1.95], [4.3, -9.8, 2.6, 1.7], [7.8, -10.6, 3.0, 1.9],
    ];
    farHouses.forEach(([hx, hz, hw, hh2], i) => {
      o.add(boxGeo(V(hx - hw / 2, 0, hz - 1), V(hx + hw / 2, hh2, hz + 1)), M[farWalls[i % farWalls.length][0]]);
      // atap prisma: dua bidang miring
      const ry = hh2 + hw * 0.32;
      o.add(quad(V(hx - hw / 2 - 0.25, hh2, hz + 1.25), V(hx + hw / 2 + 0.25, hh2, hz + 1.25), V(hx + hw / 2 + 0.25, ry, hz), V(hx - hw / 2 - 0.25, ry, hz)), M.roofFar);
      o.add(quad(V(hx + hw / 2 + 0.25, hh2, hz - 1.25), V(hx - hw / 2 - 0.25, hh2, hz - 1.25), V(hx - hw / 2 - 0.25, ry, hz), V(hx + hw / 2 + 0.25, ry, hz)), M.roofFar);
    });
    // pohon-pohon: trotoar belakang + seberang jalan
    const tree = (tx: number, tz: number, s: number) => {
      const trunk = new THREE.CylinderGeometry(0.09 * s, 0.13 * s, 1.3 * s, 10);
      o.add(trunk, M.trunk, M4(tx, 0.65 * s, tz));
      const lg = new THREE.SphereGeometry(1, 14, 12);
      o.add(lg, M.leaf, M4(tx, 1.75 * s, tz, 0, 0, 0, 0.85 * s, 0.8 * s, 0.85 * s));
      o.add(lg, M.leafLight, M4(tx - 0.5 * s, 1.35 * s, tz + 0.15, 0, 0, 0, 0.55 * s, 0.5 * s, 0.55 * s));
      o.add(lg, M.leafLight, M4(tx + 0.52 * s, 1.42 * s, tz - 0.1, 0, 0, 0, 0.6 * s, 0.52 * s, 0.6 * s));
    };
    tree(-2.7, -3.0, 1.1); tree(2.85, -3.2, 1.2); tree(-5.6, -4.6, 1.4); tree(6.0, -4.8, 1.35);
    tree(-4.6, 1.55, 1.0); tree(4.8, 1.5, 1.05);
    // semak kecil di tepi trotoar
    const bushGeo = new THREE.SphereGeometry(1, 12, 10);
    for (const [sx2, sz2] of [[-2.6, 0.35], [2.7, 0.3], [-1.9, -2.55], [2.1, -2.6]] as const)
      o.add(bushGeo, M.leafLight, M4(sx2, 0.22, sz2, 0, 0, 0, 0.42, 0.3, 0.36));
    o.build(this.outdoor);

    // matahari pagi + awan latar (unlit, di langit)
    const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40),
      new THREE.MeshBasicMaterial({ color: "#FFF3C4", fog: false }));
    sunDisc.position.set(-9, 7.5, -24); sunDisc.layers.set(NOINK); this.outdoor.add(sunDisc);
    const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40),
      new THREE.MeshBasicMaterial({ color: "#FFE9A8", transparent: true, opacity: 0.45, fog: false }));
    sunHalo.position.set(-9, 7.5, -24.5); sunHalo.layers.set(NOINK); this.outdoor.add(sunHalo);
    for (const [cx2, cy2, cz2, cs] of [[-6.5, 8.8, -22, 2.2], [6, 9.6, -24, 2.6], [0.5, 11, -28, 3.0]] as const) {
      const cg = new THREE.CircleGeometry(1, 28); cg.scale(1.9, 0.55, 1);
      const cm = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.92, fog: false }));
      cm.position.set(cx2, cy2, cz2); cm.scale.setScalar(cs); cm.layers.set(NOINK); this.outdoor.add(cm);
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
    const indoor = true; // video 05: semua adegan di kamar
    this.tableGroup.visible = id === 2;
    // S2 malam hari (Fase 2): jam 10 malam, jendela gelap berbintang + bulan
    const night = id === 2;
    this.glassMat.map = night ? windowNightTex() : windowSkyTex();
    this.clockMat.map = night ? clockNightTex() : clockTex();
    this.cloudWin.visible = !night;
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
