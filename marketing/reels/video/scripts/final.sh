#!/usr/bin/env bash
# Финальный рендер с ускорениями: GPU для Chrome, все ядра; затем yuv420p и звук с потолком −2 дБ.
# Запуск из marketing/reels/video: bash scripts/final.sh ReelD ../reel-d.mp4
set -e
COMP=$1; OUT=$2; RAW="${OUT%.mp4}-raw.mp4"
npx remotion render "$COMP" "$RAW" --codec=h264 --crf=18 --gl=angle --concurrency=16 --port=3100 --log=error
ffmpeg -hide_banner -loglevel error -y -i "$RAW" -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p \
  -vf "scale=in_range=full:out_range=tv" -color_range tv -movflags +faststart \
  -af "volume=-2dB,alimiter=limit=0.84:level=disabled:attack=1:release=50" -c:a aac -b:a 192k "$OUT"
rm -f "$RAW"
ffprobe -v error -show_entries stream=codec_name,pix_fmt,width,height,r_frame_rate -show_entries format=duration,size -of compact "$OUT"
