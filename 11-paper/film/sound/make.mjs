// Sound for "The wrong ocean". Every time comes from cues.js, so picture and sound cannot drift apart.
// node sound/make.mjs   (needs the skill's scripts; set FILM_SOUND if this folder stands somewhere else)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ORDER, START as S, TOTAL, aim, ring, flat, guess, fly } from "../cues.js";
const here = dirname(fileURLToPath(import.meta.url)), lib = process.env.FILM_SOUND ? pathToFileURL(process.env.FILM_SOUND) : new URL("../../../skills/film-anything/scripts/lib/sound.mjs", import.meta.url);
const { RATE, encode, render, mix } = await import(lib);
const keys = (text, at, rate) => [...text].flatMap((c, i) => (/\s/.test(c) ? [] : [[at + i * rate, null, 0.05, 0.42 + 0.2 * Math.abs(Math.sin(i * 7.3)), 0.12 * Math.sin(i)]]));
const typed = [...keys("Aimed here.", S.aim + aim.type1, 0.062), ...keys("Wanted here.", S.aim + aim.type2, 0.062), ...guess.type.flatMap((t, i) => keys(["6.860", "6.603", "6.594", "70.541"][i], S.guess + t, 0.075)), ...fly.pass.slice(1, 3).map((t) => [S.fly + t + 0.04, null, 0.05, 0.5]), ...keys("18.6 nautical miles", S.fly + fly.miss, 0.052), ...keys("This agreement is considered good.", S.fly + fly.good, 0.055), ...keys("T. H. Skopinski and Katherine G. Johnson", S.fly + fly.by, 0.05)];
const land = S.fly + fly.pass[3];
const music = render({ seconds: TOTAL, bpm: 60, room: 0.45, fadeOut: 2.4, parts: [
  { play: "pad", gain: -15, notes: [[0, ["D2", "A2", "E3"], 12.6, 0.5], [S.ring, ["Bb1", "F2", "D3"], 13.2, 0.5], [S.flat, ["G1", "D2", "Bb2"], 14.6, 0.5], [S.guess, ["A1", "E2", "D3"], 10.4, 0.5], [S.fly, ["D2", "A2", "E3"], 5.2, 0.5], [S.fly + fly.pass[1], ["Bb1", "F2", "D3"], 3.5, 0.55], [S.fly + fly.pass[2], ["G1", "D2", "A2"], 4.2, 0.6], [land, ["D2", "A2", "F#3"], 10, 0.6]] },
  { play: "piano", gain: -7, notes: [[0.2, "D3", 3, 0.4], [4.4, "A3", 2.5, 0.3], [7.5, ["F3", "C4"], 3, 0.38], [S.ring + 2.9, "D3", 3, 0.35], [S.ring + 6.0, "F3", 3, 0.35], [S.flat + 0.9, "G3", 2.5, 0.35], [S.flat + 3.9, ["Bb3", "D4"], 3, 0.38], [S.flat + 12.7, ["G2", "D3", "A3"], 3, 0.45], [S.guess + 1, "A3", 2, 0.3], [S.guess + 8, ["A2", "E3"], 2, 0.4], [land + 3.4, "A4", 2, 0.28], [land + 5.9, "F#4", 2, 0.26], [land + 8.1, ["D3", "A3", "D4"], 4, 0.4]] },
] });
const bells = render({ seconds: TOTAL, bpm: 60, room: 0.5, fadeOut: 2, parts: [{ play: "bell", gain: -9, notes: [[S.aim + aim.pass, "D5", 3, 0.55], [S.ring + ring.pass, "D5", 3, 0.45], [S.ring + ring.back, "A5", 3, 0.5], [S.fly + fly.pass[0], "D5", 3, 0.45], [S.fly + fly.pass[1], "F5", 3, 0.5], [S.fly + fly.pass[2], "A5", 3, 0.55], [land, ["D5", "F#5", "A5", "D6"], 5, 0.6]] }] });
const world = render({ seconds: TOTAL, bpm: 60, room: 0.12, parts: [{ play: "tick", gain: -9, notes: typed }, { play: "snap", gain: -24, notes: typed }, { play: "whoosh", gain: -20, notes: [[S.flat + flat.open[0], null, flat.open[1] - flat.open[0], 0.5]] }] });
// pencil and needle: soft noise whose pitch and loudness follow the speed of the hand, or of the bead
const [L, R] = world; let a1 = 0, a2 = 0, seed = 7, slow = 0;
const span = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
const shotAt = (t) => { let k = ORDER[0]; for (const s of ORDER) if (t >= S[s]) k = s; return k; }, flights = { aim, ring, fly };
for (let i = 0; i < L.length; i++) {
  const t = i / RATE; if (i % 480 === 0) { const k = shotAt(t), f = flights[k]?.flight, u = t - S[k]; slow = f && !(k === "fly" && u > fly.pass[3]) ? Math.min(1, Math.abs(f(u + 0.02) - f(u - 0.02)) / 0.04 / 22) : 0; }
  const hop = Math.max(...flat.count.map((c) => span(t, S.flat + c, S.flat + c + flat.hop))), need = 0.1 * Math.sqrt(slow), v = Math.max(hop, need);
  seed = (seed * 1664525 + 1013904223) >>> 0; const n = seed / 2 ** 31 - 1, w = (2 * Math.PI * (700 + 2300 * (hop || 0.3 * slow))) / RATE; a1 += w * a2; a2 += w * (n - a1 - 0.8 * a2);
  const x = a2 * 0.11 * v * (0.75 + 0.25 * Math.sin(i * 0.0019)); L[i] += x; R[i] += x * 0.94;
}
await encode(music, join(here, "music.wav")); await encode(bells, join(here, "bells.wav")); await encode(world, join(here, "world.wav"));
const v = (file, at, gain = 0) => ({ file: `voice/${file}.wav`, at: +at.toFixed(2), gain });
const cues = { seconds: TOTAL, voice: [v("01", 1.95), v("02", 3.6), v("03", 7.2), v("04", 10.6), v("05", S.ring + 1.8), v("06", S.ring + 5.5), v("07", S.ring + 7.1), v("08", S.flat + 0.9), v("09", S.flat + 4.5), v("10", S.flat + 6.8), ...flat.count.map((c, i) => v(["11a", "11b", "11c"][i], S.flat + c)), v("12", S.flat + flat.there), v("13", S.guess + 0.15), v("14", S.guess + 3.9), v("15", S.guess + 5.3), v("16", S.guess + 7.0), v("17", S.fly + fly.pass[1] + 0.35), v("18", S.fly + fly.pass[2] + 0.35), v("19", S.fly + 11.5), v("20", land + 1.1)],
  music: [{ file: "music.wav", gain: -4, duck: 5, fadeOut: 2.4 }, { file: "bells.wav", gain: -5, duck: 2, fadeOut: 2 }], effects: [{ file: "world.wav", gain: -3 }], lufs: -16 };
writeFileSync(join(here, "cues.json"), JSON.stringify(cues, null, 1)); console.log(await mix(join(here, "cues.json"), join(here, "mix.wav")));
