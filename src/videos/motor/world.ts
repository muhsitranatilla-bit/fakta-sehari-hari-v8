// Dunia video 05 "Kenapa Motor Bisa Jalan?" — gaya NutriToon ID:
// dunia 3D kartun cerah (rumput hijau jenuh, pohon bulat, pagar putih,
// jalan krem berbintik), motor besar pahlawan di tengah, potongan
// melintang mesin raksasa di S3/S4, Si Penasaran kecil hanya S1 + S6.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "./build";
import { ctex } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, camAt, clamp01 } from "./story";

const SUN_DIR = V(-0.35, 0.75, -0.55).normalize();
type Mats = Record<string, THREE.Material>;
const basic = (c: string, o: Partial<THREE.MeshBasicMaterialParameters> = {}) =>
  new THREE.MeshBasicMaterial({ color: c, ...o });

const roadTex = () => ctex("mtRoad", 512, 512, (g, r) => {
  g.fillStyle = "#EBD9AC"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(160,125,80,0.35)" : "rgba(255,246,220,0.5)";
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, Math.PI * 2); g.fill();
  }
});
const grassTex = () => ctex("mtGrass", 512, 512, (g, r) => {
  g.fillStyle = "#4FB83A"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ["#3FA32E", "#63CC4C", "#57BE42"][Math.floor(r() * 3)];
    g.fillRect(r() * 512, r() * 512, 3, 7 + r() * 8);
  }
});
const batikTex = () => ctex("mtBatik", 256, 256, (g) => {
  g.fillStyle = "#2B84E0"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#BFE3FF";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const cx = x * 64 + (y % 2 ? 32 : 0), cy = y * 64 + 32;
    g.beginPath(); g.moveTo(cx, cy - 16); g.lineTo(cx + 13, cy); g.lineTo(cx, cy + 16); g.lineTo(cx - 13, cy); g.closePath(); g.fill();
  }
});

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#d8eafb", 18, 60);
  private bgMove = new THREE.Group();
  private clouds: THREE.Group[] = []; private cloudBase: number[] = [];
  private bike = new THREE.Group();
  private wheelF = new THREE.Group(); private wheelR = new THREE.Group();
  private seatG = new THREE.Group(); private fuelG = new THREE.Group();
  private drops: THREE.Mesh[] = []; private airArrows: THREE.Group[] = [];
  private engineCut = new THREE.Group();
  private piston = new THREE.Group(); private crank = new THREE.Group();
  private rod: THREE.Mesh; private flame = new THREE.Group(); private spark = new THREE.Group();
  private smoke: THREE.Mesh[] = []; private crankArrow = new THREE.Group();
  private siPush = new THREE.Group(); private siRide = new THREE.Group();
  private chainLinks: THREE.Mesh[] = []; private sprocketSmall = new THREE.Group();
  private speedLines = new THREE.Group();
  private standG = new THREE.Group();
  private M: Mats = {};

  constructor() {
    const R = this.root, M = this.M;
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
    this.hemi = new THREE.HemisphereLight("#dcecff", "#8a9a6a", 0.6);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);

    const L = (k: string, c: string, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) =>
      (M[k] = lam("mt" + k, () => ({ color: c, ...extra })));
    L("red", "#E01A00"); L("redDk", "#9E0F00"); L("cream", "#FFF3D6"); L("black", "#23262B");
    L("tire", "#1B1D20"); L("chrome", "#C9D2D9"); L("steel", "#8E9AA4"); L("steelDk", "#5C6770");
    L("engine", "#B9C2C9"); L("seat", "#2B2320"); L("white", "#FFFFFF"); L("skin", "#FFD9B3");
    L("hair", "#1E1A17"); L("trunk", "#8A5A3C"); L("leaf", "#2FA84F"); L("leaf2", "#43C25E");
    L("leaf3", "#1F8F3E"); L("orange", "#FF8A1E"); L("yellow", "#FFC53D"); L("blue", "#2E9BE6");
    L("fuel", "#FF9E2C"); L("piston", "#D7DEE4"); L("copper", "#C97B3D");
    M.red = basic("#D81E06"); M.redDk = basic("#9E1204");
    M.batik = lam("mtBatikM", () => ({ map: batikTex() }));
    M.road = lam("mtRoadM", () => ({ map: roadTex() }));
    M.grass = lam("mtGrassM", () => ({ map: grassTex() }));
    M.glass = basic("#CFEFFF", { transparent: true, opacity: 0.55 });
    M.flameO = basic("#FF7A1A", { transparent: true, opacity: 0.92 });
    M.flameY = basic("#FFD23D", { transparent: true, opacity: 0.95 });
    M.spark = basic("#FFF6B0");
    M.smoke = basic("#C7CDD4", { transparent: true, opacity: 0.75 });
    M.lamp = basic("#FFF0B8");

    this.buildEnv();
    this.buildBike();
    this.buildEngineCut();
    this.siPush = this.buildSi("push"); R.add(this.siPush);
    this.siRide = this.buildSi("ride"); R.add(this.siRide);
    // garis kecepatan S6: kapsul tipis memanjang di BELAKANG motor,
    // sejajar arah gerak (bukan batang melayang di atas bodi)
    for (let i = 0; i < 6; i++) {
      const s = this.add(this.speedLines,
        new THREE.CapsuleGeometry(0.014, 0.5 + (i % 3) * 0.24, 4, 8),
        basic("#FFFFFF", { transparent: true, opacity: 0.55 }),
        -1.48 - (i % 2) * 0.18, 0.62 + i * 0.22, 0.5, 0, 0, Math.PI / 2);
      s.castShadow = false; s.layers.set(NOINK);
    }
    R.add(this.speedLines);
    this.rod = this.add(this.engineCut, new THREE.CylinderGeometry(0.075, 0.09, 1, 12), M.steelDk, 0, 0, 0);
  }

  // ---------- helpers ----------
  private add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material,
    x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  private box(p: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number,
    w: number, h: number, d: number, rz = 0, ry = 0, rx = 0) {
    return this.add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
  }
  private sph(p: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number,
    sx: number, sy: number, sz: number) {
    return this.add(p, new THREE.SphereGeometry(1, 20, 16), m, x, y, z, 0, 0, 0, sx, sy, sz);
  }
  private cylZ(p: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, r: number, d: number, r2?: number) {
    return this.add(p, new THREE.CylinderGeometry(r2 ?? r, r, d, 24), m, x, y, z, Math.PI / 2);
  }
  private beam(p: THREE.Object3D, m: THREE.Material, ax: number, ay: number, az: number,
    bx: number, by: number, bz: number, r = 0.035) {
    const d = V(bx - ax, by - ay, bz - az), len = d.length();
    const mesh = this.add(p, new THREE.CylinderGeometry(r, r, len, 12), m, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return mesh;
  }
  private torus(p: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number,
    r: number, tube: number, arc = Math.PI * 2, rz = 0) {
    return this.add(p, new THREE.TorusGeometry(r, tube, 12, 40, arc), m, x, y, z, 0, 0, rz);
  }
  // Profil samping melengkung (siluet motor) diekstrusi + bevel,
  // supaya bodi/jok terbaca bentuk motor bebek, bukan balok/ellipsoid.
  private profile(p: THREE.Object3D, m: THREE.Material, pts: [number, number][],
    depth: number, zc = 0, bevel = 0.045) {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i], [px, py] = pts[i - 1];
      s.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.02, depth - bevel * 2), bevelEnabled: true,
      bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 3, curveSegments: 10,
    });
    return this.add(p, geo, m, 0, 0, zc - depth / 2 + bevel);
  }

  // ---------- lingkungan ----------
  private buildEnv() {
    const M = this.M, R = this.root;
    const grass = this.add(R, new THREE.PlaneGeometry(60, 40), M.grass, 0, -0.02, -6, -Math.PI / 2);
    grass.castShadow = false;
    const road = this.add(R, new THREE.PlaneGeometry(60, 5.6), M.road, 0, 0, 0.95, -Math.PI / 2);
    road.castShadow = false;
    // bukit jauh
    this.sph(R, M.leaf3, -7, -0.4, -13, 6, 2.2, 2);
    this.sph(R, M.leaf, 6.5, -0.5, -14, 7, 2.6, 2);
    this.sph(R, M.leaf2, 0, -0.6, -16, 8, 2.4, 2);
    R.add(this.bgMove);
    const b = new Batch();
    // pagar putih
    for (let x = -7; x <= 7.01; x += 0.42) {
      b.add(boxGeo(V(x - 0.055, 0, -2.35), V(x + 0.055, 0.78, -2.29)), M.white);
      b.add(new THREE.ConeGeometry(0.085, 0.16, 4), M.white,
        new THREE.Matrix4().compose(V(x, 0.86, -2.32), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), V(1, 1, 0.5)));
    }
    b.add(boxGeo(V(-7.2, 0.52, -2.36), V(7.2, 0.62, -2.28)), M.white);
    b.add(boxGeo(V(-7.2, 0.16, -2.36), V(7.2, 0.26, -2.28)), M.white);
    b.build(this.bgMove);
    // pohon bulat + palem + bunga
    const tree = (x: number, z: number, s: number) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); this.bgMove.add(g);
      this.add(g, new THREE.CylinderGeometry(0.09 * s, 0.14 * s, 1.5 * s, 10), M.trunk, 0, 0.75 * s, 0);
      this.sph(g, M.leaf, 0, 2.05 * s, 0, 0.95 * s, 0.85 * s, 0.8 * s);
      this.sph(g, M.leaf2, -0.62 * s, 1.65 * s, 0.1, 0.62 * s, 0.55 * s, 0.55 * s);
      this.sph(g, M.leaf3, 0.62 * s, 1.7 * s, -0.05, 0.66 * s, 0.58 * s, 0.55 * s);
      for (let i = 0; i < 7; i++)
        this.sph(g, M.red, Math.sin(i * 2.4) * 0.75 * s, (1.7 + (i % 3) * 0.32) * s, 0.62 * s, 0.055, 0.055, 0.055);
    };
    tree(-3.4, -3.1, 1.25); tree(3.6, -3.3, 1.4); tree(-5.6, -3.8, 1.0); tree(5.9, -3.9, 1.05); tree(0.4, -4.6, 0.9);
    const palm = (x: number, z: number, s: number) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); this.bgMove.add(g);
      for (let i = 0; i < 5; i++)
        this.add(g, new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.62 * s, 8), M.trunk,
          i * i * 0.035 * s, (0.3 + i * 0.58) * s, 0, 0, 0, -0.1 * i);
      // daun palem: pelepah melengkung turun, lebar di pangkal
      // meruncing di ujung (segmen mengikuti busur, bukan bintang)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.4;
        const dx = Math.cos(a), dz = Math.sin(a) * 0.62;
        let px = 0.42 * s, py = 3.14 * s, pz = 0;
        for (let j = 0; j < 4; j++) {
          const u0 = j / 4, u1 = (j + 1) / 4;
          const qx = 0.42 * s + dx * 1.25 * s * u1;
          const qy = 3.14 * s + (0.42 * u1 - 0.85 * u1 * u1) * s;
          const qz = dz * 1.25 * s * u1;
          const seg = this.beam(g, i % 2 ? M.leaf2 : M.leaf, px, py, pz, qx, qy, qz,
            (0.115 - u0 * 0.07) * s);
          seg.scale.z = 0.55;
          px = qx; py = qy; pz = qz;
        }
      }
      this.sph(g, M.orange, 0.42 * s, 3.0 * s, 0.12, 0.11, 0.11, 0.11);
      this.sph(g, M.orange, 0.3 * s, 2.95 * s, -0.1, 0.1, 0.1, 0.1);
    };
    palm(-2.1, -3.6, 0.95); palm(2.2, -3.9, 0.85);
    const cols = [M.red, M.yellow, M.blue, M.orange, M.white];
    for (let i = 0; i < 46; i++) {
      const x = -6.4 + (i * 0.29) % 12.8, z = -2.05 + ((i * 37) % 10) * 0.035;
      this.sph(this.bgMove, cols[i % 5], x, 0.09, z, 0.05, 0.05, 0.05);
      this.add(this.bgMove, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5), M.leaf3, x, 0.04, z);
    }
    // awan + matahari
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const cx = -5 + i * 3.4, cy = 4.4 + (i % 2) * 0.7;
      g.position.set(cx, cy, -9 - i);
      const cm = basic("#FFFFFF", { transparent: true, opacity: 0.95, fog: false });
      this.sph(g, cm, 0, 0, 0, 0.95, 0.34, 0.4).castShadow = false;
      this.sph(g, cm, 0.65, 0.1, 0, 0.62, 0.3, 0.36).castShadow = false;
      this.sph(g, cm, -0.65, 0.06, 0, 0.58, 0.26, 0.34).castShadow = false;
      R.add(g); this.clouds.push(g); this.cloudBase.push(cx);
    }
    const sunDisc = this.add(R, new THREE.CircleGeometry(0.55, 32), basic("#FFF3C4", { fog: false }), -4.6, 4.9, -12);
    sunDisc.castShadow = false; sunDisc.layers.set(NOINK);
  }

  // ---------- motor ----------
  private wheel(parent: THREE.Group) {
    const M = this.M;
    this.torus(parent, M.tire, 0, 0, 0, 0.36, 0.095);
    this.torus(parent, M.chrome, 0, 0, 0, 0.275, 0.032);
    this.cylZ(parent, M.steelDk, 0, 0, 0, 0.075, 0.13);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.beam(parent, M.chrome, Math.cos(a) * 0.06, Math.sin(a) * 0.06, (i % 2 ? 0.035 : -0.035),
        Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0, 0.011);
    }
  }
  private sprocket(p: THREE.Object3D, x: number, y: number, z: number, r: number, teeth: number) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    this.cylZ(g, this.M.steelDk, 0, 0, 0, r, 0.035);
    this.cylZ(g, this.M.steel, 0, 0, 0.012, r * 0.55, 0.04);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      this.box(g, this.M.steelDk, Math.cos(a) * (r + 0.018), Math.sin(a) * (r + 0.018), 0, 0.045, 0.05, 0.032, a);
    }
    return g;
  }
  private buildBike() {
    const M = this.M, B = this.bike;
    this.root.add(B);
    this.wheelF.position.set(1.08, 0.45, 0); B.add(this.wheelF); this.wheel(this.wheelF);
    this.wheelR.position.set(-1.08, 0.45, 0); B.add(this.wheelR); this.wheel(this.wheelR);
    this.sprocket(this.wheelR, 0, 0, 0.3, 0.21, 18);
    // garpu depan + spatbor
    for (const dz of [-0.09, 0.09]) this.beam(B, M.chrome, 1.08, 0.45, dz, 0.8, 1.3, dz * 0.7, 0.032);
    this.torus(B, M.red, 1.08, 0.45, 0, 0.5, 0.045, Math.PI * 0.62, Math.PI * 0.16).scale.z = 2.4;
    this.torus(B, M.red, -1.08, 0.45, 0, 0.5, 0.04, Math.PI * 0.55, Math.PI * 0.42).scale.z = 2.2;
    // perisai kaki + bodi: siluet samping motor bebek diekstrusi,
    // melengkung dan menyempit ke ekor belakang yang terangkat
    this.profile(B, M.red, [
      [0.4, 0.44], [0.72, 0.5], [0.9, 0.82], [0.9, 1.18], [0.78, 1.38],
      [0.6, 1.36], [0.5, 1.02], [0.38, 0.66],
    ], 0.4, 0, 0.07); // perisai kaki depan
    this.profile(B, M.redDk, [
      [0.34, 0.4], [0.62, 0.44], [0.72, 0.66], [0.5, 0.78], [0.3, 0.62],
    ], 0.44, 0, 0.05); // sayap bawah
    this.box(B, M.black, 0.24, 0.42, 0, 0.56, 0.06, 0.4); // dek kaki
    this.profile(B, M.red, [
      [-1.34, 0.86], [-1.18, 1.0], [-0.72, 1.07], [-0.1, 1.1], [0.3, 1.04],
      [0.38, 0.82], [0.18, 0.6], [-0.3, 0.52], [-0.85, 0.56], [-1.24, 0.68],
    ], 0.46, 0, 0.07); // bodi belakang menyempit ke ekor
    this.profile(B, M.red, [
      [-0.18, 0.92], [0.08, 1.12], [0.36, 1.1], [0.44, 0.92], [0.24, 0.78], [-0.08, 0.8],
    ], 0.42, 0, 0.06); // punuk tangki menyatu bodi
    // strip bodi: pita meruncing mengikuti lengkung bodi (bukan kotak)
    this.profile(B, M.cream, [
      [-1.16, 0.82], [-0.5, 0.92], [0.08, 0.94], [0.16, 0.9], [-0.42, 0.84], [-1.08, 0.76],
    ], 0.03, 0.245, 0.012);
    this.profile(B, M.cream, [
      [0.62, 0.62], [0.76, 0.95], [0.78, 1.24], [0.7, 1.26], [0.62, 0.95], [0.54, 0.66],
    ], 0.03, 0.225, 0.012);
    // jok tipis mengikuti bodi, ujung belakang terangkat (engsel S2)
    this.seatG.position.set(0.3, 1.12, 0); B.add(this.seatG);
    const seat = this.profile(this.seatG, M.seat, [
      [-1.5, 0.09], [-1.36, 0.13], [-0.7, 0.08], [-0.08, 0.06], [0.04, 0.02],
      [-0.04, -0.02], [-0.7, -0.01], [-1.38, 0.02],
    ], 0.34, 0, 0.035);
    seat.position.y = 0.02;
    this.box(B, M.chrome, -1.22, 1.02, 0, 0.3, 0.035, 0.34); // rak belakang
    this.box(B, M.red, -1.3, 0.92, 0, 0.07, 0.13, 0.2); // lampu belakang
    // stang, spion, lampu depan
    this.beam(B, M.steelDk, 0.8, 1.28, 0, 0.7, 1.46, 0, 0.04);
    this.add(B, new THREE.CylinderGeometry(0.028, 0.028, 0.72, 10), M.chrome, 0.68, 1.48, 0, Math.PI / 2);
    for (const dz of [-0.34, 0.34]) {
      this.add(B, new THREE.CylinderGeometry(0.045, 0.045, 0.17, 12), M.black, 0.68, 1.48, dz, Math.PI / 2);
      this.beam(B, M.steelDk, 0.68, 1.5, dz * 0.75, 0.6, 1.78, dz * 1.15, 0.016);
      this.sph(B, M.chrome, 0.58, 1.82, dz * 1.18, 0.05, 0.085, 0.11);
      this.sph(B, M.glass, 0.545, 1.82, dz * 1.18, 0.02, 0.07, 0.095);
    }
    this.cylZ(B, M.redDk, 0.88, 1.24, 0, 0.14, 0.16).rotation.set(0, 0, Math.PI / 2);
    const lamp = this.add(B, new THREE.CylinderGeometry(0.115, 0.13, 0.06, 24), M.lamp, 0.97, 1.24, 0, 0, 0, Math.PI / 2);
    lamp.castShadow = false;
    this.box(B, M.black, 0.74, 1.38, 0, 0.16, 0.1, 0.2); // panel spido
    // mesin tengah bawah
    this.box(B, M.engine, -0.02, 0.46, 0, 0.62, 0.42, 0.4);
    for (let i = 0; i < 5; i++) this.box(B, M.steelDk, 0.18, 0.58 + i * 0.075, 0, 0.34, 0.028, 0.44);
    this.cylZ(B, M.steel, -0.08, 0.44, 0.21, 0.17, 0.05);
    this.cylZ(B, M.steelDk, -0.08, 0.44, 0.245, 0.07, 0.03);
    this.sprocketSmall = this.sprocket(B, -0.3, 0.46, 0.3, 0.105, 12);
    // lengan ayun + sokbreker + knalpot
    for (const dz of [-0.13, 0.13]) this.beam(B, M.steelDk, -0.25, 0.46, dz, -1.08, 0.45, dz, 0.035);
    this.beam(B, M.red, -0.78, 0.98, 0.17, -1.02, 0.5, 0.17, 0.045);
    this.beam(B, M.chrome, -0.78, 0.98, 0.17, -0.9, 0.72, 0.17, 0.028);
    // knalpot di sisi kamera (z+) rendah, rantai tetap terbaca di atasnya
    this.beam(B, M.chrome, 0.24, 0.36, 0.16, -0.32, 0.27, 0.24, 0.038);
    const muff = this.add(B, new THREE.CapsuleGeometry(0.075, 0.52, 6, 14), M.chrome, -0.8, 0.29, 0.26, 0, 0, Math.PI / 2 - 0.05);
    muff.scale.z = 0.9;
    this.cylZ(B, M.black, -1.18, 0.32, 0.26, 0.042, 0.05).rotation.set(0, 0, Math.PI / 2);
    // standar samping berengsel: turun saat diam, terlipat saat jalan
    this.standG.position.set(-0.15, 0.34, 0.16); B.add(this.standG);
    this.beam(this.standG, M.steelDk, 0, 0, 0, -0.2, -0.32, 0.18, 0.025);
    this.box(this.standG, M.steelDk, -0.22, -0.335, 0.2, 0.14, 0.025, 0.09);
    // rantai: mata rantai kecil sepanjang jalur gir kecil -> gir besar
    const linkGeo = new THREE.BoxGeometry(0.055, 0.032, 0.02);
    for (let i = 0; i < 46; i++) {
      const l = this.add(B, linkGeo, i % 2 ? M.steelDk : M.steel, 0, 0, 0.3);
      this.chainLinks.push(l);
    }
    // --- S2: tangki terbuka + aliran bensin + udara ---
    B.add(this.fuelG);
    // tangki membulat di bawah jok terbuka, permukaan bensin terlihat
    const tank = this.add(this.fuelG, new THREE.CapsuleGeometry(0.155, 0.46, 6, 16), M.steelDk,
      -0.38, 1.2, 0, 0, 0, Math.PI / 2);
    tank.scale.set(1, 1, 1.25);
    this.sph(this.fuelG, M.fuel, -0.38, 1.325, 0, 0.34, 0.045, 0.17);
    this.cylZ(this.fuelG, M.black, -0.04, 1.4, 0, 0.075, 0.045).rotation.set(0.9, 0, 0.7); // tutup terbuka
    // selang + tetes bensin di sisi kamera, jelas mengalir ke mesin
    this.beam(this.fuelG, M.black, -0.08, 1.16, 0.24, 0.14, 0.78, 0.3, 0.022);
    for (let i = 0; i < 5; i++) {
      const d = this.sph(this.fuelG, M.fuel, 0, 0, 0.34, 0.032, 0.045, 0.032);
      d.castShadow = false; this.drops.push(d);
    }
    // kotak filter udara + saluran udara melengkung dari ruang bebas
    // di depan-atas menuju mesin; titik biru mengalir di dalam saluran,
    // tidak menempel di bodi
    const airbox = this.add(this.fuelG, new THREE.CapsuleGeometry(0.11, 0.16, 6, 14), M.black,
      0.34, 0.82, 0.3, 0, 0, 0.5);
    airbox.scale.z = 0.8;
    const airCurve = new THREE.CatmullRomCurve3([
      V(0.98, 1.62, 0.62), V(0.78, 1.34, 0.58), V(0.56, 1.06, 0.48), V(0.4, 0.9, 0.36),
    ]);
    const airTube = this.add(this.fuelG, new THREE.TubeGeometry(airCurve, 24, 0.034, 10),
      basic("#BFE3FF", { transparent: true, opacity: 0.28 }));
    airTube.castShadow = false;
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group(); this.fuelG.add(g);
      for (let j = 0; j < 4; j++)
        this.sph(g, M.blue, 0, 0, 0, 0.047, 0.047, 0.047).castShadow = false;
      g.userData.phase = i / 3;
      this.airArrows.push(g);
    }
    this.fuelG.userData.airCurve = airCurve;
  }
  private chainPoint(u: number) {
    // jalur rantai: gir kecil (-0.3,0.46,r.12) -> gir besar (-1.08,0.45,r.235)
    const pts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) pts.push([-0.3 - (0.78 * i) / 20, 0.46 + 0.12 + (0.235 - 0.12) * (i / 20)]);
    for (let i = 1; i <= 16; i++) { const a = Math.PI / 2 + (i / 16) * Math.PI; pts.push([-1.08 + Math.cos(a) * 0.235, 0.45 + Math.sin(a) * 0.235]); }
    for (let i = 1; i <= 20; i++) pts.push([-1.08 + (0.78 * i) / 20, 0.45 - 0.235 + (0.235 - 0.12) * (i / 20)]);
    for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; pts.push([-0.3 + Math.cos(a) * 0.12, 0.46 + Math.sin(a) * 0.12]); }
    const n = pts.length, idx = ((u % 1) + 1) % 1 * n, i0 = Math.floor(idx) % n, i1 = (i0 + 1) % n, t = idx - Math.floor(idx);
    return { x: pts[i0][0] + (pts[i1][0] - pts[i0][0]) * t, y: pts[i0][1] + (pts[i1][1] - pts[i0][1]) * t,
      a: Math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0]) };
  }

  // ---------- potongan melintang mesin raksasa ----------
  private buildEngineCut() {
    const M = this.M, G = this.engineCut;
    this.root.add(G);
    // blok silinder bersirip: dinding tipis, sirip pendingin menonjol
    // ke samping + depan seperti blok mesin motor sungguhan, ruang
    // bakar terbuka ke kamera (bukan kotak kulkas)
    for (const sx of [-1, 1]) {
      this.box(G, M.engine, sx * 0.47, 1.74, -0.1, 0.14, 1.18, 0.56);
      for (let i = 0; i < 7; i++)
        this.box(G, M.steelDk, sx * 0.55, 1.26 + i * 0.165, -0.08, 0.2, 0.04, 0.72);
    }
    // kepala silinder miring + tutup klep membulat
    const headBlk = this.profile(G, M.engine, [
      [-0.58, 2.3], [-0.4, 2.52], [0.3, 2.58], [0.58, 2.42], [0.54, 2.28], [-0.5, 2.24],
    ], 0.6, -0.08, 0.05);
    void headBlk;
    const valveCover = this.add(G, new THREE.CapsuleGeometry(0.1, 0.42, 6, 14), M.steel,
      -0.08, 2.58, -0.08, 0, 0, Math.PI / 2 - 0.1);
    valveCover.scale.z = 1.6;
    this.box(G, M.steelDk, 0, 1.1, -0.08, 1.08, 0.13, 0.6);
    this.box(G, M.black, 0, 1.78, -0.36, 0.82, 1.08, 0.06); // dinding belakang ruang bakar
    for (const sx of [-1, 1]) // baut kepala silinder
      this.cylZ(G, M.steelDk, sx * 0.46, 2.34, 0.26, 0.045, 0.05);
    // katup masuk/buang
    for (const sx of [-1, 1]) {
      this.beam(G, M.chrome, sx * 0.3, 2.42, 0.05, sx * 0.24, 2.2, 0.05, 0.035);
      this.add(G, new THREE.CylinderGeometry(0.11, 0.13, 0.05, 16), M.steel, sx * 0.23, 2.18, 0.05);
    }
    // busi kecil miring menembus kepala silinder + kabel
    const plug = new THREE.Group(); plug.position.set(0.3, 2.56, 0.14); plug.rotation.z = -0.55; G.add(plug);
    this.add(plug, new THREE.CylinderGeometry(0.04, 0.052, 0.24, 12), M.white, 0, 0.1, 0);
    this.add(plug, new THREE.CylinderGeometry(0.06, 0.06, 0.1, 6), M.steelDk, 0, -0.06, 0);
    this.add(plug, new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), M.copper, 0, -0.17, 0);
    this.beam(G, M.black, 0.42, 2.78, 0.14, 0.95, 3.02, -0.08, 0.032);
    // percik listrik kecil: zigzag kuning-putih dari ujung busi ke piston
    this.spark.position.set(0.16, 2.3, 0.3); G.add(this.spark);
    const zig: [number, number][] = [[0.05, 0.1], [-0.03, 0.02], [0.045, -0.05], [-0.02, -0.14]];
    for (let i = 1; i < zig.length; i++)
      this.beam(this.spark, M.spark, zig[i - 1][0], zig[i - 1][1], 0, zig[i][0], zig[i][1], 0, 0.013).castShadow = false;
    this.sph(this.spark, M.spark, 0.05, 0.1, 0, 0.026, 0.026, 0.026).castShadow = false;
    // api ledakan: semburan lidah api dari busi menyebar ke piston
    this.flame.position.set(0.05, 2.12, 0.1); G.add(this.flame);
    this.sph(this.flame, M.flameY, 0.08, 0.1, 0.04, 0.09, 0.07, 0.07).castShadow = false;
    for (let i = 0; i < 5; i++) {
      const a = -0.85 + i * 0.42; // menyebar ke bawah-kiri..bawah-kanan
      const len = 0.42 - Math.abs(i - 2) * 0.07;
      const cone = this.add(this.flame, new THREE.ConeGeometry(0.085 - Math.abs(i - 2) * 0.014, len, 12),
        i % 2 ? M.flameY : M.flameO,
        0.06 + Math.sin(a) * len * 0.42, 0.08 - Math.cos(a) * len * 0.42, 0.02,
        0, 0, Math.PI + a);
      cone.castShadow = false;
    }
    // piston (bergerak) + ring
    G.add(this.piston);
    this.add(this.piston, new THREE.CylinderGeometry(0.4, 0.4, 0.3, 28), M.piston, 0, 0, 0.02);
    for (let i = 0; i < 3; i++) this.torus(this.piston, M.steelDk, 0, 0.09 - i * 0.07, 0.02, 0.4, 0.018).rotation.x = Math.PI / 2;
    this.cylZ(this.piston, M.steelDk, 0, -0.08, 0.1, 0.07, 0.3);
    // bak engkol + poros engkol seperti engkol sepeda
    this.cylZ(G, M.engine, 0, 0.62, -0.14, 0.52, 0.34);
    this.torus(G, M.steelDk, 0, 0.62, 0.05, 0.52, 0.035);
    G.add(this.crank); this.crank.position.set(0, 0.62, 0.1);
    this.cylZ(this.crank, M.steelDk, 0, 0, 0, 0.11, 0.16);
    this.box(this.crank, M.orange, 0, -0.2, 0, 0.34, 0.42, 0.1); // bandul engkol
    this.cylZ(this.crank, M.chrome, 0, 0.3, 0.04, 0.065, 0.2); // pin engkol
    // panah putaran S4
    G.add(this.crankArrow); this.crankArrow.position.set(0, 0.62, 0.58);
    this.torus(this.crankArrow, M.blue, 0, 0, 0, 0.72, 0.04, 3.8, -0.3);
    this.add(this.crankArrow, new THREE.ConeGeometry(0.09, 0.22, 12), M.blue, 0.69, -0.2, 0, 0, 0, 2.86);
    // saluran masuk (kiri, titik campuran) + knalpot (kanan, asap)
    this.beam(G, M.steel, -0.95, 2.45, -0.05, -0.45, 2.32, -0.05, 0.11);
    for (let i = 0; i < 8; i++)
      this.sph(G, i % 2 ? M.fuel : M.blue, -0.88 + (i % 4) * 0.15, 2.44 - Math.floor(i / 4) * 0.1, 0.06, 0.04, 0.04, 0.04).castShadow = false;
    this.beam(G, M.chrome, 0.5, 2.3, -0.05, 1.05, 1.95, -0.05, 0.1);
    const muff = this.add(G, new THREE.CapsuleGeometry(0.17, 0.6, 6, 16), M.chrome, 1.02, 1.66, -0.05, 0, 0, 0.5);
    muff.scale.z = 0.85;
    for (let i = 0; i < 6; i++) {
      const s = this.sph(G, M.smoke, 1.55, 1.3, 0, 0.14, 0.12, 0.12);
      s.castShadow = false; this.smoke.push(s);
    }
    // dudukan mesin
    this.box(G, M.steelDk, -0.45, 0.14, -0.1, 0.12, 0.3, 0.5);
    this.box(G, M.steelDk, 0.45, 0.14, -0.1, 0.12, 0.3, 0.5);
  }

  // ---------- Si Penasaran kecil ----------
  // Si Penasaran sebagai MANUSIA LIDI (permintaan Sitran 2026-12-21):
  // kepala bulat sederhana, badan biru + lengan/kaki garis lidi hitam
  // tebal terbaca jelas, kaca pembesar sebagai penanda maskot.
  private buildSi(mode: "push" | "ride") {
    const M = this.M, g = new THREE.Group();
    const limb = (ax: number, ay: number, az: number, bx: number, by: number, bz: number,
      m: THREE.Material = M.black, r = 0.042) => {
      this.beam(g, m, ax, ay, az, bx, by, bz, r);
      this.sph(g, m, bx, by, bz, r, r, r); // sendi bulat di ujung lidi
    };
    const headAt = (x: number, y: number, tilt = 0) => {
      const head = new THREE.Group(); head.position.set(x, y, 0.02); head.rotation.z = tilt; g.add(head);
      this.sph(head, M.skin, 0, 0, 0, 0.175, 0.175, 0.16);
      this.torus(head, M.black, 0, 0, 0.1, 0.165, 0.02); // garis kepala lidi
      const hair = this.sph(head, M.hair, 0, 0.085, 0.01, 0.17, 0.1, 0.155);
      hair.scale.set(0.175, 0.095, 0.16);
      for (const dx of [-0.062, 0.062]) this.sph(head, M.black, dx, 0.01, 0.155, 0.02, 0.03, 0.014);
      this.torus(head, M.black, 0, -0.05, 0.155, 0.05, 0.011, Math.PI, Math.PI);
      for (const dx of [-0.11, 0.11]) this.sph(head, basic("#FFB3A0"), dx, -0.045, 0.13, 0.035, 0.025, 0.014);
      return head;
    };
    const magnifier = (x: number, y: number, z: number, r: number) => {
      this.torus(g, M.copper, x, y, z, r, 0.018);
      this.sph(g, M.glass, x, y, z, r * 0.92, r * 0.92, 0.012).castShadow = false;
      this.beam(g, M.trunk, x - r * 0.55, y - r * 0.8, z, x - r * 1.15, y - r * 1.55, z, 0.02);
    };
    if (mode === "push") {
      g.position.set(-1.45, 0.88, 0.34); g.rotation.z = -0.14; // badan condong mendorong
      headAt(0.14, 0.36, -0.15);
      limb(0.08, 0.18, 0, -0.06, -0.3, 0, M.batik, 0.075); // badan lidi biru tebal
      // lengan proporsional, tangan menempel di bodi belakang motor
      limb(0.05, 0.1, 0.07, 0.3, 0.02, 0.06, M.black, 0.04);
      limb(0.3, 0.02, 0.06, 0.47, -0.04, 0.03, M.black, 0.04);
      limb(0.05, 0.06, -0.07, 0.28, -0.06, -0.06, M.black, 0.04);
      limb(0.28, -0.06, -0.06, 0.45, -0.13, -0.03, M.black, 0.04);
      this.sph(g, M.skin, 0.49, -0.04, 0.03, 0.055, 0.055, 0.055);
      this.sph(g, M.skin, 0.47, -0.13, -0.03, 0.055, 0.055, 0.055);
      // kaki lidi melangkah, tetap di dalam frame
      limb(-0.06, -0.3, 0.06, 0.1, -0.58, 0.08);
      limb(0.1, -0.58, 0.08, 0.24, -0.86, 0.09);
      limb(-0.06, -0.3, -0.06, -0.3, -0.56, -0.07);
      limb(-0.3, -0.56, -0.07, -0.46, -0.82, -0.08);
      this.box(g, M.redDk, 0.3, -0.88, 0.09, 0.19, 0.06, 0.1);
      this.box(g, M.redDk, -0.42, -0.85, -0.08, 0.19, 0.06, 0.1);
      for (let i = 0; i < 4; i++) // keringat
        this.sph(g, M.blue, 0.36 + (i % 2) * 0.1, 0.5 - i * 0.12, 0.14, 0.026, 0.04, 0.026).castShadow = false;
      magnifier(0.02, -0.34, 0.16, 0.085); // kaca pembesar tergantung di pinggang
    } else {
      g.position.set(-0.68, 1.6, 0.08);
      headAt(0, 0.44);
      limb(0, 0.26, 0, -0.05, -0.24, 0, M.batik, 0.075); // badan lidi biru
      // satu tangan melambai
      limb(-0.02, 0.16, 0.05, -0.3, 0.36, 0.1);
      limb(-0.3, 0.36, 0.1, -0.38, 0.64, 0.12);
      this.sph(g, M.skin, -0.39, 0.68, 0.12, 0.055, 0.055, 0.055);
      for (let i = 0; i < 3; i++)
        this.beam(g, M.black, -0.39, 0.71, 0.12, -0.47 + i * 0.07, 0.83, 0.12, 0.013);
      // tangan lain memegang kaca pembesar
      limb(0, 0.14, 0.07, 0.26, -0.02, 0.14);
      this.sph(g, M.skin, 0.28, -0.03, 0.15, 0.052, 0.052, 0.052);
      magnifier(0.44, 0.06, 0.18, 0.12);
      // kaki lidi menekuk di boncengan
      limb(-0.05, -0.24, 0.1, 0.28, -0.36, 0.18);
      limb(0.28, -0.36, 0.18, 0.3, -0.74, 0.2);
      this.box(g, M.redDk, 0.36, -0.76, 0.2, 0.19, 0.06, 0.1);
      limb(-0.05, -0.24, -0.1, 0.24, -0.38, -0.16);
      limb(0.24, -0.38, -0.16, 0.26, -0.74, -0.18);
      this.box(g, M.redDk, 0.32, -0.76, -0.18, 0.19, 0.06, 0.1);
    }
    return g;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS;
    this.bike.visible = id !== 3 && id !== 4;
    this.engineCut.visible = id === 3 || id === 4;
    this.siPush.visible = id === 1;
    this.siRide.visible = id === 6;
    this.fuelG.visible = id === 2;
    this.speedLines.visible = id === 6;
    this.crankArrow.visible = id === 4;
    this.seatG.rotation.z = id === 2 ? 0.62 : 0;
    // awan melayang; latar bergerak di S6
    this.clouds.forEach((c, i) => { c.position.x = this.cloudBase[i] + 0.35 * Math.sin(t * 0.07 + i * 2.1); });
    this.bgMove.position.x = id === 6 ? -(((f - 1351) * 0.045) % 1.68) : 0;
    this.bike.position.y = id === 6 ? 0.02 * Math.sin(f * 0.55) : 0;
    this.bike.rotation.z = id === 1 ? 0.012 * Math.sin(f * 0.3) : 0;
    if (id === 1) this.siPush.position.x = -1.45 + 0.03 * Math.sin(f * 0.3);
    if (id === 6) this.siRide.position.y = 1.6 + 0.02 * Math.sin(f * 0.55 + 0.4);
    // standar: turun saat diam (S1/S2), terlipat saat roda berputar (S5/S6)
    this.standG.rotation.z = id >= 5 ? -1.02 : 0;
    // roda + rantai
    const spin = id === 6 ? -f * 0.32 : id === 5 ? -(f - 1095) * 0.16 : id === 1 ? -f * 0.02 : 0;
    this.wheelF.rotation.z = spin; this.wheelR.rotation.z = spin;
    this.sprocketSmall.rotation.z = spin * 2.1;
    const chainOff = id === 5 ? (f - 1095) * 0.004 : id === 6 ? f * 0.008 : 0;
    this.chainLinks.forEach((l, i) => {
      const p = this.chainPoint(i / this.chainLinks.length + chainOff);
      l.position.set(p.x, p.y, 0.3); l.rotation.z = p.a;
    });
    // S2 tetes bensin + panah udara berputar
    if (id === 2) {
      this.drops.forEach((d, i) => {
        const u = ((f * 0.02 + i / this.drops.length) % 1);
        d.position.set(-0.06 + u * 0.22, 1.24 - u * 0.44, 0.34);
        const dk = 0.7 + u * 0.7; d.scale.set(0.034 * dk, 0.048 * dk, 0.034 * dk);
      });
      const curve = this.fuelG.userData.airCurve as THREE.CatmullRomCurve3;
      this.airArrows.forEach((g) => {
        g.children.forEach((dot, j) => {
          const u = ((f * 0.014 + g.userData.phase + j * 0.045) % 1);
          dot.position.copy(curve.getPoint(u));
        });
      });
    }
    // S3/S4 siklus piston-engkol
    if (id === 3 || id === 4) {
      const ph = f * 0.42;
      const py = 1.62 + 0.17 * Math.cos(ph);
      this.piston.position.set(0, py, 0);
      this.crank.rotation.z = -ph;
      const pin = V(Math.sin(ph) * 0.3, 0.62 + Math.cos(ph) * 0.3, 0.14);
      const top = V(0, py - 0.08, 0.14);
      const d = top.clone().sub(pin), len = d.length();
      this.rod.position.copy(pin).addScaledVector(d, 0.5);
      this.rod.scale.set(1, len, 1);
      this.rod.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      const bang = Math.max(0, Math.cos(ph)) ** 3;
      const fs = id === 3 ? 0.35 + bang * 0.95 : 0.3 + bang * 0.45;
      this.flame.scale.set(fs, fs, fs);
      this.flame.visible = bang > 0.04;
      this.spark.visible = id === 3 && bang > 0.25;
      this.spark.rotation.z = f * 0.7;
      this.smoke.forEach((s, i) => {
        const u = ((f * 0.016 + i / this.smoke.length) % 1);
        s.position.set(1.18 + u * 0.55, 1.36 - u * 0.2 + Math.sin(u * 9 + i) * 0.05, 0.02);
        const sc = 0.55 + u * 1.5; s.scale.set(0.14 * sc, 0.12 * sc, 0.12 * sc);
      });
    }
    // kamera + cahaya + langit
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);
    const L = LIGHTS.day, K = LOOK.day;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 15); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 32; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    scene.fog = this.fog; scene.background = null;
    return focus;
  }
}
export { clamp01 };
