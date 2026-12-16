# The typo that holds up git

[![The typo that holds up git](poster.jpg)](https://github.com/flowith-ai/film-anything/raw/films/09-repo/web.mp4)

**Made from:** The first commit of git (`github.com/git/git/tree/e83c516`)  
**The sentence:** “Film this.”  
**Made by:** Claude Code, Opus 5.5 · Flowith · 64 minutes · $0.95 on an Infinite plan

Two sentences: the first take had the story but looked flat, so one more asked for a real printout on a desk, with a lens and low light. The typo is real. We recomputed the changed names with git and they match.

**[Download the project](https://github.com/flowith-ai/film-anything/releases/download/v0.1.0/09-repo.zip)**: the film at full size, every picture, the data, the sound and the code. Or take only [the source](https://github.com/flowith-ai/film-anything/tree/films/09-repo/film), change it and shoot it again:

```bash
npx degit flowith-ai/film-anything/09-repo/film#films film
npx github:flowith-ai/film-anything shoot film
```

---

## The typo that holds up git

Source: https://github.com/git/git/tree/e83c5163316f89bfbde7d9ab23ca2e25604af290 — git's first commit, Linus Torvalds, Thu 7 Apr 2005 15:13:13 −0700. 11 files, 1,244 lines.

## Five things that surprised me
1. ~~Linus wrote git~~ (anybody would say it)
2. The commit's name is not chosen: rebuilding it from its contents gives `e83c5163…` again, byte for byte (checked with `git commit-tree`).
3. The README itself says it: "All objects are named by their content."
4. The README has a typo on line 90: "file mode **chane** information".
5. Fixing that one letter turns the README into blob `2af4925e…`, the tree into `703ae3b0…` and the commit into `028697ec…` (computed with real git, same author and date).
6. The README: "You can't later fake any step of the way once you have the name of a changeset."

## The line
A film where we see **one typo in git's first commit get fixed, and every name above it change**, and by the end we understand **why the typo is still there: the name is a seal over every byte**.

## What changes?
First picture: a 40-character string being typed, meaningless. Last picture: the same string, sitting on top of 1,244 lines it seals, with the typo ringed in pencil — left as it is.

## The one picture
The pyramid made only of text — commit, tree, 11 files — with a red thread running from one red "g" on line 90 up to a commit name that has turned completely red.

## What carries us
The name. We follow it down (commit → tree → README → line 90) and the red letter carries us back up.

## Look
A real printout on a desk at night. One wide sheet (1 unit = 0.2 mm, so about 1.3 m across), unfolded, its creases still standing; one warm lamp low at the left, a trace of cold night; a roll, a mug, a pencil and one red pen. Filmed through `lens.js`: real depth of field, soft shadows, motion blur. Focus does the pointing. DejaVu Sans Mono for everything. Red belongs to the correction: the pen, the letter, and every name it breaks.

## Shape: the machine (≈44 s)
- 0–4 the hash typing, far too close
- 4–9 pull back: what the commit holds (tree, author, date, message)
- 9–13.5 follow `tree` down: 11 entries
- 13.5–19.5 down to the 11 files; wide: the whole pyramid
- 19.5–23 dive to README line 90. Silence.
- 23.3–24.3 red caret, a "g"
- 24.5–30.5 cascade up: blob, tree entry, tree, commit — every name rerolls in red
- 30.8–39.6 "Fix one letter…" then the README quote; red lifts, the real names return
- 38.7–44.5 the lens goes back down to line 90: the typo ringed in pencil, “Line 90 still says “chane”.” written beside it, the red pen laid down

## Sound
Room: low machine hum. Objects: a key tick per typed character, a fast flutter for rerolling names, a pen snap for the red g. Music: a few sparse bell/piano notes; silence before the correction; low boom when the commit name finishes changing.

## State (run 2, 2026-12-16)
Same story, words, numbers, timing and sound as run 1; new picture. Delivered: `../The typo that holds up git — on the desk.mp4` (1920×1080, 30 fps, 44.5 s).
- `desk.js`: room, light, objects, camera keys (what it looks at, zoom, height, side, stop, exposure, focus). `ink.js`: everything on the sheet. `timing.js`: the clock and the words. `data.js`: the hashes, computed with git (see credits.md).
- Still: `FILM_NO_SANDBOX=1 film shoot film --still 23.8 --size 960x540 --set samples=24 --set ink=3072` (seconds, no graphics card).
- Final: needs a graphics card, 3 min on an RTX PRO 6000: `CHROME_PATH=$PWD/film/chrome-gpu.sh FILM_NO_SANDBOX=1 film shoot film --workers 12`. Without that wrapper Chrome on an NVIDIA Linux machine falls back to software. ANGLE's Vulkan setting lost the picture at full size; gl-egl is right.
- The shoot (crf 16) was 159 MB because of the grain; the delivered file is the same picture at crf 20, preset slow.
- Sound, if it changes: `node sound/score.mjs > sound/score.json`, `film play sound/score.json -o sound/music.wav`, then `film mix cues.json -o mix.wav` inside `sound/`.
