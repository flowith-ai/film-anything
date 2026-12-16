// One clock for picture and sound. Times inside a shot are seconds from its first frame; flight times are minutes after burnout.
export const ORDER = ["aim", "ring", "flat", "guess", "fly"];
export const LEN = { aim: 12.2, ring: 12.9, flat: 14.4, guess: 10.2, fly: 25.8 };
export const START = {}; { let t = 0; for (const s of ORDER) { START[s] = t; t += LEN[s]; } }
export const TOTAL = ORDER.reduce((a, s) => a + LEN[s], 0);
const T = 91.585, P0 = 6.594;
export const PASS = [P0, P0 + T, P0 + 2 * T, P0 + 3 * T];

// a smooth curve through points that never runs backwards: the flight can slow and hurry, but time only goes one way
export function curve(pts, s0 = null, s1 = null) {
  const n = pts.length, x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? (s0 ?? d[0]) : i === n - 1 ? (s1 ?? d[n - 2]) : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i] || 1));
  return (t) => { if (t <= x[0]) return y[0] + (t - x[0]) * m[0]; if (t >= x[n - 1]) return y[n - 1] + (t - x[n - 1]) * m[n - 1];
    let i = 0; while (t > x[i + 1]) i++; const h = x[i + 1] - x[i], u = (t - x[i]) / h, a = u * u, b = a * u;
    return (2 * b - 3 * a + 1) * y[i] + (b - 2 * a + u) * h * m[i] + (-2 * b + 3 * a) * y[i + 1] + (b - a) * h * m[i + 1]; };
}
export const aim = { pass: 1.5, type1: 0.5, leave: 3.4, arrive: 7.6, type2: 7.5, flight: curve([[0, 3.9], [1.5, P0], [3.4, 10.6], [7.6, 15.5], [12.2, 18.2]], 1.7, 0.5) };
export const ring = { pass: 1.4, back: 9.55, flight: curve([[0, 2.6], [1.4, P0], [3.0, 19], [9.55, PASS[1]], [12.9, 104]], 2.2, 0.9) };
export const flat = { open: [0.9, 4.1], print: [3.9, 4.9], push: [6.7, 9.0], count: [9.95, 10.8, 11.65], hop: 0.62, there: 12.7 };
export const guess = { type: [3.15, 4.75, 6.05, 8.0], slide: [[3.6, 4.7], [5.1, 6.0], [6.5, 7.9]] };
export const fly = { pass: [1.3, 5.0, 8.3, 13.0], flight: curve([[0, 4.6], [1.3, PASS[0]], [2.6, 22], [5.0, PASS[1]], [8.3, PASS[2]], [11.0, 270], [13.0, PASS[3]]], 1.3, 0), lean: [13.4, 17.0], miss: 16.6, good: 18.7, by: 20.9 };
