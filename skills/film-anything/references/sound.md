# Sound

Half of what people call good picture is good sound. Design it before the timing is locked.

## Four layers

1. **Room.** The air of the place: wind, a projector, a server hall, paper under a hand. Quiet, always there.
2. **Objects.** Everything that moves on screen and has weight makes a sound: a tick for each planet, a key for each letter. Choose three or four kinds and keep to them.
3. **Music.** One idea. It should be able to stop.
4. **Voice.** Only if the film needs it.

Silence before the most important picture makes it twice as large.

## Music and effects from a score

```json
{ "seconds": 20, "bpm": 84, "room": 0.3, "parts": [
  { "play": "piano", "gain": -4, "notes": [[0, "D5", 1, 0.6], [1, ["A4", "F5"], 2, 0.5]] },
  { "play": "boom", "gain": -6, "notes": [[16, null, 3, 0.9]] } ] }
```

`film play score.json -o music.wav`. A note is `[beat, pitch or chord, length in beats, loudness 0–1, pan]`. Instruments: piano, pluck, bell, pad, bass, kick, snap, hat, tick, whoosh, boom, rise. Set `bpm` to 60 and beats are seconds, which is right for effects. Write the score with a small script when the film is data: one note a row, pitch from the value.

Writing music that does not embarrass you: pick one key; four chords or fewer; a melody of five notes that repeats with one change; leave half the bars empty; let the last note ring. If a music model or a licensed recording is available, use it, and say which.

Recordings you may use freely: Musopen and Open Goldberg (CC0), Freesound (filter by CC0), NASA audio (public domain). Keep the source and the licence in `credits.md`.

## Voice

`film say "…" -o voice.wav --voice af_heart` runs on this computer (Kokoro, Apache-2.0). American: af_heart, af_bella, am_michael, am_fenrir. British: bf_emma, bm_george. Also Spanish, French, Hindi, Italian, Japanese, Portuguese and Mandarin (zf_xiaoxiao, zm_yunxi). Write numbers as you want them said. Make one file a sentence, so you can place each one. A studio voice model is better for anything a client pays for.

`film words voice.wav` gives each word's time for captions. Check names and numbers: it mishears them. Always show the words you wrote, not the ones it heard.

## The mix

```json
{ "seconds": 30,
  "voice":   [{ "file": "v1.wav", "at": 2.0 }],
  "music":   [{ "file": "music.wav", "at": 0, "gain": -9, "duck": 9, "fadeOut": 2 }],
  "effects": [{ "file": "fx.wav", "at": 0, "gain": -6, "pan": 0.2 }] }
```

`film mix cues.json -o sound/mix.wav`: music steps back when someone speaks, and the whole lands at −14 LUFS with peaks under −1.5 dB, where YouTube, TikTok and X play it without changing it. `"lufs": -20` keeps a quiet film quiet.

## Following a recording

`film open song.mp3` writes `source/sound.json`: 30 readings a second of `loud`, `low`, `mid`, `high`, and `hits` in seconds. In the page: `film.level(curves.low, t)`, `film.since(curves.hits, t)`. Smooth what drives large things, keep sharp what drives small ones. Tie each band to one thing only.
