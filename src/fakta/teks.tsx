// Sistem teks Fakta Sehari-hari — library bersama (src/fakta/).
// Font display embed lokal di public/fonts/ (Poppins Bold + Noto Sans
// Display Black, keduanya lisensi bebas OFL), menggantikan Arial.
// Semua komponen parametrik lewat props agar dipakai ulang tiap video.
//
// ZONA AMAN SHORTS (dari screenshot upload menguap 2026-12-23, 921x2048):
// UI bawah (channel + Subscribe + judul/hashtag) mulai ±80% tinggi frame;
// tombol aksi kanan menempati x > 85% lebar, y 46–85%.
// Subtitle lama di ±84–95% tertutup. Aturan baru di frame 720x1280:
//   - subtitle: kotak x 36–596, tepi bawah <= 1000px (78,1%)
//   - hindari rel kanan x > 610 untuk teks penting pada y 590–1090
//   - hindari UI atas y < 110
import React from "react";
import { staticFile, delayRender, continueRender } from "remotion";

export const ZONA_AMAN = {
  lebar: 720,
  tinggi: 1280,
  subtitle: { x: 36, lebarMaks: 560, bawahMaks: 1000 },
  relKananX: 610,
  uiAtasY: 110,
  uiBawahY: 1030,
} as const;

let fontDimuat = false;
/** Muat font lokal sekali; render menunggu sampai font siap. */
export const useFontFakta = () => {
  const [handle] = React.useState(() => (fontDimuat ? null : delayRender("font-fakta")));
  React.useEffect(() => {
    if (fontDimuat || handle === null) return;
    const css = `
      @font-face { font-family: 'Poppins'; src: url('${staticFile("fonts/Poppins-Bold.ttf")}') format('truetype'); font-weight: 700; }
      @font-face { font-family: 'Noto Display'; src: url('${staticFile("fonts/NotoSansDisplay-Black.ttf")}') format('truetype'); font-weight: 900; }
    `;
    const el = document.createElement("style");
    el.textContent = css;
    document.head.appendChild(el);
    Promise.all([
      document.fonts.load("700 40px Poppins"),
      document.fonts.load("900 40px 'Noto Display'"),
    ]).then(() => {
      fontDimuat = true;
      continueRender(handle);
    });
  }, [handle]);
};

export const FONT_TEKS = "'Poppins', 'Noto Display', sans-serif";
export const FONT_JUDUL = "'Noto Display', 'Poppins', sans-serif";

/**
 * Subtitle chunk 1–3 kata UPPERCASE, keyword kuning, outline tebal.
 * Posisinya terkunci di zona aman; jangan digeser ke bawah 1000px.
 */
export const SubtitleChunk: React.FC<{
  kata: string[];
  /** indeks kata yang diwarnai kuning; -1 = tanpa keyword */
  keyword?: number;
  ukuran?: number;
  /** tepi bawah kotak subtitle (px dari atas frame); maks ZONA_AMAN.subtitle.bawahMaks */
  bawah?: number;
  pop?: number; // 0..1 kemajuan pop-in
}> = ({ kata, keyword = -1, ukuran = 44, bawah = 992, pop = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: ZONA_AMAN.subtitle.x,
      width: ZONA_AMAN.subtitle.lebarMaks,
      bottom: ZONA_AMAN.tinggi - Math.min(bawah, ZONA_AMAN.subtitle.bawahMaks),
      textAlign: "center",
      fontFamily: FONT_JUDUL,
      fontSize: ukuran,
      lineHeight: 1.12,
      letterSpacing: 0.5,
      transform: `scale(${0.86 + 0.14 * pop})`,
      transformOrigin: "bottom center",
    }}
  >
    {kata.map((k, i) => (
      <span
        key={i}
        style={{
          color: i === keyword ? "#ffd21f" : "#ffffff",
          WebkitTextStroke: "2px #1c1a17",
          textShadow: "0 4px 0 #1c1a17, 0 6px 14px rgba(0,0,0,0.45)",
          marginRight: i < kata.length - 1 ? 14 : 0,
        }}
      >
        {k.toUpperCase()}
      </span>
    ))}
  </div>
);

/** Pill label nama dengan pointer ke objek. Wajib untuk Si + lawan/objek utama. */
export const PillLabel: React.FC<{
  teks: string;
  x: number; y: number; // posisi pill (kiri-atas)
  keX: number; keY: number; // titik sasaran pointer (harus mendarat di objek)
  warna?: string;
}> = ({ teks, x, y, keX, keY, warna = "#f2762e" }) => (
  <>
    <svg width={720} height={1280} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <line x1={x + 70} y1={y + 52} x2={keX} y2={keY} stroke="#1c1a17" strokeWidth={9} strokeLinecap="round" />
      <line x1={x + 70} y1={y + 52} x2={keX} y2={keY} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
      <circle cx={keX} cy={keY} r={9} fill="#ffd21f" stroke="#1c1a17" strokeWidth={4} />
    </svg>
    <div
      style={{
        position: "absolute", left: x, top: y,
        background: warna, color: "#fff",
        fontFamily: FONT_TEKS, fontWeight: 700, fontSize: 30,
        padding: "8px 22px", borderRadius: 999,
        border: "4px solid #1c1a17",
        boxShadow: "0 5px 0 #1c1a17",
        whiteSpace: "nowrap",
      }}
    >
      {teks}
    </div>
  </>
);

/** Kartu angka: satu fakta satu kartu — angka raksasa + satuan + sumber kecil. */
export const KartuAngka: React.FC<{
  angka: string; satuan: string; keterangan: string; sumber?: string;
  x: number; y: number; lebar?: number; warna?: string;
}> = ({ angka, satuan, keterangan, sumber, x, y, lebar = 300, warna = "#123c6e" }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: lebar,
      background: "#fff8ec", border: "5px solid #1c1a17", borderRadius: 26,
      boxShadow: "0 8px 0 #1c1a17", padding: "18px 22px 14px",
      fontFamily: FONT_TEKS, color: "#1c1a17",
    }}
  >
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <span style={{ fontFamily: FONT_JUDUL, fontSize: 72, lineHeight: 1, color: warna }}>{angka}</span>
      <span style={{ fontSize: 25, fontWeight: 700 }}>{satuan}</span>
    </div>
    <div style={{ fontSize: 27, fontWeight: 700, lineHeight: 1.2, marginTop: 6 }}>{keterangan}</div>
    {sumber && <div style={{ fontSize: 19, opacity: 0.65, marginTop: 6 }}>{sumber}</div>}
  </div>
);

/**
 * Overlay UI Shorts untuk QA Fase 1/2: meniru posisi UI YouTube dari
 * screenshot upload nyata. Still uji wajib lolos dengan overlay ini
 * sebelum render penuh. Bukan untuk masuk video final.
 */
export const OverlayShortsQA: React.FC = () => {
  const tombol = (y: number, label: string, ikon: string) => (
    <div key={label} style={{ position: "absolute", right: 14, top: y, width: 84, textAlign: "center", color: "#fff", fontFamily: FONT_TEKS }}>
      <div style={{
        width: 62, height: 62, margin: "0 auto", borderRadius: "50%",
        background: "rgba(20,20,20,0.55)", fontSize: 30, lineHeight: "62px",
      }}>{ikon}</div>
      <div style={{ fontSize: 17, marginTop: 3, textShadow: "0 2px 6px rgba(0,0,0,0.8)" }}>{label}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* UI atas */}
      <div style={{ position: "absolute", top: 26, left: 28, color: "#fff", fontFamily: FONT_TEKS, fontSize: 34, fontWeight: 700, textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}>Shorts ▾</div>
      <div style={{ position: "absolute", top: 26, right: 28, color: "#fff", fontSize: 34, textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}>⌕&nbsp;&nbsp;⋮</div>
      {/* rel tombol kanan */}
      {tombol(620, "9", "♡")}
      {tombol(762, "1", "···")}
      {tombol(904, "Simpan", "⬇")}
      {/* UI bawah: channel + subscribe + judul — zona terlarang subtitle */}
      <div style={{ position: "absolute", left: 0, right: 0, top: ZONA_AMAN.uiBawahY, bottom: 0, background: "linear-gradient(transparent, rgba(0,0,0,0.55) 30%)" }} />
      <div style={{ position: "absolute", left: 26, top: 1064, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT_TEKS }}>
        <div style={{ width: 58, height: 58, borderRadius: "50%", background: "#f2762e", border: "3px solid #fff" }} />
        <div style={{ color: "#fff", fontSize: 29, fontWeight: 700, textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>@FaktaSehariHariID</div>
        <div style={{ background: "#fff", color: "#111", fontSize: 25, fontWeight: 700, padding: "9px 22px", borderRadius: 999 }}>Subscribe</div>
      </div>
      <div style={{ position: "absolute", left: 26, top: 1150, color: "#fff", fontFamily: FONT_TEKS, fontSize: 27, textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>
        <b>#animasi</b> judul video tampil di sini
      </div>
      {/* garis batas zona aman subtitle */}
      <div style={{ position: "absolute", left: 0, right: 0, top: ZONA_AMAN.subtitle.bawahMaks, borderTop: "3px dashed rgba(255,60,60,0.9)" }} />
      <div style={{ position: "absolute", left: 10, top: ZONA_AMAN.subtitle.bawahMaks + 6, color: "#ff5a5a", fontFamily: FONT_TEKS, fontSize: 19, fontWeight: 700 }}>
        batas bawah subtitle (1000px)
      </div>
    </div>
  );
};
