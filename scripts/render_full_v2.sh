#!/usr/bin/env bash
# Render penuh v2 SungkanShort (gestur hidup) (1448 frame) secara resumable, chunk per 100 frame.
# Cara pakai:  bash scripts/render_full.sh   (jalankan dari root proyek v8-remotion)
# Bisa dijalankan ulang kapan saja: chunk yang sudah lengkap dilewati.
# Setiap chunk dirender sebagai mp4 kecil (cara yang sudah terbukti di fase 1),
# lalu diekstrak ke frames-v2/fNNNN.jpg. 2 frame pertama tiap render invocation
# adalah frame kosong (gotcha skill) -> tiap chunk dirender dengan overlap 2
# frame dan 2 frame pertama dibuang; untuk chunk pertama, frame 2 diduplikasi
# ke frame 0 dan 1 (sesuai gotcha #1 skill mromidev).
set -u
cd "$(dirname "$0")/.."
export REMOTION_TMP="$PWD/remotion-tmp" TEMP="$PWD/remotion-tmp" TMP="$PWD/remotion-tmp"
mkdir -p frames-v2 "$REMOTION_TMP" render-logs-v2

TOTAL=1448
CHUNK=100
LOG="render-logs-v2/render-progress.log"
touch "$LOG"

# Satu frame dianggap lengkap bila ada dan ukurannya > 20 KB
# (frame kosong hasil ekstrak ~14 KB; frame asli 33-84 KB).
# PENGECUALIAN: frame 168 adalah flash putih penuh (FLASH_AT) yang sah
# dan kecil (~11 KB) — jangan paksa render ulang karenanya.
frame_ok() {
  local f="$1"
  local sz
  [ -s "frames-v2/f$(printf '%04d' "$f").jpg" ] || return 1
  sz="$(stat -c%s "frames-v2/f$(printf '%04d' "$f").jpg")"
  if [ "$f" -eq 168 ]; then [ "$sz" -gt 5000 ]; else [ "$sz" -gt 20000 ]; fi
}

chunk_done() {
  local a="$1" b="$2"
  for ((f=a; f<=b; f++)); do frame_ok "$f" || return 1; done
  return 0
}

render_chunk() {
  local a="$1" b="$2"
  local rs re
  if [ "$a" -eq 0 ]; then rs=0; else rs=$((a-2)); fi
  re=$b
  local mp4="render-logs-v2/chunk-${a}-${b}.mp4"
  local tmpd="render-logs-v2/extract-${a}-${b}"
  rm -rf "$tmpd" "$mp4"; mkdir -p "$tmpd"
  echo "[$(date '+%H:%M:%S')] chunk $a-$b: render frames $rs-$re ..." | tee -a "$LOG"
  local attempt=1
  while [ $attempt -le 2 ]; do
    if npx remotion render src/index.ts SungkanShort "$mp4" --frames="$rs-$re" --scale=0.75 \
        --image-format=jpeg --jpeg-quality=88 --gl=angle \
        --chromium-flags='{"use-angle":"swiftshader","enable-unsafe-swiftshader":true,"ignore-gpu-blocklist":true}' \
        --overwrite >> "render-logs-v2/chunk-${a}-${b}.log" 2>&1; then
      break
    fi
    echo "[$(date '+%H:%M:%S')] chunk $a-$b: render gagal (percobaan $attempt), coba lagi ..." | tee -a "$LOG"
    attempt=$((attempt+1))
    [ $attempt -gt 2 ] && { echo "[$(date '+%H:%M:%S')] chunk $a-$b: GAGAL TOTAL" | tee -a "$LOG"; return 1; }
  done
  # Ekstrak: frame ke-i mp4 = frame absolut (rs + i - 1)
  ffmpeg -v error -y -i "$mp4" -q:v 2 "$tmpd/x%04d.jpg" || { echo "chunk $a-$b: ffmpeg extract gagal" | tee -a "$LOG"; return 1; }
  for ((f=a; f<=b; f++)); do
    local idx=$((f - rs + 1))
    local src="$tmpd/x$(printf '%04d' "$idx").jpg"
    [ -s "$src" ] || { echo "chunk $a-$b: frame $f hilang dari ekstrak" | tee -a "$LOG"; return 1; }
    cp "$src" "frames-v2/f$(printf '%04d' "$f").jpg"
  done
  if [ "$a" -eq 0 ]; then
    cp "frames-v2/f0002.jpg" "frames-v2/f0000.jpg"
    cp "frames-v2/f0002.jpg" "frames-v2/f0001.jpg"
  fi
  rm -rf "$tmpd" "$mp4"
  echo "[$(date '+%H:%M:%S')] chunk $a-$b: SELESAI" | tee -a "$LOG"
  return 0
}

START=$(date +%s)
for ((a=0; a<TOTAL; a+=CHUNK)); do
  b=$((a+CHUNK-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  if chunk_done "$a" "$b"; then
    echo "[$(date '+%H:%M:%S')] chunk $a-$b: sudah lengkap, dilewati" | tee -a "$LOG"
    continue
  fi
  render_chunk "$a" "$b" || { echo "RENDER BERHENTI di chunk $a-$b" | tee -a "$LOG"; exit 1; }
done
END=$(date +%s)
echo "[$(date '+%H:%M:%S')] SEMUA FRAME SELESAI dalam $(( (END-START)/60 )) menit" | tee -a "$LOG"
ls frames-v2/f*.jpg | wc -l | tee -a "$LOG"
