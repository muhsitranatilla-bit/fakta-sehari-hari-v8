# Contact sheet gerak — Fase 2: tiap adegan, 3-4 frame berjarak detik, berdampingan.
# Bukti pose berubah: bandingkan lengan/kepala/posisi antar kolom.
# Usage: python3 scripts/gesture_sheets.py  (membaca gesture-tests/, menulis gesture-tests/sheet-*.jpg)
# Klip mp4 diekstrak dulu dengan ffmpeg (frame awal/tengah/akhir).
import os
import subprocess
from PIL import Image, ImageDraw

G = "gesture-tests"
W, H = 270, 480


def clip_frames(mp4, frames):
    """Extract 3 frames (start/mid/end) from a test clip into gesture-tests/."""
    out = []
    for i, f in enumerate(frames):
        path = os.path.join(G, f"{mp4[:-4]}-g{i}.jpg")
        if not os.path.exists(path):
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-i", os.path.join(G, mp4),
                 "-vf", f"select=eq(n\\,{f})", "-frames:v", "1", path],
                check=True)
        out.append(path)
    return out


def sheet(name, files, labels):
    ims = [Image.open(p).convert("RGB").resize((W, H)) for p in files]
    sh = Image.new("RGB", (W * len(ims) + 8 * (len(ims) + 1), H + 46), "#222222")
    d = ImageDraw.Draw(sh)
    for i, (im, lb) in enumerate(zip(ims, labels)):
        x = 8 + i * (W + 8)
        d.text((x + 4, 8), lb, fill="#FFC53D")
        sh.paste(im, (x, 38))
    out = os.path.join(G, name)
    sh.save(out, quality=88)
    print("wrote", out, sh.size)


# S1: kaca naik + menoleh
sheet("sheet-s1.jpg",
      [f"{G}/s1-f10.jpg", f"{G}/s1-f45.jpg", f"{G}/s1-f90.jpg", f"{G}/s1-f130.jpg"],
      ["f10 kaca rendah", "f45 kaca naik, toleh kiri", "f90 toleh kanan", "f130 miring kepala"])
# S2: klip jalan masuk (awal/tengah/akhir) + piring + "sedikit saja"
walk = clip_frames("s2-walk.mp4", [0, 34, 68])
sheet("sheet-s2.jpg",
      walk + [f"{G}/s2-f260.jpg", f"{G}/s2-f400.jpg"],
      ["walk awal (f172)", "walk tengah (f206)", "walk tiba (f240)",
       "f260 piring disodorkan", "f400 tangan 'sedikit saja'"])
# S3: angguk + tunjuk diagram + angkat bahu
sheet("sheet-s3.jpg",
      [f"{G}/s3-f520.jpg", f"{G}/s3-f670.jpg", f"{G}/s3-f800.jpg"],
      ["f520 angguk", "f670 tunjuk diagram", "f800 angkat bahu"])
# S4: klip tertawa melonjak (awal/tengah/akhir) + tunjuk Bu RT
laugh = clip_frames("s4-laugh.mp4", [0, 35, 70])
sheet("sheet-s4.jpg",
      laugh + [f"{G}/s4-f1120.jpg"],
      ["laugh awal (f1000)", "laugh tengah (f1035)", "laugh akhir (f1070)",
       "f1120 tunjuk Bu RT"])
# S5: lambaian + tunjuk SUBSCRIBE
sheet("sheet-s5.jpg",
      [f"{G}/s5-f1310.jpg", f"{G}/s5-f1400.jpg"],
      ["f1310 melambai", "f1400 tunjuk SUBSCRIBE"])
