#!/usr/bin/env bash
# Klip tes gerak HIDUP — Fase 3. BUKAN render penuh.
# Cara pakai:  bash scripts/gesture_tests.sh   (dari root proyek v8-remotion)
# Bisa dijalankan ulang: target yang sudah ada dilewati.
# Setiap target dirender sebagai mp4 kecil (cara yang sudah terbukti di fase 1:
# 2 frame pertama tiap invocation adalah frame kosong -> render dengan overlap
# 2 frame, lalu ambil frame terakhir = frame target).
set -u
cd "$(dirname "$0")/.."
export REMOTION_TMP="$PWD/remotion-tmp" TEMP="$PWD/remotion-tmp" TMP="$PWD/remotion-tmp"
mkdir -p gesture-tests "$REMOTION_TMP" render-logs
LOG="render-logs/gesture-tests-v2.log"
touch "$LOG"

render_range() {
  # $1 = frame awal (absolut, sudah termasuk overlap -2), $2 = frame akhir, $3 = mp4 out
  local rs="$1" re="$2" mp4="$3"
  echo "[$(date '+%H:%M:%S')] render frames $rs-$re -> $mp4" | tee -a "$LOG"
  npx remotion render src/index.ts SungkanShort "$mp4" --frames="$rs-$re" --scale=0.75 \
    --image-format=jpeg --jpeg-quality=88 --gl=angle \
    --chromium-flags='{"use-angle":"swiftshader","enable-unsafe-swiftshader":true,"ignore-gpu-blocklist":true}' \
    --overwrite >> "render-logs/gesture-v2-range-${rs}-${re}.log" 2>&1 || {
      echo "[$(date '+%H:%M:%S')] GAGAL render $rs-$re" | tee -a "$LOG"; return 1; }
  return 0
}

# ---- stills: render range f-2..f, ambil frame terakhir ----
still() {
  # $1 = frame target, $2 = nama file out
  local f="$1" out="$2"
  [ -s "gesture-tests/$out" ] && { echo "lewati $out (sudah ada)"; return 0; }
  local mp4="render-logs/gtv2-still-$f.mp4" tmpd="render-logs/gtv2-x-$f"
  rm -rf "$tmpd" "$mp4"; mkdir -p "$tmpd"
  render_range $((f - 2)) "$f" "$mp4" || return 1
  ffmpeg -v error -y -i "$mp4" -q:v 2 "$tmpd/x%04d.jpg" || return 1
  # frame ke-i mp4 = frame absolut (f-2 + i - 1); frame target f = indeks 3
  cp "$tmpd/x0003.jpg" "gesture-tests/$out" || return 1
  rm -rf "$tmpd" "$mp4"
  echo "[$(date '+%H:%M:%S')] still f$f -> $out" | tee -a "$LOG"
}

# ---- klip: render range a-2..b, buang 2 frame pertama, encode 30fps ----
clip() {
  # $1 = frame awal klip, $2 = frame akhir klip, $3 = nama file out
  local a="$1" b="$2" out="$3"
  [ -s "gesture-tests/$out" ] && { echo "lewati $out (sudah ada)"; return 0; }
  local mp4="render-logs/gtv2-clip-$a-$b.mp4" tmpd="render-logs/gtv2-cx-$a-$b"
  rm -rf "$tmpd" "$mp4"; mkdir -p "$tmpd"
  render_range $((a - 2)) "$b" "$mp4" || return 1
  ffmpeg -v error -y -i "$mp4" -q:v 2 "$tmpd/x%04d.jpg" || return 1
  # frame ke-i mp4 = frame absolut (a-2 + i - 1); frame klip a = indeks 3
  ffmpeg -v error -y -framerate 30 -start_number 3 -i "$tmpd/x%04d.jpg" \
    -frames:v $((b - a + 1)) -c:v libx264 -crf 18 -pix_fmt yuv420p "gesture-tests/$out" || return 1
  rm -rf "$tmpd" "$mp4"
  echo "[$(date '+%H:%M:%S')] klip f$a-$b -> $out" | tee -a "$LOG"
}

# S1 hook v2: kaca naik (antisipasi+overshoot) + menoleh + shock face-first + lip-sync suku kata
clip 26 90 s1-hook-v2.mp4
still 76 s1-v2-f76.jpg
# S2 cerita v2: jalan masuk + "!" pop + piring disodorkan + telapak "sedikit saja"
clip 168 240 s2-walk-v2.mp4
clip 250 290 s2-offer-v2.mp4
still 400 s2-v2-f400.jpg
# S3 penjelasan v2: diagram muncul elemen demi elemen + tunjuk + nervous face-first
clip 472 530 s3-diagram-v2.mp4
clip 630 710 s3-point-v2.mp4
# S4 twist v2: tertawa tilt bergantian + bob 0,08 + not musik + roll kamera
clip 1000 1070 s4-laugh-v2.mp4
still 1120 s4-v2-f1120.jpg
# S5 CTA v2: lambaian + tunjuk SUBSCRIBE + pil berdenyut
clip 1290 1380 s5-wave-v2.mp4

echo "[$(date '+%H:%M:%S')] gesture_tests_v2 SELESAI" | tee -a "$LOG"
ls -la gesture-tests/
