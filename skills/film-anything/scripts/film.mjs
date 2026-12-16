#!/usr/bin/env node
// film: open anything, shoot it, check it. No packages to install: Node 22+, Chrome and FFmpeg.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)),
  SKILL = dirname(HERE),
  argv = process.argv.slice(2),
  cmd = argv.shift(),
  FLAGS = new Set(["draft", "fresh", "json", "help", "gif", "webp", "web", "poster", "square", "tall", "3d"]);
const a = [],
  o = {};
for (let i = 0; i < argv.length; i++) {
  const x = argv[i];
  if (x === "-o") o.out = argv[++i];
  else if (x.startsWith("--")) {
    const [k, v] = x.slice(2).split(/=(.*)/s);
    if (v !== undefined) o[k] = v;
    else if (FLAGS.has(k)) o[k] = true;
    else o[k] = argv[++i];
    if (k === "set") (o.sets ||= []).push(o.set);
  } else a.push(x);
}
const say = (m) => console.error(m),
  here = (p) => relative(process.cwd(), p) || ".",
  size = (s) => {
    const m = s?.match(/^(\d+)x(\d+)$/);
    if (s && !m) throw new Error("--size looks like 1920x1080");
    return m && [+m[1], +m[2]];
  },
  props = () =>
    Object.fromEntries(
      (o.sets || []).map((s) => {
        const [k, ...v] = s.split("=");
        let x = v.join("=");
        try {
          x = JSON.parse(x);
        } catch {}
        return [k, x];
      }),
    );
const opts = () => ({
  draft: o.draft,
  fresh: o.fresh,
  form: o.form,
  size: size(o.size),
  fps: o.fps && +o.fps,
  blur: o.blur && +o.blur,
  crf: o.crf && +o.crf,
  workers: o.workers && +o.workers,
  out: o.out,
  sound: o.sound,
  name: o.name,
  props: props(),
  say,
});

const HELP = `film: open anything, film it with code.

  film first <anything> [-o first.mp4]    eight seconds of it, now: no agent, no model. --form tall for a phone
  film open <anything> [-o film]          read a link, repo, PDF, table, picture, song, route, 3D model, chat, code… into source.json
  film new [dir] [--3d]                   start a film: film.json, index.html, film.js (--3d: three.js with a real lens)
  film shoot [dir] [--draft]              film it. --still 4.2 for one frame · --form tall · --set name=Ada · --blur 4
  film sheet <film.mp4>                   one picture with many frames and their times: look at this before you say it is done
  film check <film.mp4> [--dir film]      what is wrong with it: dead air, odd frames, flashing, loudness, text off screen
  film cut <film.mp4> --gif --poster      other cuts: --gif --webp --web --poster --square --tall [--from s --seconds s --at s]
  film batch <rows.csv> [dir]             one film per row: columns become props

  film play <score.json> -o music.wav     music and effects computed from a small score, no samples
  film say "words" -o voice.wav           a narrator on this computer [--voice af_heart --speed 1]
  film words <voice.wav>                  when each word is spoken, for captions
  film mix <cues.json> -o mix.wav         voice, music and effects together, levelled to −14 LUFS
  film doctor                             what this computer can and cannot film

Docs: https://github.com/flowith-ai/film-anything`;

const run = {
  async first() {
    if (!a[0]) throw new Error("What should I film? film first <link, file, folder, or a sentence in quotes>");
    const { first } = await import("./lib/first.mjs"),
      t = Date.now();
    const r = await first(a.join(" "), {
      out: o.out,
      size: size(o.size),
      form: o.form,
      seconds: o.seconds ? +o.seconds : 8,
      draft: o.draft,
      keep: o.keep,
      say,
    });
    console.log(
      `${here(r.out)} · ${r.seconds} s of film in ${((Date.now() - t) / 1000).toFixed(0)} s\nThat was the first shot. For the whole film, give your agent the skill: npx skills add flowith-ai/film-anything`,
    );
  },
  async open() {
    if (!a[0]) throw new Error("What should I open? film open <link, file, folder, or a sentence in quotes>");
    const { open } = await import("./lib/open.mjs"),
      r = await open(a.join(" "), { out: o.out || "film", as: o.as, note: o.note });
    if (o.json) return console.log(JSON.stringify(r.source, null, 2));
    const s = r.source;
    console.log(
      `${s.title}\n${s.kind} · ${s.facts.length} facts · ${s.media.length} files · could become: ${s.films.join(", ")}\n`,
    );
    s.facts.slice(0, 14).forEach((f) => console.log(`  ${f.what}: ${f.value}${f.who ? ` (${f.who})` : ""}`));
    s.warnings.forEach((w) => console.log(`  ! ${w}`));
    console.log(`\nRead ${here(r.md)} in full before planning.`);
  },
  async new() {
    const d = resolve(a[0] || "film");
    mkdirSync(d, { recursive: true });
    const put = (n, c) => {
      const f = join(d, n);
      if (existsSync(f)) say(`${here(f)} is already there, left alone`);
      else writeFileSync(f, c);
    };
    copyFileSync(join(SKILL, "runtime/film.js"), join(d, "film.js"));
    if (o["3d"]) copyFileSync(join(SKILL, "runtime/lens.js"), join(d, "lens.js"));
    const source = existsSync(join(d, "source/source.json"))
      ? JSON.parse(readFileSync(join(d, "source/source.json"), "utf8"))
      : null;
    put(
      "film.json",
      JSON.stringify(
        {
          title: source?.title || basename(d),
          logline: "",
          size: [1920, 1080],
          fps: 30,
          seconds: 10,
          page: "index.html",
          props: {},
          forms: { tall: { size: [1080, 1920] } },
        },
        null,
        2,
      ),
    );
    put("index.html", readFileSync(join(SKILL, o["3d"] ? "runtime/start-3d.html" : "runtime/start.html"), "utf8"));
    console.log(
      `${here(d)} is ready. Open index.html in a browser to play it; film shoot ${here(d)} --draft to film it.`,
    );
  },
  async shoot() {
    const { shoot } = await import("./lib/shoot.mjs"),
      d = a[0] || "film",
      t = Date.now();
    if (o.still !== undefined) {
      const r = await shoot(d, { ...opts(), still: +o.still });
      if (r.log.length) say(`The page said:\n  ${[...new Set(r.log)].slice(0, 8).join("\n  ")}`);
      return console.log(here(r.out));
    }
    const r = await shoot(d, opts());
    console.log(`${here(r.out)} · ${r.seconds} s of film in ${((Date.now() - t) / 1000).toFixed(0)} s`);
  },
  async sheet() {
    const { sheet } = await import("./lib/check.mjs");
    if (!a[0]) throw new Error("film sheet <film.mp4>");
    const r = await sheet(a[0], o.out || a[0].replace(/\.\w+$/, "-sheet.jpg"), {
      count: o.count && +o.count,
      from: o.from && +o.from,
      to: o.to && +o.to,
    });
    console.log(here(r.out));
  },
  async check() {
    const { check } = await import("./lib/check.mjs");
    if (!a[0]) throw new Error("film check <film.mp4>");
    const d =
        o.dir ||
        (existsSync(join(dirname(dirname(resolve(a[0]))), "film.json")) ? dirname(dirname(resolve(a[0]))) : null),
      r = await check(a[0], { dir: d, form: o.form });
    if (o.json) console.log(JSON.stringify(r, null, 2));
    else {
      r.good.forEach((x) => console.log(`  ok    ${x}`));
      r.mind.forEach((x) => console.log(`  look  ${x}`));
      r.bad.forEach((x) => console.log(`  fix   ${x}`));
      console.log(
        r.pass
          ? "\nNothing broken. Now watch it: film sheet, then play it once with sound."
          : "\nFix these before you show it to anyone.",
      );
    }
    if (!r.pass) process.exitCode = 1;
  },
  async cut() {
    const { cut } = await import("./lib/check.mjs"),
      want = ["gif", "webp", "web", "poster", "square", "tall"].filter((k) => o[k]);
    if (!a[0] || !want.length) throw new Error("film cut <film.mp4> --gif --poster …");
    (
      await cut(a[0], want, {
        out: o.out,
        at: o.at && +o.at,
        from: o.from && +o.from,
        seconds: o.seconds && +o.seconds,
        width: o.width && +o.width,
      })
    ).forEach((f) => console.log(here(f)));
  },
  async batch() {
    const { readTable } = await import("./lib/table.mjs"),
      { shoot } = await import("./lib/shoot.mjs");
    if (!a[0]) throw new Error("film batch <rows.csv> [dir]");
    const rows = (await readTable(a[0])).sheets[0].rows,
      d = a[1] || "film",
      k = o.name || Object.keys(rows[0])[0],
      out = resolve(o.out || join(d, "out/batch")),
      t = Date.now();
    mkdirSync(out, { recursive: true });
    let n = 0;
    for (const r of rows.slice(0, o.limit ? +o.limit : undefined)) {
      const name = `${String(++n).padStart(3, "0")}-${String(r[k])
          .replace(/[^\p{L}\p{N}]+/gu, "-")
          .slice(0, 40)}`,
        q = await shoot(d, { ...opts(), props: { ...props(), ...r }, out: join(out, name + ".mp4") });
      console.log(`${here(q.out)} · ${((Date.now() - t) / 1000).toFixed(0)} s`);
    }
  },
  async play() {
    const { play, instruments } = await import("./lib/sound.mjs");
    if (!a[0]) throw new Error(`film play <score.json> -o music.wav\nInstruments: ${instruments.join(", ")}`);
    console.log(here(await play(a[0], o.out || "music.wav")));
  },
  async mix() {
    const { mix } = await import("./lib/sound.mjs");
    if (!a[0]) throw new Error("film mix <cues.json> -o mix.wav");
    console.log(here(await mix(a[0], o.out || "mix.wav")));
  },
  async say() {
    const { speak } = await import("./lib/voice.mjs");
    if (!a[0]) throw new Error('film say "words" -o voice.wav');
    const t = existsSync(a[0]) ? readFileSync(a[0], "utf8") : a.join(" "),
      r = await speak(t, o.out || "voice.wav", { voice: o.voice, speed: o.speed ? +o.speed : 1, lang: o.lang, say });
    console.log(`${here(r.out)} · ${r.seconds} s`);
  },
  async words() {
    const { words } = await import("./lib/voice.mjs");
    if (!a[0]) throw new Error("film words <voice.wav>");
    const w = await words(a[0], { lang: o.lang, model: o.model }),
      f = o.out || a[0].replace(/\.\w+$/, ".words.json");
    writeFileSync(f, JSON.stringify(w.words, null, 1));
    console.log(`${here(f)} · ${w.words.length} words · ${w.language}`);
  },
  async doctor() {
    const { doctor } = await import("./lib/doctor.mjs");
    await doctor(o);
  },
};
try {
  if (+process.versions.node.split(".")[0] < 22)
    throw new Error(`film needs Node 22 or newer. This is ${process.version}.`);
  if (!cmd || cmd === "help" || cmd === "--help" || cmd === "-h" || o.help) console.log(HELP);
  else if (cmd === "--version" || cmd === "-v")
    console.log(JSON.parse(readFileSync(join(HERE, "lib/version.json"), "utf8")).version);
  else if (!run[cmd]) throw new Error(`There is no "film ${cmd}". Try: ${Object.keys(run).join(", ")}.`);
  else await run[cmd]();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
