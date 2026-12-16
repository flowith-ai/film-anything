# Burn, Baby, Burn

**Watch:** `../film.mp4` · 39 seconds · 1920 × 1080 · 30 fps · stereo. `../film-poster.jpg` is from 00:02.20.

The film follows one P63 descent path through the Apollo 11 Lunar Module's master ignition routine. The five-second display blank plays in real time; the rest of the countdown is compressed or stretched. The PRO keypress illustrates a possible response, not a verified instant from flight telemetry. The last cut advances to the 26-second mark measured from **nominal** ignition. The key panel and the code plume are graphic interpretations.

## Make another cut

The supplied `skills/film-anything` folder sits alongside `Codex` in the canvas. From a local copy of the **canvas root**, use Node 22 or newer, Chromium, FFmpeg and FFprobe:

```sh
FILM=skills/film-anything/scripts/film.mjs
node "$FILM" shoot Codex/film --still 32
node "$FILM" shoot Codex/film --draft
node "$FILM" shoot Codex/film
node "$FILM" check Codex/film/out/film.mp4
node "$FILM" cut Codex/film/out/film.mp4 --poster --at 2.2
```

New renders appear under `Codex/film/out/`, preserving the master. For a browser preview, run `python3 -m http.server 8000 --directory Codex/film` and open `http://localhost:8000/index.html`. Click once to enable audio. Space pauses; arrow keys step through frames.

## Guide to the files

- `film.json`: duration, scale, opening title and engine request. Keep three lines in the opening and three words in the request, or adjust their layout.
- `scenes.js`: master timeline, animated opening and typographic burn. `middle.js`: paper listing, clock, waiting branch, response, and countdown. `instrument.js`: display and key art. `last.js`: throttle-up. `studio.js`: palette, fonts, image compositing and print texture.
- `source/`: original AGC listing, extraction, facts, and generated text for the animation. `trace.py` walks a small event model of the P63 table, checks the two outcomes and builds `source/press.js`. It does not emulate the computer. If you change the listing, run `python3 Codex/film/trace.py` before shooting.
- `sound/`: stereo mix, music, effects and cleaned radio excerpt. The mix is ready to render without any Python packages or downloads. `credits.md` documents the sources and `treatment.md` explains the idea.

To change the score edit `score.json`, then run the first and last commands below. The optional middle command rebuilds the panel, paper and engine sounds using Python, NumPy and SciPy. Adjust track levels and radio timing in `cues.json`.

```sh
node "$FILM" play Codex/film/score.json -o Codex/film/sound/music.wav
python3 Codex/film/music.py
node "$FILM" mix Codex/film/cues.json -o Codex/film/sound/mix.wav
```
