// Listens to a recording: loudness, low/mid/high energy, hits, tempo. 30 readings a second, so pictures can follow the sound.
import { need, run } from "./env.mjs";
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len,
      wr = Math.cos(a),
      wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k,
          q = p + len / 2,
          xr = re[q] * cr - im[q] * ci,
          xi = re[q] * ci + im[q] * cr;
        re[q] = re[p] - xr;
        im[q] = im[p] - xi;
        re[p] += xr;
        im[p] += xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}
export async function listen(file, fps = 30) {
  const rate = 22050,
    { out } = await run(need("ffmpeg"), [
      "-loglevel",
      "error",
      "-i",
      file,
      "-vn",
      "-ac",
      "1",
      "-ar",
      String(rate),
      "-f",
      "f32le",
      "-",
    ]),
    x = new Float32Array(out.buffer, out.byteOffset, out.length >> 2),
    N = 2048,
    hop = rate / fps,
    n = Math.max(1, Math.floor(x.length / hop)),
    loud = [],
    low = [],
    mid = [],
    high = [],
    flux = [];
  let prev = new Float32Array(N / 2);
  const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)),
    bin = (hz) => Math.round((hz * N) / rate);
  for (let i = 0; i < n; i++) {
    const c = Math.round(i * hop),
      re = new Float32Array(N),
      im = new Float32Array(N);
    let e = 0;
    for (let k = 0; k < N; k++) {
      const v = x[c + k - N / 2] || 0;
      re[k] = v * win[k];
      e += v * v;
    }
    fft(re, im);
    let l = 0,
      m = 0,
      h = 0,
      f = 0;
    const mag = new Float32Array(N / 2);
    for (let k = 1; k < N / 2; k++) {
      const g = Math.hypot(re[k], im[k]);
      mag[k] = Math.log1p(g * 20);
      if (k < bin(200)) l += g * g;
      else if (k < bin(2500)) m += g * g;
      else h += g * g;
      f += Math.max(0, mag[k] - prev[k]);
    }
    prev = mag;
    loud.push(Math.sqrt(e / N));
    low.push(Math.sqrt(l));
    mid.push(Math.sqrt(m));
    high.push(Math.sqrt(h));
    flux.push(f);
  }
  const norm = (a) => {
      const s = [...a].sort((p, q) => p - q),
        t = s[Math.floor(s.length * 0.995)] || 1;
      return a.map((v) => +Math.min(1, v / (t || 1)).toFixed(3));
    },
    hits = [];
  for (let i = 2; i < n - 2; i++) {
    const w = flux.slice(Math.max(0, i - 8), i + 9),
      m = w.reduce((a, b) => a + b, 0) / w.length,
      sd = Math.sqrt(w.reduce((a, b) => a + (b - m) ** 2, 0) / w.length);
    if (
      flux[i] > m + 1.1 * sd &&
      flux[i] >= Math.max(flux[i - 1], flux[i + 1], flux[i - 2], flux[i + 2]) &&
      flux[i] > 4
    )
      hits.push(+(i / fps).toFixed(3));
  }
  let tempo = null;
  if (n > fps * 8) {
    const m = flux.reduce((a, b) => a + b, 0) / n,
      z = flux.map((f) => f - m),
      ac = (lag) => {
        let s = 0;
        for (let i = lag; i < n; i++) s += z[i] * z[i - lag];
        return s / (n - lag);
      },
      zero = ac(0) || 1;
    let best = [0, 0];
    for (let bpm = 60; bpm <= 180; bpm += 0.5) {
      const lag = (60 * fps) / bpm,
        a = Math.floor(lag),
        f = lag - a,
        s = (1 - f) * ac(a) + f * ac(a + 1) + 0.5 * ac(Math.round(lag * 2));
      const w = s * Math.exp(-0.5 * (Math.log2(bpm / 110) / 0.9) ** 2);
      if (w > best[0]) best = [w, bpm];
    }
    if (best[1]) tempo = { bpm: best[1], confidence: +Math.min(1, best[0] / zero).toFixed(2) };
  }
  const L = norm(loud),
    silences = [];
  let st = null;
  L.forEach((v, i) => {
    if (v < 0.02) st ??= i;
    else if (st !== null) {
      if (i - st > fps * 0.4) silences.push([+(st / fps).toFixed(2), +(i / fps).toFixed(2)]);
      st = null;
    }
  });
  const sm = L.map((_, i) => {
    const w = L.slice(Math.max(0, i - 15), i + 16);
    return w.reduce((a, b) => a + b, 0) / w.length;
  });
  const at = (f) => +(sm.indexOf(f(...(sm.slice(15, -15).length ? sm.slice(15, -15) : sm))) / fps).toFixed(2);
  return {
    curves: { fps, loud: L, low: norm(low), mid: norm(mid), high: norm(high), hits },
    tempo,
    loudest: at(Math.max),
    quietest: at(Math.min),
    silences,
  };
}
