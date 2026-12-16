# The night she was born.

An animated keepsake for a phone. The finished `film.mp4` and `film-poster.jpg` are next to this folder. The picture is 1080 × 1920 at 30 fps, 25.6 seconds, with stereo sound. The finished export passed Film Anything’s picture, duration and audio checks at −16.4 LUFS.

### Edit the dedication

In `film.json`, the `line` property holds the last sentence. Change the words there, then render from the canvas root using the included Film Anything skill. To preview the new line first, run the still command at second 23.

```sh
node skills/film-anything/scripts/film.mjs shoot Codex/film --still 23
node skills/film-anything/scripts/film.mjs shoot Codex/film --crf 15
node skills/film-anything/scripts/film.mjs check Codex/film/out/film.mp4
node skills/film-anything/scripts/film.mjs cut Codex/film/out/film.mp4 --poster --at 23.1
```

Node 22+, Chromium and FFmpeg are needed. New renders go into `film/out` and do not overwrite the delivered movie. To watch the scene at an arbitrary time, serve the `film` folder with `python3 -m http.server` and open its `index.html?t=10`. Space plays or pauses. The first click enables audio.

### How it is made

`ink.js` paints the maple lantern and prepares the print textures. `crane.js` defines the paper folds, projection and flight. `night.js` projects the sky, sets type, and animates the stitches and cloth. The included illustrations, fonts, star map and mix are sufficient for normal rendering; no generation calls are needed. `source` holds the original note, astronomical calculation details, print references and attribution. See `treatment.md` for the story and `credits.md` for provenance.

### Optional rebuilds

All commands below start inside `film`. Install extra packages outside the canvas tree. A new date requires a new sky calculation as well as a change to the printed date. `tools/sky.cjs` uses astronomy-engine 2.1.19. Set NODE_PATH to its external `node_modules` and run `node tools/sky.cjs`. The paired stitch positions, the crane’s flight and the written metadata are specific to Kyoto that night; recompose them for another sky.

`python3 tools/material.py` recreates the sky extension and paper texture from the unexpanded print (Pillow, NumPy and OpenCV). To recompose the music, run the following with Python, NumPy, SciPy and SoundFile. The first command obtains individual CC0 instrument samples and requires an internet connection; no samples are needed just to replay or re-render the film.

```sh
python3 tools/samples.py /tmp/night-notes
python3 tools/score.py /tmp/night-notes
node ../../skills/film-anything/scripts/film.mjs mix sound/cues.json -o sound/mix.wav
```
