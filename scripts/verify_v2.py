#!/usr/bin/env python3
"""Verifikasi gerak hidup v2: selisih frame tiap 100 ms dalam satu klip.
- Ekstrak frame tiap 3 frame (100 ms) dari klip 30 fps.
- Hitung mean |diff| antar frame berurutan (grayscale, 540x960).
- Beku = diff ~ 0. Dengan idle terus-menerus, diff TIDAK BOLEH 0 di jendela mana pun.
- Buat contact sheet untuk inspeksi visual.
Disimpan di workspace (bukan /tmp) supaya selamat dari restart VM.
"""
import subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

GT = Path(__file__).resolve().parent.parent / "gesture-tests"
OUT = Path(__file__).resolve().parent.parent / "verify-v2"
OUT.mkdir(parents=True, exist_ok=True)

def frames_of(clip: Path, step: int = 3):
    out = OUT / (clip.stem + "_%04d.jpg")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(clip), "-vf", f"select='not(mod(n\\,{step}))'",
                    "-vsync", "vfr", "-q:v", "3", str(out)], check=True)
    return sorted(OUT.glob(clip.stem + "_*.jpg"))

def diffs(files):
    prev, res = None, []
    for f in files:
        g = np.asarray(Image.open(f).convert("L"), dtype=np.float32)
        if prev is not None:
            res.append(float(np.mean(np.abs(g - prev))))
        prev = g
    return res

def sheet(files, out, cols=6):
    imgs = [Image.open(f) for f in files]
    w, h = imgs[0].size
    rows = (len(imgs) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * w, rows * h), "white")
    for i, im in enumerate(imgs):
        canvas.paste(im, ((i % cols) * w, (i // cols) * h))
    canvas.save(out, quality=88)
    return out

def main():
    clips = sys.argv[1:] or sorted(str(p) for p in GT.glob("*-v2.mp4"))
    for c in clips:
        clip = Path(c)
        if not clip.exists():
            print(f"SKIP {clip.name}: tidak ada"); continue
        files = frames_of(clip)
        d = diffs(files)
        if not d:
            print(f"{clip.name}: hanya 1 frame diekstrak"); continue
        frozen = [i for i, v in enumerate(d) if v < 0.5]
        print(f"{clip.name}: {len(files)} frame/100ms, diff min={min(d):.2f} mean={np.mean(d):.2f} max={max(d):.2f} "
              f"frozen(<0.5)={len(frozen)}/{len(d)}" + (f" di {frozen}" if frozen else ""))
        print(f"  sheet: {sheet(files, OUT / (clip.stem + '_sheet.jpg'))}")

if __name__ == "__main__":
    main()
