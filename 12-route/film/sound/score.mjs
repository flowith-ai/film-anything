// One note for each sun. The whole tune is heard only at the end. D major; the false sun is the missing fourth note.
import { writeFileSync } from "node:fs";
const sun = ["A4", "D5", "E5", "F#5", "A5"], piano = [], pad = [], bass = [];
const light = (t, n, low, chord, len = 5) => { piano.push([t, n, 4, 0.62], [t + 0.02, low, 5, 0.4, -0.2]); pad.push([t - 0.35, chord, len, 0.3]); };
light(14.95, sun[0], "D3", ["D4", "A3"], 2.6); light(21.95, sun[1], "B2", ["D4", "F#3", "B3"], 1.6); light(30.3, sun[2], "G2", ["B3", "D4", "G3"], 5.2); piano.push([32.6, "D5", 3, 0.3], [34.1, "B4", 3, 0.26]);
piano.push([37.3, sun[3], 2.2, 0.5]); light(49.45, sun[4], "D3", ["A3", "D4", "F#4"], 1.7);
// low open fifths under the going
for (const [t, n, l] of [[0.15, ["D2", "A2"], 4.2], [4.6, ["D2", "A2", "D3"], 5.4], [10.6, ["D2", "A2"], 3.6], [17.7, ["C2", "G2"], 2.6], [23.6, ["Bb1", "F2", "Db3"], 5.6], [52.7, ["B1", "F#2", "D3"], 2.4]]) bass.push([t, n, l, 0.3]);
piano.push([0.15, "D2", 4, 0.5], [8.7, "A3", 4, 0.34], [9.3, "D4", 4, 0.3], [23.6, "Bb1", 5, 0.5], [52.75, "B1", 5, 0.6], [52.78, "F#3", 4, 0.34]);
// the rift over South Georgia, then ashore, then the sheet
pad.push([55.2, ["G3", "B3", "D4"], 2.8, 0.34], [58.2, ["A3", "D4", "E4"], 3.4, 0.3], [61.4, ["G3", "B3", "D4"], 2.4, 0.26], [63.9, ["D3", "A3", "D4", "F#4"], 4.2, 0.36]); piano.push([55.6, "G2", 4, 0.4], [56.2, "D4", 3, 0.3], [58.3, "A2", 4, 0.4], [58.9, "E4", 3, 0.28], [61.4, "G2", 3, 0.3]);
[64.0, 64.45, 64.9, 65.35, 65.95].forEach((t, i) => piano.push([t, sun[i], i === 4 ? 3.2 : 2.4, 0.6 + i * 0.03])); piano.push([64.0, "D2", 5, 0.5], [64.02, "A2", 5, 0.34], [65.95, ["D3", "F#4"], 3.2, 0.36]);
writeFileSync(new URL("score.json", import.meta.url), JSON.stringify({ seconds: 69, bpm: 60, room: 0.42, roomSize: 1.6, fadeOut: 1.2, parts: [{ play: "piano", gain: -3, notes: piano }, { play: "pad", gain: -15, notes: pad }, { play: "pad", gain: -15, notes: bass }] }));
writeFileSync(new URL("cues.json", import.meta.url), JSON.stringify({ seconds: 69, lufs: -16, music: [{ file: "music.wav", at: 0, gain: -5, fadeOut: 1 }], effects: [{ file: "world.wav", at: 0, gain: -1 }] }));
