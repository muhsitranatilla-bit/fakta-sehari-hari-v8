#!/usr/bin/env python3
"""2x crops + measurements for v8 revised stills (fase 1b).
Usage: python3 scripts/check2.py stills/sungkan2-f90.jpg [stills/sungkan2-f300.jpg ...]
Writes crops to stills/check2/<name>_<region>.jpg and prints size info.
"""
import sys
from pathlib import Path
from PIL import Image

# regions as fractions of (w, h): (name, x0, y0, x1, y1)
REGIONS = [
    ("head_si", 0.15, 0.00, 0.65, 0.45),   # Si head/neck + magnifier (left-centre)
    ("magnifier", 0.30, 0.05, 0.75, 0.45), # magnifier hand, zoomed
    ("head_bu", 0.50, 0.00, 1.00, 0.45),   # Bu RT head/bun/glasses
    ("plate", 0.30, 0.45, 0.75, 0.80),     # plate hands (mid frame)
    ("feet", 0.00, 0.65, 1.00, 1.00),      # feet/shoes + floor
    ("topedge", 0.00, 0.00, 1.00, 0.12),   # top frame edge
    ("botedge", 0.00, 0.88, 1.00, 1.00),   # bottom frame edge / subtitle zone
]

def main(paths):
    outdir = Path("stills/check2")
    outdir.mkdir(parents=True, exist_ok=True)
    for p in paths:
        im = Image.open(p)
        w, h = im.size
        print(f"{p}: {w}x{h}")
        name = Path(p).stem
        for rname, x0, y0, x1, y1 in REGIONS:
            box = (int(w * x0), int(h * y0), int(w * x1), int(h * y1))
            crop = im.crop(box)
            # upscale 2x for inspection
            crop = crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS)
            crop.save(outdir / f"{name}_{rname}.jpg", quality=88)
        print(f"  crops -> {outdir}/{name}_*.jpg")

if __name__ == "__main__":
    main(sys.argv[1:])
