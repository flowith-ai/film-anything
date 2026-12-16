#!/bin/bash
# makes sound/mix.wav. FILM is the film command.
cd "$(dirname "$0")"; FILM="${FILM:-film}"; node score.mjs && for s in lesson ride name; do $FILM play $s.json -o $s.wav; done && $FILM mix cues.json -o mix.wav
