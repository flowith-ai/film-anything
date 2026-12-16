# Titanic · Wireless

57 seconds · 1920 × 1080 · 30 fps · stereo

All eleven entries in `source/titanic-wireless.txt` appear in order. The opening takes the last sentence of Baltic's long noon transmission, and the 5.35 warning ends before the sign-off. The 10.25 coordinates are set separately. New York time is retained. The two entries without individual times keep that ambiguity. The lookout's call is marked by a bell. The film follows the supplied transcript; it is not a transcription from an original recording.

## Edit or replay

- In `wireless.js`, `copy` holds the screen text and `start` the cut points. `art/plates.js` draws the ship, sky, ice, waves and boat. The font files and grain plate are bundled.
- To preview, run `python3 -m http.server 8000` in this folder, open `http://localhost:8000/index.html`, then click for sound. Space pauses; the arrow keys step. The first frame loads the illustrated plates.
- To film from the canvas root, run `node skills/film-anything/scripts/film.mjs shoot Codex/film`. For a quick preview add `--draft`; for one print add `--still 26`. The render goes in `Codex/film/out/`. The provided skill requires Node, Chromium and FFmpeg.
- The stereo master is ready to use. `python3 sound/score.py` rebuilds it (NumPy and SciPy). Keep the pulse excerpts, unit durations and cue points in step with `wireless.js` if retiming. `python3 art/paper.py` rebuilds the grain plate (NumPy and Pillow).

## Credits and interpretation

The supplied text attributes the messages to the United States Senate report on the loss of the Titanic. The project takes its words and times from that file. All illustrations, camera moves, key sounds, sea, bells and music are original to this interpretation. Morse sounds select fragments, not a continuous historical transmission. The final broken sound is an illustration of signal loss; no last word is asserted. The ship, angles, lighting, positions, sky and sea are stylized, not a reconstruction of the vessel's precise circumstances.

Libre Caslon Text and IBM Plex Mono are bundled under their respective SIL Open Font Licenses in `fonts/`. `film.js` is the MIT-licensed preview and timing runtime of the supplied film-anything skill.
