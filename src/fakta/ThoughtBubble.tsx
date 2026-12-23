// Thought-bubble per beat — library bersama Fakta Sehari-hari (src/fakta/).
// Pengganti kartu slide statis (audit 2026-12-23: slide 12-19 dtk membunuh
// retensi). Bubble di samping kepala Si, ekor gelembung ke kepala, isi
// diagram/ikon BERTAMBAH satu elemen per beat narasi lewat <Beat> — tidak
// tampil sekaligus. Aturan pakai di KATALOG-ASET.md: maks 4 dtk setup sama
// tanpa elemen/aksi baru, scene penjelasan maks 8 dtk sebelum ganti sudut.
//
// Perbaikan audit ikon-gerak 2026-12-23:
// - Ukuran bubble MENGIKUTI ISI yang sudah muncul: beat pertama satu ikon
//   = bubble kecil pas mengisi ikon itu (bukan bubble raksasa 60% kosong),
//   lalu bubble TUMBUH beranimasi setiap beat baru masuk.
// - Ikon diperbesar saat isi masih sedikit supaya mengisi bubble.
// - Bentuk awan pikiran organik SATU outline (bukan telur outline ganda).
// - Label Beat default MATI (tidak mengulang yang sudah jelas dari ikon);
//   nyalakan hanya bila label menambah informasi (tampilLabel).
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const INK = "#26221f";

interface Kotak {
  x: number;
  y: number;
  lebar: number;
  tinggi: number;
}

interface InfoBeat {
  mulai: number;
  x: number;
  y: number;
  lebarIsi: number;
  tinggiIsi: number;
}

/** Perkiraan ukuran isi Beat dari props anaknya (ikon: prop size). */
const ukuranIsi = (anak: React.ReactNode): [number, number] => {
  const el = React.Children.toArray(anak)[0];
  if (React.isValidElement(el)) {
    const props = el.props as { size?: number; style?: React.CSSProperties };
    if (typeof props.size === "number") return [props.size, props.size];
    const font = props.style?.fontSize;
    if (typeof font === "number") return [font * 2.8, font * 1.35];
  }
  return [120, 120];
};

/** Skala isi menurut jumlah beat aktif: sedikit isi = ikon besar mengisi. */
const skalaUntuk = (jumlahAktif: number): number =>
  jumlahAktif <= 1 ? 1.35 : jumlahAktif === 2 ? 1.18 : 1.06;

/** Kotak bubble yang pas membungkus beat-beat aktif pada skala tertentu. */
const kotakUntuk = (beats: InfoBeat[], skala: number, kotakMaks: Kotak): Kotak => {
  if (beats.length === 0) {
    const lebar = 190;
    const tinggi = 170;
    return {
      x: kotakMaks.x + kotakMaks.lebar / 2 - lebar / 2,
      y: kotakMaks.y + kotakMaks.tinggi / 2 - tinggi / 2,
      lebar,
      tinggi,
    };
  }
  const padX = 36;
  const padY = 32;
  let minX = Infinity;
  let minY = Infinity;
  let maksX = -Infinity;
  let maksY = -Infinity;
  for (const b of beats) {
    const hw = (b.lebarIsi * skala) / 2;
    const hh = (b.tinggiIsi * skala) / 2;
    minX = Math.min(minX, kotakMaks.x + b.x - hw);
    maksX = Math.max(maksX, kotakMaks.x + b.x + hw);
    minY = Math.min(minY, kotakMaks.y + b.y - hh);
    maksY = Math.max(maksY, kotakMaks.y + b.y + hh);
  }
  const lebar = Math.max(180, maksX - minX + padX * 2);
  const tinggi = Math.max(165, maksY - minY + padY * 2);
  return {
    x: (minX + maksX) / 2 - lebar / 2,
    y: (minY + maksY) / 2 - tinggi / 2,
    lebar,
    tinggi,
  };
};

const campurKotak = (a: Kotak, b: Kotak, p: number): Kotak => ({
  x: a.x + (b.x - a.x) * p,
  y: a.y + (b.y - a.y) * p,
  lebar: a.lebar + (b.lebar - a.lebar) * p,
  tinggi: a.tinggi + (b.tinggi - a.tinggi) * p,
});

/**
 * Jalur awan pikiran organik SATU outline: super-elips (sudut membulat
 * mengikuti isi diagram) dengan benjolan radius tak beraturan, dihaluskan
 * Catmull-Rom. Bukan oval di dalam benjolan (outline ganda = telur).
 */
const jalurAwan = (kotak: Kotak): string => {
  const cx = kotak.x + kotak.lebar / 2;
  const cy = kotak.y + kotak.tinggi / 2;
  // bagi 1,1: benjolan maksimum tidak melewati kotak
  const rx = kotak.lebar / 2 / 1.1;
  const ry = kotak.tinggi / 2 / 1.1;
  const N = 30;
  const titik: Array<[number, number]> = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    const benjol =
      1 +
      0.055 * Math.sin(3 * th + 1.3) +
      0.045 * Math.sin(5 * th + 0.4) +
      0.03 * Math.sin(8 * th + 2.1);
    const c = Math.cos(th);
    const s = Math.sin(th);
    // pangkat <1 membuat sisi lebih datar (mengisi sudut isi diagram)
    const px = Math.sign(c) * Math.pow(Math.abs(c), 0.72);
    const py = Math.sign(s) * Math.pow(Math.abs(s), 0.72);
    titik.push([cx + px * rx * benjol, cy + py * ry * benjol]);
  }
  let d = `M${titik[0][0].toFixed(1)} ${titik[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p0 = titik[(i - 1 + N) % N];
    const p1 = titik[i];
    const p2 = titik[(i + 1) % N];
    const p3 = titik[(i + 2) % N];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + " Z";
};

/**
 * Gelembung pikiran: awan putih satu outline tebal + ekor lingkaran
 * mengecil menuju kepala karakter (ekorX, ekorY dalam koordinat frame).
 * `x, y, lebar, tinggi` adalah kotak MAKSIMUM (ruang yang disediakan);
 * ukuran tampil mengikuti beat yang sudah muncul dan tumbuh beranimasi
 * tiap beat baru. Anak-anaknya <Beat> diposisikan absolut relatif kotak
 * maksimum; posisi ikon tidak berpindah saat bubble tumbuh.
 */
export const ThoughtBubble: React.FC<{
  x: number;
  y: number;
  lebar: number;
  tinggi: number;
  /** titik kepala karakter yang dituju ekor gelembung (koordinat frame) */
  ekorX: number;
  ekorY: number;
  /** frame bubble mulai muncul */
  muncul?: number;
  warna?: string;
  children?: React.ReactNode;
}> = ({ x, y, lebar, tinggi, ekorX, ekorY, muncul = 0, warna = "#ffffff", children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Baca info Beat dari anak (mulai/x/y/ukuran isi) untuk ukuran mengikuti isi
  const anakArray = React.Children.toArray(children);
  const infos: InfoBeat[] = [];
  for (const anak of anakArray) {
    if (React.isValidElement(anak)) {
      const p = anak.props as {
        mulai?: number; x?: number; y?: number; children?: React.ReactNode;
        label?: string; tampilLabel?: boolean;
      };
      if (typeof p.mulai === "number" && typeof p.x === "number" && typeof p.y === "number") {
        const [lebarIsi, tinggiIsi] = ukuranIsi(p.children);
        infos.push({
          mulai: p.mulai,
          x: p.x,
          y: p.y + (p.label && p.tampilLabel ? 17 : 0),
          lebarIsi,
          tinggiIsi: tinggiIsi + (p.label && p.tampilLabel ? 34 : 0),
        });
      }
    }
  }
  const terurut = [...infos].sort((a, b) => a.mulai - b.mulai);
  const aktif = terurut.filter((b) => b.mulai <= frame);
  const kotakMaks: Kotak = { x, y, lebar, tinggi };

  // Tumbuh beranimasi: campur kotak sebelum beat terakhir -> kotak kini
  // dengan pegas sejak beat terakhir masuk (overshoot kecil, settle).
  const terakhir = aktif[aktif.length - 1];
  const sebelum = aktif.slice(0, -1);
  const skalaKini = skalaUntuk(aktif.length);
  const skalaLalu = skalaUntuk(sebelum.length);
  const kotakLalu = infos.length
    ? sebelum.length
      ? kotakUntuk(sebelum, skalaLalu, kotakMaks)
      : // beat pertama: mulai dari gelembung kecil di posisi ikonnya
        kotakUntuk(aktif, skalaKini * 0.45, kotakMaks)
    : kotakMaks;
  const kotakKiniMentah = infos.length ? kotakUntuk(aktif, skalaKini, kotakMaks) : kotakMaks;
  // Bubble hanya TUMBUH saat beat bertambah, tidak pernah menyusut
  // (skala isi yang mengecil tidak boleh mengecilkan bubble-nya)
  const kotakKini: Kotak = sebelum.length
    ? {
        lebar: Math.max(kotakKiniMentah.lebar, kotakLalu.lebar),
        tinggi: Math.max(kotakKiniMentah.tinggi, kotakLalu.tinggi),
        x: kotakKiniMentah.x + kotakKiniMentah.lebar / 2 - Math.max(kotakKiniMentah.lebar, kotakLalu.lebar) / 2,
        y: kotakKiniMentah.y + kotakKiniMentah.tinggi / 2 - Math.max(kotakKiniMentah.tinggi, kotakLalu.tinggi) / 2,
      }
    : kotakKiniMentah;
  const tumbuh = terakhir
    ? spring({
        frame: frame - Math.max(muncul, terakhir.mulai),
        fps,
        config: { damping: 15, stiffness: 170, mass: 0.8 },
      })
    : 1;
  const p = Math.min(1.06, Math.max(0, tumbuh));
  const kotak = campurKotak(kotakLalu, kotakKini, p);
  const skalaIsi = skalaLalu + (skalaKini - skalaLalu) * Math.min(1, p);

  // Muncul: pop-in dari arah kepala; jangan tampil kosong sebelum beat
  // pertama (maks 3 frame antisipasi)
  const munculEfektif = terurut.length ? Math.max(muncul, terurut[0].mulai - 3) : muncul;
  const pop = spring({ frame: frame - munculEfektif, fps, config: { damping: 14, stiffness: 220, mass: 0.7 } });
  const skalaPop = interpolate(pop, [0, 1], [0.55, 1]);
  const opasitas = interpolate(frame - munculEfektif, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // melayang halus ±3px supaya bubble ikut hidup (isi ikut bergerak)
  const layang = Math.sin((frame / fps) * Math.PI * 1.1) * 3;

  // Ekor: 3 lingkaran mengecil dari tepi bubble kini menuju kepala.
  const pusatX = kotak.x + kotak.lebar / 2;
  const pusatY = kotak.y + kotak.tinggi / 2;
  const dx = ekorX - pusatX;
  const dy = ekorY - pusatY;
  const jarakKepala = Math.hypot(dx, dy) || 1;
  const ux = dx / jarakKepala;
  const uy = dy / jarakKepala;
  // jarak pusat -> tepi bubble searah kepala (aproksimasi elips)
  const tepi =
    1 /
    Math.hypot(ux / (kotak.lebar / 2), uy / (kotak.tinggi / 2));
  const ekor = [16, 50, 80].map((tambahan, i) => {
    const jarak = Math.min(tepi + tambahan, jarakKepala - 6);
    return {
      cx: pusatX + ux * jarak,
      cy: pusatY + uy * jarak + layang * (1 - i * 0.3),
      r: [26, 18, 11][i],
    };
  });

  // Teruskan skala isi ke Beat supaya ikon mengisi bubble saat isi sedikit
  const anakBerskala = anakArray.map((anak) =>
    React.isValidElement(anak) &&
    typeof (anak.props as { mulai?: number }).mulai === "number"
      ? React.cloneElement(anak as React.ReactElement<{ skala?: number }>, { skala: skalaIsi })
      : anak,
  );

  return (
    <>
      <svg
        width={720}
        height={1280}
        style={{ position: "absolute", left: 0, top: 0, opacity: opasitas, overflow: "visible" }}
      >
        {ekor.map((e, i) => (
          <circle key={i} cx={e.cx} cy={e.cy} r={e.r} fill={warna} stroke={INK} strokeWidth={7} />
        ))}
      </svg>
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: lebar,
          height: tinggi,
          opacity: opasitas,
          transform: `translateY(${layang}px) scale(${skalaPop})`,
          transformOrigin: `${((ekorX - x) / lebar) * 100}% ${((ekorY - y) / tinggi) * 100}%`,
        }}
      >
        <svg
          width={720}
          height={1280}
          style={{ position: "absolute", left: -x, top: -y, overflow: "visible" }}
        >
          {/* satu outline awan organik */}
          <path d={jalurAwan(kotak)} fill={warna} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        </svg>
        {anakBerskala}
      </div>
    </>
  );
};

/**
 * Satu elemen diagram di dalam ThoughtBubble yang muncul pada beat-nya:
 * pop-in 0,12 dtk + settle 0,5 dtk (timing Harinesia), lalu diam terbaca.
 * Posisi x,y relatif terhadap kotak maksimum bubble.
 * Label default MATI: ikon yang sudah jelas tidak diulang teksnya.
 * Beri `tampilLabel` hanya bila label menambah informasi baru.
 */
export const Beat: React.FC<{
  /** frame elemen ini muncul (samakan dengan kata narasi di words.json) */
  mulai: number;
  x: number;
  y: number;
  /** teks label (hanya tampil bila tampilLabel true) */
  label?: string;
  /** nyalakan label; default mati agar tidak mengulang ikon */
  tampilLabel?: boolean;
  warnaLabel?: string;
  /** skala isi dari ThoughtBubble (mengisi bubble saat isi sedikit) */
  skala?: number;
  children?: React.ReactNode;
}> = ({ mulai, x, y, label, tampilLabel = false, warnaLabel = "#26221f", skala = 1, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - mulai, fps, config: { damping: 12, stiffness: 260, mass: 0.6 } });
  const skalaPop = interpolate(pop, [0, 1], [0.3, 1]);
  const opasitas = interpolate(frame - mulai, [0, 3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: opasitas,
        transform: `translate(-50%, -50%) scale(${skalaPop * skala})`,
        textAlign: "center",
      }}
    >
      {children}
      {label && tampilLabel && (
        <div
          style={{
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 700,
            fontSize: 25,
            color: warnaLabel,
            letterSpacing: 0.5,
            marginTop: 2,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
