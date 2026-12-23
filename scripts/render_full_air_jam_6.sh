#!/usr/bin/env bash
# Render penuh AirJam6Short (1218 frame) resumable, chunk per 100 frame.
# Pola sama seperti render_full_v2.sh (video 01 v8-v2).
# Frame ke frames-air-jam-6/fNNNN.jpg; chunk lengkap dilewati bila dijalankan ulang.
# 2 frame pertama tiap render invocation kosong -> overlap 2 frame dibuang;
# chunk pertama: frame 2 diduplikasi ke frame 0 dan 1.
set -u
cd "$(dirname "$0")/.."
export REMOTION_TMP="$PWD/remotion-tmp" TEMP="$PWD/remotion-tmp" TMP="$PWD/remotion-tmp"
mkdir -p frames-air-jam-6 "$REMOTION_TMP" render-logs-air-jam-6

TOTAL=1218
CHUNK=100
LOG="render-logs-air-jam-6/render-progress.log"
touch "$LOG"

# Frame lengkap bila ada dan >20 KB. Pengecualian flash putih f412-415 (kecil sah).
frame_ok() {
  local f="$1" sz
  [ -s "frames-air-jam-6/f$(printf '%04d' "$f").jpg" ] || return 1
  sz="$(stat -c%s "frames-air-jam-6/f$(printf '%04d' "$f").jpg")"
  if [ "$f" -ge 412 ] && [ "$f" -le 415 ]; then [ "$sz" -gt 4000 ]; else [ "$sz" -gt 20000 ]; fi
}

chunk_done() {
  local a="$1" b="$2" f
  for ((f=a; f<=b; f++)); do frame_ok "$f" || return 1; done
  return 0
}

render_chunk() {
  local a="$1" b="$2" rs re attempt=1 f idx src
  if [ "$a" -eq 0 ]; then rs=0; else rs=$((a-2)); fi
  re=$b
  local mp4="render-logs-air-jam-6/chunk-${a}-${b}.mp4"
  local tmpd="render-logs-air-jam-6/extract-${a}-${b}"
  rm -rf "$tmpd" "$mp4"; mkdir -p "$tmpd"
  echo "[$(date '+%F %H:%M:%S')] chunk $a-$b: render frames $rs-$re ..." | tee -a "$LOG"
  while [ $attempt -le 2 ]; do
    if npx remotion render src/index.ts AirJam6Short "$mp4" --frames="$rs-$re" --scale=0.75 \
        --image-format=jpeg --jpeg-quality=88 --gl=angle \
        --chromium-flags='{"use-angle":"swiftshader","enable-unsafe-swiftshader":true,"ignore-gpu-blocklist":true}' \
        --overwrite >> "render-logs-air-jam-6/chunk-${a}-${b}.log" 2>&1; then
      break
    fi
    echo "[$(date '+%F %H:%M:%S')] chunk $a-$b: render gagal (percobaan $attempt), coba lagi ..." | tee -a "$LOG"
    attempt=$((attempt+1))
    [ $attempt -gt 2 ] && { echo "[$(date '+%F %H:%M:%S')] chunk $a-$b: GAGAL TOTAL" | tee -a "$LOG"; return 1; }
  done
  ffmpeg -v error -y -i "$mp4" -q:v 2 "$tmpd/x%04d.jpg" || { echo "chunk $a-$b: ffmpeg extract gagal" | tee -a "$LOG"; return 1; }
  for ((f=a; f<=b; f++)); do
    idx=$((f - rs + 1))
    src="$tmpd/x$(printf '%04d' "$idx").jpg"
    [ -s "$src" ] || { echo "chunk $a-$b: frame $f hilang dari ekstrak" | tee -a "$LOG"; return 1; }
    cp "$src" "frames-air-jam-6/f$(printf '%04d' "$f").jpg"
  done
  if [ "$a" -eq 0 ]; then
    cp "frames-air-jam-6/f0002.jpg" "frames-air-jam-6/f0000.jpg"
    cp "frames-air-jam-6/f0002.jpg" "frames-air-jam-6/f0001.jpg"
  fi
  rm -rf "$tmpd" "$mp4"
  echo "[$(date '+%F %H:%M:%S')] chunk $a-$b: SELESAI" | tee -a "$LOG"
  return 0
}

START=$(date +%s)
echo "[$(date '+%F %H:%M:%S')] MULAI render penuh AirJam6Short $TOTAL frame" | tee -a "$LOG"
for ((a=0; a<TOTAL; a+=CHUNK)); do
  b=$((a+CHUNK-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  if chunk_done "$a" "$b"; then
    echo "[$(date '+%F %H:%M:%S')] chunk $a-$b: sudah lengkap, dilewati" | tee -a "$LOG"
    continue
  fi
  render_chunk "$a" "$b" || { echo "RENDER BERHENTI di chunk $a-$b" | tee -a "$LOG"; exit 1; }
done
END=$(date +%s)
echo "[$(date '+%F %H:%M:%S')] SEMUA FRAME SELESAI dalam $(( (END-START)/60 )) menit" | tee -a "$LOG"
ls frames-air-jam-6/f*.jpg | wc -l | tee -a "$LOG"
