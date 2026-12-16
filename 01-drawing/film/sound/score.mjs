// Sound from the same numbers as the picture: node sound/score.mjs, then film play and film mix (see make.sh).
// The idea: one note for each letter. Twelve letters climb a scale and stop on the leading note, unfinished. The gallop is those twelve notes, fast.
// The six letters of his name play the last five again and then the one that was missing.
import { writeFileSync } from "node:fs";
import * as S from "../story.js";
const { T, clamp, lerp, ramp, hash } = S, SR = 48000, N = Math.round(T.end * SR), D = new URL("./", import.meta.url).pathname;
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647), seed / 1073741823.5 - 1);
const buf = () => [new Float32Array(N), new Float32Array(N)];
const wav = (f, [L, R]) => { const b = Buffer.alloc(44 + N * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + N * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(N * 4, 40); for (let i = 0; i < N; i++) { b.writeInt16LE(Math.round(clamp(L[i], -1, 1) * 32000), 44 + 4 * i); b.writeInt16LE(Math.round(clamp(R[i], -1, 1) * 32000), 46 + 4 * i); } writeFileSync(D + f, b); };
const band = () => { let a = 0, b = 0; return (x, fc, q) => { const w = Math.min(1.2, (2 * Math.PI * fc) / SR); a += w * b; const h = x - a - q * b; b += w * h; return b * q; }; };
const space = ([L, R], wet, size) => { const d = [1557, 1617, 1491, 1422, 1277, 1356].map((x) => Math.round(x * size)), B = d.map((n) => new Float32Array(n)), P = d.map(() => 0), F = d.map(() => 0), g = 0.8; for (let i = 0; i < N; i++) { const x = (L[i] + R[i]) * 0.5; let l = 0, r = 0; for (let k = 0; k < 6; k++) { const y = B[k][P[k]]; F[k] += 0.4 * (y - F[k]); B[k][P[k]] = x * 0.4 + F[k] * g; P[k] = (P[k] + 1) % d[k]; k & 1 ? (r += y) : (l += y); } L[i] += l * wet * 0.5; R[i] += r * wet * 0.5; } return [L, R]; };

/* ---------- the point on the bark ---------- */
{
  const o = buf(), K = 2000, M = Math.ceil(T.end * K), vx = new Float32Array(M), vy = new Float32Array(M), self = new Float32Array(M);
  let was = S.pen(0); for (let i = 1; i < M; i++) { const p = S.pen(i / K); if (p && was && p.on && was.on && p.stroke === was.stroke) { vx[i] = (p.x - was.x) * K; vy[i] = (p.y - was.y) * K; } was = p; }
  for (const n in S.MADE) { const m = S.MADE[n]; if (m.pen && !m.escape) continue; const I = S.ink[n]; for (let i = Math.max(1, Math.floor(m.a * K)); i < Math.min(M, m.b * K); i++) { const v = (S.progress(n, i / K) - S.progress(n, (i - 1) / K)) * I.len * K; self[i] = Math.max(self[i], v); } }
  const b1 = band(), b2 = band(), b3 = band(), c1 = band(), c2 = band(); let ph = 0, ph2 = 0, a = 0, a2 = 0, sp = 0, sp2 = 0;
  for (let i = 0; i < N; i++) { const k = Math.min(M - 1, Math.floor((i / SR) * K)), v = Math.hypot(vx[k], vy[k]); sp += 0.0015 * (v - sp); sp2 += 0.002 * (self[k] - sp2); a += 0.003 * (Math.min(1, (v / 620) ** 0.7) - a); a2 += 0.003 * (Math.min(1, (self[k] / 1500) ** 0.8) - a2);
    ph += (Math.abs(vx[k]) / 3.6 + Math.abs(vy[k]) * 0.06) / SR; ph -= Math.floor(ph); ph2 += sp2 / 9 / SR; ph2 -= Math.floor(ph2);
    const n = rnd(), g = 0.3 + 1.1 * Math.exp(-ph * 4), s = (b1(n, 1500 + sp * 1.5, 0.7) * 1.0 + b2(n, 3900 + sp * 1.2, 0.9) * 0.45 + b3(n * g, 330, 0.25) * 0.9) * a * g, e = (c1(n, 900 + sp2 * 0.95, 0.5) * 0.9 + c2(n, 3000 + sp2, 0.9) * 0.22) * a2 * (0.55 + 0.6 * Math.exp(-ph2 * 3));
    o[0][i] = s * 0.72 + e * 0.5; o[1][i] = s * 0.6 + e * 0.5; }
  wav("scratch.wav", space(o, 0.10, 0.5));
}
/* ---------- knocks ---------- */
const hit = (o, t, g, pan, modes, click, dec = 1) => { const i0 = Math.round(t * SR), n = Math.round(0.6 * SR * dec), gl = Math.cos(((pan + 1) * Math.PI) / 4) * 1.41 * g, gr = Math.sin(((pan + 1) * Math.PI) / 4) * 1.41 * g, c = band(); for (let i = 0; i < n && i0 + i < N; i++) { if (i0 + i < 0) continue; const s = i / SR; let x = 0; for (const [f, a, d] of modes) x += a * Math.sin(2 * Math.PI * f * s * (1 + 0.25 * Math.exp(-s * 90))) * Math.exp(-s / d); x += c(rnd(), 2600, 0.8) * click * Math.exp(-s * 170); x *= Math.min(1, i / 24); o[0][i0 + i] += x * gl; o[1][i0 + i] += x * gr; } };
const grit = (o, t, n, spread, g, pan) => { for (let k = 0; k < n; k++) { const r = (rnd() + 1) / 2, f = 2200 + 4200 * ((rnd() + 1) / 2); hit(o, t + spread * r * r + 0.02, g * (0.3 + 0.7 * ((rnd() + 1) / 2)), clamp(pan + rnd() * 0.5, -1, 1), [[f, 0.5, 0.004], [f * 0.43, 0.3, 0.006]], 0.5, 0.06); } };
{
  const o = buf(); // bored: tap, tap, tap
  S.TAPS.forEach((t, i) => hit(o, t, 0.34 - i * 0.06, 0.35, [[410, 0.6, 0.03], [980, 0.45, 0.014], [2150, 0.25, 0.006]], 0.5, 0.4));
  for (const m of Object.values(S.MADE)) if (m.pen && m.a > 0) hit(o, m.a, 0.07, 0.1, [[520, 0.5, 0.012], [1700, 0.4, 0.005]], 0.6, 0.2);
  wav("taps.wav", space(o, 0.12, 0.5));
}
{
  const o = buf(), shots = [[0, 0.9], [S.RIDE0 + 5 * S.CYCLE, 1.25], [S.RIDE0 + 6.5 * S.CYCLE, 0.75], [T.low, 1.0], [S.RIDE0 + 11 * S.CYCLE, 0.5]];
  S.HOOFS.forEach((h, i) => { let g = shots.filter((s) => h.t >= s[0]).at(-1)[1], pan = h.n[0] === "f" ? -0.25 : 0.2; if (h.run) { const far = clamp(S.where(h.t) / 1900); g = lerp(1.15, 0.12, far); pan = lerp(0, 0.8, far); if (h.t > T.hit) return; } const f = { hleg1: 92, hleg2: 104, fleg2: 118, fleg1: 84 }[h.n], a = { hleg1: 0.7, hleg2: 0.62, fleg2: 0.75, fleg1: 1 }[h.n]; hit(o, h.t, 0.62 * g * a, pan, [[f, 1, 0.06], [f * 2.31, 0.5, 0.035], [f * 5.2, 0.28, 0.014], [f * 9.7, 0.12, 0.007]], 0.35, 0.5); grit(o, h.t, 5, 0.22, 0.035 * g, pan); });
  wav("hooves.wav", space(o, 0.14, 0.8));
}
{
  const o = buf(); // the blow, the fall, his breath, and the museum
  hit(o, T.hit, 1.0, 0, [[58, 1.1, 0.22], [121, 0.8, 0.12], [263, 0.6, 0.06], [702, 0.5, 0.025], [1630, 0.35, 0.012]], 1.8, 1.4); for (let k = 0; k < 7; k++) hit(o, T.hit + 0.012 + k * 0.016 + 0.006 * rnd(), 0.3, rnd() * 0.5, [[900 + 1500 * hash(k), 0.6, 0.008], [380, 0.4, 0.02]], 1.2, 0.2);
  grit(o, T.hit + 0.05, 34, 1.1, 0.075, 0); hit(o, T.hit + 1.4, 0.5, -0.1, [[66, 1, 0.12], [148, 0.6, 0.07], [390, 0.25, 0.03]], 0.5, 0.8); grit(o, T.hit + 1.42, 20, 0.7, 0.05, -0.1);
  const b = band(), b2 = band(); for (let i = 0; i < SR * 0.95; i++) { const s = i / SR, e = Math.min(1, s / 0.05) * Math.exp(-Math.max(0, s - 0.1) * 5.2), n = rnd(), x = (b(n, 820 + 500 * e, 0.9) + 0.5 * b2(n, 2600, 1.1)) * e * 0.42, j = i + Math.round((T.blow - 0.03) * SR); o[0][j] += x * (1 - s * 0.5); o[1][j] += x * (0.8 + s * 0.3); }
  wav("events.wav", space(o, 0.16, 1.0));
}
{
  const o = buf(); [0, 0.62, 1.2, 1.83, 2.4].forEach((d, i) => hit(o, T.words + 0.55 + d, 0.10 - i * 0.012, 0.35 + i * 0.12, [[180, 0.7, 0.03], [640, 0.6, 0.015], [1500, 0.5, 0.008]], 0.5, 0.3)); space(o, 1.5, 2.6);
  // air: a quiet wooden room, the wind of the ride, then a large hall
  let l1 = 0, l2 = 0, r1 = 0, r2 = 0; const w = band(), w2 = band(), h = band(), h2 = band(); for (let i = 0; i < N; i++) { const t = i / SR; const a = rnd(), b = rnd(); l1 += 0.012 * (a - l1); r1 += 0.012 * (b - r1); const ride = ramp(t, S.RIDE0 - 0.2, S.RIDE0 + 1.6) * (1 - ramp(t, T.hit - 0.02, T.hit + 0.03)), hall = ramp(t, T.pull + 0.3, T.pull + 3), gust = 0.65 + 0.35 * Math.sin(t * 2.1) * Math.sin(t * 0.83 + 1); const still = 1 - 0.75 * ramp(t, T.hit, T.hit + 0.05) * (1 - ramp(t, T.name - 0.9, T.name));
    o[0][i] += l1 * 0.10 * still + (w(a, 420 + 260 * gust, 0.5) * 0.10 * gust) * ride + (l1 * 0.16 + h(a, 1900, 1.2) * 0.010 + Math.sin(2 * Math.PI * 100 * t) * 0.0035) * hall; o[1][i] += r1 * 0.10 * still + (w2(b, 470 + 280 * gust, 0.5) * 0.10 * gust) * ride + (r1 * 0.16 + h2(b, 2100, 1.2) * 0.010 + Math.sin(2 * Math.PI * 100 * t + 0.4) * 0.0035) * hall; }
  for (let k = 0; k < 26; k++) { const t = 0.3 + hash(k + 3) * 17; hit(o, t, 0.02 + 0.03 * hash(k), hash(k + 9) * 1.4 - 0.7, [[1400 + 2600 * hash(k + 5), 0.6, 0.004]], 0.8, 0.06); } // a stove, far off
  wav("air.wav", o);
}
/* ---------- the string ---------- */
const scale = ["F#3", "G3", "A3", "B3", "C#4", "D4", "E4", "F#4", "G4", "A4", "B4", "C#5"], up = [...scale, "D5", "E5", "F#5", "G5", "A5"];
const lesson = S.LETTERS.map(([, a], i) => [Math.max(0.02, a), scale[i], i === 11 ? 3.2 : 1.5, i < 7 ? 0.78 : 0.74 - (i - 7) * 0.05]);
const R = T.run, m = S.MADE, draw = [["front", "D4"], ["hhead", "F#4"], ["ear3", "A4"], ["ear2", "B4"], ["ear1", "C#5"], ["legL", "E4"], ["handL", "F#4"], ["head", "D4"], ["nose", "F#4"], ["mouth", "E4"], ["eyeL", "A4"], ["eyeR", "C#5"], ["browL", "B3"], ["browR", "A3"]].map(([n, p]) => [m[n].a, p, 1.4, 0.62]);
writeFileSync(D + "lesson.json", JSON.stringify({ seconds: T.end, bpm: 60, room: 0.22, roomSize: 0.7, parts: [{ play: "pluck", gain: 0, notes: [...lesson, ...lesson.map(([t, n, l, v]) => [t + 0.004, n.replace(/\d/, (d) => d - 1), l, v * 0.35])] }, { play: "pluck", gain: -2, notes: draw }] }));
// the ride: twelve notes to the bar, four bars, then the last stride holds its breath
const e = S.CYCLE / 3, notes = [], bass = [], top = [], bars = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [12, 9, 7, 5, 9, 7, 5, 2, 7, 5, 2, 5], [1, 3, 5, 8, 5, 8, 10, 8, 10, 12, 10, 13], [14, 12, 9, 12, 9, 7, 9, 7, 5, 4, 6, 9]], roots = [["D3", "A2"], ["D3", "A2"], ["G2", "D3"], ["A2", "E3"]];
bars.forEach((b, k) => { b.forEach((n, i) => notes.push([S.RIDE0 + (k * 12 + i) * e, up[n], 0.7, (i % 3 === 0 ? 0.92 : i % 3 === 2 ? 0.66 : 0.5) * (0.8 + 0.06 * k), ((i % 3) - 1) * 0.25])); for (let c = 0; c < 4; c++) { const t = S.RIDE0 + (k * 4 + c) * S.CYCLE; bass.push([t, roots[k][c & 1], 0.6, 0.95]); if (k > 0) bass.push([t + 2 * e, roots[k][0], 0.3, 0.5]); } });
["A4", "C#5", "E5"].forEach((n, i) => notes.push([S.RIDE0 + 16 * S.CYCLE + i * e, n, 0.5, 0.95])); bass.push([S.RIDE0 + 16 * S.CYCLE, "A2", 0.5, 1]);
const tune = [["F#5", 0, 2], ["E5", 2, 1], ["D5", 3, 1], ["A4", 4, 2], ["B4", 6, 1], ["D5", 7, 1], ["B4", 8, 2], ["D5", 10, 1], ["E5", 11, 1], ["E5", 12, 2], ["C#5", 14, 1], ["A4", 15, 1]]; tune.forEach(([n, c, l]) => { if (c >= 4) top.push([S.RIDE0 + c * S.CYCLE, n, l * S.CYCLE, 0.8]); });
const drone = [[R + 0.35, "D2", 5.4, 0.5], [R + 1.5, "A2", 4.6, 0.45], [R + 3.0, "D3", 3.1, 0.35], [S.RIDE0, "D2", 4.1, 0.62], [S.RIDE0, "A2", 4.1, 0.5], [S.RIDE0 + 8 * S.CYCLE, "G2", 1.9, 0.65], [S.RIDE0 + 8 * S.CYCLE, "D3", 1.9, 0.5], [S.RIDE0 + 12 * S.CYCLE, "A2", 2.2, 0.7], [S.RIDE0 + 12 * S.CYCLE, "E3", 2.2, 0.55]];
drone.push([T.meet, "D#2", 1.5, 0.95], [T.meet, "A#1", 1.5, 0.8]);
const cut = (p) => p.map(([t, n, l, ...r]) => [t, n, Math.min(l, Math.max(0.05, T.hit - t)), ...r]);
writeFileSync(D + "ride.json", JSON.stringify({ seconds: T.end, bpm: 60, room: 0.2, roomSize: 0.8, parts: [{ play: "pluck", gain: 0, notes: cut(notes) }, { play: "pluck", gain: -2, notes: cut(bass) }, { play: "bass", gain: -19, notes: cut(bass.filter((b, i) => b[3] > 0.6)) }, { play: "pluck", gain: 1, notes: cut(top).flatMap((n) => [n, [n[0] + 0.012, n[1].replace(/\d/, (d) => +d - 1), n[2], n[3] * 0.6]]) }, { play: "pad", gain: -15, notes: cut(drone) }] }));
const name = S.NAME.map(([, a], i) => [a, ["F#4", "G4", "A4", "B4", "C#5", "D5"][i], i === 5 ? 4 : 1.2, i === 5 ? 0.85 : 0.68]), home = S.NAME[5][1];
writeFileSync(D + "name.json", JSON.stringify({ seconds: T.end, bpm: 60, room: 0.55, roomSize: 1.7, fadeOut: 1.6, parts: [{ play: "pluck", gain: 0, notes: [...name, [home + 0.01, "D4", 4, 0.5], [home + 0.02, "D3", 4, 0.5], [T.pull + 1.0, "D3", 4, 0.5], [T.pull + 1.25, "A3", 4, 0.42], [T.pull + 1.5, "F#4", 4, 0.4], [T.words, "D4", 4, 0.55], [T.words + 0.01, "A3", 4, 0.4], [T.words + 1.5, "F#4", 4, 0.42], [T.words + 3.4, "F#3", 4, 0.6]] }, { play: "pad", gain: -17, notes: [[T.pull + 0.8, "D2", 7.6, 0.5], [T.pull + 1.2, "A2", 7.2, 0.4], [T.pull + 2.2, "F#3", 5.8, 0.25]] }] }));
writeFileSync(D + "cues.json", JSON.stringify({ seconds: T.end, lufs: -14.5, music: [{ file: "lesson.wav", at: 0, gain: -9, fadeOut: 0.1 }, { file: "ride.wav", at: 0, seconds: T.hit + 0.05, gain: -4.5, fadeOut: 0.05 }, { file: "name.wav", at: 0, gain: -9, fadeOut: 0.6 }], effects: [{ file: "scratch.wav", at: 0, gain: -3 }, { file: "taps.wav", at: 0, gain: -3 }, { file: "hooves.wav", at: 0, gain: -5.5 }, { file: "events.wav", at: 0, gain: -2 }, { file: "air.wav", at: 0, gain: 0 }] }, null, 1));
