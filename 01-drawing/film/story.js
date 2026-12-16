// The story as pure numbers: same second, same world. Used by the page (picture) and by sound/score.mjs (sound).
// Units are pixels of the source photograph, so everything lands exactly where Onfim scratched it.
import { STROKES } from "./data.js";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const soft = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)), ramp = (t, a, b) => soft((t - a) / (b - a));
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export { clamp, lerp, soft, ramp, hash };

/* ---------- strokes, measured ---------- */
export const ink = {};
for (const [n, o] of Object.entries(STROKES)) {
  const l = [0]; for (let i = 1; i < o.p.length; i++) l.push(l[i - 1] + Math.hypot(o.p[i][0] - o.p[i - 1][0], o.p[i][1] - o.p[i - 1][1]));
  ink[n] = { n, p: o.p, k: o.k, w: o.w / 2, l, len: l.at(-1) };
}
const at = (s, d) => { const l = s.l; let i = 1; while (i < l.length - 1 && l[i] < d) i++; const u = clamp((d - l[i - 1]) / Math.max(1e-6, l[i] - l[i - 1])); return [lerp(s.p[i - 1][0], s.p[i][0], u), lerp(s.p[i - 1][1], s.p[i][1], u)]; };

/* ---------- when every stroke is made ---------- */
export const T = { lesson: 0, stop: 8.5, run: 10.1, face: 14.15, ride: 16.35, low: 21.49, meet: 24.46, hit: 26.08, still: 27.95, name: 29.25, blow: 32.4, pull: 33.95, words: 37.45, end: 43.75 };
// brisk at first, then slower and slower
export const LETTERS = [["A", 0, 1.3], ["B", 1.42, 1.95], ["V", 2.06, 2.55], ["G", 2.66, 3.02], ["D", 3.13, 3.62], ["E", 3.73, 4.05], ["Z", 4.16, 4.68], ["S", 4.98, 5.34], ["Q", 5.5, 5.98], ["I", 6.2, 6.76], ["J", 7.02, 7.44], ["K", 7.74, 8.5]];
export const NAME = [["O", 29.25, 29.6], ["N", 29.75, 30.15], ["F", 30.27, 30.67], ["M", 30.79, 31.19], ["W", 31.31, 31.65], ["Y", 31.8, 32.2]];
const made = {}; // name -> {a, b, rev, pen}
const seq = []; // the stylus's own diary
for (const [L, a, b] of [...LETTERS, ...NAME]) {
  const parts = Object.keys(ink).filter((n) => new RegExp(`^${L}\\d$`).test(n)), gap = L === "A" ? 0.09 : 0.055, tot = parts.reduce((s, n) => s + ink[n].len + 6, 0), room = b - a - gap * (parts.length - 1);
  let t = a; for (const n of parts) { const d = (room * (ink[n].len + 6)) / tot; made[n] = { a: t, b: t + d, pen: true }; seq.push({ n, a: t, b: t + d }); t += d + gap; }
}
// the film opens in the middle of the first stroke
made.A1.a = seq[0].a = -0.42;
const self = (n, a, b, rev) => (made[n] = { a, b, rev });
const R = T.run;
made.back = { a: R, b: R + 1.55, pen: true, escape: true };
self("front", R + 1.5, R + 2.15, true); self("belly", R + 1.5, R + 2.2); self("rump", R + 1.95, R + 2.2); self("tail", R + 2.1, R + 2.35);
self("hhead", R + 2.15, R + 2.4); self("ear3", R + 2.42, R + 2.5, true); self("ear2", R + 2.54, R + 2.62); self("ear1", R + 2.66, R + 2.74);
self("hleg2", R + 2.1, R + 2.45); self("hleg1", R + 2.25, R + 2.55); self("fleg2", R + 2.4, R + 2.7); self("fleg1", R + 2.55, R + 2.85);
self("legL", R + 2.95, R + 3.3, true); self("footR", R + 2.95, R + 3.02); self("legR", R + 3.0, R + 3.35, true); self("bodyL", R + 3.3, R + 3.55, true); self("bodyR", R + 3.35, R + 3.55, true);
self("reinT", R + 3.0, R + 3.6); self("reinB", R + 3.05, R + 3.62); self("handL", R + 3.55, R + 3.66); self("fL1", R + 3.6, R + 3.7); self("fL2", R + 3.64, R + 3.74); self("fL3", R + 3.68, R + 3.78); self("armL", R + 3.6, R + 3.8, true);
self("armR", R + 3.6, R + 3.8); self("handR", R + 3.75, R + 3.85); self("fR1", R + 3.8, R + 3.9); self("fR2", R + 3.84, R + 3.94); self("spear", R + 3.9, R + 4.4);
self("head", R + 3.75, R + 4.35);
self("nose", R + 4.5, R + 4.62); self("mouth", R + 4.68, R + 4.84); self("eyeL", R + 4.98, R + 5.04); self("eyeR", R + 5.12, R + 5.18); self("browL", R + 5.36, R + 5.44); self("browR", R + 5.48, R + 5.58);
export const MADE = made;
const ENEMY = Object.keys(ink).filter((n) => /^e([a-z]+[TB]?\d?)$/.test(n) && !/^ear\d|^eye/.test(n));
const progress = (n, t) => { const m = made[n]; if (!m) return ENEMY.includes(n) ? (t > T.face ? 1 : 0) : 0; let u = clamp((t - m.a) / (m.b - m.a)); if (m.escape) u = u ** 1.75; else if (m.pen) u = lerp(u, soft(u), 0.55); else u = soft(u); return u; };

/* ---------- the stylus ---------- */
export function pen(t) {
  // {x, y, z, on, press, dir}. z in px above the bark.
  let out = null;
  for (let i = 0; i < seq.length; i++) {
    const s = seq[i], I = ink[s.n];
    if (t <= s.b && t >= s.a) { const u = progress(s.n, t), p = at(I, u * I.len); return { x: p[0], y: p[1], z: 0, on: 1, stroke: s.n }; }
    const nx = seq[i + 1];
    if (t > s.b && nx && t < nx.a && nx.a - s.b < 1) {
      const A = at(I, I.len), B = at(ink[nx.n], 0), u = soft((t - s.b) / (nx.a - s.b)), g = nx.a - s.b, h = Math.min(26, Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.35 + 6);
      return { x: lerp(A[0], B[0], u), y: lerp(A[1], B[1], u), z: Math.sin(Math.PI * u) * h, on: 0 };
    }
  }
  const K = at(ink.K3, ink.K3.len), B0 = ink.back.p[0];
  if (t > T.stop && t < T.run) {
    // bored: lift, wander, tap, tap, tap. Then down to the first line of something else
    const home = [1562, 642], a = ramp(t, T.stop, T.stop + 0.32), b = ramp(t, T.run - 0.42, T.run);
    let z = lerp(0, 20, a); for (const k of TAPS) z *= 1 - Math.exp(-(((t - k) / 0.045) ** 2));
    const x = lerp(lerp(K[0], home[0], a), B0[0], b), y = lerp(lerp(K[1], home[1], a), B0[1], b);
    return { x, y, z: lerp(z + Math.sin(Math.PI * b) * 34 * (b > 0 ? 1 : 0), 0, b * b), on: 0 };
  }
  if (t >= T.run && t < T.run + 2.6) {
    // the line leaves the point behind: the hand slows down, stops, and lifts
    const u = clamp((t - T.run) / 1.55), line = at(ink.back, progress("back", t) * ink.back.len), hold = at(ink.back, (0.36 ** 1.75) * ink.back.len + 60 * (1 - Math.exp(-Math.max(0, t - T.run - 0.56) * 4)));
    const esc = ramp(u, 0.3, 0.44), up = ramp(t, T.run + 0.95, T.run + 2.2);
    return { x: lerp(line[0], hold[0], esc) + up * 120, y: lerp(line[1], hold[1], esc) - up * 40, z: up * up * 420, on: esc < 0.5 ? 1 : 0 };
  }
  if (t > T.name - 1.1 && t < T.name) { const a = ramp(t, T.name - 1.0, T.name), B = at(ink.O1, 0); return { x: B[0] + (1 - a) * 150, y: B[1] + (1 - a) * 60, z: (1 - a) ** 1.5 * 420, on: 0 }; }
  const e = NAME.at(-1)[2]; if (t > e && t < e + 1.2) { const a = ramp(t, e, e + 1.1), B = at(ink.Y2, ink.Y2.len); return { x: B[0] + a * 170, y: B[1] + a * 80, z: a ** 1.6 * 460, on: 0 }; }
  return out;
}
export const TAPS = [T.stop + 0.52, T.stop + 0.74, T.stop + 0.96];

/* ---------- how the drawing moves ---------- */
export const CYCLE = 0.54, RIDE0 = T.ride + 0.55; // one stride, and when the first one starts
export const stride = (t) => (t - RIDE0) / CYCLE;
const V = 1180; // px a second
const hitX = 690, STOP = T.still - T.hit;
// where he is. Two runs: away from the lesson, and (after a cut) back in from the right
export function where(t) {
  if (t < RIDE0) return 0;
  if (t < T.meet) { const s = t - RIDE0; return -V * (s - 0.5 * (1 - Math.exp(-s / 0.5))); }
  if (t < T.hit) return hitX + V * (T.hit - t);
  const u = clamp((t - T.hit) / STOP); return hitX * (1 - u) ** 2.4;
}
export const bob = (t) => (-30 * Math.sin(2 * Math.PI * (stride(t) - 0.03)) - 9 * Math.sin(2 * Math.PI * (2 * stride(t) + 0.1))) * power(t); // how far he rises and falls
export const power = (t) => (t < T.meet ? ramp(t, T.ride + 0.1, RIDE0 + 0.5) : 1 - ramp(t, T.hit + 0.1, T.still - 0.25)); // how much he gallops
const turn = (p, c, a) => { const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
const sin = (x) => Math.sin(2 * Math.PI * x);
export function pose(t) {
  const g = power(t), f = stride(t), X = where(t), world = t >= T.face;
  if (!world || (g <= 0 && X === 0 && t > T.still)) return (n, p) => p;
  // before he leaves: the horse tosses its head once, he is looking about
  const toss = Math.sin(Math.PI * clamp((t - T.ride - 0.02) / 0.62)) * (t < T.meet ? 1 : 0), rear = toss * 0.09;
  const C = [1300, 975], bob = (-30 * sin(f - 0.03) - 9 * sin(2 * f + 0.1)) * g, th = (0.062 * sin(f + 0.2)) * g + rear;
  const B = (p) => { const q = turn(p, C, th); return [q[0] + X, q[1] + bob - rear * 110]; };
  const bend = (p) => p; const W = [882, 905], poll = [857, 457];
  const n1 = (0.1 * sin(f + 0.42) - 0.05) * g - toss * 0.2, n2 = (0.1 * sin(f + 0.3)) * g - toss * 0.16;
  const N = (p) => { const k = soft((920 - p[1]) / 440); return turn(p, W, n1 * k); };
  const H = (p) => turn(turn(p, poll, n2), W, n1);
  const seat = [1130, 893], lean = (-0.05 + 0.055 * sin(f + 0.05)) * g + toss * 0.05, hop = (-17 * Math.max(0, sin(f - 0.16))) * g;
  const M = (p) => { const k = clamp((900 - p[1]) / 340); const q = turn(p, seat, lean * k); return [q[0], q[1] + hop]; };
  const neck = [1140, 540], nod = (0.1 * sin(f - 0.2)) * g, look = t < T.ride ? 0 : 0;
  const Hd = (p) => { const q = M(turn(p, neck, nod)); return [q[0] + look, q[1]]; };
  // legs: hip fixed, the swing grows down the leg, the knee folds on the way forward
  const leg = (n, phase, amp, fold, sgn) => { const s = ink[n], hip = s.p[0], c = f - phase, sw = (amp * sin(c) + sgn) * g - (n[0] === "f" ? toss * 0.5 : 0), kn = fold * Math.max(0, sin(c + 0.22)) * g + (n[0] === "f" ? toss * 0.7 : 0); let q = [hip]; for (let i = 1; i < s.p.length; i++) { const u = s.l[i] / s.len, a = sw + kn * soft((u - 0.15) / 0.5), d = turn([s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1]], [0, 0], a), z = q[i - 1]; q.push([z[0] + d[0], z[1] + d[1]]); } return q; };
  const legs = {}; const L = (n, ...a) => (legs[n] ||= leg(n, ...a));
  const palmR = [1213, 556], palm2 = B(M(palmR));
  // the spear: carried level, dropped onto him, and it stays where it struck
  const tip0 = ink.spear.p.at(-1), foe = enemyPose(t), struck = t >= T.hit, aimN = [1356, 922];
  let tip;
  if (t < T.meet) { const a = ramp(t, T.ride + 0.1, RIDE0 + 0.75), q = turn(tip0, palmR, 1.16 * a + 0.03 * sin(f + 0.3) * g); tip = B(M(q)); }
  else if (!struck) { const a = ramp(t, T.hit - 0.75, T.hit), level = B(M(turn(tip0, palmR, 1.12 + 0.03 * sin(f + 0.3) * g))), low = [palm2[0] - Math.cos(0.585) * 656, palm2[1] + Math.sin(0.585) * 656]; tip = [lerp(level[0], low[0], a), lerp(level[1], low[1], a)]; const k = ramp(t, T.hit - 0.12, T.hit); tip = [lerp(tip[0], aimN[0], k), lerp(tip[1], aimN[1], k)]; }
  else tip = foe(tip0);
  const sv = [tip0[0] - palmR[0], tip0[1] - palmR[1]], tv = [tip[0] - palm2[0], tip[1] - palm2[1]], q2 = sv[0] ** 2 + sv[1] ** 2, sa = (sv[0] * tv[0] + sv[1] * tv[1]) / q2, sb = (sv[0] * tv[1] - sv[1] * tv[0]) / q2;
  const S = (p) => { const x = p[0] - palmR[0], y = p[1] - palmR[1]; return [palm2[0] + sa * x - sb * y, palm2[1] + sb * x + sa * y]; };
  const rein = (p, i, s, o) => { const u = soft(s.l[i] / s.len), a = H(p), b = M(p), w = Math.sin(Math.PI * u) * g * 16 * sin(f * 1 + u * 0.8 + o); return B([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + w]); };
  const tailW = (p, i, s) => { const u = s.l[i] / s.len, a = (0.55 + 0.35 * sin(f - 0.1 - u * 0.5)) * g * u + toss * 0.5 * u; return B(turn(p, s.p[0], -a)); };
  return (n, p, i, s) => {
    switch (n) {
      case "back": case "rump": { const q = B(p); return n === "back" ? [q[0], q[1] - 12 * sin(f + 0.25) * g * Math.sin(Math.PI * clamp((p[0] - 879) / 670))] : q; }
      case "belly": { const q = B(p); return [q[0], q[1] - 9 * sin(f + 0.25) * g * Math.sin(Math.PI * clamp((p[0] - 896) / 656))]; }
      case "front": return B(N(p));
      case "hhead": case "ear1": case "ear2": case "ear3": return B(H(p));
      case "tail": return tailW(p, i, s);
      case "fleg1": return B(L(n, 0.5, 0.86, -1.05, 0.2)[i]); case "fleg2": return B(L(n, 0.63, 0.84, -1.05, 0.12)[i]);
      case "hleg1": return B(L(n, 0.02, 0.74, 0.5, -0.5)[i]); case "hleg2": return B(L(n, 0.15, 0.72, 0.45, -0.42)[i]);
      case "reinT": return rein(p, i, s, 0); case "reinB": return rein(p, i, s, 0.12);
      case "head": case "nose": case "mouth": case "eyeL": case "eyeR": case "browL": case "browR": return B(Hd(p));
      case "spear": return S(p);
      case "legL": case "legR": case "footR": case "bodyL": case "bodyR": case "armL": case "armR": case "handL": case "handR": case "fL1": case "fL2": case "fL3": case "fR1": case "fR2": return B(M(p));
    }
    if (ENEMY.includes(n)) return foe(p, n);
    return p;
  };
}
const FEET = [1334, 1176];
export function enemyPose(t) {
  if (t < T.meet) return (p) => [p[0] - 4000, p[1]];
  const u = clamp((t - T.hit) / (STOP * 0.8)), fall = t < T.hit ? 0 : u < 1 ? u * u * (1.6 - 0.6 * u) : 1, a = (Math.PI / 2) * (1 - fall), w = t < T.hit ? 1 : 1 - ramp(t, T.hit, T.hit + 0.6), fear = t < T.hit ? ramp(t, T.hit - 0.62, T.hit - 0.34) : w;
  const sway = (0.02 * sin(t * 0.55) + (t < T.hit ? 0.05 * sin(t * 3.4) * (1 - fear) : 0)) * w, shT = [1150, 1157], shB = [1141, 1194];
  return (p, n = "") => {
    let q = p; // his arms go up as he sees what is coming
    const rage = t < T.hit ? 1 - fear : 0; if (w > 0 && /^(earmT|epalmT|efT\d)$/.test(n)) q = turn(q, shT, (-0.30 + 0.06 * sin(t * 5)) * fear * w + (0.42 + 0.34 * sin(t * 3.4)) * rage); if (w > 0 && /^(earmB|epalmB|efB\d)$/.test(n)) q = turn(q, shB, (0.30 - 0.06 * sin(t * 5 + 0.3)) * fear * w + (-0.42 + 0.34 * sin(t * 3.4)) * rage);
    return turn(q, FEET, a + sway);
  };
}
const FEETN = ["fleg1", "fleg2", "hleg1", "hleg2"];
// where every hoof comes down: {t, x, y, n}
export const HOOFS = [];
for (let k = 0; k < 40; k++) for (const [n, ph] of [["hleg1", 0.56], ["hleg2", 0.7], ["fleg2", 0.98], ["fleg1", 1.12]]) {
  const t = RIDE0 + (k + ph) * CYCLE; if (t < RIDE0 + 0.2 || t > T.hit + 0.9 || (t > T.meet - 0.02 && t < T.meet + 0.05)) continue;
  const s = ink[n], q = pose(t)(n, s.p.at(-1), s.p.length - 1, s); HOOFS.push({ t, x: q[0], y: q[1], n, run: t < T.meet ? 0 : 1 });
}

/* ---------- everything scratched into the bark at second t ---------- */
// calls put(x0, y0, x1, y1, halfwidth, depth0, depth1, along) for each piece
export const bold = (t) => (t < T.ride ? 0.5 * ramp(t, T.run + 1.3, T.run + 2.2) * (1 - ramp(t, T.run + 3.3, T.run + 4.3)) : t < T.hit ? 1 : 1 - ramp(t, T.still + 0.1, T.name - 0.2));
export function scratches(t, put) {
  const B = bold(t), fat = 1 + (t < T.low ? 1.05 : t < T.meet ? 1.5 : 1.05) * B, deep = 1 + 0.35 * B;
  const P = pose(t), moving = t >= T.face, letters = /^[ABVGDEZSQIJKONFMWY]\d$/;
  for (const n in ink) {
    const s = ink[n], u = progress(n, t); if (u <= 0) continue; if (ENEMY.includes(n) && t < T.meet) continue;
    const L = u * s.len, rev = made[n]?.rev, still = letters.test(n), N = s.p.length;
    let q = null, qi = 0; const step = 1, blink = n === "eyeL" || n === "eyeR" ? lid(t) : 1;
    for (let i = 0; i < N; i += step) {
      const d = rev ? s.len - s.l[i] : s.l[i]; let p = s.p[i], cut = false;
      if (d > L) { if (!rev) { p = at(s, L); cut = true; } else { if (i + 1 < N && s.len - s.l[i + 1] < L) { p = at(s, s.len - L); } else continue; } }
      let r = still || !moving ? p : P(n, p, i, s);
      if (q) { const e0 = Math.min(1, (s.l[qi] + 2.5) / 7, (s.len - s.l[qi] + 2.5) / 7), e1 = Math.min(1, (s.l[i] + 2.5) / 7, (s.len - s.l[i] + 2.5) / 7); { const gone = still && t > T.meet ? ramp(t, T.hit + 1.0, T.still + 0.15) : 1; if (gone <= 0) { q = r; qi = i; if (cut) break; continue; } const m = still ? 1 + 0.35 * B : /^(eye|brow|nose|mouth)/.test(n) ? lerp(1, fat, 0.4) : fat, z = still ? gone : deep; put(q[0], q[1], r[0], r[1], s.w * m * lerp(0.82, 1, s.k[i] - 0.2), s.k[qi] * e0 * blink * z, s.k[i] * e1 * blink * z, s.l[i], n); } }
      q = r; qi = i; if (cut) break;
    }
  }
  // hoof marks stay behind
  if (moving) for (const h of HOOFS) if (t >= h.t && h.run === (t < T.meet ? 0 : 1) && h.run === 0) put(h.x - 11, h.y + 4, h.x + 11, h.y - 2, 5.2, 0.95, 0.6, 3, "hoof");
}
// he blinks twice, once at us and once at the end
export const lid = (t) => { let k = 1; for (const b of [T.face + 1.42, T.blow + 0.9]) k *= 1 - Math.exp(-(((t - b) / 0.055) ** 4)); return k; };
export { progress, at };
