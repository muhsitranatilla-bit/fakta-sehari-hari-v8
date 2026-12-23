# Side-by-side sheet: each v8 still vs the closest true Harinesia frame.
# Usage: python3 scripts/compare_sheet.py  (reads stills/sungkan2-f*.jpg, writes stills/compare-sheet2.jpg)
from PIL import Image, ImageDraw
import os

S = "stills"
HREF = "../../audit-v6-vs-harinesia"
pairs = [
    ("sungkan2-f90.jpg", f"{HREF}/h_vape_01.jpg", "S1 HOOK close-up"),
    ("sungkan2-f300.jpg", f"{HREF}/h_true_fish_02.jpg", "S2 CERITA wide two-shot"),
    ("sungkan2-f700.jpg", f"{HREF}/h_true_fish_02.jpg", "S3 PENJELASAN + diagram"),
    ("sungkan2-f1100.jpg", f"{HREF}/h_vape_01.jpg", "S4 TWIST laughing"),
    ("sungkan2-f1350.jpg", f"{HREF}/h_vape_01.jpg", "S5 CTA"),
]
W, H = 360, 640
sheet = Image.new("RGB", (W * 2 + 12, (H + 34) * len(pairs) + 8), "#222222")
d = ImageDraw.Draw(sheet)
for i, (a, b, label) in enumerate(pairs):
    y0 = 8 + i * (H + 34)
    d.text((8, y0 + 4), label, fill="#FFFFFF")
    d.text((6 + W + 10, y0 + 4), "v8-revisi (kiri)  vs  HARINESIA asli (kanan)", fill="#FFC53D")
    for j, p in enumerate([a, b]):
        path = os.path.join(S, p) if j == 0 else p
        im = Image.open(path).convert("RGB").resize((W, H))
        sheet.paste(im, (6 + j * (W + 6), y0 + 34))
sheet.save(os.path.join(S, "compare-sheet2.jpg"), quality=88)
print("wrote", os.path.join(S, "compare-sheet2.jpg"), sheet.size)
