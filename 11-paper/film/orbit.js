// The report's own equations, (1) (8) (9) (12) (14) (15) (17), with the report's own numbers for case A (pages 20–21, table II).
// Time t is minutes after burnout. lon/lat are on the Earth; L is the longitude the same point would have if the Earth had not turned.
const D = Math.PI / 180;
export const A = { T: 91.585, e: 0.0219118, a: 22081775.58, R: 21637933 - 120 * 6076.12, i: 34.043, w: 34.497, node: 225.971, t1: 5.842, turn: 0.25,
  dw: 1.965 / 281.615, dO: -1.34 / 281.615, th2e: 50.809, t2e: 6.594, start: [279.45, 28.5], target: [241, 34], aim: [309.689, 34] };
export function plane(t, th) {
  const u = (A.w + A.dw * t + th) * D, i = A.i * D, lat = Math.asin(Math.sin(i) * Math.sin(u)), d = Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u));
  return { lat: lat / D, L: A.node + A.dO * t + d / D, r: (A.a * (1 - A.e ** 2)) / (1 + A.e * Math.cos(th * D)) / A.R };
}
export function sat(t) {
  const M = (2 * Math.PI * (t + A.t1)) / A.T, turns = Math.floor((M + Math.PI) / (2 * Math.PI));
  let E = M; for (let k = 0; k < 8; k++) E -= (E - A.e * Math.sin(E) - M) / (1 - A.e * Math.cos(E));
  const th = (2 * Math.atan2(Math.sqrt(1 + A.e) * Math.sin(E / 2), Math.sqrt(1 - A.e) * Math.cos(E / 2))) / D, p = plane(t, th);
  return { ...p, th, lon: (((p.L - A.turn * t) % 360) + 360) % 360, turns };
}
