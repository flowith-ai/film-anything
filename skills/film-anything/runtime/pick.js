// What the first shot prints, and the one place it puts the pencil on. Arithmetic, not taste. The same file runs in Node
// (film first) and in the browser (the gallery), so both choose the same place.

// the number furthest above the middle of its own column
export function oddCell(rows) {
  const cols = Object.keys(rows[0] || {});
  let best = { score: 0, row: 0, col: cols[0] };
  for (const c of cols) {
    if (/(^|[ _])(id|lat|lon|lng|ra|dec|zip|code|phone|year|date|rank|index)([ _]|$)/i.test(c)) continue;
    const v = rows.map((r, i) => [r[c], i]).filter(([x]) => typeof x === "number" && x > 0);
    if (v.length < Math.max(3, rows.length * 0.4)) continue;
    v.sort((a, b) => a[0] - b[0]);
    const mid = v[v.length >> 1][0],
      score = Math.log(v.at(-1)[0] / mid);
    if (score > best.score) best = { score, row: v.at(-1)[1], col: c };
  }
  return best;
}
export function table(rows) {
  const o = oddCell(rows),
    all = Object.keys(rows[0]),
    keep = all.slice(0, 8);
  if (!keep.includes(o.col)) keep[7] = o.col;
  return {
    note: `${rows.length.toLocaleString("en-US")} rows`,
    columns: keep,
    rows: rows.map((r) => keep.map((k) => r[k])),
    markRow: o.row,
    markColumn: keep.indexOf(o.col),
  };
}

// the line somebody would read twice: a question, a warning, a joke
export const said = (l) =>
  (/[!?！？]/.test(l) ? 3 : 0) +
  (/\b(hack|todo|fixme|magic|sorry|hope|never|please|why|hell|don't|nobody|love)\b/i.test(l) ? 4 : 0) +
  (/\d/.test(l) ? 0.5 : 0) -
  Math.abs(l.trim().length - 42) / 60;
export function lines(list, { code = false, mark = -1, size } = {}) {
  while (list.length > 1 && !String(list.at(-1)).trim()) list = list.slice(0, -1);
  if (!(mark >= 0)) {
    const all = list.map((l, i) => [l, i]),
      pool = all.filter(([l]) => l.trim().length > 8 && (!code || /(#|\/\/|\/\*|\*|;|--)/.test(l)));
    mark = (pool.length ? pool : all).reduce((a, b) => (said(b[0]) > said(a[0]) ? b : a))[1];
  }
  return {
    lines: list,
    markLine: mark,
    numbers: code,
    size: size || (list.length < 40 ? 0.0145 : 0.0112),
    shape: list.length > 14 && list.length < 60 && !size ? 0.9 : 1.414,
  };
}

// DNA, RNA or protein in groups of ten; the pencil goes round the first ATG, where reading starts
export function sequence(letters) {
  const q = letters.toUpperCase(),
    i = Math.max(0, q.indexOf("ATG")),
    a = i % 60,
    l = Math.min(3, 60 - a),
    gap = Math.floor(a / 10);
  const out = q.match(/.{1,60}/g).map((x, k) => `${String(k * 60 + 1).padStart(6)}  ${x.match(/.{1,10}/g).join(" ")}`);
  return {
    note: `${q.length.toLocaleString("en-US")} letters`,
    lines: out,
    markLine: Math.floor(i / 60),
    markPart: q.includes("ATG") ? [8 + a + gap, l + (Math.floor((a + l - 1) / 10) - gap)] : undefined,
    size: 0.0165,
  };
}

// a line on the ground: the highest point if there are heights, else where it ended
export function route(points) {
  const step = Math.max(1, Math.floor(points.length / 1500)),
    q = points.filter((_, i) => i % step === 0 || i === points.length - 1),
    k = Math.cos((q[0].lat * Math.PI) / 180),
    high = q.some((x) => x.ele !== undefined)
      ? q.reduce((a, b, i) => ((b.ele ?? -1e9) > (q[a].ele ?? -1e9) ? i : a), 0)
      : q.length - 1;
  return { path: q.map((x) => [x.lon * k, x.lat]), markPoint: high };
}

// loudness as one long line of ink
export function sound(loud, n = 1400) {
  const k = loud.length / n;
  return {
    curve: Array.from({ length: n }, (_, i) => {
      let m = 0;
      for (let j = Math.floor(i * k); j < Math.max(Math.floor(i * k) + 1, Math.floor((i + 1) * k)); j++)
        m = Math.max(m, loud[j] || 0);
      return m;
    }),
  };
}

// the busiest part of a picture, leaning towards the middle. grey: 48 × 48 values from 0 to 255
export function busy(grey) {
  const N = 48,
    w = 11,
    h = 9,
    e = new Float32Array(N * N);
  for (let y = 1; y < N - 1; y++)
    for (let x = 1; x < N - 1; x++)
      e[y * N + x] =
        Math.abs(grey[y * N + x + 1] - grey[y * N + x - 1]) + Math.abs(grey[(y + 1) * N + x] - grey[(y - 1) * N + x]);
  let best = [-1, 0, 0];
  for (let y = 3; y < N - h - 3; y++)
    for (let x = 3; x < N - w - 3; x++) {
      let s = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s += e[(y + j) * N + x + i];
      s *= 1.25 - Math.hypot((x + w / 2) / N - 0.5, (y + h / 2) / N - 0.5);
      if (s > best[0]) best = [s, x / N, y / N];
    }
  return [best[1], best[2], w / N, h / N];
}
export const pictureShape = (w, h) => Math.max(0.62, Math.min(2, w / h));
