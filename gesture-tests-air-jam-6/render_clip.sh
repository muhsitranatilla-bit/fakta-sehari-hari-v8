#!/bin/bash
cd ~/workspace/fakta-motion/video-01/v8-remotion
export REMOTION_TMP=$PWD/remotion-tmp TEMP=$PWD/remotion-tmp TMP=$PWD/remotion-tmp
mkdir -p gesture-tests-air-jam-6/frames remotion-tmp
S=$2; E=$3; O=$((S-2)); [ $O -lt 0 ] && O=0
npx remotion render --concurrency=2 src/index.ts AirJam6Short gesture-tests-air-jam-6/raw-$1.mp4 --frames=$O-$E --scale=0.75 --image-format=jpeg --jpeg-quality=88 --gl=angle --chromium-flags='{"use-angle":"swiftshader","enable-unsafe-swiftshader":true,"ignore-gpu-blocklist":true}' --overwrite > gesture-tests-air-jam-6/log-$1.txt 2>&1
ffmpeg -v error -y -ss $(python3 -c "print(($S-$O)/30)") -i gesture-tests-air-jam-6/raw-$1.mp4 -ss $(python3 -c "print($S/30)") -i ~/workspace/fakta-motion/video-air-jam-6/narration.mp3 -t $(python3 -c "print(($E-$S+1)/30)") -vf scale=720:1280:flags=lanczos -r 30 -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -shortest gesture-tests-air-jam-6/$1.mp4
for f in $(seq $S 15 $E); do ffmpeg -v error -y -i gesture-tests-air-jam-6/$1.mp4 -vf "select='eq(n\,$((f-S)))',format=yuvj420p" -q:v 3 -vframes 1 gesture-tests-air-jam-6/frames/$1-f$f.jpg; done
ffmpeg -v error -y -i gesture-tests-air-jam-6/$1.mp4 -vf "select='not(mod(n\,15))',scale=180:320,tile=5x1,format=yuvj420p" -q:v 3 -vframes 1 gesture-tests-air-jam-6/sheet-$1.jpg
echo "$1 done $(stat -c%s gesture-tests-air-jam-6/$1.mp4)"
