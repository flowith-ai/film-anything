/* film.js: what a film page needs, in one file. Open the page in a browser and it plays, with a scrubber. `film shoot` films the same page frame by frame. MIT. */
(() => {
  const film = (window.film ||= {
    shooting: false,
    time: 0,
    props: {},
    width: 0,
    height: 0,
    fps: 30,
    seconds: 0,
    form: "main",
    sound: null,
    waits: [],
    seek: null,
    wait(p) {
      this.waits.push(p);
      return p;
    },
  });
  const q = new URLSearchParams(location.search);

  /* ---- numbers ---- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    linear: (t) => t,
    in: (t) => t * t * t,
    out: (t) => 1 - (1 - t) ** 3,
    inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
    soft: (t) => t * t * (3 - 2 * t),
    outQuint: (t) => 1 - (1 - t) ** 5,
    inOutQuint: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
    outExpo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
    inExpo: (t) => (t <= 0 ? 0 : 2 ** (10 * t - 10)),
    back: (t, s = 1.4) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
    spring: (t, bounce = 0.35) =>
      t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(t * (4 + 14 * bounce)) * (1 - t * t),
  };
  const fn = (e) => (typeof e === "function" ? e : ease[e] || ease.soft);
  // film.at(t, 2, 3.5): 0 before two seconds, 1 after three and a half, eased between
  film.at = (t, from, to, e = "soft") => fn(e)(clamp((t - from) / Math.max(1e-6, to - from)));
  // film.span(t, 1, 5, .4, .6): fades in over .4 s from 1, out over .6 s before 5
  film.span = (t, from, to, inn = 0.4, out = inn, e = "soft") =>
    Math.min(film.at(t, from, from + inn, e), 1 - film.at(t, to - out, to, e));
  // film.keys(t, [[0, 10], [2, 40, "out"], [5, 0]]): keyframes; values may be numbers, arrays or #rrggbb colours
  const mixv = (a, b, t) =>
    Array.isArray(a) ? a.map((x, i) => mixv(x, b[i], t)) : typeof a === "string" ? film.mix(a, b, t) : lerp(a, b, t);
  film.keys = (t, k) => {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (t < k[i][0]) return mixv(k[i - 1][1], k[i][1], film.at(t, k[i - 1][0], k[i][0], k[i][2] || "inOut"));
    return k.at(-1)[1];
  };
  film.rand = (seed = 1) => {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const h2 = (x, y, s) => {
    let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  // smooth noise, −1…1: the same input always gives the same output
  film.noise = (x, y = 0, s = 0) => {
    const X = Math.floor(x),
      Y = Math.floor(y),
      u = x - X,
      v = y - Y,
      a = u * u * u * (u * (u * 6 - 15) + 10),
      b = v * v * v * (v * (v * 6 - 15) + 10);
    return 2 * lerp(lerp(h2(X, Y, s), h2(X + 1, Y, s), a), lerp(h2(X, Y + 1, s), h2(X + 1, Y + 1, s), a), b) - 1;
  };
  // a held camera: slow, small, never shaky
  film.drift = (t, size = 1, s = 0) => [
    film.noise(t * 0.22, 0, s) * size + film.noise(t * 0.5, 3, s) * size * 0.3,
    film.noise(t * 0.19, 7, s + 1) * size + film.noise(t * 0.46, 9, s + 1) * size * 0.3,
  ];
  // a mass on a spring following a target, worked out from the start so any frame can be filmed alone
  film.follow = (t, target, { stiff = 60, damp = 12, step = 1 / 120 } = {}) => {
    let x = target(0),
      v = 0;
    for (let s = 0; s < t; s += step) {
      v += ((target(s) - x) * stiff - v * damp) * step;
      x += v * step;
    }
    return x;
  };

  /* ---- colour, in OKLab so mixes stay clean ---- */
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
    gam = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055),
    rgb = (h) => {
      h = h.replace("#", "");
      if (h.length === 3) h = [...h].map((c) => c + c).join("");
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    };
  const lab = (h) => {
    const [r, g, b] = rgb(h).map(lin),
      l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
      m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const hex = ([L, a, b]) => {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
      m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
      s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return (
      "#" +
      [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
      ]
        .map((c) =>
          Math.round(255 * clamp(gam(Math.max(0, c))))
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  };
  film.mix = (a, b, t) => {
    const p = lab(a),
      q = lab(b);
    return hex(p.map((x, i) => lerp(x, q[i], t)));
  };
  film.contrast = (a, b) => {
    const y = (h) => {
        const [r, g, c] = rgb(h).map(lin);
        return 0.2126 * r + 0.7152 * g + 0.0722 * c + 0.05;
      },
      p = y(a),
      r = y(b);
    return Math.max(p, r) / Math.min(p, r);
  };

  /* ---- type ---- */
  // biggest size that fits the box
  film.fit = (el, w, h, { max = 900, min = 12 } = {}) => {
    let a = min,
      b = max;
    for (let i = 0; i < 14; i++) {
      const m = (a + b) / 2;
      el.style.fontSize = m + "px";
      el.scrollWidth <= w + 1 && el.getBoundingClientRect().height <= h + 1 ? (a = m) : (b = m);
    }
    el.style.fontSize = a + "px";
    return a;
  };
  // wraps every letter or word in a span, keeps it readable for screen readers
  film.split = (el, by = "letters") => {
    const t = el.textContent;
    el.setAttribute("aria-label", t);
    el.textContent = "";
    const parts =
      by === "words"
        ? t.split(/(\s+)/)
        : [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(t)].map((s) => s.segment);
    return parts
      .map((p) => {
        const s = document.createElement("span");
        s.textContent = p;
        s.style.cssText = "display:inline-block;white-space:pre";
        s.setAttribute("aria-hidden", "true");
        el.append(s);
        return s;
      })
      .filter((s) => s.textContent.trim());
  };
  film.count = (from, to, p, digits = 0) =>
    lerp(from, to, p).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  // captions from [{text, from, to}]: the few words being said now, and which one is live
  film.caption = (words, t, size = 5) => {
    const i = words.findIndex((w) => t < w.to + 0.12);
    if (i < 0 || t < words[i].from - 0.25) return null;
    const groups = [];
    let g = [];
    words.forEach((w, k) => {
      g.push(k);
      if (g.length >= size || /[.!?,;:。！？，；]$/.test(w.text) || (words[k + 1] && words[k + 1].from - w.to > 0.35)) {
        groups.push(g);
        g = [];
      }
    });
    if (g.length) groups.push(g);
    const on = groups.find((x) => x.includes(i));
    return {
      words: on.map((k) => ({ ...words[k], live: k === i && t >= words[k].from })),
      text: on.map((k) => words[k].text).join(" "),
    };
  };

  /* ---- sound curves from `film open song.mp3` ---- */
  film.level = (curve, t, fps = 30) => {
    const i = Math.max(0, t * fps),
      a = Math.floor(i);
    return lerp(curve[Math.min(a, curve.length - 1)] ?? 0, curve[Math.min(a + 1, curve.length - 1)] ?? 0, i - a);
  };
  film.since = (hits, t) => {
    let lo = 0,
      hi = hits.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      hits[m] <= t ? (lo = m + 1) : (hi = m);
    }
    return lo ? t - hits[lo - 1] : Infinity;
  };

  Object.assign(film, {
    clamp,
    lerp,
    ease,
    $: (s) => document.querySelector(s),
    $$: (s) => [...document.querySelectorAll(s)],
  });
  film.canvas = (el = document.querySelector("canvas")) => {
    const r = Math.max(1, window.devicePixelRatio || 1),
      w = film.width || el.clientWidth,
      h = film.height || el.clientHeight;
    el.width = w * r;
    el.height = h * r;
    el.style.width = w + "px";
    el.style.height = h + "px";
    const c = el.getContext("2d");
    c.scale(r, r);
    return [c, w, h];
  };

  /* ---- in a normal browser: play the page ---- */
  if (film.shooting) return;
  addEventListener("DOMContentLoaded", async () => {
    let plan = {};
    try {
      plan = await (await fetch("film.json")).json();
    } catch {}
    const form = plan.forms?.[q.get("form")] || {},
      me = location.pathname.split("/").pop() || "index.html",
      shot = (plan.shots || []).find((s) => s.page?.split("?")[0] === me) || {},
      size = form.size || plan.size || [1920, 1080];
    film.width = size[0];
    film.height = size[1];
    film.form = q.get("form") || "main";
    film.seconds ||= shot.seconds || plan.seconds || 10;
    film.props = { ...plan.props, ...form.props, ...shot.props, ...Object.fromEntries(q), ...film.props };
    const fitPage = () => {
      const k = Math.min(innerWidth / size[0], innerHeight / size[1]);
      document.body.style.cssText += `;width:${size[0]}px;height:${size[1]}px;transform:translate(${(innerWidth - size[0] * k) / 2}px,${(innerHeight - size[1] * k) / 2}px) scale(${k});transform-origin:0 0;overflow:hidden;position:relative`;
      document.documentElement.style.cssText += ";background:#0b0b0c;overflow:hidden";
    };
    if (document.body.dataset.stage !== "free") {
      fitPage();
      addEventListener("resize", fitPage);
    }
    await Promise.all(film.waits);
    await document.fonts.ready;
    dispatchEvent(new Event("film:ready"));
    if (!film.seek) return;
    const bar = document.createElement("div");
    bar.innerHTML = `<button aria-label="Play or pause">❚❚</button><input type="range" aria-label="Time" min="0" step="0.001" value="0"><output></output>`;
    bar.style.cssText =
      "position:fixed;left:16px;right:16px;bottom:14px;display:flex;gap:12px;align-items:center;font:500 13px system-ui;color:#fff;opacity:0;transition:opacity .25s;z-index:9999";
    const [b, r, o] = bar.children;
    b.style.cssText =
      "all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;background:#0009;text-align:center;font-size:12px";
    r.style.cssText = "flex:1;accent-color:#fff";
    o.style.cssText = "background:#0009;padding:4px 9px;border-radius:99px;font-variant-numeric:tabular-nums";
    document.documentElement.append(bar);
    r.max = film.seconds;
    let hide;
    addEventListener("pointermove", () => {
      bar.style.opacity = 1;
      clearTimeout(hide);
      hide = setTimeout(() => (bar.style.opacity = 0), 1800);
    });
    const track = form.sound || plan.sound,
      audio = track && !(plan.shots?.length > 1) ? new Audio(track) : null;
    let t = +q.get("t") || 0,
      on = q.get("t") === null,
      last = performance.now(),
      busy = false;
    const draw = async () => {
        if (busy) return;
        busy = true;
        film.time = t;
        await film.seek(t);
        r.value = t;
        o.value = t.toFixed(2) + " s";
        busy = false;
      },
      set = (v) => {
        on = v;
        b.textContent = v ? "❚❚" : "▶";
        last = performance.now();
        if (audio) v ? ((audio.currentTime = t), audio.play().catch(() => {})) : audio.pause();
      };
    b.onclick = () => set(!on);
    r.oninput = () => {
      set(false);
      t = +r.value;
      draw();
    };
    addEventListener("keydown", (e) => {
      if (e.key === " ") {
        e.preventDefault();
        set(!on);
      }
      if (/Arrow/.test(e.key)) {
        set(false);
        t = clamp(
          t + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0) * (e.shiftKey ? 1 : 1 / 30),
          0,
          film.seconds,
        );
        draw();
      }
    });
    if (audio)
      addEventListener(
        "pointerdown",
        () => on && audio.paused && ((audio.currentTime = t), audio.play().catch(() => {})),
        { once: true },
      );
    await draw();
    set(on);
    (function tick(n) {
      if (on) {
        t = audio && !audio.paused ? audio.currentTime : t + (n - last) / 1000;
        if (t >= film.seconds) {
          t = 0;
          if (audio) audio.currentTime = 0;
        }
        draw();
      }
      last = n;
      requestAnimationFrame(tick);
    })(performance.now());
  });
})();
