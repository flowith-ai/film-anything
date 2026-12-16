// film check: watch the finished film the way a tired editor would, and say what is wrong in plain words.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { chrome } from "./chrome.mjs";
import { need, probe, run } from "./env.mjs";
import { texts } from "./shoot.mjs";

const at = (s) =>
  `${Math.floor(Math.round(s * 10) / 600)}:${((Math.round(s * 10) % 600) / 10).toFixed(1).padStart(4, "0")}`;

export async function check(file, { dir, form } = {}) {
  const i = await probe(file),
    bad = [],
    mind = [],
    good = [],
    ff = need("ffmpeg");
  if (!i.video) throw new Error(`${file} has no picture.`);
  const fps = Math.min(30, i.video.fps || 30),
    W = 64,
    H = 36,
    { out } = await run(ff, [
      "-loglevel",
      "error",
      "-i",
      file,
      "-vf",
      `fps=${fps},scale=${W}:${H},format=rgb24`,
      "-f",
      "rawvideo",
      "-",
    ]),
    size = W * H * 3,
    n = Math.floor(out.length / size),
    light = [],
    change = [],
    flat = [];
  for (let f = 0; f < n; f++) {
    let l = 0,
      l2 = 0,
      d = 0;
    for (let p = 0; p < size; p += 3) {
      const a = f * size + p,
        y = 0.2126 * out[a] + 0.7152 * out[a + 1] + 0.0722 * out[a + 2];
      l += y;
      l2 += y * y;
      if (f)
        d +=
          Math.abs(out[a] - out[a - size]) +
          Math.abs(out[a + 1] - out[a + 1 - size]) +
          Math.abs(out[a + 2] - out[a + 2 - size]);
    }
    const m = l / (W * H);
    light.push(m);
    flat.push(Math.sqrt(Math.max(0, l2 / (W * H) - m * m)));
    change.push(d / size);
  }
  const runs = (test, min) => {
    const r = [];
    let s = -1;
    for (let f = 0; f <= n; f++) {
      if (f < n && test(f)) {
        if (s < 0) s = f;
      } else if (s >= 0) {
        if ((f - s) / fps >= min) r.push([s / fps, f / fps]);
        s = -1;
      }
    }
    return r;
  };
  for (const [a, b] of runs((f) => flat[f] < 1.2, 0.6))
    (a < 0.2 && b - a < 1.2) || b > n / fps - 0.2
      ? mind.push(`${at(a)}–${at(b)} is an empty screen (${b - a < 1.2 ? "short" : "long"}).`)
      : bad.push(`${at(a)}–${at(b)} is an empty screen in the middle of the film.`);
  for (const [a, b] of runs((f) => f > 0 && change[f] < 0.02 && flat[f] >= 1.2, 2.5))
    mind.push(
      `${at(a)}–${at(b)} nothing moves for ${(b - a).toFixed(1)} s. Hold on purpose, or give the camera a drift.`,
    );
  const pops = [];
  for (let f = 2; f < n - 2; f++) {
    const was = light[f - 1],
      peak = light[f];
    if (Math.abs(peak - was) > 22 && Math.abs(light[f + 1] - was) < 6 && Math.abs(peak - light[f + 1]) > 22)
      pops.push(f / fps);
  }
  if (pops.length) bad.push(`A single odd frame flashes by at ${pops.slice(0, 6).map(at).join(", ")}.`);
  const turn = [];
  let dirn = 0,
    from = light[0];
  for (let f = 1; f < n; f++) {
    const d = light[f] - from;
    if (Math.abs(d) > 25) {
      const s = Math.sign(d);
      if (s !== dirn) turn.push(f / fps);
      dirn = s;
      from = light[f];
    } else if (Math.sign(light[f] - light[f - 1]) !== dirn && Math.abs(light[f] - from) < 4) from = light[f];
  }
  const fast = turn.findIndex((t, k) => turn[k + 6] && turn[k + 6] - t < 1);
  if (fast >= 0)
    bad.push(
      `The screen flashes more than three times a second near ${at(turn[fast])}. This can hurt people with photosensitive epilepsy.`,
    );
  if (i.audio) {
    const { err } = await run(ff, [
        "-hide_banner",
        "-nostats",
        "-i",
        file,
        "-af",
        "ebur128=peak=true,silencedetect=noise=-50dB:d=2",
        "-vn",
        "-f",
        "null",
        "-",
      ]),
      sum = err.slice(err.lastIndexOf("Summary:")),
      lufs = +sum.match(/I:\s+(-?[\d.]+) LUFS/)?.[1],
      peak = +sum.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1],
      gaps = [...err.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    if (lufs < -40 || Number.isNaN(lufs)) bad.push("The sound track is silent.");
    else {
      (lufs < -19 || lufs > -11.5 ? mind : good).push(`Loudness ${lufs} LUFS (social platforms play at about −14).`);
      if (peak > -0.5) mind.push(`The sound peaks at ${peak} dBFS and may crackle. Keep it under −1.`);
      gaps
        .filter(([a, b]) => b - a > 2 && b < i.seconds - 0.5)
        .forEach(([a, b]) => mind.push(`${at(a)}–${at(b)} is silent. Room tone or music keeps a film alive.`));
      if (i.audio && Math.abs(i.seconds - n / fps) > 0.3)
        mind.push(`Picture and sound end ${Math.abs(i.seconds - n / fps).toFixed(1)} s apart.`);
    }
  } else mind.push("There is no sound. Most films need some.");
  if (dir && existsSync(join(dir, "film.json"))) {
    const { found, size: s } = await texts(dir, { form });
    const say = (key, line, list) => {
      const by = new Map();
      found
        .filter((x) => x[key])
        .forEach((x) => {
          const k = x.text;
          by.set(k, [...(by.get(k) || []), x.at]);
        });
      [...by]
        .slice(0, 8)
        .forEach(([t, w]) =>
          list.push(
            `“${t}” ${line(found.find((x) => x.text === t && x[key]))} at ${w.slice(0, 3).map(at).join(", ")}.`,
          ),
        );
    };
    say("cut", () => "runs off the screen", mind);
    say("over", (x) => `sits on top of “${x.over}”`, mind);
    say("small", (x) => `is small (${x.px} px of ${s[1]})`, mind);
    if (!found.length) good.push("All page text is inside the frame, readable in size, and clear of other text.");
  }
  good.unshift(
    `${at(i.seconds)} · ${i.video.width}×${i.video.height} · ${+i.video.fps.toFixed(2)} fps · ${(i.bytes / 1e6).toFixed(1)} MB`,
  );
  return { bad, mind, good, pass: !bad.length };
}

// a contact sheet with the time under every frame
export async function sheet(file, out, { count = 20, from = 0, to, columns } = {}) {
  const i = await probe(file),
    end = to ?? i.seconds,
    tmp = mkdtempSync(join(tmpdir(), "film-sheet-")),
    ff = need("ffmpeg"),
    tall = i.video.height > i.video.width,
    cols = columns || (tall ? 8 : 5),
    w = tall ? 230 : 380,
    times = Array.from({ length: count }, (_, k) => from + ((k + 0.5) / count) * (end - from));
  try {
    await Promise.all(
      times.map((t, k) =>
        run(ff, [
          "-y",
          "-loglevel",
          "error",
          "-ss",
          t.toFixed(3),
          "-i",
          file,
          "-frames:v",
          "1",
          "-vf",
          `scale=${w * 2}:-2`,
          "-q:v",
          "3",
          join(tmp, `${k}.jpg`),
        ]),
      ),
    );
    const h = Math.round((w * i.video.height) / i.video.width),
      rows = Math.ceil(count / cols),
      c = await chrome();
    try {
      const p = await c.page({ width: cols * (w + 10) + 10, height: rows * (h + 34) + 10, scale: 1 });
      await p.go("about:blank");
      const cells = times
        .map(
          (t, k) =>
            `<figure style="margin:0"><img width=${w} height=${h} src="data:image/jpeg;base64,${readFileSync(join(tmp, `${k}.jpg`)).toString("base64")}"><figcaption>${at(t)}</figcaption></figure>`,
        )
        .join("");
      await p.js(
        `document.body.style.cssText="margin:0;padding:10px;background:#fff;font:600 15px/24px system-ui;color:#111;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:10px";document.body.innerHTML=${JSON.stringify(cells)};Promise.all([...document.images].map(i=>i.decode()))`,
      );
      mkdirSync(dirname(resolve(out)), { recursive: true });
      writeFileSync(
        out,
        await p.shot({ format: /png$/.test(out) ? "png" : "jpeg", quality: /png$/.test(out) ? undefined : 88 }),
      );
    } finally {
      c.close();
    }
    return { out, times };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// other cuts of a finished film
export async function cut(file, want, { out, at: t, from = 0, seconds, width } = {}) {
  const i = await probe(file),
    ff = need("ffmpeg"),
    stem = join(out ? resolve(out) : dirname(resolve(file)), basename(file).replace(/\.\w+$/, "")),
    made = [];
  mkdirSync(dirname(stem), { recursive: true });
  const range = [...(from ? ["-ss", String(from)] : []), ...(seconds ? ["-t", String(seconds)] : [])];
  for (const k of want) {
    if (k === "poster") {
      const f = `${stem}-poster.jpg`;
      await run(ff, [
        "-y",
        "-loglevel",
        "error",
        "-ss",
        String(t ?? i.seconds * 0.4),
        "-i",
        file,
        "-frames:v",
        "1",
        "-q:v",
        "2",
        f,
      ]);
      made.push(f);
    } else if (k === "gif") {
      const f = `${stem}.gif`;
      await run(ff, [
        "-y",
        "-loglevel",
        "error",
        ...range,
        "-i",
        file,
        "-vf",
        `fps=15,scale=${width || 640}:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`,
        "-loop",
        "0",
        f,
      ]);
      made.push(f);
    } else if (k === "webp") {
      const f = `${stem}.webp`;
      await run(ff, [
        "-y",
        "-loglevel",
        "error",
        ...range,
        "-i",
        file,
        "-an",
        "-vf",
        `fps=18,scale=${width || 720}:-2:flags=lanczos`,
        "-c:v",
        "libwebp_anim",
        "-q:v",
        "68",
        "-compression_level",
        "6",
        "-loop",
        "0",
        f,
      ]);
      made.push(f);
    } else if (k === "web") {
      const f = `${stem}-web.mp4`;
      await run(ff, [
        "-y",
        "-loglevel",
        "error",
        ...range,
        "-i",
        file,
        "-vf",
        `scale='min(${width || 1280},iw)':-2`,
        "-c:v",
        "libx264",
        "-crf",
        "25",
        "-preset",
        "slow",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        f,
      ]);
      made.push(f);
    } else if (k === "square" || k === "tall") {
      const f = `${stem}-${k}-crop.mp4`,
        r = k === "square" ? "min(iw\\,ih):min(iw\\,ih)" : "ih*9/16:ih";
      await run(ff, [
        "-y",
        "-loglevel",
        "error",
        ...range,
        "-i",
        file,
        "-vf",
        `crop=${r},scale=trunc(iw/2)*2:trunc(ih/2)*2`,
        "-c:v",
        "libx264",
        "-crf",
        "18",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        f,
      ]);
      made.push(f);
    } else throw new Error(`film cut does not make "${k}". It makes: poster, gif, webp, web, square, tall.`);
  }
  return made;
}
