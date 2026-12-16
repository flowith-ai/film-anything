# HBB · A message in red

**Watch:** `../film.mp4` · 34.4 seconds · 1920 × 1080 · 30 fps · stereo. The poster lives beside it.

The picture is drawn from the submitted `HBB.fasta`, the reference translation and the oxygenated human hemoglobin structure 2DN1. One pearl marks one amino acid. Crimson is beta globin; blue is alpha globin. Gold shows the heme groups. The pale pairs are oxygen molecules.

## Play or change the film

The `film-anything` skill on this canvas shoots a self-contained page. Open a terminal in this `film` folder. For a local, scrubbable preview, run `python3 -m http.server 8020 --bind 127.0.0.1`, open `http://127.0.0.1:8020` in a browser with WebGL 2 and click once for sound. Press Space to pause or use the arrows to step. Stop the server with Ctrl+C.

For a render, use Node 24, Chrome or Chromium with WebGL 2, and FFmpeg/ffprobe. No package install or network connection is needed to shoot from the included files. The following paths assume the original canvas layout:

```sh
FILM=../../skills/film-anything/scripts/film.mjs
node "$FILM" shoot . --still 19.6
node "$FILM" shoot . --draft
node "$FILM" shoot .
node "$FILM" check out/film.mp4 --dir .
node "$FILM" cut out/film.mp4 --poster --at 25.77
```

- `src/print.js` contains the sequence, triplet and chain views. `src/fold.js` assembles the protein. `src/blood.js` controls the last shot. Edit their `words()` and `type()` calls to change the copy.
- `src/stage.js` sets the type, paper, grain and timeline. `src/shape.js` builds the meshes. `src/light.js` shades the WebGL geometry. The camera samples time directly, so still renders and full motion use the same scene.
- `source/` holds the input FASTA, parsed sequence, source notes and reduced structure coordinates. Rebuilding them with `python3 src/source.py` is optional and fetches the public records again. The checks in that script are specific to this HBB reference. To use local copies instead, pass the path of a directory containing `refseq.gb`, `beta.txt` and `2DN1.pdb`.
- `sound/mix.wav` is the finished stereo score. To revise it, edit `sound/compose.py` and run the commands below, then shoot again. The two WAV stems are generated locally as needed.

```sh
python3 sound/compose.py
node "$FILM" play sound/music.json -o sound/music.wav
node "$FILM" play sound/foley.json -o sound/foley.wav
node "$FILM" mix sound/cues.json -o sound/mix.wav
```

`treatment.md` describes the film; `credits.md` identifies its reference records, fonts and visual conventions. `review.md` records the two draft passes.
