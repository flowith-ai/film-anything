#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${FILM_SKILL:=../../skills/film-anything/scripts/film.mjs}"
if [[ ! -f "$FILM_SKILL" ]]; then echo 'Set FILM_SKILL to the absolute path of scripts/film.mjs.' >&2; exit 1; fi
mkdir -p plates out
if [[ "${RENDER_3D:-0}" == 1 ]]; then
  W="${W:-1920}" SPP="${SPP:-48}" blender -b -t "${BLENDER_THREADS:-8}" --python-exit-code 1 -P shots/fly.py
else
  ffmpeg -v error -y -i source/clean.mp4 -q:v 1 -start_number 0 plates/%04d.jpg
fi
if [[ "${RESCORE:-0}" == 1 ]]; then
  node "$FILM_SKILL" play sound/score.json -o sound/music.wav
  (cd sound && python3 air.py)
  node "$FILM_SKILL" mix sound/cues.json -o sound/mix.wav
fi
node "$FILM_SKILL" shoot . --fresh --crf 15 "$@"
