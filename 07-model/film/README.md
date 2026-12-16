# Give us 12 seconds.

Watch `out/film.mp4` with sound. The six shots follow the edge of a wing, the framework, the first blade turning, the twin propellers, the skids lifting off the sand, then the entire machine. The poster is at 10.5 seconds.

## Change the words

Edit `props.opener`, `props.name` or `props.stamp` in `film.json`. From this folder run `bash build.sh`. It extracts frames from `source/clean.mp4`, the text-free picture master, then adds the animated type and `sound/mix.wav`. This route needs Node 22+, Chromium, and FFmpeg but no 3D software. `bash build.sh --draft` renders a smaller preview. You can also put the clean master and the stereo WAV at time zero in your own editor.

The script expects the supplied film-anything skill in `../../skills/film-anything/`. Alternatively set `FILM_SKILL` to the absolute path of its `scripts/film.mjs`. Animated title code is in `motion.jsx`; the bundled `motion.js` already works. To rebuild that bundle after changing movement, install `remotion@4.0.550`, React, React DOM and esbuild outside the canvas, then run `esbuild motion.jsx --bundle --minify --outfile=motion.js` with those modules available. Manrope is included with its OFL license.

## Change the shoot or sound

`RENDER_3D=1 bash build.sh` recreates 360 images from the provided GLB using `shots/fly.py`, tested with Blender 5.3. Use `GPU=1` only for an OptiX device. The final uses 48 samples at 1920×1080. For a quick test use `W=960 SPP=12 RENDER_3D=1 bash build.sh --draft`. The script identifies connected shells specifically in this model. Its two propellers turn independently. The lighting, color, dunes and path are art direction.

`RESCORE=1 bash build.sh` rebuilds the music, engine, wind and mix with the skill and Python 3 + NumPy. The score in `sound/score.json` is original; the effects in `sound/air.py` follow the rotation curve from the 3D animation. `sound/cues.json` balances them.

The first flight duration comes from the National Park Service account linked in `source/source.md`. The aircraft name and year come from the source model filename.
