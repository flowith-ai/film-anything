// Runs inside every page before its own code. Time stands still at 0 while things load, then moves only when film says so.
(() => {
  const real = {
    raf: window.requestAnimationFrame.bind(window),
    timeout: window.setTimeout.bind(window),
    clear: window.clearTimeout.bind(window),
  };
  const cfg = window.__FILM__ || {};
  const START = Date.UTC(2026, 0, 1, 12),
    NativeDate = Date;
  let now = 0,
    rolling = false,
    ids = 1;
  const timers = new Map(),
    frames = new Map();

  class FilmDate extends NativeDate {
    constructor(...a) {
      a.length ? super(...a) : super(START + now);
    }
    static now() {
      return START + now;
    }
  }
  window.Date = FilmDate;
  performance.now = () => now;
  let seed = (cfg.seed ?? 20261216) >>> 0;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const call = (fn, args) => {
    try {
      typeof fn === "function" ? fn(...args) : (0, eval)(fn);
    } catch (e) {
      console.error(e);
    }
  };
  const addTimer = (fn, ms, args, every) => {
    const id = ids++,
      t = { fn, args, ms: Math.max(0, +ms || 0), every, due: now + Math.max(every ? 1 : 0, +ms || 0) };
    timers.set(id, t);
    // before the film rolls, timers fire in real time so loaders work, but the clock does not move
    if (!rolling) {
      const fire = () => {
        if (rolling || !timers.has(id)) return;
        if (!every) timers.delete(id);
        call(fn, args);
        if (every) t.native = real.timeout(fire, t.ms || 4);
      };
      t.native = real.timeout(fire, t.ms);
    }
    return id;
  };
  window.setTimeout = (fn, ms, ...a) => addTimer(fn, ms, a, false);
  window.setInterval = (fn, ms, ...a) => addTimer(fn, ms, a, true);
  window.clearTimeout = window.clearInterval = (id) => {
    const t = timers.get(id);
    if (t) {
      real.clear(t.native);
      timers.delete(id);
    }
  };
  window.requestAnimationFrame = (fn) => {
    const id = ids++;
    frames.set(id, fn);
    if (!rolling)
      real.raf(() => {
        if (!rolling && frames.delete(id)) call(fn, [now]);
      });
    return id;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);

  const born = new WeakMap(),
    done = new WeakSet();
  const styles = () => {
    for (const a of document.getAnimations({ subtree: true })) {
      if (!born.has(a)) born.set(a, now);
      const t = now - born.get(a),
        end = a.effect?.getComputedTiming().endTime ?? Infinity;
      try {
        if (t >= end && Number.isFinite(end)) {
          if (!done.has(a)) {
            done.add(a);
            a.finish();
          }
        } else {
          a.pause();
          a.currentTime = t;
        }
      } catch {}
    }
  };
  const videos = () =>
    Promise.all(
      [...document.querySelectorAll("video")].map(
        (v) =>
          new Promise((ok) => {
            v.muted = true;
            v.pause();
            const at = +v.dataset.start || 0,
              t = Math.min(Math.max(0, now / 1000 - at) + (+v.dataset.from || 0), (v.duration || 1e9) - 0.001);
            if (!v.duration || v.filmAsked === t || Math.abs(v.currentTime - t) < 1e-4) return ok();
            v.filmAsked = t;
            const stop = real.timeout(ok, 4000);
            v.addEventListener(
              "seeked",
              () => {
                real.clear(stop);
                ok();
              },
              { once: true },
            );
            v.currentTime = t;
          }),
      ),
    );
  const painted = () => new Promise((ok) => real.raf(() => real.raf(ok)));

  const waits = [],
    film = (window.film = {
      shooting: true,
      time: 0,
      props: cfg.props || {},
      width: cfg.width,
      height: cfg.height,
      fps: cfg.fps || 30,
      seconds: cfg.seconds || 0,
      form: cfg.form || "main",
      sound: cfg.sound || null,
      wait: (p) => (waits.push(Promise.resolve(p)), p),
      seek: null,
    });
  window.__filmClock = {
    async ready() {
      if (document.readyState !== "complete") await new Promise((ok) => addEventListener("load", ok, { once: true }));
      const settle = async () => {
        for (let n = -1; n !== waits.length;) {
          n = waits.length;
          await Promise.all(waits);
        }
      };
      await settle();
      // a module may still be loading a model when the page says it is loaded: give it until nothing has arrived for three seconds
      if (document.querySelector('script[type="module"]'))
        for (let quiet = 0, had = -1, n = 0; !film.seek && !window.__timelines && quiet < 60 && n < 1200; n++) {
          const has = performance.getEntriesByType("resource").length + waits.length;
          quiet = has === had ? quiet + 1 : 0;
          had = has;
          await new Promise((ok) => real.timeout(ok, 50));
          await settle();
        }
      await document.fonts.ready;
      await Promise.all(
        [...document.images]
          .filter((i) => !i.complete)
          .map(
            (i) =>
              new Promise((ok) => {
                i.onload = i.onerror = ok;
              }),
          ),
      );
      rolling = true;
      for (const t of timers.values()) {
        real.clear(t.native);
        t.due = now + Math.max(t.every ? 1 : 0, t.ms);
      }
      return { seek: typeof film.seek === "function", timelines: !!window.__timelines, seconds: film.seconds };
    },
    async go(seconds) {
      const to = seconds * 1000;
      if (to >= now) {
        for (let guard = 0; guard < 20000; guard++) {
          let next = null;
          for (const [id, t] of timers) if (t.due <= to && (!next || t.due < next[1].due)) next = [id, t];
          if (!next) break;
          const [id, t] = next;
          now = Math.max(now, t.due);
          if (t.every) t.due += t.ms || 1;
          else timers.delete(id);
          call(t.fn, t.args);
        }
      }
      now = to;
      film.time = seconds;
      const run = [...frames.values()];
      frames.clear();
      for (const fn of run) call(fn, [now]);
      if (window.__timelines)
        for (const tl of Object.values(window.__timelines)) {
          tl.pause?.();
          tl.totalTime ? tl.totalTime(seconds, false) : tl.seek?.(seconds);
        }
      if (film.seek) await film.seek(seconds);
      styles();
      await videos();
      await painted();
    },
  };
})();
