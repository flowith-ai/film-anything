# A Passing Shadow

The finished `film.mp4` and `film-poster.jpg` sit beside this folder. The film runs 34 seconds at 1920 × 1080, 30 fps. One illustrated transit of TrES-2 b leads into Kepler photometry and then a count of the supplied catalog.

## Preview and edit

Run `python3 -m http.server 8000` in this folder and open `http://localhost:8000/`. Click to enable audio, then use the spacebar and scrubber. Edit the text, drawing, or timing in `plate.js`. The shots start at 0, 6.5, 17 and 29 seconds. `film.json` sets the frame size, duration, frame rate and audio track.

With Node, Chrome and FFmpeg installed, run these from the `film` folder, using the skill already on the canvas. New renders go to `out/`.

```sh
node ../../skills/film-anything/scripts/film.mjs shoot . --draft
node ../../skills/film-anything/scripts/film.mjs shoot .
node ../../skills/film-anything/scripts/film.mjs check out/film.mp4 --dir .
node ../../skills/film-anything/scripts/film.mjs cut out/film.mp4 --poster --at 3.2
```

## Audio and data

The stereo mix is ready to use. To change the notes, edit `sound/compose.py` and run:

```sh
python3 sound/compose.py
node ../../skills/film-anything/scripts/film.mjs play sound/score.json -o sound/score.wav
node ../../skills/film-anything/scripts/film.mjs mix sound/mix.json -o sound/mix.wav
```

`source/rows.json` is the parsed catalog. `measure.py` reproduces `source/lightcurve.json` from the included Kepler file with NumPy and Astropy. `engrave.py` recreates the artwork with NumPy, SciPy and Pillow. The prepared assets and both fonts are included; no network or Python packages are needed for a standard render. See `credits.md` for the observations and method.
