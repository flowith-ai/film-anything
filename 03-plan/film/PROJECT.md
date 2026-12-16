# La Rotonda · From plan to dome

The 32-second portrait film follows one compass stroke. The plan rises into a paper villa; when it opens at the middle, we are looking at the cut already printed on the sheet. The design fits the whole page at 1080 × 1602, 30 fps, with a stereo score.

The viewing copy `film.mp4` and the frame `film-poster.jpg` sit beside this folder. This directory is the editable master. It includes the supplied source, all cutouts, and the finished mix.

## Play or reshoot

From this `film` directory, serve `index.html` with `python3 -m http.server 8080`, then open the local page in a browser. Space pauses; arrows step. Click to enable audio if the browser requires it. To shoot with the supplied Film Anything skill, use Node, Chrome/Chromium and FFmpeg:

```sh
F=../../skills/film-anything/scripts/film.mjs
node "$F" shoot . --still 17.83
node "$F" shoot . --draft
node "$F" shoot .
node "$F" check out/film.mp4
node "$F" cut out/film.mp4 --poster --at 17.83
```

The commands write to `out/`. If using the folder separately, point `F` at the skill's `scripts/film.mjs`.

## Change the film

- `rotonda.js` controls the camera, guide marks, the section transition and final page. `instrument.js` draws the compass. `model.js` builds and animates the paper theatre; `stock.js` holds its color, light and drawing tools.
- `plates.py` recreates the cutouts in `assets/` from the supplied JPG. No need to run it for ordinary changes. The coordinates are specific to this print.
- `sound/score.json` holds the keyboard score in seconds. `sound/foley.py` makes the additional strings, pencil friction and mechanical sounds. To change the balance, edit `sound/cues.json`. To rebuild the sound, run the following from this directory, then shoot again. The Python generators use NumPy, plus Pillow for the image layers.

```sh
python3 sound/foley.py
node "$F" play sound/score.json -o sound/music.wav
node "$F" mix sound/cues.json -o sound/mix.wav
```

`credits.md` identifies the interpreted parts of the model. `treatment.md` records the story and timing; `review.md` records the draft edits.
