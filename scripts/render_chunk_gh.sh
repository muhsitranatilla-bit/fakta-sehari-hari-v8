#!/usr/bin/env bash
# Render SATU chunk frame SungkanShort di GitHub Actions (atau lokal).
# Cara pakai:  bash scripts/render_chunk_gh.sh <START> <END> <OUTDIR> [SCALE]
# Contoh:      bash scripts/render_chunk_gh.sh 0 71 frames-gh 0.75
#
# Diadaptasi dari scripts/render_full_v2.sh (yang sudah terbukti di VM ini):
# - Render range dengan overlap 2 frame karena 2 frame pertama tiap
#   invocation `remotion render` adalah frame kosong (gotcha skill mromidev).
# - Frame diekstrak ke OUTDIR/fNNNN.jpg (f = nomor frame absolut).
# - Chunk pertama (START=0): frame 0 dan 1 diduplikasi dari frame 2.
# - Satu frame dianggap lengkap bila ukurannya > 20 KB; frame 168 adalah
#   flash putih penuh (FLASH_AT) yang sah dan kecil (~11 KB) — dikecualikan.
# - Render gagal 1x -> coba lagi 1x, lalu gagal total (exit 1).
set -u
cd "$(dirname "$0")/.."

START="${1:?START frame awal}"
END="${2:?END frame akhir}"
OUTDIR="${3:?OUTDIR folder frame}"
SCALE="${4:-0.75}"

export REMOTION_TMP="$PWD/remotion-tmp" TEMP="$PWD/remotion-tmp" TMP="$PWD/remotion-tmp"
mkdir -p "$OUTDIR" "$REMOTION_TMP" render-logs-gh
LOG="render-logs-gh/chunk-${START}-${END}.log"

frame_ok() {
  local f="$1"
  local sz
  [ -s "$OUTDIR/f$(printf '%04d' "$f").jpg" ] || return 1
  sz="$(stat -c%s "$OUTDIR/f$(printf '%04d' "$f").jpg")"
  if [ "$f" -eq 168 ]; then [ "$sz" -gt 5000 ]; else [ "$sz" -gt 20000 ]; fi
}

# Lewati kalau chunk sudah lengkap (resumable saat job di-retry).
ALL_OK=1
for ((f=START; f<=END; f++)); do frame_ok "$f" || { ALL_OK=0; break; }; done
if [ "$ALL_OK" -eq 1 ]; then
  echo "chunk $START-$END: sudah lengkap, dilewati" | tee -a "$LOG"
  exit 0
fi

if [ "$START" -eq 0 ]; then RS=0; else RS=$((START-2)); fi
MP4="render-logs-gh/chunk-${START}-${END}.mp4"
TMPD="render-logs-gh/extract-${START}-${END}"
rm -rf "$TMPD" "$MP4"; mkdir -p "$TMPD"

echo "[$(date '+%H:%M:%S')] chunk $START-$END: render frames $RS-$END (scale $SCALE) ..." | tee -a "$LOG"
ATTEMPT=1
while [ $ATTEMPT -le 2 ]; do
  if npx remotion render src/index.ts SungkanShort "$MP4" --frames="$RS-$END" --scale="$SCALE" \
      --image-format=jpeg --jpeg-quality=88 --gl=angle \
      --chromium-flags='{"use-angle":"swiftshader","enable-unsafe-swiftshader":true,"ignore-gpu-blocklist":true}' \
      --overwrite >> "$LOG" 2>&1; then
    break
  fi
  echo "[$(date '+%H:%M:%S')] chunk $START-$END: render gagal (percobaan $ATTEMPT), coba lagi ..." | tee -a "$LOG"
  ATTEMPT=$((ATTEMPT+1))
  [ $ATTEMPT -gt 2 ] && { echo "[$(date '+%H:%M:%S')] chunk $START-$END: GAGAL TOTAL" | tee -a "$LOG"; exit 1; }
done

# Ekstrak: frame ke-i mp4 = frame absolut (RS + i - 1)
ffmpeg -v error -y -i "$MP4" -q:v 2 "$TMPD/x%04d.jpg" || { echo "chunk $START-$END: ffmpeg extract gagal" | tee -a "$LOG"; exit 1; }
for ((f=START; f<=END; f++)); do
  IDX=$((f - RS + 1))
  SRC="$TMPD/x$(printf '%04d' "$IDX").jpg"
  [ -s "$SRC" ] || { echo "chunk $START-$END: frame $f hilang dari ekstrak" | tee -a "$LOG"; exit 1; }
  cp "$SRC" "$OUTDIR/f$(printf '%04d' "$f").jpg"
done
if [ "$START" -eq 0 ]; then
  cp "$OUTDIR/f0002.jpg" "$OUTDIR/f0000.jpg"
  cp "$OUTDIR/f0002.jpg" "$OUTDIR/f0001.jpg"
fi
rm -rf "$TMPD" "$MP4"

# Verifikasi akhir chunk
for ((f=START; f<=END; f++)); do
  frame_ok "$f" || { echo "chunk $START-$END: frame $f tidak lolos ambang ukuran" | tee -a "$LOG"; exit 1; }
done
echo "[$(date '+%H:%M:%S')] chunk $START-$END: SELESAI ($((END-START+1)) frame)" | tee -a "$LOG"
