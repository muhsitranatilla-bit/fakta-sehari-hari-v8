// The living room as one three.js scene: wooden floor, cream walls, orange rug, blue sofa,
// window (the sun's way in), pictures, wall clock, bookshelf, plant and rattan pendant lamp,
// all built from code (Box/Cylinder/Sphere + Batch + lam/twoTone + ctex). No GLB, no kit.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
// The sun is FIXED (not camera-relative): it shines through the window in the back wall.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, lam } from "./build";
import { ctex, planksHD, beamHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, D0, camAt } from "./story";

// Fixed sun direction (toward the sun): in through the window in the back wall (z = -2),
// slightly from the left, high. Light travels (+0.35, -0.75, +0.55).
const SUN_DIR = V(-0.35, 0.75, -0.55).normalize();

const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));

// ---------------- painted textures (ctex, cached) ----------------
/** orange rug with a darker border */
const rugTex = () => ctex("roomRug", 512, 320, (g) => {
  g.fillStyle = "#E8892B"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#C96F1B"; g.fillRect(0, 0, 512, 18); g.fillRect(0, 302, 512, 18);
  g.fillRect(0, 0, 18, 320); g.fillRect(494, 0, 18, 320);
  g.fillStyle = "#F2A24E"; g.fillRect(28, 28, 456, 264);
  g.strokeStyle = "#C96F1B"; g.lineWidth = 4; g.strokeRect(48, 48, 416, 224);
});
/** sky seen through the window: blue gradient, sun, one cloud */
const windowSkyTex = () => ctex("roomWindowSky", 512, 384, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 384);
  gr.addColorStop(0, "#5E93D9"); gr.addColorStop(0.7, "#9CBFEA"); gr.addColorStop(1, "#CFE4F7");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#FFF3C4"; g.beginPath(); g.arc(380, 90, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#FFE9A8"; g.beginPath(); g.arc(380, 90, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.beginPath(); g.ellipse(140, 130, 70, 26, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(180, 112, 48, 22, 0, 0, Math.PI * 2); g.fill();
});
/** mountain picture: sky, sun, green mountains */
const mountainTex = () => ctex("roomPaintMountain", 256, 192, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 192);
  gr.addColorStop(0, "#7FB2E8"); gr.addColorStop(1, "#D8EAFB");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#FFF3C4"; g.beginPath(); g.arc(200, 40, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#4E9A51"; g.beginPath(); g.moveTo(0, 192); g.lineTo(70, 70); g.lineTo(150, 192); g.fill();
  g.fillStyle = "#3E7D4E"; g.beginPath(); g.moveTo(90, 192); g.lineTo(180, 55); g.lineTo(256, 192); g.fill();
  g.fillStyle = "#7CB87E"; g.beginPath(); g.moveTo(0, 192); g.lineTo(40, 140); g.lineTo(90, 192); g.fill();
});
/** pink picture: pink field, white circle */
const pinkTex = () => ctex("roomPaintPink", 256, 192, (g) => {
  g.fillStyle = "#F2A7C3"; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#FBDCE9"; g.beginPath(); g.arc(128, 96, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(128, 96, 44, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#E8899F"; g.beginPath(); g.arc(128, 96, 14, 0, Math.PI * 2); g.fill();
});

/** batik picture: cream field, blue diamond motif, orange centre (fills the bare wall between window and clock) */
const batikTex = () => ctex("roomPaintBatik", 256, 192, (g) => {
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
/** wall clock face: white, 12/3/6/9, hands at 10:08 (minute hand at 48 deg, clear of the "12") */
const clockTex = () => ctex("roomClock", 256, 256, (g) => {
  g.fillStyle = "#FDFBF6"; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#3A2E2A"; g.lineWidth = 3;
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2, r0 = m % 5 === 0 ? 108 : 116, r1 = 122;
    g.beginPath();
    g.moveTo(128 + r0 * Math.sin(a), 128 - r0 * Math.cos(a));
    g.lineTo(128 + r1 * Math.sin(a), 128 - r1 * Math.cos(a));
    g.stroke();
  }
  g.fillStyle = "#241726"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("12", 128, 36); g.fillText("3", 220, 130); g.fillText("6", 128, 222); g.fillText("9", 36, 130);
  const hand = (deg: number, len: number, w: number) => {
    const a = (deg * Math.PI) / 180;
    g.strokeStyle = "#241726"; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + len * Math.sin(a), 128 - len * Math.cos(a)); g.stroke();
  };
  hand(304, 58, 9); // hour hand: 10:08, just past the 10
  hand(48, 88, 6); // minute hand: 8 minutes, upper right, never crosses the "12"
  g.fillStyle = "#241726"; g.beginPath(); g.arc(128, 128, 7, 0, Math.PI * 2); g.fill();
});

type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  /** world idle (fase 3 — "something always moves", Harinesia: ombak/daun/cahaya):
   *  jarum detik jam, awan di jendela, dan lampu gantung. Semua digerakkan di update(). */
  private secondHand: THREE.Mesh; private bulbMat: THREE.MeshBasicMaterial; private cloud: THREE.Mesh;
  private fog = new THREE.Fog("#f5e9d0", 25, 300); // room is metres away: no visible fog indoors
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root, M: Mats = {};
    // ---- sky + light ----
    // sky: 5 colour stops by elevation, written as tone-map-inverted linear values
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
    // radius 50: inside the camera far plane (60); no sun disc / halo — this is an interior
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    // ---- room (static batch) ----
    const b = new Batch();
    M.floor = lam("roomFloor", () => ({ map: planksHD() }));
    M.wall = lam("roomWall", () => ({ color: "#F5E9D0" }));
    M.wallLeft = lam("roomWallLeft", () => ({ color: "#EFE0C2" }));
    M.base = lam("roomBase", () => ({ color: "#5A3B2A" }));
    M.rug = lam("roomRug", () => ({ map: rugTex() }));
    M.sofa = lam("roomSofa", () => ({ color: "#4A7EC2" }));
    M.sofaLight = lam("roomSofaLight", () => ({ color: "#5B8ED0" }));
    M.wood = lam("roomWood", () => ({ map: beamHD() }));
    M.curtain = lam("roomCurtain", () => ({ color: "#E8892B" }));
    M.rattan = lam("roomRattan", () => ({ color: "#C9A227", side: THREE.DoubleSide }));
    M.terra = lam("roomTerra", () => ({ color: "#B5651D" }));
    M.leaf = lam("roomLeaf", () => ({ color: "#3E7D4E" }));
    M.clockRim = lam("roomClockRim", () => ({ color: "#6B4226" }));
    const bookCols: [string, string][] = [["roomBookBlue", "#3F6FB5"], ["roomBookRed", "#D23B3B"], ["roomBookOrange", "#F08A2C"],
      ["roomBookGreen", "#2F8A4F"], ["roomBookPurple", "#7B5AC9"]];
    for (const [k, c] of bookCols) M[k] = lam(k, () => ({ color: c }));

    // floor: x -3.2..3.2, z -2..3.2, planks tiled every 2 m
    b.add(quad(V(-3.2, D0, 3.2), V(3.2, D0, 3.2), V(3.2, D0, -2), V(-3.2, D0, -2), 3.2, 2.6), M.floor);
    // back wall z = -2, built AROUND the window opening (x -2.6..-1.5, y 1.3..2.4) so the sun shines through it
    const wallZ = -2;
    b.add(quad(V(-3.2, 0, wallZ), V(-2.6, 0, wallZ), V(-2.6, 5.2, wallZ), V(-3.2, 5.2, wallZ)), M.wall);
    b.add(quad(V(-1.5, 0, wallZ), V(3.2, 0, wallZ), V(3.2, 5.2, wallZ), V(-1.5, 5.2, wallZ)), M.wall);
    b.add(quad(V(-2.6, 0, wallZ), V(-1.5, 0, wallZ), V(-1.5, 1.3, wallZ), V(-2.6, 1.3, wallZ)), M.wall);
    b.add(quad(V(-2.6, 2.4, wallZ), V(-1.5, 2.4, wallZ), V(-1.5, 5.2, wallZ), V(-2.6, 5.2, wallZ)), M.wall);
    // left wall x = -3.2, facing +x
    b.add(quad(V(-3.2, 0, 3.2), V(-3.2, 0, -2), V(-3.2, 5.2, -2), V(-3.2, 5.2, 3.2)), M.wallLeft);
    // baseboards, dark brown, thin
    b.add(boxGeo(V(-3.2, 0, -2), V(3.2, 0.09, -1.96)), M.base);
    b.add(boxGeo(V(-3.2, 0, -2), V(-3.16, 0.09, 3.2)), M.base);
    // rug: flat, y = 0.012, x -1.3..1.3, z -0.1..1.5
    b.add(quad(V(-1.3, 0.012, 1.5), V(1.3, 0.012, 1.5), V(1.3, 0.012, -0.1), V(-1.3, 0.012, -0.1)), M.rug);

    // sofa BLUE, plain — NO pillows behind the heads (v7 lesson). Seat, backrest, two armrests, two seat cushions.
    b.add(boxGeo(V(-1.35, 0.35, -1.75), V(1.35, 0.55, -1.15)), M.sofa); // seat base
    b.add(boxGeo(V(-1.35, 0.55, -1.75), V(1.35, 1.05, -1.5)), M.sofa); // backrest
    b.add(boxGeo(V(-1.55, 0.35, -1.75), V(-1.35, 0.8, -1.15)), M.sofa); // left armrest
    b.add(boxGeo(V(1.35, 0.35, -1.75), V(1.55, 0.8, -1.15)), M.sofa); // right armrest
    b.add(boxGeo(V(-1.32, 0.55, -1.7), V(-0.03, 0.63, -1.18)), M.sofaLight); // left cushion
    b.add(boxGeo(V(0.03, 0.55, -1.7), V(1.32, 0.63, -1.18)), M.sofaLight); // right cushion

    // window: frame + mullions proud of the wall, orange curtains both sides, rod above
    b.add(boxGeo(V(-2.66, 1.3, -2), V(-2.6, 2.4, -1.94)), M.wood); // left jamb
    b.add(boxGeo(V(-1.5, 1.3, -2), V(-1.44, 2.4, -1.94)), M.wood); // right jamb
    b.add(boxGeo(V(-2.66, 2.34, -2), V(-1.44, 2.4, -1.94)), M.wood); // top
    b.add(boxGeo(V(-2.66, 1.3, -2), V(-1.44, 1.36, -1.94)), M.wood); // sill
    b.add(boxGeo(V(-2.08, 1.36, -2), V(-2.02, 2.34, -1.94)), M.wood); // vertical mullion
    b.add(boxGeo(V(-2.6, 1.82, -2), V(-1.5, 1.88, -1.94)), M.wood); // horizontal mullion
    b.add(boxGeo(V(-2.78, 1.15, -1.97), V(-2.58, 2.5, -1.88)), M.curtain); // left curtain
    b.add(boxGeo(V(-1.52, 1.15, -1.97), V(-1.32, 2.5, -1.88)), M.curtain); // right curtain
    const rod = new THREE.CylinderGeometry(0.02, 0.02, 1.7, 8); rod.rotateZ(Math.PI / 2);
    b.add(rod, M.clockRim, M4(-2.05, 2.52, -1.92));

    // mountain picture frame (x 0.55..1.25, y 1.85..2.35) — clear of the pendant lamp at x = 1.9
    b.add(boxGeo(V(0.5, 1.8, -2), V(1.3, 1.85, -1.94)), M.wood);
    b.add(boxGeo(V(0.5, 2.35, -2), V(1.3, 2.4, -1.94)), M.wood);
    b.add(boxGeo(V(0.5, 1.85, -2), V(0.55, 2.35, -1.94)), M.wood);
    b.add(boxGeo(V(1.25, 1.85, -2), V(1.3, 2.35, -1.94)), M.wood);
    // pink picture frame (x 2.0..2.5, y 1.8..2.2)
    b.add(boxGeo(V(1.95, 1.75, -2), V(2.55, 1.8, -1.94)), M.wood);
    b.add(boxGeo(V(1.95, 2.2, -2), V(2.55, 2.25, -1.94)), M.wood);
    b.add(boxGeo(V(1.95, 1.8, -2), V(2.0, 2.2, -1.94)), M.wood);
    b.add(boxGeo(V(2.5, 1.8, -2), V(2.55, 2.2, -1.94)), M.wood);

    // wall clock: brown rim cylinder + face circle in front of it, at (-0.1, 2.15, -1.98)
    const rim = new THREE.CylinderGeometry(0.32, 0.32, 0.05, 32); rim.rotateX(Math.PI / 2);
    b.add(rim, M.clockRim, M4(-0.1, 2.15, -1.98));

    // bookshelf on the left wall: x -3.05..-2.75, z -1.3..-0.1, y 0..2.0 — frame + 3 shelves + books + small plant
    b.add(boxGeo(V(-3.05, 0, -1.3), V(-3.0, 2.0, -0.1)), M.wood); // back side panel (against wall)
    b.add(boxGeo(V(-2.8, 0, -1.3), V(-2.75, 2.0, -0.1)), M.wood); // front side panel
    for (const y of [0.02, 0.66, 1.31, 1.96])
      b.add(boxGeo(V(-3.05, y, -1.3), V(-2.75, y + 0.04, -0.1)), M.wood);
    // books: [shelfTopY, zStart, widths/heights...] — spines face +x, arranged along z
    const shelves: { y: number; z0: number; books: [number, number][] }[] = [
      { y: 0.06, z0: -1.26, books: [[0.08, 0.34], [0.06, 0.3], [0.09, 0.36], [0.07, 0.28], [0.08, 0.33], [0.06, 0.3], [0.09, 0.35], [0.07, 0.29]] },
      { y: 0.7, z0: -1.26, books: [[0.08, 0.32], [0.07, 0.36], [0.09, 0.3], [0.06, 0.34], [0.08, 0.31]] },
      { y: 1.35, z0: -1.26, books: [[0.07, 0.3], [0.09, 0.35], [0.06, 0.28], [0.08, 0.33], [0.07, 0.31], [0.09, 0.36], [0.06, 0.29]] },
    ];
    shelves.forEach((sh, si) => {
      let z = sh.z0;
      sh.books.forEach(([w, h], bi) => {
        b.add(boxGeo(V(-3.0, sh.y, z), V(-2.82, sh.y + h, z + w)), M[bookCols[(si * 2 + bi) % bookCols.length][0]]);
        z += w + 0.015;
      });
    });
    // small plant on the middle shelf (shelf top y = 0.7, at z ~ -0.45)
    const miniPot = new THREE.CylinderGeometry(0.05, 0.04, 0.08, 10);
    b.add(miniPot, M.terra, M4(-2.91, 0.74, -0.45));
    const miniLeaf = new THREE.SphereGeometry(1, 10, 8);
    b.add(miniLeaf, M.leaf, M4(-2.91, 0.83, -0.45, 0, 0, 0, 0.07, 0.07, 0.07));

    // floor plant: terracotta pot at (2.55, 0..0.35, -1.5), 5 leaves, all x < 3.0
    const pot = new THREE.CylinderGeometry(0.16, 0.12, 0.35, 16);
    b.add(pot, M.terra, M4(2.55, 0.175, -1.5));
    const leafGeo = new THREE.SphereGeometry(1, 12, 10);
    const leaves: [number, number, number, number, number, number][] = [
      // dx, dz, height, tiltX, tiltZ, width
      [0, 0, 0.9, 0, 0, 0.11], [-0.16, 0.08, 0.7, 0.25, -0.5, 0.1], [0.16, -0.06, 0.75, -0.2, 0.55, 0.1],
      [-0.08, -0.16, 0.6, 0.45, -0.25, 0.09], [0.1, 0.14, 0.55, -0.4, 0.3, 0.09],
    ];
    for (const [dx, dz, h, rx, rz, w] of leaves)
      b.add(leafGeo, M.leaf, M4(2.55 + dx, 0.35 + h / 2, -1.5 + dz, rx, 0, rz, w, h / 2, w * 0.55));

    // rattan pendant lamp at (1.9, z = -0.9): cord y 2.8..2.25, cone shade y 2.0..2.25, bulb inside
    const cord = new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8);
    b.add(cord, M.clockRim, M4(1.9, 2.525, -0.9));
    const shade = new THREE.ConeGeometry(0.35, 0.25, 24, 1, true);
    b.add(shade, M.rattan, M4(1.9, 2.125, -0.9));
    b.build(R);

    // unlit painted faces (MeshBasicMaterial): window sky, pictures, clock face, lamp bulb
    const basic = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), basic(windowSkyTex()));
    glass.position.set(-2.05, 1.85, -1.99); glass.layers.set(NOINK); R.add(glass);
    const mountain = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), basic(mountainTex()));
    mountain.position.set(0.9, 2.1, -1.99); mountain.layers.set(NOINK); R.add(mountain);
    const pink = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), basic(pinkTex()));
    pink.position.set(2.25, 2.0, -1.99); pink.layers.set(NOINK); R.add(pink);
    // batik picture frame (x -1.2..-0.5, y 1.9..2.35) — fills the bare wall between window and clock
    b.add(boxGeo(V(-1.25, 1.85, -2), V(-0.45, 1.9, -1.94)), M.wood);
    b.add(boxGeo(V(-1.25, 2.35, -2), V(-0.45, 2.4, -1.94)), M.wood);
    b.add(boxGeo(V(-1.25, 1.9, -2), V(-1.2, 2.35, -1.94)), M.wood);
    b.add(boxGeo(V(-0.5, 1.9, -2), V(-0.45, 2.35, -1.94)), M.wood);
    const batik = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), basic(batikTex()));
    batik.position.set(-0.85, 2.12, -1.99); batik.layers.set(NOINK); R.add(batik);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), basic(clockTex()));
    face.position.set(-0.1, 2.15, -1.945); face.layers.set(NOINK); R.add(face);
    // second hand: thin dark box pivoting at the clock centre, 1 rev/min (visible time passing)
    const handGeo = new THREE.BoxGeometry(0.012, 0.24, 0.004);
    handGeo.translate(0, 0.09, 0);
    this.secondHand = new THREE.Mesh(handGeo, new THREE.MeshBasicMaterial({ color: "#D23B3B" }));
    this.secondHand.position.set(-0.1, 2.15, -1.938); this.secondHand.layers.set(NOINK); R.add(this.secondHand);
    // drifting cloud seen through the window (in front of the glass, behind the mullions)
    const cloudGeo = new THREE.CircleGeometry(0.16, 24); cloudGeo.scale(1.7, 0.55, 1);
    this.cloud = new THREE.Mesh(cloudGeo, new THREE.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.95 }));
    this.cloud.position.set(-2.05, 2.0, -1.96); this.cloud.layers.set(NOINK); R.add(this.cloud);
    this.bulbMat = new THREE.MeshBasicMaterial({ color: "#FFE9A8" });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), this.bulbMat);
    bulb.position.set(1.9, 2.02, -0.9); bulb.layers.set(NOINK); R.add(bulb);
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS;
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 60; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK); // sky and unlit painted faces live on the no-ink layer but are still rendered
    // ---- light rig: fixed sun through the window, two-tone uniforms, shadow fit ----
    const L = LIGHTS["day"], K = LOOK["day"];
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 15); this.sun.target.position.copy(focus);
    // sun drift: cahaya matahari bergeser pelan (±0,15 m, ~1 menit) — bayangan dan
    // bidang terang di lantai ikut "bernapas" pelan, seperti cahaya lewat jendela
    this.sun.position.x += 0.15 * Math.sin(t * 0.1);
    this.sun.position.y += 0.1 * Math.sin(t * 0.07 + 1);
    // world idle: jarum detik, awan lewat jendela, lampu berdenyut pelan
    this.secondHand.rotation.z = -t * (2 * Math.PI / 60);
    this.cloud.position.x = -2.05 + 0.22 * Math.sin(t * 0.12);
    this.cloud.position.y = 2.0 + 0.03 * Math.sin(t * 0.09);
    const bk = 0.94 + 0.06 * Math.sin(t * 0.8);
    this.bulbMat.color.setRGB(1.0 * bk, 0.91 * bk, 0.66 * bk);
    const sc = this.sun.shadow.camera;
    sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 30; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    this.fill.intensity = 0; // not used by the two-tone shading
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog (colour = horizon colour), sun disc + halo OFF (interior) ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    scene.fog = this.fog; scene.background = null;
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = false; // day: soft contact blobs instead (CHAR agent)
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
