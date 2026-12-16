// Sound without a studio: film mix puts voice, music and effects together; film play turns a small score into audio.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { need, run } from "./env.mjs";
export const RATE = 48000;

export async function decode(file) {
  const { out } = await run(need("ffmpeg"), [
    "-loglevel",
    "error",
    "-i",
    file,
    "-vn",
    "-ac",
    "2",
    "-ar",
    String(RATE),
    "-f",
    "f32le",
    "-",
  ]);
  const x = new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + (out.length & ~7))),
    n = x.length >> 1,
    L = new Float32Array(n),
    R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = x[2 * i];
    R[i] = x[2 * i + 1];
  }
  return [L, R];
}
export async function encode([L, R], out, { lufs = null } = {}) {
  const b = Buffer.alloc(L.length * 8);
  for (let i = 0; i < L.length; i++) {
    b.writeFloatLE(L[i], i * 8);
    b.writeFloatLE(R[i], i * 8 + 4);
  }
  const raw = join(tmpdir(), `film-${process.pid}-${Math.round(performance.now())}.f32`);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(raw, b);
  const inp = ["-f", "f32le", "-ac", "2", "-ar", String(RATE), "-i", raw],
    ff = need("ffmpeg");
  try {
    let af = [];
    if (lufs !== null) {
      const { err } = await run(ff, [
          "-hide_banner",
          ...inp,
          "-af",
          `loudnorm=I=${lufs}:TP=-1.5:LRA=11:print_format=json`,
          "-f",
          "null",
          "-",
        ]),
        m = JSON.parse(err.slice(err.lastIndexOf("{"), err.lastIndexOf("}") + 1));
      if (+m.input_i > -70)
        af = [
          "-af",
          `loudnorm=I=${lufs}:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`,
        ];
    }
    const t = out.replace(/(\.\w+)$/, ".part$1");
    await run(ff, [
      "-y",
      "-loglevel",
      "error",
      ...inp,
      ...af,
      "-ar",
      String(RATE),
      ...(/wav$/.test(out) ? ["-c:a", "pcm_s16le"] : []),
      t,
    ]);
    renameSync(t, out);
  } finally {
    rmSync(raw, { force: true });
  }
  return out;
}
const db = (g) => 10 ** ((g || 0) / 20);

// cues.json: { "seconds": 30, "voice": [{file, at, gain}], "music": [{file, at, gain, fadeIn, fadeOut, loop, duck}], "effects": [{file, at, gain, pan}], "lufs": -14 }
export async function mix(cuesFile, out) {
  const base = dirname(resolve(cuesFile)),
    c = JSON.parse(readFileSync(cuesFile, "utf8")),
    n = Math.round(c.seconds * RATE),
    L = new Float32Array(n),
    R = new Float32Array(n),
    say = new Float32Array(n),
    list = (x) => (!x ? [] : Array.isArray(x) ? x : [x]),
    path = (f) => {
      const p = resolve(base, f);
      if (!existsSync(p)) throw new Error(`film mix: ${f} is not there.`);
      return p;
    };
  for (const v of list(c.voice)) {
    const [a, b] = await decode(path(v.file)),
      s = Math.round((v.at || 0) * RATE),
      g = db(v.gain);
    for (let i = 0; i < a.length && s + i < n; i++) {
      if (s + i < 0) continue;
      L[s + i] += a[i] * g;
      R[s + i] += b[i] * g;
      say[s + i] += (Math.abs(a[i] + b[i]) / 2) * g;
    }
  }
  // the music steps back while someone speaks: fast down, slow up
  let e = 0;
  const dip = new Float32Array(n),
    up = Math.exp(-1 / (0.45 * RATE)),
    dn = Math.exp(-1 / (0.03 * RATE));
  for (let i = 0; i < n; i++) {
    const x = say[i];
    e = x > e ? dn * e + (1 - dn) * x : up * e + (1 - up) * x;
    dip[i] = Math.min(1, e / 0.035);
  }
  for (const m of list(c.music)) {
    const [a, b] = await decode(path(m.file)),
      s = Math.round((m.at || 0) * RATE),
      len = Math.min(n - s, m.seconds ? Math.round(m.seconds * RATE) : m.loop ? n - s : a.length),
      g = db(m.gain ?? (list(c.voice).length ? -9 : 0)),
      fi = (m.fadeIn ?? 0.02) * RATE,
      fo = (m.fadeOut ?? 1.5) * RATE,
      duck = db(-(m.duck ?? 9));
    for (let i = 0; i < len; i++) {
      if (s + i < 0) continue;
      const k = i % a.length,
        f = Math.min(1, i / fi, (len - i) / fo),
        d = 1 - (1 - duck) * dip[s + i];
      L[s + i] += a[k] * g * f * d;
      R[s + i] += b[k] * g * f * d;
    }
  }
  for (const x of list(c.effects)) {
    const [a, b] = await decode(path(x.file)),
      s = Math.round((x.at || 0) * RATE),
      g = db(x.gain),
      p = Math.max(-1, Math.min(1, x.pan || 0)),
      gl = g * Math.cos(((p + 1) * Math.PI) / 4) * Math.SQRT2,
      gr = g * Math.sin(((p + 1) * Math.PI) / 4) * Math.SQRT2;
    for (let i = 0; i < a.length && s + i < n; i++) {
      if (s + i < 0) continue;
      L[s + i] += a[i] * gl;
      R[s + i] += b[i] * gr;
    }
  }
  limit(L, R);
  return encode([L, R], out, { lufs: c.lufs === undefined ? -14 : c.lufs });
}
export function limit(L, R, top = 0.92) {
  let g = 1;
  const look = Math.round(0.004 * RATE),
    rel = Math.exp(-1 / (0.12 * RATE)),
    n = L.length,
    q = [];
  for (let i = 0; i < n; i++) {
    const j = i + look;
    if (j < n) {
      const p = Math.max(Math.abs(L[j]), Math.abs(R[j]));
      while (q.length && q.at(-1)[1] <= p) q.pop();
      q.push([j, p]);
    }
    while (q.length && q[0][0] < i) q.shift();
    const pk = q.length ? q[0][1] : 0,
      want = pk > top ? top / pk : 1;
    g = want < g ? g + (want - g) * 0.02 + 0 : 1 - (1 - g) * rel;
    g = Math.min(g, Math.max(want, g - 0.02));
    L[i] *= g;
    R[i] *= g;
    if (Math.abs(L[i]) > 0.995) L[i] = Math.sign(L[i]) * 0.995;
    if (Math.abs(R[i]) > 0.995) R[i] = Math.sign(R[i]) * 0.995;
  }
}

/* ---------- instruments, all computed ---------- */
const TAU = 2 * Math.PI,
  NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const hz = (n) => {
  if (typeof n === "number") return n;
  const m = n.toLowerCase().match(/^([a-g])([#b]?)(-?\d)$/);
  if (!m) throw new Error(`"${n}" is not a note. Write them like C4, F#3, Bb2.`);
  return 440 * 2 ** ((NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (+m[3] + 1) * 12 - 69) / 12);
};
let seed = 7;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 31 - 1;
};
const INSTRUMENTS = {
  piano(f, d, v) {
    const n = Math.round((d + 1.6) * RATE),
      o = new Float32Array(n),
      B = 0.0004 * (f / 260) ** 1.1,
      K = Math.min(14, Math.floor((RATE * 0.42) / f));
    for (let k = 1; k <= K; k++) {
      const fk = f * k * Math.sqrt(1 + B * k * k),
        a = ((v * Math.exp(-0.32 * (k - 1) * (1.5 - v))) / (1 + 0.12 * k)) * (k === 7 ? 0.4 : 1),
        t1 = 2.6 / (1 + f / 420) / (1 + 0.28 * k),
        w = (TAU * fk) / RATE,
        w2 = (TAU * fk * 1.0006) / RATE;
      for (let i = 0; i < n; i++) {
        const t = i / RATE;
        o[i] +=
          a *
          (0.62 * Math.exp(-t / t1) + 0.38 * Math.exp(-t / (t1 * 3.2))) *
          (Math.sin(w * i) + 0.55 * Math.sin(w2 * i + 0.6)) *
          0.34;
      }
    }
    for (let i = 0; i < 900; i++) o[i] += rnd() * 0.05 * v * Math.exp(-i / 160);
    return tail(o, d, 0.16, 0.0015);
  },
  pluck(f, d, v) {
    const n = Math.round((d + 1.2) * RATE),
      N = RATE / f,
      M = Math.floor(N - 0.5),
      fr = N - 0.5 - M,
      b = new Float32Array(M + 1),
      o = new Float32Array(n);
    let s = 0;
    for (let i = 0; i <= M; i++) {
      s += 0.55 * (rnd() - s);
      b[i] = s * v * 1.5;
    }
    let p = 0,
      last = 0;
    for (let i = 0; i < n; i++) {
      const a = b[p],
        c = b[(p + 1) % (M + 1)],
        y = (1 - fr) * a + fr * c;
      o[i] = a;
      b[p] = (0.5 * y + 0.5 * last) * 0.9965;
      last = y;
      p = (p + 1) % (M + 1);
    }
    return tail(o, d, 0.3, 0.0008);
  },
  bell(f, d, v) {
    const n = Math.round((d + 2.8) * RATE),
      o = new Float32Array(n),
      P = [
        [0.5, 0.35, 3],
        [1, 1, 2.2],
        [1.19, 0.5, 1.7],
        [1.5, 0.35, 1.4],
        [2, 0.6, 1.1],
        [2.74, 0.28, 0.7],
        [3.76, 0.18, 0.45],
        [5.2, 0.1, 0.28],
      ];
    for (const [r, a, t] of P)
      if (f * r < 20000)
        for (let i = 0; i < n; i++) o[i] += a * v * 0.26 * Math.sin((TAU * f * r * i) / RATE) * Math.exp(-i / RATE / t);
    return tail(o, d + 2, 0.7, 0.001);
  },
  pad(f, d, v) {
    const n = Math.round((d + 1.8) * RATE),
      o = new Float32Array(n),
      D = [-0.11, -0.05, 0.02, 0.07, 0.13];
    let l1 = 0,
      l2 = 0;
    const ph = D.map(() => (rnd() + 1) / 2);
    for (let i = 0; i < n; i++) {
      let x = 0;
      D.forEach((c, k) => {
        ph[k] += (f * 2 ** (c / 12)) / RATE;
        ph[k] -= Math.floor(ph[k]);
        x += 2 * ph[k] - 1;
      });
      const a = Math.min(0.9, (TAU * Math.min(5200, f * 3 + 500 + 450 * Math.sin((i / RATE) * 0.9))) / RATE);
      l1 += a * (x * 0.16 - l1);
      l2 += a * (l1 - l2);
      o[i] = l2 * v;
    }
    return tail(o, d, 1.1, 0.55);
  },
  bass(f, d, v) {
    const n = Math.round((d + 0.25) * RATE),
      o = new Float32Array(n);
    let l = 0,
      ph = 0;
    for (let i = 0; i < n; i++) {
      ph += f / RATE;
      ph -= Math.floor(ph);
      const t = i / RATE,
        x = Math.sin(TAU * ph) * 0.8 + (2 * ph - 1) * 0.35 * Math.exp(-t * 5);
      l += 0.22 * (x - l);
      o[i] = Math.tanh(l * 1.6) * v * 0.62;
    }
    return tail(o, d, 0.12, 0.004);
  },
  kick(_, d, v) {
    const n = Math.round(0.5 * RATE),
      o = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      ph += (46 + 130 * Math.exp(-t * 34)) / RATE;
      o[i] = (Math.sin(TAU * ph) * Math.exp(-t * 8.5) + rnd() * 0.12 * Math.exp(-t * 420)) * v;
    }
    return o;
  },
  snap(_, d, v) {
    const n = Math.round(0.28 * RATE),
      o = new Float32Array(n);
    let h = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE,
        x = rnd();
      h += 0.5 * (x - h);
      o[i] =
        ((x - h) * 0.7 * (Math.exp(-t * 26) + 0.5 * Math.exp(-Math.max(0, t - 0.012) * 60)) +
          Math.sin(TAU * 190 * t) * 0.34 * Math.exp(-t * 40)) *
        v *
        0.62;
    }
    return o;
  },
  hat(_, d, v) {
    const n = Math.round((0.05 + d * 0.5) * RATE),
      o = new Float32Array(n);
    let a = 0,
      b = 0;
    for (let i = 0; i < n; i++) {
      const x = rnd(),
        h = x - a;
      a = x;
      const y = h - b;
      b = h;
      o[i] = y * v * 0.16 * Math.exp((-i / RATE) * (d > 0.2 ? 14 : 60));
    }
    return o;
  },
  tick(f, d, v) {
    const n = Math.round(0.09 * RATE),
      o = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      o[i] = (Math.sin(TAU * (f || 2400) * t) * Math.exp(-t * 190) * 0.5 + rnd() * 0.3 * Math.exp(-t * 900)) * v;
    }
    return o;
  },
  whoosh(_, d, v) {
    const n = Math.round(Math.max(0.3, d) * RATE),
      o = new Float32Array(n);
    let x1 = 0,
      x2 = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n,
        e = Math.sin(Math.PI * p ** 0.8) ** 2,
        fc = 260 + 3600 * Math.sin(Math.PI * p) ** 2,
        w = (TAU * fc) / RATE,
        q = 0.55;
      x1 += w * x2;
      const h = rnd() - x1 - q * x2;
      x2 += w * h;
      o[i] = x2 * e * v * 0.42;
    }
    return o;
  },
  boom(_, d, v) {
    const n = Math.round(Math.max(1.6, d) * RATE),
      o = new Float32Array(n);
    let ph = 0,
      l = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      ph += (30 + 42 * Math.exp(-t * 5)) / RATE;
      l += 0.03 * (rnd() - l);
      o[i] = Math.tanh((Math.sin(TAU * ph) * Math.exp(-t * 2) + l * 4 * Math.exp(-t * 6)) * 1.4) * v * 0.85;
    }
    return o;
  },
  rise(f, d, v) {
    const n = Math.round(Math.max(0.5, d) * RATE),
      o = new Float32Array(n);
    let l = 0,
      ph = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n,
        a = 0.02 + 0.5 * p * p;
      l += a * (rnd() - l);
      ph += ((f || 110) * 2 ** (2 * p)) / RATE;
      o[i] = (l * 0.5 + Math.sin(TAU * ph) * 0.16) * p * p * v * Math.min(1, (n - i) / 400);
    }
    return o;
  },
};
function tail(o, d, rel, att) {
  const a = Math.max(1, att * RATE),
    s = d * RATE,
    r = rel * RATE;
  for (let i = 0; i < o.length; i++) {
    if (i < a) o[i] *= i / a;
    if (i > s) o[i] *= Math.exp(-(i - s) / r);
  }
  const f = Math.min(600, o.length);
  for (let i = 0; i < f; i++) o[o.length - 1 - i] *= i / f;
  return o;
}
function room([L, R], wet, size = 1) {
  // eight delays feeding each other, darkened on every pass
  if (!wet) return;
  const D = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((x) => Math.round((x * 1.5 * size * RATE) / 44100)),
    B = D.map((n) => new Float32Array(n)),
    P = D.map(() => 0),
    F = D.map(() => 0),
    g = 0.8 + 0.06 * Math.min(2, size),
    pre = Math.round(0.018 * RATE),
    n = L.length,
    dry = [L.slice(), R.slice()];
  for (let i = 0; i < n; i++) {
    const x = i >= pre ? (dry[0][i - pre] + dry[1][i - pre]) * 0.5 : 0,
      y = B.map((b, k) => b[P[k]]),
      m = y.reduce((a, b) => a + b, 0) / 4;
    let l = 0,
      r = 0;
    for (let k = 0; k < 8; k++) {
      F[k] += 0.42 * (y[k] - m - F[k]);
      B[k][P[k]] = x * 0.5 + F[k] * g;
      P[k] = (P[k] + 1) % D[k];
      k % 2 ? (r += y[k]) : (l += y[k]);
    }
    L[i] += l * wet * 0.5;
    R[i] += r * wet * 0.5;
  }
}

// score.json: { "seconds": 20, "bpm": 96, "room": 0.25, "parts": [{ "play": "piano", "gain": -6, "pan": 0, "notes": [[beat, "C4", beats, loudness 0–1], …] }] }
export function render(scoreFile) {
  const s = typeof scoreFile === "string" ? JSON.parse(readFileSync(scoreFile, "utf8")) : scoreFile,
    beat = 60 / (s.bpm || 60),
    n = Math.round(s.seconds * RATE),
    L = new Float32Array(n),
    R = new Float32Array(n),
    cache = new Map();
  for (const p of s.parts) {
    const make = INSTRUMENTS[p.play];
    if (!make) throw new Error(`No instrument called "${p.play}". There are: ${Object.keys(INSTRUMENTS).join(", ")}.`);
    for (const [b, note, len = 1, vel = 0.7, pan] of p.notes)
      for (const q of Array.isArray(note) ? note : [note]) {
        const f = q ? hz(q) : 0,
          d = len * beat,
          key = `${p.play}|${f}|${d}|${vel}`;
        if (!cache.has(key)) cache.set(key, make(f, d, vel));
        const w = cache.get(key),
          at = Math.round(b * beat * RATE),
          g = db(p.gain),
          x = Math.max(-1, Math.min(1, pan ?? p.pan ?? 0)),
          gl = g * Math.cos(((x + 1) * Math.PI) / 4) * Math.SQRT2,
          gr = g * Math.sin(((x + 1) * Math.PI) / 4) * Math.SQRT2;
        for (let i = 0; i < w.length && at + i < n; i++)
          if (at + i >= 0) {
            L[at + i] += w[i] * gl;
            R[at + i] += w[i] * gr;
          }
      }
  }
  room([L, R], s.room ?? 0.2, s.roomSize ?? 1);
  let pk = 0;
  for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const g = pk ? 0.8 / pk : 1,
    fo = Math.round((s.fadeOut ?? 0.4) * RATE);
  for (let i = 0; i < n; i++) {
    const f = g * Math.min(1, (n - i) / fo);
    L[i] *= f;
    R[i] *= f;
  }
  return [L, R];
}
export const play = (score, out) => encode(render(score), out);
export const instruments = Object.keys(INSTRUMENTS);
