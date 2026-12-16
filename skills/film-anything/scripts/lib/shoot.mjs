// film shoot: turn film.json into an mp4. Pages are filmed frame by frame; anything else is a command that leaves a clip behind.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, freemem, totalmem } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { chrome, serve } from "./chrome.mjs";
import { need, probe, run } from "./env.mjs";

const COLOR = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"];
const hash = (...p) => {
  const h = createHash("sha256");
  p.forEach((x) => h.update(x));
  return h.digest("hex").slice(0, 20);
};

export function readPlan(dir) {
  const file = join(dir, "film.json");
  if (!existsSync(file)) throw new Error(`No film.json in ${dir}. Start one with: film new ${dir}`);
  let p;
  try {
    p = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`film.json is not valid JSON: ${e.message}`);
  }
  p.size ||= [1920, 1080];
  p.fps ||= 30;
  p.props ||= {};
  p.shots ||= [{ name: "film", page: p.page || "index.html", seconds: p.seconds }];
  p.shots.forEach((s, i) => {
    s.name ||= `shot-${i + 1}`;
    if (!(s.seconds > 0)) throw new Error(`Shot "${s.name}" needs "seconds".`);
    if (!s.page && !s.run && !s.clip) throw new Error(`Shot "${s.name}" needs a "page", a "run" command or a "clip".`);
  });
  return p;
}

export async function shoot(dir, o = {}) {
  dir = resolve(dir);
  const plan = readPlan(dir),
    form = o.form && o.form !== "main" ? plan.forms?.[o.form] : {};
  if (!form)
    throw new Error(
      `No form called "${o.form}" in film.json. It has: main${plan.forms ? ", " + Object.keys(plan.forms).join(", ") : ""}.`,
    );
  const size = o.size || form.size || plan.size,
    k = o.draft ? 0.5 : 1,
    job = {
      dir,
      width: Math.round((size[0] * k) / 2) * 2,
      height: Math.round((size[1] * k) / 2) * 2,
      stage: size,
      scale: k,
      fps: o.fps || (o.draft ? Math.min(plan.fps, 15) : plan.fps),
      props: { ...plan.props, ...form.props, ...o.props },
      form: o.form || "main",
      blur: o.draft ? 1 : (o.blur ?? plan.blur ?? 1),
      crf: o.crf ?? (o.draft ? 24 : 16),
      workers: o.workers,
      fresh: o.fresh,
      say: o.say || (() => {}),
    };
  const shots = plan.shots.map((s) => ({ ...s, ...form.shots?.[s.name] })),
    total = shots.reduce((a, s) => a + s.seconds, 0),
    work = join(dir, ".film");
  mkdirSync(work, { recursive: true });
  if (o.still !== undefined) {
    let t = o.still;
    const s = shots.find((x) => (t < x.seconds ? true : ((t -= x.seconds), false))) || shots.at(-1);
    if (!s.page) throw new Error(`"${s.name}" is a clip. Look at it with: film sheet`);
    const out = resolve(o.out || join(dir, "out", `still-${String(o.still).replace(".", "_")}.png`));
    mkdirSync(dirname(out), { recursive: true });
    const r = await stage(job, s, async (page) => {
      await page.js(`__filmClock.go(${t})`);
      writeFileSync(out, await page.shot());
      return page.log;
    });
    return { out, log: r };
  }
  const parts = [];
  for (const s of shots) parts.push(await shot(job, s, work));
  const sound = o.sound ?? form.sound ?? plan.sound,
    out = resolve(
      o.out ||
        join(
          dir,
          "out",
          `${o.name || "film"}${job.form === "main" ? "" : "-" + job.form}${o.draft ? "-draft" : ""}.mp4`,
        ),
    );
  mkdirSync(dirname(out), { recursive: true });
  const ff = need("ffmpeg"),
    list = join(work, `join-${job.form}.txt`);
  writeFileSync(list, parts.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n"));
  const a = sound && existsSync(join(dir, sound)) ? ["-i", join(dir, sound)] : [];
  if (sound && !a.length) job.say(`The sound file ${sound} is missing: filming without it.`);
  await run(ff, [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    ...a,
    "-map",
    "0:v",
    ...(a.length ? ["-map", "1:a", "-c:a", "aac", "-b:a", "256k", "-af", `apad,atrim=0:${total}`] : []),
    "-c:v",
    "copy",
    "-movflags",
    "+faststart",
    "-t",
    String(total),
    out,
  ]);
  return { out, seconds: total, shots: parts.length };
}

// what is in a file, or null when it is not there: a picture that turns up later is a change too
const sum = (f) => (existsSync(f) ? hash(readFileSync(f)) : null);
async function shot(job, s, work) {
  const spec = JSON.stringify({
      ...s,
      w: job.width,
      h: job.height,
      f: job.fps,
      p: job.props,
      form: job.form,
      b: job.blur,
      c: job.crf,
    }),
    id = hash(spec),
    clip = join(work, `${s.name.replace(/[^\w-]/g, "_")}-${id}.mp4`),
    seen = clip + ".json";
  if (!job.fresh && existsSync(clip) && existsSync(seen)) {
    const was = JSON.parse(readFileSync(seen, "utf8"));
    if (Object.entries(was).every(([f, h]) => sum(join(job.dir, f)) === h)) {
      job.say(`${s.name}: unchanged, kept`);
      return clip;
    }
  }
  for (const f of readdirSync(work))
    if (f.startsWith(s.name.replace(/[^\w-]/g, "_") + "-") && f.includes(id)) rmSync(join(work, f), { force: true });
  let used = [];
  if (s.page) used = await pages(job, s, clip);
  else {
    const src = resolve(job.dir, s.clip || s.output || `shots/${s.name}.mp4`);
    if (s.run) {
      job.say(`${s.name}: ${s.run}`);
      mkdirSync(dirname(src), { recursive: true });
      await new Promise((ok, no) =>
        spawn(s.run, {
          cwd: job.dir,
          shell: true,
          stdio: ["ignore", "inherit", "inherit"],
          env: {
            ...process.env,
            FILM_OUT: src,
            FILM_SECONDS: s.seconds,
            FILM_FPS: job.fps,
            FILM_WIDTH: job.width,
            FILM_HEIGHT: job.height,
            FILM_FRAMES: Math.round(s.seconds * job.fps),
            FILM_PROPS: JSON.stringify(job.props),
            FILM_FORM: job.form,
          },
        }).on("close", (c) => (c ? no(new Error(`${s.name}: the command stopped (exit ${c})`)) : ok())),
      );
    }
    if (!existsSync(src)) throw new Error(`${s.name}: expected a clip at ${relative(job.dir, src)}.`);
    const i = await probe(src);
    if (i.seconds + 0.05 < s.seconds - (s.from || 0))
      job.say(
        `${s.name}: the clip is ${i.seconds.toFixed(1)} s, the plan says ${s.seconds} s. Its last frame will hold.`,
      );
    await run(need("ffmpeg"), [
      "-y",
      "-loglevel",
      "error",
      ...(s.from ? ["-ss", String(s.from)] : []),
      "-i",
      src,
      "-an",
      "-vf",
      `fps=${job.fps},scale=${job.width}:${job.height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${job.width}:${job.height},tpad=stop_mode=clone:stop_duration=${s.seconds},format=yuv420p`,
      "-t",
      String(s.seconds),
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      String(job.crf),
      ...COLOR,
      "-video_track_timescale",
      "90000",
      clip,
    ]);
    used = [src, ...(s.uses || []).map((u) => resolve(job.dir, u))];
  }
  writeFileSync(
    seen,
    JSON.stringify(
      Object.fromEntries(
        used.filter((f) => !relative(job.dir, f).startsWith("..")).map((f) => [relative(job.dir, f), sum(f)]),
      ),
    ),
  );
  return clip;
}

const settings = (job, s) => ({
  props: { ...job.props, ...s.props },
  width: job.stage[0],
  height: job.stage[1],
  fps: job.fps,
  seconds: s.seconds,
  form: job.form,
  shot: s.name,
});
async function stage(job, s, work) {
  const [file, q = ""] = s.page.split("?"),
    srv = await serve(job.dir),
    c = await chrome();
  try {
    const p = await c.page({ width: job.stage[0], height: job.stage[1], scale: job.scale, film: settings(job, s) });
    await p.go(`${srv.url}/${file}${q ? "?" + q : ""}`);
    await p.js("__filmClock.ready()");
    return await work(p);
  } finally {
    c.close();
    srv.close();
  }
}
async function pages(job, s, clip) {
  const [file, q = ""] = s.page.split("?");
  if (!existsSync(join(job.dir, file))) throw new Error(`${s.name}: no page at ${file}.`);
  const srv = await serve(job.dir),
    c = await chrome(),
    n = Math.round(s.seconds * job.fps),
    b = Math.max(1, job.blur),
    began = Date.now();
  try {
    const open = async () => {
        const p = await c.page({ width: job.stage[0], height: job.stage[1], scale: job.scale, film: settings(job, s) });
        await p.go(`${srv.url}/${file}${q ? "?" + q : ""}`);
        return [p, await p.js("__filmClock.ready()")];
      },
      [one, what] = await open();
    const card = await one.js(
      `(() => { if (!document.querySelector("canvas") || !performance.getEntriesByType("resource").some((r) => /three|webgl|lens|gl/i.test(r.name))) return ""; const g = document.createElement("canvas").getContext("webgl"), e = g?.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "no WebGL"; })()`,
    );
    if (/swiftshader|llvmpipe|software|no WebGL/i.test(card))
      job.say(`${s.name}: Chrome has no graphics card here, so 3D is drawn by the processor and will be slow.`);
    // A page that can jump to any moment is filmed by many windows at once. One that remembers its past is filmed in order.
    const jump = (what.seek || what.timelines) && s.order !== true,
      room = Math.max(
        1,
        Math.floor(
          (process.platform === "darwin" ? totalmem() * 0.5 : freemem() * 0.7) /
            2 ** 30 /
            (job.width * job.height > 3e6 ? 1.6 : 0.9),
        ),
      ),
      w = jump
        ? Math.max(
            1,
            Math.min(
              job.workers || Math.min(/nvidia/i.test(card) ? 12 : 8, Math.ceil(availableParallelism() * 0.6)),
              room,
              Math.ceil(n / 12),
            ),
          )
        : 1,
      tabs = [one];
    while (tabs.length < w) tabs.push((await open())[0]);
    if (!jump) job.say(`${s.name}: no film.seek, so it is filmed in order by one window.`);
    const ff = spawn(
      need("ffmpeg"),
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-c:v",
        "png",
        "-framerate",
        String(job.fps * b),
        "-i",
        "-",
        "-vf",
        `${b > 1 ? `tmix=frames=${b},select='eq(mod(n\\,${b})\\,${b - 1})',setpts=N/${job.fps}/TB,` : ""}scale=${job.width}:${job.height}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
        "-r",
        String(job.fps),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        String(job.crf),
        ...COLOR,
        "-video_track_timescale",
        "90000",
        clip,
      ],
      { stdio: ["pipe", "ignore", "pipe"] },
    );
    let bad = "";
    ff.stderr.on("data", (d) => (bad += d));
    const closed = new Promise((ok, no) =>
      ff.on("close", (x) => (x ? no(new Error(`FFmpeg stopped: ${bad.slice(-600)}`)) : ok())),
    );
    closed.catch(() => {});
    ff.stdin.on("error", () => {});
    const all = n * b,
      ready = new Map();
    let next = 0,
      write = 0,
      told = 0,
      open2;
    const time = (i) => {
        const f = Math.floor(i / b);
        return (f + ((i % b) * 0.5) / b) / job.fps;
      },
      flush = async () => {
        while (ready.has(write)) {
          const png = ready.get(write);
          ready.delete(write++);
          if (!ff.stdin.write(png)) await Promise.race([new Promise((ok) => ff.stdin.once("drain", ok)), closed]);
        }
      };
    let lock = Promise.resolve();
    await Promise.all(
      tabs.map(async (p) => {
        while (next < all) {
          const i = next++;
          while (i - write > w * 10) await new Promise((r) => setTimeout(r, 15));
          await p.js(`__filmClock.go(${time(i)})`);
          ready.set(i, await p.shot());
          lock = lock.then(flush);
          await lock;
          const pct = Math.floor((write / all) * 10);
          if (pct > told) {
            told = pct;
            job.say(`${s.name}: ${pct * 10}% · ${((Date.now() - began) / 1000).toFixed(0)} s`);
          }
        }
      }),
    );
    ff.stdin.end();
    await closed;
    const log = [...new Set(tabs.flatMap((t) => t.log))];
    if (log.length) job.say(`${s.name}: the page said:\n  ${log.slice(0, 6).join("\n  ")}`);
    return [...srv.used];
  } finally {
    c.close();
    srv.close();
  }
}

export async function texts(dir, o = {}) {
  // reads every piece of text on screen at a few moments: is it inside the frame, big enough, readable, not on top of another?
  dir = resolve(dir);
  const plan = readPlan(dir),
    form = o.form && o.form !== "main" ? plan.forms[o.form] : {},
    size = form.size || plan.size,
    job = {
      dir,
      stage: size,
      scale: 1,
      fps: plan.fps,
      props: { ...plan.props, ...form.props },
      form: o.form || "main",
    },
    found = [];
  let base = 0;
  for (const s of plan.shots) {
    if (s.page)
      await stage(job, s, async (p) => {
        const n = Math.max(6, Math.min(24, Math.ceil(s.seconds / 1.5)));
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) / n) * s.seconds;
          await p.js(`__filmClock.go(${t})`);
          const list = await p.js(`(${look})()`);
          list.forEach((x) => found.push({ at: +(base + t).toFixed(2), ...x }));
        }
      });
    base += s.seconds;
  }
  return { found, size };
}
function look() {
  const W = innerWidth,
    H = innerHeight,
    out = [],
    boxes = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const t = n.textContent.trim(),
      e = n.parentElement;
    if (!t || !e || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|TITLE)$/.test(e.tagName)) continue;
    let o = 1,
      hid = false;
    for (let x = e; x; x = x.parentElement) {
      const c = getComputedStyle(x);
      o *= +c.opacity;
      if (c.visibility === "hidden" || c.display === "none") hid = true;
    }
    if (hid || o < 0.5 || e.closest("[data-film-ok]")) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2 || b.right < 0 || b.bottom < 0 || b.left > W || b.top > H) continue;
    const s = getComputedStyle(e),
      px = parseFloat(s.fontSize) * (b.height / Math.max(1, e.offsetHeight || b.height) > 3 ? 1 : 1),
      item = { text: t.slice(0, 60), px: Math.round(px), box: [b.left, b.top, b.right, b.bottom].map(Math.round) };
    if (b.left < -2 || b.top < -2 || b.right > W + 2 || b.bottom > H + 2) item.cut = true;
    if (px < H * 0.02 && Math.min(W, H) >= 700) item.small = true;
    for (const q of boxes) {
      const ix = Math.min(b.right, q.r.right) - Math.max(b.left, q.r.left),
        iy = Math.min(b.bottom, q.r.bottom) - Math.max(b.top, q.r.top);
      if (
        ix > 4 &&
        iy > 4 &&
        ix * iy > 0.25 * Math.min(b.width * b.height, q.r.width * q.r.height) &&
        !q.e.contains(e) &&
        !e.contains(q.e)
      )
        item.over = q.t;
    }
    boxes.push({ r: b, e, t: t.slice(0, 40) });
    if (item.cut || item.small || item.over) out.push(item);
  }
  return out;
}
export const keep = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
};
