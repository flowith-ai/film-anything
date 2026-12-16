// The score, computed from the same clock as the picture (timing.js). node sound/score.mjs > sound/score.json
import "../timing.js";
const T = globalThis.T;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const parts = [];
const part = (play, gain, notes, pan) => parts.push({ play, gain, ...(pan != null ? { pan } : {}), notes });

// room: a low machine hum in D, dropping out for the silence before the correction
part("pad", -20, [[0, ["D2", "A2"], 22.4, 0.5], [24.3, ["D2", "A2"], 20.2, 0.5]]);

// objects 1: keys. One tick per typed character of the name; the body and tree type in bursts
const keys = [];
for (let i = 0; i < 40; i++) { const t = T.hashTypeStart + i / T.hashRate; if (t >= 0) keys.push([t, "C6", 0.05, 0.55 + rnd() * 0.3, (rnd() - 0.5) * 0.3]); }
for (let t = T.bodyType[0]; t < T.bodyType[1]; t += 0.055 + rnd() * 0.03) keys.push([t, "D6", 0.04, 0.25 + rnd() * 0.2, (rnd() - 0.5) * 0.4]);
for (let t = T.treeHeader[0]; t < T.treeEntries[1] + 0.25; t += 0.045 + rnd() * 0.03) keys.push([t, "C6", 0.04, 0.22 + rnd() * 0.2, (rnd() - 0.5) * 0.4]);
part("tick", -8, keys);
// objects 2: the printer, a soft fast roll while the files come down
const roll = [];
for (let t = T.print[0]; t < T.print[1]; t += 0.03) roll.push([t, null, 0.05, 0.12 + 0.1 * Math.sin((t - T.print[0]) * 9) ** 2, (rnd() - 0.5) * 0.8]);
part("hat", -16, roll);
// objects 3: names rerolling, a flutter for each hop
const flut = [];
T.hop.forEach(([, , a, b], k) => { for (let t = a; t < b; t += 0.028) flut.push([t, ["G6", "A6", "C7", "D7"][Math.floor(rnd() * 4)], 0.03, 0.18 + k * 0.05, (rnd() - 0.5) * 0.6]); });
part("tick", -10, flut);
// the pen: caret and the letter
part("snap", -10, [[T.caret[0] + 0.05, null, 0.2, 0.5], [T.gDrop[1] - 0.05, null, 0.3, 0.8]]);
// camera moves
part("whoosh", -17, [[T.pullToCommit[0] + 0.1, null, 1.6, 0.4], [T.toWide[0] + 0.4, null, 2.6, 0.5], [T.toLine90[0] + 0.3, null, 2.6, 0.45], [T.hop[0][0], null, 1.2, 0.45], [T.toFinal[0] + 0.3, null, 3, 0.35]]);
// the big one
part("boom", -6, [[T.hop[4][3], null, 3.5, 0.9]]);

// music: one five-note idea on a bell, D minor, half the bars empty, the last note rings
const motif = ["D5", "F5", "A5", "G5", "E5"];
const phrase = (at, last, v = 0.5) => motif.map((n, i) => [at + i * 0.55, i === 4 ? last : n, i === 4 ? 2.5 : 0.6, v - i * 0.03]);
part("bell", -13, [
  ...phrase(T.pullToCommit[1] - 0.2, "E5", 0.4),
  [T.toWide[1], ["D4", "A4", "F5"], 4, 0.5],
  ...phrase(T.toWide[1] + 1.2, "C5", 0.35),
  [T.hop[4][3] + 0.1, ["D4", "A4", "D5"], 4, 0.45],
  ...phrase(T.undo[1] + 0.6, "F5", 0.4),
  [T.ring[0] + 0.3, ["D4", "A4", "D5", "F5"], 5, 0.5],
]);
part("piano", -14, [[T.toWide[1], ["D3", "A3"], 4, 0.45], [T.ring[0] + 0.3, ["D3", "A3"], 5, 0.45], [T.hop[4][3] + 0.05, ["D2", "D3"], 3, 0.5]]);

console.log(JSON.stringify({ seconds: T.end, bpm: 60, room: 0.3, parts }, null, 1));
