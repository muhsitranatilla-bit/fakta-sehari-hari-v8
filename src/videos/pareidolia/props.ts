// Benda-benda berwajah untuk video 02 (pareidolia), digambar dengan Pen API yang
// sama seperti karakter (toon.ts) supaya gaya garis/shading konsisten.
// Tiap benda adalah kartu datar di adegan 3D (lihat cast.ts/world.ts).
// Fitur wajah dibuat besar dan terbaca: mata dengan pupil + kedip (lid 0..1),
// mulut senyum/cemberut, alis untuk mobil marah.
import { Pen, INK, shade, mul } from "./toon";

type P2 = [number, number];
const NAVY = "#0F2A44";
const ORANGE = "#FF8A00";
const CREAM = "#FFF3E0";
const YELLOW = "#FFC53D";
const SH: [number, number, number] = [0.78, 0.78, 0.84];

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const)
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(((a + (90 * i) / n) * Math.PI) / 180), cy + r * Math.sin(((a + (90 * i) / n) * Math.PI) / 180)]);
  return pts;
};

/** mata kartun: putih mata + pupil (look -1..1) + highlight; lid 0 terbuka, 0.5 setengah, 1 tertutup (garis melengkung) */
const eye = (p: Pen, cx: number, cy: number, rx: number, ry: number, lid: number, look: number, lidCol: string) => {
  if (lid >= 1) {
    p.arc(cx, cy - ry * 0.25, rx * 0.95, ry * 0.75, 15, 165, Math.max(4, rx * 0.16));
    return;
  }
  p.ell(cx, cy, rx, ry, "#FFFFFF", Math.max(3, rx * 0.14));
  const px = cx + look * rx * 0.38;
  p.ell(px, cy + ry * 0.08, rx * 0.46, ry * 0.52, INK, 0);
  p.dot(px - rx * 0.16, cy - ry * 0.18, rx * 0.15, "#FFFFFF");
  if (lid > 0) {
    // kelopak turun menutup separuh atas mata
    p.clip(rrect(cx - rx - 4, cy - ry - 4, cx + rx + 4, cy + ry * 0.1, 6), () =>
      p.ell(cx, cy, rx, ry, lidCol, 0));
    p.stroke([[cx - rx, cy + ry * 0.1], [cx + rx, cy + ry * 0.1]], Math.max(3, rx * 0.14));
  }
};

/** mulut senyum: busur tebal; k = lebar relatif */
const smile = (p: Pen, cx: number, cy: number, rx: number, ry: number, w: number, col = INK) =>
  p.arc(cx, cy - ry, rx, ry, 18, 162, w, col);
const frown = (p: Pen, cx: number, cy: number, rx: number, ry: number, w: number, col = INK) =>
  p.arc(cx, cy + ry, rx, ry, 198, 342, w, col);

// ---------------- stop kontak (design 600x600) ----------------
export type OutletOpts = { lid?: number; look?: number };
export const drawOutlet = (p: Pen, o: OutletOpts = {}) => {
  const lid = o.lid ?? 0, look = o.look ?? 0;
  p.ol = 11;
  // bayangan lembut di dinding (offset kanan-bawah)
  p.poly(rrect(86, 76, 526, 536, 64), "rgba(60,40,20,0.18)", 0);
  // plat stop kontak krem
  const plate = rrect(70, 60, 510, 520, 64);
  p.gradFill(plate, "#FFF9EE", mul("#FFF9EE", SH), -2.1);
  p.poly(plate, null, 11);
  // ring dalam (cekungan soket)
  p.poly(rrect(112, 102, 468, 478, 48), null, 5);
  // dua lubang soket = mata besar
  for (const side of [-1, 1]) {
    const cx = 290 + side * 92;
    p.ell(cx, 215, 62, 62, "#E9DCC4", 6); // ring soket
    eye(p, cx, 215, 46, 50, lid, look, "#FFF9EE");
  }
  // lubang ground kecil di tengah (hidung)
  p.ell(290, 300, 13, 17, "#C9B892", 4);
  // saklar oranye = mulut tersenyum
  const sw = rrect(196, 352, 384, 452, 26);
  p.gradFill(sw, ORANGE, shade(ORANGE, 0.8), -2.1);
  p.poly(sw, null, 9);
  smile(p, 290, 418, 58, 30, 11, "#FFFFFF");
  // sekrup di sudut-sudut plat
  for (const [sx, sy] of [[104, 94], [476, 94], [104, 486], [476, 486]] as const) {
    p.ell(sx, sy, 13, 13, "#D8C9A8", 4);
    p.stroke([[sx - 8, sy], [sx + 8, sy]], 4, "#8A7A55");
  }
};

// ---------------- mobil depan (design 800x520) ----------------
export type CarOpts = { lid?: number; look?: number; mood?: "smile" | "angry"; body?: string };
export const drawCar = (p: Pen, o: CarOpts = {}) => {
  const lid = o.lid ?? 0, look = o.look ?? 0, angry = o.mood === "angry";
  const body = o.body ?? ORANGE;
  p.ol = 11;
  // bayangan tanah
  p.ell(400, 488, 330, 26, "rgba(40,50,30,0.25)", 0);
  // roda (di belakang bodi bawah)
  for (const side of [-1, 1]) {
    const wx = 400 + side * 255;
    p.ell(wx, 438, 62, 62, "#2B2B33", 8);
    p.ell(wx, 438, 30, 30, "#C9CED6", 5);
    p.dot(wx, 438, 9, "#5A6270");
  }
  // kabin + kaca depan
  const cabin = rrect(168, 62, 632, 268, 70);
  p.gradFill(cabin, body, mul(body, SH), -2.1);
  p.poly(cabin, null, 11);
  const glass = rrect(204, 92, 596, 240, 48);
  p.gradFill(glass, "#BFE0F5", mul("#BFE0F5", [0.8, 0.86, 0.95]), -2.1);
  p.poly(glass, null, 8);
  // pilar tengah kaca + kilau
  p.stroke([[400, 96], [400, 238]], 10, shade(body, 0.85));
  p.stroke([[252, 210], [330, 116]], 14, "rgba(255,255,255,0.55)");
  p.stroke([[300, 222], [356, 150]], 9, "rgba(255,255,255,0.4)");
  // spion
  for (const side of [-1, 1]) {
    const mx = 400 + side * 262;
    p.poly(rrect(mx - 34, 196, mx + 34, 246, 16), shade(body, 0.9), 8);
  }
  // bodi bawah
  const lower = rrect(70, 238, 730, 452, 56);
  p.gradFill(lower, body, mul(body, SH), -2.1);
  p.poly(lower, null, 11);
  // lampu depan = mata
  for (const side of [-1, 1]) {
    const cx = 400 + side * 205;
    p.ell(cx, 322, 66, 58, "#FFE9A8", 8); // rumah lampu
    eye(p, cx, 322, 42, 44, lid, look, "#FFE9A8");
    if (angry) {
      // alis marah tebal tepat di atas lampu, miring turun ke tengah
      const inner: P2 = [cx - side * 54, 284], outer: P2 = [cx + side * 60, 250];
      p.stroke([outer, inner], 23);
    }
  }
  // grill = mulut (senyum / cemberut) dengan sirip vertikal mengikuti busur
  const gy = angry ? 420 : 392;
  if (angry) frown(p, 400, gy, 118, 44, 15); else smile(p, 400, gy + 26, 118, 46, 15);
  for (const gx of [-72, -36, 0, 36, 72]) {
    const t = gx / 118, drop = (angry ? -1 : 1) * 40 * (1 - t * t);
    p.stroke([[400 + gx, gy - 6 + (angry ? 0 : 14) + drop * 0.55], [400 + gx, gy + 16 + (angry ? 0 : 14) + drop * 0.55]], 7, shade(body, 0.62));
  }
  // plat nomor
  p.poly(rrect(336, 432, 464, 472, 10), "#FFFFFF", 6);
  p.dot(376, 452, 7, NAVY); p.dot(400, 452, 7, NAVY); p.dot(424, 452, 7, NAVY);
};

// ---------------- rumah (design 700x700) ----------------
export type HouseOpts = { lid?: number; look?: number };
export const drawHouse = (p: Pen, o: HouseOpts = {}) => {
  const lid = o.lid ?? 0, look = o.look ?? 0;
  p.ol = 11;
  p.ell(350, 668, 300, 24, "rgba(40,50,30,0.22)", 0);
  // cerobong
  p.poly(rrect(478, 66, 546, 190, 8), "#B5651D", 9);
  p.poly(rrect(466, 52, 558, 84, 8), "#8A4A14", 8);
  // dinding
  const wall = rrect(110, 268, 590, 652, 14);
  p.gradFill(wall, CREAM, mul(CREAM, SH), -2.1);
  p.poly(wall, null, 11);
  // atap segitiga lebar
  const roof: P2[] = [[58, 292], [350, 78], [642, 292], [586, 292], [350, 140], [114, 292]];
  p.gradFill(roof, "#C9562E", mul("#C9562E", SH), -2.1);
  p.poly(roof, null, 11);
  // genteng: garis-garis mengikuti atap
  for (const t of [0.3, 0.55, 0.8]) {
    const y = 292 - t * 200, hw = 292 * (1 - t) + 40;
    p.stroke([[350 - hw, y], [350 + hw, y]], 5, shade("#C9562E", 0.78));
  }
  // dua jendela = mata (kusen + kaca + pupil)
  for (const side of [-1, 1]) {
    const cx = 350 + side * 138;
    p.poly(rrect(cx - 74, 330, cx + 74, 478, 18), "#8A5A2B", 9); // kusen kayu
    p.poly(rrect(cx - 58, 346, cx + 58, 462, 12), "#BFE0F5", 5); // kaca
    eye(p, cx, 404, 40, 44, lid, look, "#BFE0F5");
    // tirai atas = kelopak/alis
    p.poly([[cx - 58, 346], [cx + 58, 346], [cx + 58, 372], [cx - 58, 372]], ORANGE, 4);
  }
  // pintu = mulut tersenyum
  const door = rrect(268, 478, 432, 652, 22);
  p.gradFill(door, "#8A5A2B", mul("#8A5A2B", SH), -2.1);
  p.poly(door, null, 10);
  smile(p, 350, 566, 56, 32, 12, "#FFE9C9");
  p.dot(408, 600, 9, YELLOW); // gagang pintu
  // semak di kaki rumah
  for (const [bx, br] of [[128, 52], [196, 40], [512, 44], [578, 54]] as const) {
    p.ell(bx, 646, br, br * 0.62, "#4E9A51", 8);
    p.dot(bx - br * 0.3, 630, 7, "#E86E78"); p.dot(bx + br * 0.35, 640, 6, YELLOW);
  }
};

// ---------------- awan mengantuk (design 700x360) ----------------
export type CloudOpts = { lid?: number };
export const drawCloud = (p: Pen, o: CloudOpts = {}) => {
  p.ol = 10;
  const blobs: [number, number, number][] = [[170, 230, 95], [290, 165, 125], [430, 175, 110], [540, 235, 82], [350, 250, 105]];
  for (const [x, y, r] of blobs) p.ell(x, y, r, r * 0.78, "#FFFFFF", 0);
  p.ell(350, 282, 265, 52, "#FFFFFF", 0);
  // garis bawah awan (outline parsial supaya tidak kaku)
  p.arc(350, 238, 258, 62, 18, 162, 9, shade("#BFD9EE", 0.92));
  // mata mengantuk: busur tertutup + bulu mata kecil
  for (const side of [-1, 1]) {
    const cx = 350 + side * 78;
    p.arc(cx, 196, 34, 24, 15, 165, 9);
    p.stroke([[cx + side * 32, 210], [cx + side * 44, 222]], 6);
  }
  // mulut menguap kecil
  p.ell(350, 252, 17, 21, "#8A5A6B", 5);
  p.ell(350, 260, 10, 8, "#E86E78", 0);
  // pipi merah muda tipis
  p.ell(232, 246, 26, 15, "rgba(242,167,195,0.65)", 0);
  p.ell(468, 246, 26, 15, "rgba(242,167,195,0.65)", 0);
};

// ---------------- emotikon ":)" (design 520x520) ----------------
export const drawEmoticon = (p: Pen) => {
  p.ol = 11;
  p.ell(266, 276, 228, 228, "rgba(60,40,20,0.16)", 0); // bayangan offset
  const face: P2[] = [];
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    face.push([260 + 224 * Math.cos(a), 260 + 224 * Math.sin(a)]);
  }
  p.gradFill(face, YELLOW, mul(YELLOW, [0.92, 0.82, 0.6]), -2.1);
  p.poly(face, null, 11);
  // dua titik mata ":" dan senyum ")"
  p.dot(178, 208, 21, NAVY);
  p.dot(342, 208, 21, NAVY);
  smile(p, 260, 322, 104, 72, 21, NAVY);
  p.ell(138, 312, 30, 18, "rgba(255,138,0,0.5)", 0);
  p.ell(382, 312, 30, 18, "rgba(255,138,0,0.5)", 0);
};
