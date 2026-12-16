# Aria · editable film

Open `../film.mp4` to watch. The picture comes entirely from `pond.js`. Its four passages follow Kimiko Ishizaka’s performance of the Aria from Bach’s Goldberg Variations. Each half returns once, like a second swimmer answering the first. At 2:29 a gold moon scatters in the rain. At 4:08 it comes back between the two fish. The poster is the frame at 4:13.

## Play and edit

Serve this folder over HTTP, for example with `python3 -m http.server 8040` from this directory. Open localhost:8040 in Chromium. Click to enable audio; move the pointer for the timeline. Space pauses; arrow keys step. The browser preview uses the original audio level.

`pond.js` contains the plates, articulated koi, ornaments and camera choreography. `cuts` gives the shot boundaries in seconds; the `switch` below it stages each shot. `source/sound.json` holds the analysis at 30 samples per second. `cues.json` preserves the constant gain used in the master. The audio is the CC0 recording provided with the task, copied into `source/` to make the project portable.

## Render again

Work on a local copy of this folder outside the synced canvas. For the fast path use Node 24 and FFmpeg with libx264. From the copied folder:

```sh
npm install --no-save @napi-rs/canvas@1.2.1
node render.cjs 4
node render.cjs
```

The first run makes a four-second test. The second sends the same Canvas artwork directly to the encoder and produces `out/film.mp4` with stereo audio at +6.3 dB. This path avoids a large temporary file. A short direct render was tested. The delivered master went through a lossless picture intermediate and `film mix`, so the encodes need not be byte-identical.

Alternatively use the supplied film-anything skill. From the canvas root, with the paths as delivered, these are the browser renderer commands (Node, Chrome and FFmpeg). Point the paths at your local project copy to keep caches outside the shared folder.

```sh
FILM=skills/film-anything/scripts/film.mjs
node "$FILM" shoot Codex/film --still 253
node "$FILM" shoot Codex/film --draft
node "$FILM" mix Codex/film/cues.json -o Codex/film/.film/master.wav
node "$FILM" shoot Codex/film --sound .film/master.wav --crf 21
node "$FILM" check Codex/film/out/film.mp4
```

## Master check

1920 × 1080, H.264, 30 fps, 8,986 frames. The 48 kHz stereo AAC track runs 299.520 seconds. Video ends 13 ms later, within the final frame. Measured loudness is −20.2 LUFS, true peak −2.1 dB, and loudness range 10.1 LU, the same range as the supplied performance. The quiet level is intentional; the camera lets the final resonance die away. Two draft reviews and a final contact-sheet inspection preceded delivery.
