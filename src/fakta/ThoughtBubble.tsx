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
//
// Perbaikan jalur B 2026-12-23 (audit ketiga: bubble penuh masih daftar
// ikon sejajar + ±35% putih kosong, belum scene mini Harinesia):
// - MODE SCENE MINI: anak <BeatScene> = adegan kecil PENUH di dalam
//   bubble (karakter mini + objek + latar tanah/langit/dinding), di-clip
//   mengikuti bentuk awan bubble, berganti/bertambah per beat narasi.
//   Latar adegan menutup 100% interior bubble -> tidak ada area putih
//   kosong besar. Mode lama (ikon per <Beat>) tetap kompatibel.
// - <LatarSceneMini> latar parametrik siap pakai untuk isi BeatScene,
//   <LabelSceneMini> pill keterangan kecil di dalam adegan.
//
// Perbaikan audit shading-bubble 2026-12-23 bagian 2 (karakter di dalam
// bubble masih presenter: menunjuk tanaman/pompa, tidak menyebabkan
// kejadian): primitif AKSI scene mini di bawah — <LenganAktorMini>
// (lengan overlay bahu->tangan yang BENAR memegang alat, menimpa lengan
// pose tunjuk yang diputar searah), <EmberMenyiram> (ember miring dari
// titik genggam + titik bibir terhitung), <AliranAirMelengkung> (air
// melengkung dari bibir ember/corong KE sasaran + tetes berjalan +
// percikan di sasaran), <PompaTuasMini> (tuas berputar dari pivot,
// titik gagang terhitung untuk tangan, aliran corong + air mengalir di
// pipa bawah tanah menuju pompa). Aturan: aktor mini MENYEBABKAN
// kejadian (menyiram kena tanaman, memompa menggerakkan tuas), label
// bubble hanya info BARU (jam/akibat), tidak mengulang subtitle.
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
 * Satu beat MODE SCENE MINI: adegan kecil yang mengisi PENUH interior
 * bubble (bukan ikon sejajar di atas putih). Children diposisikan absolut
 * relatif kotak bubble (lebar x tinggi ThoughtBubble), biasanya diawali
 * <LatarSceneMini> lalu karakter mini (SiPenasaran width 140-200 / varian
 * teman), objek ikon besar, dan gerak kecil dari frame (aliran air dsb).
 * Beat baru masuk pop+naik, beat lama memudar+menyusut di belakangnya —
 * adegan BERTAMBAH/BERUBAH per beat, bukan daftar ikon.
 * `beatBerikut`/`indeks` diisi otomatis oleh ThoughtBubble.
 *
 * Contoh:
 * <ThoughtBubble x={130} y={80} lebar={500} tinggi={380} ekorX={240} ekorY={620}>
 *   <BeatScene mulai={0}>
 *     <LatarSceneMini warnaDinding="#ffe3b3">
 *       <div style={{position:"absolute",left:40,bottom:52}}>
 *         <SiPenasaran varian="teman" pose="tunjuk" width={168} />
 *       </div>
 *       ...
 *     </LatarSceneMini>
 *   </BeatScene>
 *   <BeatScene mulai={50}>...</BeatScene>
 * </ThoughtBubble>
 */
export const BeatScene: React.FC<{
  /** frame adegan beat ini mulai tampil (samakan kata narasi) */
  mulai: number;
  /** frame beat berikutnya (diisi ThoughtBubble; jangan isi manual) */
  beatBerikut?: number;
  /** urutan beat (diisi ThoughtBubble) */
  indeks?: number;
  children?: React.ReactNode;
}> = ({ mulai, beatBerikut, indeks = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < mulai - 2) return null;
  if (beatBerikut !== undefined && frame > beatBerikut + 10) return null;
  const masuk = spring({
    frame: frame - mulai,
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.8 },
  });
  const opasMasuk = interpolate(frame - mulai, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // beat lama keluar saat beat berikut masuk: memudar + menyusut halus
  const keluar =
    beatBerikut === undefined
      ? 0
      : interpolate(frame - beatBerikut, [0, 9], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const skala = interpolate(Math.min(1, masuk), [0, 1], [0.93, 1]) * (1 - keluar * 0.045);
  const geserY = interpolate(Math.min(1, masuk), [0, 1], [18, 0]) - keluar * 12;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        opacity: opasMasuk * (1 - keluar),
        transform: `translateY(${geserY}px) scale(${skala})`,
        transformOrigin: "50% 62%",
        zIndex: indeks,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Latar adegan mini di dalam BeatScene: langit/dinding + tanah menutup
 * 100% interior bubble (inilah yang menghapus area putih kosong), plus
 * detail kecil (matahari, awan, rumput, batu, ubin dinding) supaya
 * adegan terasa satu dunia, bukan ikon melayang. Children = aktor/objek
 * adegan, diposisikan absolut relatif kotak bubble.
 * `garisTanah` = fraksi tinggi bubble tempat tanah mulai (0..1).
 */
export const LatarSceneMini: React.FC<{
  warnaLangit?: string;
  /** bila diisi, bagian atas jadi dinding (dalam ruangan/teras rumah) */
  warnaDinding?: string;
  /** garis ubin pada dinding (kamar mandi/dapur) */
  ubin?: boolean;
  warnaTanah?: string;
  garisTanah?: number;
  matahari?: boolean;
  awan?: boolean;
  /** rumput di tanah (matikan untuk lantai dalam ruangan) */
  rumput?: boolean;
  children?: React.ReactNode;
}> = ({
  warnaLangit = "#bfe6f7",
  warnaDinding,
  ubin = false,
  warnaTanah = "#7ec850",
  garisTanah = 0.74,
  matahari = false,
  awan = false,
  rumput: tampilRumput = true,
  children,
}) => {
  const atas = warnaDinding ?? warnaLangit;
  const rumput: Array<[number, number, number]> = [
    [6, 88, 1], [18, 94, 0.8], [34, 90, 1.1], [52, 95, 0.75],
    [68, 89, 1], [84, 94, 0.85], [94, 90, 1.05], [44, 97, 0.7],
  ];
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: atas }}>
      {/* gradasi langit/dinding halus + pita dinding bawah */}
      <div
        style={{
          position: "absolute", inset: 0,
          background: `linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 42%, rgba(0,0,0,0.07) 100%)`,
        }}
      />
      {ubin && (
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: 0,
            height: `${garisTanah * 100}%`,
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(38,34,31,0.16) 0 3px, transparent 3px 54px)," +
              "repeating-linear-gradient(90deg, rgba(38,34,31,0.16) 0 3px, transparent 3px 54px)",
          }}
        />
      )}
      {matahari && (
        <svg width={110} height={110} style={{ position: "absolute", right: 26, top: 14 }}>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <line key={i}
                x1={55 + Math.cos(a) * 34} y1={55 + Math.sin(a) * 34}
                x2={55 + Math.cos(a) * 50} y2={55 + Math.sin(a) * 50}
                stroke="#f28c28" strokeWidth={8} strokeLinecap="round" />
            );
          })}
          <circle cx={55} cy={55} r={30} fill="#f6c90e" stroke={INK} strokeWidth={6} />
        </svg>
      )}
      {awan && (
        <svg width={170} height={70} style={{ position: "absolute", left: 30, top: 18 }}>
          <g fill="#ffffff" stroke={INK} strokeWidth={5}>
            <ellipse cx={55} cy={46} rx={42} ry={20} />
            <ellipse cx={95} cy={34} rx={36} ry={24} />
            <ellipse cx={128} cy={48} rx={34} ry={17} />
          </g>
        </svg>
      )}
      {/* tanah: bidang penuh sampai tepi bawah bubble, tepi atas melengkung */}
      <svg
        width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0 }}
      >
        <path
          d={`M0 ${garisTanah * 100 + 2} Q50 ${garisTanah * 100 - 3.5} 100 ${garisTanah * 100 + 2} L100 100 L0 100 Z`}
          fill={warnaTanah} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke"
        />
        <path
          d={`M0 ${garisTanah * 100 + 7} Q50 ${garisTanah * 100 + 3} 100 ${garisTanah * 100 + 7} L100 100 L0 100 Z`}
          fill="rgba(0,0,0,0.10)"
        />
      </svg>
      {/* rumput + batu di tanah */}
      {tampilRumput && rumput.map(([px, py, s], i) => (
        <svg key={i} width={34 * s} height={30 * s}
          style={{ position: "absolute", left: `${px}%`, top: `${py}%`, transform: "translate(-50%,-100%)" }}>
          <path d="M17 30 Q10 12 4 6 M17 30 Q17 10 17 2 M17 30 Q24 12 30 6"
            fill="none" stroke="#2e7d32" strokeWidth={4.5} strokeLinecap="round" />
        </svg>
      ))}
      {children}
    </div>
  );
};

/** Pill keterangan kecil di dalam adegan mini (mis. "JAM 6 PAGI"). */
export const LabelSceneMini: React.FC<{
  teks: string;
  x?: number;
  y?: number;
  warna?: string;
  warnaTeks?: string;
  ukuran?: number;
}> = ({ teks, x = 22, y = 20, warna = "#26221f", warnaTeks = "#ffffff", ukuran = 27 }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, zIndex: 5,
      background: warna, color: warnaTeks,
      fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: ukuran,
      letterSpacing: 0.5, padding: "5px 16px 7px", borderRadius: 999,
      border: `4px solid ${INK}`, whiteSpace: "nowrap",
    }}
  >
    {teks}
  </div>
);

/** Titik [x, y] dalam koordinat kotak bubble (lebar x tinggi ThoughtBubble). */
export type TitikBubble = [number, number];

const putarTitikBubble = (
  titik: TitikBubble,
  pusat: TitikBubble,
  sudutDerajat: number,
): TitikBubble => {
  const rad = (sudutDerajat * Math.PI) / 180;
  const dx = titik[0] - pusat[0];
  const dy = titik[1] - pusat[1];
  return [
    pusat[0] + dx * Math.cos(rad) - dy * Math.sin(rad),
    pusat[1] + dx * Math.sin(rad) + dy * Math.cos(rad),
  ];
};

/**
 * Lengan aktor mini yang BENAR memegang alat: lengan baju bahu->siku,
 * lengan bawah kulit siku->tangan, tangan menggenggam di titik `tangan`
 * (gagang ember/tuas pompa). Digambar menimpa karakter mini; putar juga
 * lengan bawaan karakter (SiPenasaran putarLenganKanan) searah supaya
 * tidak ada lengan ketiga. `tekuk` = geseran siku dari titik tengah
 * bahu-tangan; perbesar saat tangan dekat badan (lengan terlipat),
 * kecilkan saat tangan jauh (lengan lurus) — panjang lengan terbaca
 * tetap walau tangan mengikuti tuas naik-turun.
 * Render sebagai overlay selebar bubble: beri lebar/tinggi = kotak bubble.
 */
export const LenganAktorMini: React.FC<{
  bahu: TitikBubble;
  tangan: TitikBubble;
  tekuk?: TitikBubble;
  warnaBaju?: string;
  lebar?: number;
  tinggi?: number;
}> = ({ bahu, tangan, tekuk = [0, 30], warnaBaju = "#2e9e5b", lebar = 512, tinggi = 396 }) => {
  const siku: TitikBubble = [
    (bahu[0] + tangan[0]) / 2 + tekuk[0],
    (bahu[1] + tangan[1]) / 2 + tekuk[1],
  ];
  return (
    <svg
      width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`}
      style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: 4, pointerEvents: "none" }}
    >
      <path d={`M${bahu[0]} ${bahu[1]} L${siku[0]} ${siku[1]}`} fill="none"
        stroke={INK} strokeWidth={32} strokeLinecap="round" />
      <path d={`M${bahu[0]} ${bahu[1]} L${siku[0]} ${siku[1]}`} fill="none"
        stroke={warnaBaju} strokeWidth={22} strokeLinecap="round" />
      <path d={`M${siku[0]} ${siku[1]} L${tangan[0]} ${tangan[1]}`} fill="none"
        stroke={INK} strokeWidth={27} strokeLinecap="round" />
      <path d={`M${siku[0]} ${siku[1]} L${tangan[0]} ${tangan[1]}`} fill="none"
        stroke="#f6c48f" strokeWidth={17} strokeLinecap="round" />
      <circle cx={bahu[0]} cy={bahu[1]} r={15} fill={warnaBaju} />
      {/* tangan menggenggam gagang/tuas di titik tangan */}
      <circle cx={tangan[0]} cy={tangan[1]} r={16} fill="#f6c48f" stroke={INK} strokeWidth={6} />
      <path
        d={`M${tangan[0] - 11} ${tangan[1] - 6} Q${tangan[0]} ${tangan[1] - 12} ${tangan[0] + 11} ${tangan[1] - 6}
            M${tangan[0] - 12} ${tangan[1] + 3} Q${tangan[0]} ${tangan[1] - 3} ${tangan[0] + 12} ${tangan[1] + 3}`}
        fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round"
      />
    </svg>
  );
};

/**
 * Aliran air melengkung dari `dari` (bibir ember/corong) KE `ke`
 * (tanaman/bak sasaran): badan aliran + garis cahaya putus berjalan +
 * tetes yang berjalan sepanjang lengkung + percikan & riak di sasaran.
 * Inilah bukti visual air BENAR kena sasaran, bukan ikon air di dekatnya.
 * `kuat` 0-1 mengatur tebal/kepekatan (mis. ikut ayunan tuas pompa).
 */
export const AliranAirMelengkung: React.FC<{
  dari: TitikBubble;
  ke: TitikBubble;
  frame: number;
  kuat?: number;
  lebarAliran?: number;
  percik?: boolean;
  lebar?: number;
  tinggi?: number;
}> = ({ dari, ke, frame, kuat = 1, lebarAliran = 13, percik = true, lebar = 512, tinggi = 396 }) => {
  const kontrol: TitikBubble = [dari[0] + (ke[0] - dari[0]) * 0.62, dari[1] + 4];
  const titikDi = (t: number): TitikBubble => [
    (1 - t) * (1 - t) * dari[0] + 2 * (1 - t) * t * kontrol[0] + t * t * ke[0],
    (1 - t) * (1 - t) * dari[1] + 2 * (1 - t) * t * kontrol[1] + t * t * ke[1],
  ];
  const jalur = `M${dari[0]} ${dari[1]} Q${kontrol[0]} ${kontrol[1]} ${ke[0]} ${ke[1]}`;
  const tebal = lebarAliran * (0.55 + 0.45 * kuat);
  const riak = ((frame % 24) / 24);
  return (
    <svg
      width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`}
      style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: 3, pointerEvents: "none" }}
    >
      <path d={jalur} fill="none" stroke={INK} strokeWidth={tebal + 7}
        strokeLinecap="round" opacity={0.28 + 0.3 * kuat} />
      <path d={jalur} fill="none" stroke="#2ea3e8" strokeWidth={tebal}
        strokeLinecap="round" opacity={0.55 + 0.45 * kuat} />
      <path d={jalur} fill="none" stroke="#a8dcf5" strokeWidth={tebal * 0.42}
        strokeLinecap="round" strokeDasharray="15 13"
        strokeDashoffset={-(frame * 3.4) % 28} opacity={0.9} />
      {/* tetes berjalan sepanjang lengkung dari sumber ke sasaran */}
      {Array.from({ length: 7 }).map((_, i) => {
        const t = (frame * 0.038 + i / 7) % 1;
        const [cx, cy] = titikDi(t);
        return <circle key={i} cx={cx} cy={cy} r={3.6 + t * 2.6} fill="#54b9e8" opacity={0.95} />;
      })}
      {percik && (
        <>
          {[0, 1, 2, 3].map((i) => {
            const f = ((frame + i * 7) % 21) / 21;
            const arah = (i - 1.5) / 1.5;
            return (
              <circle key={i}
                cx={ke[0] + arah * 30 * f}
                cy={ke[1] - 4 - Math.sin(f * Math.PI) * 26}
                r={5.2 - f * 2.4} fill="#2ea3e8" opacity={1 - f * 0.75} />
            );
          })}
          <ellipse cx={ke[0]} cy={ke[1] + 5} rx={10 + riak * 30} ry={3 + riak * 6}
            fill="none" stroke="#54b9e8" strokeWidth={4} opacity={0.85 - riak * 0.6} />
        </>
      )}
    </svg>
  );
};

/** Titik bibir kanan EmberMenyiram (awal aliran air), terhitung dari sudut miring. */
export const titikBibirEmberMenyiram = (
  x: number, y: number, ukuran: number, sudut: number,
): TitikBubble => {
  const s = ukuran / 110;
  return putarTitikBubble([x + 50 * s, y + 32 * s], [x, y], sudut);
};

/**
 * Ember yang BENAR miring menyiram: berputar dari titik genggam gagang
 * (x, y = tangan aktor), permukaan air miring ke bibir kanan dan
 * tumpah di bibir. Pasangkan dengan AliranAirMelengkung dari
 * titikBibirEmberMenyiram(...) ke tanaman/sasaran, dan LenganAktorMini
 * dengan tangan di (x, y). Animasikan `sudut` dari frame (mis. 34-47
 * derajat berayun) supaya siraman hidup, bukan pose beku.
 */
export const EmberMenyiram: React.FC<{
  /** titik genggam gagang (tangan aktor) */
  x: number;
  y: number;
  ukuran?: number;
  /** derajat miring searah jarum jam (bibir kanan turun) */
  sudut?: number;
  warna?: string;
  lebar?: number;
  tinggi?: number;
}> = ({ x, y, ukuran = 104, sudut = 40, warna = "#e4572e", lebar = 512, tinggi = 396 }) => {
  const s = ukuran / 110;
  return (
    <svg
      width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`}
      style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: 3, pointerEvents: "none" }}
    >
      <g transform={`translate(${x} ${y}) rotate(${sudut}) scale(${s})`}>
        <path d="M-40 30 Q0 -28 40 30" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
        <path d="M-40 30 Q0 -28 40 30" fill="none" stroke="#8a8f98" strokeWidth={6.5} strokeLinecap="round" />
        <path d="M-50 30 L50 30 L39 108 Q38 115 30 115 L-30 115 Q-38 115 -39 108 Z"
          fill={warna} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {/* air di dalam miring ke bibir kanan, siap tumpah */}
        <path d="M-50 30 L50 30 L45 52 Q6 40 -45 50 Z" fill="#2ea3e8" />
        <path d="M34 30 L60 40 L47 60 Q39 44 34 30 Z" fill="#54b9e8" />
        <path d="M-42 74 L42 74" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.5} />
        <path d="M-34 40 L-28 100" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.35} />
      </g>
    </svg>
  );
};

/** Titik gagang tuas PompaTuasMini (tempat tangan aktor), terhitung dari sudut tuas. */
export const titikGagangPompaTuas = (
  x: number, y: number, ukuran: number, sudutTuas: number,
): TitikBubble => {
  const panjang = ukuran * 0.72;
  const rad = (sudutTuas * Math.PI) / 180;
  return [x - panjang * Math.cos(rad), y - panjang * Math.sin(rad)];
};

/**
 * Pompa tangan yang BENAR digerakkan aktor: tuas panjang berputar dari
 * pivot (x, y), gagang merah di ujung kiri tempat tangan aktor
 * (titikGagangPompaTuas), batang penghubung ke piston, corong kanan
 * menuang aliran ke bak di `bakY`, dan pipa bawah tanah di `pipaY`
 * dengan air mengalir MENUJU pompa dari dua sisi. Animasikan
 * `sudutTuas` dari frame (mis. sin +-20 derajat, periode +-24 frame)
 * dan `aliran` ikut ayunan (deras saat tuas ditekan turun).
 */
export const PompaTuasMini: React.FC<{
  /** pivot tuas di puncak badan pompa */
  x: number;
  y: number;
  /** tinggi badan pompa dari pivot ke alas */
  ukuran?: number;
  /** derajat tuas: positif = gagang terangkat */
  sudutTuas?: number;
  frame: number;
  /** kekuatan aliran corong 0-1 */
  aliran?: number;
  /** y permukaan air bak penampung di bawah corong */
  bakY?: number;
  /** y pipa bawah tanah; kosongkan bila tanpa pipa */
  pipaY?: number;
  warna?: string;
  lebar?: number;
  tinggi?: number;
}> = ({
  x, y, ukuran = 172, sudutTuas = 0, frame, aliran = 1, bakY, pipaY,
  warna = "#2e9e5b", lebar = 512, tinggi = 396,
}) => {
  const s = ukuran / 172;
  const gagang = titikGagangPompaTuas(x, y, ukuran, sudutTuas);
  const mulut: TitikBubble = [x + 96 * s, y + 72 * s];
  const sasaranBak = bakY ?? y + ukuran - 18 * s;
  const titikPipa = (sisi: "kiri" | "kanan", i: number): number => {
    if (sisi === "kiri") {
      const rentang = Math.max(30, x - 42);
      return 20 + ((i * 43 + frame * 2.8) % rentang);
    }
    const rentang = Math.max(30, lebar - 20 - (x + 42));
    return lebar - 20 - ((i * 43 + frame * 2.8) % rentang);
  };
  return (
    <svg
      width={lebar} height={tinggi} viewBox={`0 0 ${lebar} ${tinggi}`}
      style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: 3, pointerEvents: "none" }}
    >
      {/* pipa bawah tanah: air mengalir menuju pompa dari dua sisi */}
      {pipaY !== undefined && (
        <>
          <rect x={x - 13 * s} y={y + ukuran - 6 * s} width={26 * s}
            height={pipaY - (y + ukuran) + 16 * s} fill="#6e8ca3" stroke={INK} strokeWidth={5} />
          <path d={`M14 ${pipaY} L${lebar - 14} ${pipaY}`} fill="none" stroke={INK}
            strokeWidth={30} strokeLinecap="round" />
          <path d={`M14 ${pipaY} L${lebar - 14} ${pipaY}`} fill="none" stroke="#9db8c9"
            strokeWidth={20} strokeLinecap="round" />
          <path d={`M14 ${pipaY} L${lebar - 14} ${pipaY}`} fill="none" stroke="#2ea3e8"
            strokeWidth={8} strokeLinecap="round" strokeDasharray="4 18"
            strokeDashoffset={-(frame * 2.8) % 22} opacity={0.85} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={`k${i}`} cx={titikPipa("kiri", i)} cy={pipaY} r={6} fill="#54b9e8" />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={`r${i}`} cx={titikPipa("kanan", i)} cy={pipaY} r={6} fill="#54b9e8" />
          ))}
        </>
      )}
      {/* badan pompa + alas */}
      <rect x={x - 31 * s} y={y - 6 * s} width={62 * s} height={ukuran} rx={13 * s}
        fill={warna} stroke={INK} strokeWidth={7} />
      <path d={`M${x - 17 * s} ${y + 22 * s} L${x - 17 * s} ${y + ukuran - 24 * s}`}
        stroke="#ffffff" strokeWidth={8 * s} strokeLinecap="round" opacity={0.4} />
      <rect x={x - 46 * s} y={y + ukuran - 14 * s} width={92 * s} height={20 * s} rx={8 * s}
        fill="#6e8ca3" stroke={INK} strokeWidth={6} />
      {/* corong keluar ke bak */}
      <path d={`M${x + 24 * s} ${y + 40 * s} Q${x + 88 * s} ${y + 34 * s} ${mulut[0]} ${mulut[1] - 8 * s}`}
        fill="none" stroke={INK} strokeWidth={24 * s} strokeLinecap="round" />
      <path d={`M${x + 24 * s} ${y + 40 * s} Q${x + 88 * s} ${y + 34 * s} ${mulut[0]} ${mulut[1] - 8 * s}`}
        fill="none" stroke={warna} strokeWidth={15 * s} strokeLinecap="round" />
      <path d={`M${mulut[0] - 17 * s} ${mulut[1] - 10 * s} L${mulut[0] + 17 * s} ${mulut[1] - 10 * s}
               L${mulut[0] + 11 * s} ${mulut[1] + 8 * s} L${mulut[0] - 11 * s} ${mulut[1] + 8 * s} Z`}
        fill="#257a46" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {/* aliran corong ke bak, deras mengikuti ayunan tuas */}
      <path d={`M${mulut[0]} ${mulut[1] + 6 * s} L${mulut[0]} ${sasaranBak}`}
        fill="none" stroke={INK} strokeWidth={(15 * aliran + 6) * s}
        strokeLinecap="round" opacity={0.25 + 0.25 * aliran} />
      <path d={`M${mulut[0]} ${mulut[1] + 6 * s} L${mulut[0]} ${sasaranBak}`}
        fill="none" stroke="#2ea3e8" strokeWidth={(11 * aliran + 3) * s}
        strokeLinecap="round" strokeDasharray="16 11"
        strokeDashoffset={-(frame * 3.6) % 27} opacity={0.55 + 0.45 * aliran} />
      {[0, 1, 2].map((i) => {
        const f = ((frame + i * 8) % 22) / 22;
        return (
          <circle key={i} cx={mulut[0] + (i - 1) * 26 * f} cy={sasaranBak - 4 - Math.sin(f * Math.PI) * 20}
            r={5 - f * 2} fill="#2ea3e8" opacity={(1 - f * 0.7) * (0.4 + 0.6 * aliran)} />
        );
      })}
      {/* tuas + batang penghubung piston + gagang merah tempat tangan */}
      <path d={`M${(x + gagang[0]) / 2} ${(y + gagang[1]) / 2} L${x - 8 * s} ${y + 34 * s}`}
        fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <path d={`M${(x + gagang[0]) / 2} ${(y + gagang[1]) / 2} L${x - 8 * s} ${y + 34 * s}`}
        fill="none" stroke="#8a8f98" strokeWidth={5.5} strokeLinecap="round" />
      <path d={`M${x} ${y} L${gagang[0]} ${gagang[1]}`} fill="none" stroke={INK}
        strokeWidth={21} strokeLinecap="round" />
      <path d={`M${x} ${y} L${gagang[0]} ${gagang[1]}`} fill="none" stroke={warna}
        strokeWidth={12} strokeLinecap="round" />
      <g transform={`translate(${gagang[0]} ${gagang[1]}) rotate(${-sudutTuas})`}>
        <rect x={-27} y={-11} width={54} height={22} rx={11} fill="#e4572e" stroke={INK} strokeWidth={6} />
      </g>
      <circle cx={x} cy={y} r={17 * s} fill={warna} stroke={INK} strokeWidth={7} />
      <circle cx={x} cy={y} r={6 * s} fill="#33415e" />
    </svg>
  );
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
  /**
   * "ikon" (default lama): anak <Beat> ikon bertambah di atas putih,
   * ukuran bubble mengikuti isi. "scene": anak <BeatScene> adegan mini
   * penuh ter-clip bentuk awan. Default: otomatis "scene" bila ada anak
   * BeatScene, selain itu "ikon" — pemakaian lama tidak berubah.
   */
  mode?: "ikon" | "scene";
  children?: React.ReactNode;
}> = ({ x, y, lebar, tinggi, ekorX, ekorY, muncul = 0, warna = "#ffffff", mode, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Baca info Beat dari anak (mulai/x/y/ukuran isi) untuk ukuran mengikuti isi
  const anakArray = React.Children.toArray(children);

  // MODE SCENE MINI: anak BeatScene terdeteksi otomatis (atau mode="scene")
  const anakScene = anakArray.filter(
    (anak) => React.isValidElement(anak) && anak.type === BeatScene,
  ) as Array<React.ReactElement<{ mulai: number; beatBerikut?: number; indeks?: number }>>;
  const modeScene = mode === "scene" || (mode === undefined && anakScene.length > 0);
  const sceneTerurut = [...anakScene].sort((a, b) => a.props.mulai - b.props.mulai);
  const sceneAktif = sceneTerurut.filter((b) => b.props.mulai <= frame);
  const sceneTerakhir = sceneAktif[sceneAktif.length - 1];
  // bubble scene tumbuh halus tiap beat (0,94 -> 0,97 -> 1,0 dari kotak
  // maksimum) — adegan selalu mengisi penuh, tidak pernah ada putih kosong
  const faktorUntuk = (jumlah: number) => Math.min(1, 0.91 + 0.03 * Math.max(1, jumlah));
  const tumbuhScene = sceneTerakhir
    ? spring({
        frame: frame - Math.max(muncul, sceneTerakhir.props.mulai),
        fps,
        config: { damping: 16, stiffness: 170, mass: 0.8 },
      })
    : 1;
  const faktorScene =
    faktorUntuk(sceneAktif.length - 1) +
    (faktorUntuk(sceneAktif.length) - faktorUntuk(sceneAktif.length - 1)) *
      Math.min(1, Math.max(0, tumbuhScene));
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
  const munculEfektif = modeScene && sceneTerurut.length
    ? Math.max(muncul, sceneTerurut[0].props.mulai - 3)
    : terurut.length
      ? Math.max(muncul, terurut[0].mulai - 3)
      : muncul;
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
        {modeScene ? (
          <>
            {/* MODE SCENE: adegan mini ter-clip mengikuti bentuk awan.
                Kotak scene = kotak maksimum x faktor tumbuh per beat. */}
            {(() => {
              const kotakScene: Kotak = {
                x: x + (lebar * (1 - faktorScene)) / 2,
                y: y + (tinggi * (1 - faktorScene)) / 2,
                lebar: lebar * faktorScene,
                tinggi: tinggi * faktorScene,
              };
              const kotakRel: Kotak = {
                x: kotakScene.x - x, y: kotakScene.y - y,
                lebar: kotakScene.lebar, tinggi: kotakScene.tinggi,
              };
              return (
                <>
                  <svg
                    width={720}
                    height={1280}
                    style={{ position: "absolute", left: -x, top: -y, overflow: "visible" }}
                  >
                    <path d={jalurAwan(kotakScene)} fill={warna} stroke="none" />
                  </svg>
                  <div
                    style={{
                      position: "absolute", inset: 0,
                      clipPath: `path('${jalurAwan(kotakRel)}')`,
                    }}
                  >
                    {sceneTerurut.map((anak, i) =>
                      React.cloneElement(anak, {
                        key: i,
                        indeks: i,
                        beatBerikut: sceneTerurut[i + 1]?.props.mulai,
                      }),
                    )}
                  </div>
                  <svg
                    width={720}
                    height={1280}
                    style={{ position: "absolute", left: -x, top: -y, overflow: "visible", pointerEvents: "none" }}
                  >
                    {/* outline awan di ATAS adegan, satu garis */}
                    <path d={jalurAwan(kotakScene)} fill="none" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
                  </svg>
                </>
              );
            })()}
          </>
        ) : (
          <>
            <svg
              width={720}
              height={1280}
              style={{ position: "absolute", left: -x, top: -y, overflow: "visible" }}
            >
              {/* satu outline awan organik */}
              <path d={jalurAwan(kotak)} fill={warna} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
            </svg>
            {anakBerskala}
          </>
        )}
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
