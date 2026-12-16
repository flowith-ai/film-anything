import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, copyFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { find, need, probe, run } from "../skills/film-anything/scripts/lib/env.mjs";
import { shoot } from "../skills/film-anything/scripts/lib/shoot.mjs";
import { check, cut, sheet } from "../skills/film-anything/scripts/lib/check.mjs";
import { mix, play, hz } from "../skills/film-anything/scripts/lib/sound.mjs";

const skip = !(find("chrome") && find("ffmpeg")) && "needs Chrome and FFmpeg";
const dir = mkdtempSync(join(tmpdir(), "film-shoot-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const runtime = new URL("../skills/film-anything/runtime/film.js", import.meta.url).pathname;

function film(name, plan, pages) {
  const d = join(dir, name);
  mkdirSync(d, { recursive: true });
  copyFileSync(runtime, join(d, "film.js"));
  writeFileSync(join(d, "film.json"), JSON.stringify({ size: [320, 180], fps: 20, ...plan }));
  for (const [f, body] of Object.entries(pages))
    writeFileSync(
      join(d, f),
      `<!doctype html><meta charset=utf-8><script src="film.js"></script><style>body{margin:0;background:#fff;overflow:hidden}</style>${body}`,
    );
  return d;
}
// the mean colour of one frame
async function colour(file, t) {
  const { out } = await run(need("ffmpeg"), [
    "-loglevel",
    "error",
    "-ss",
    String(t),
    "-i",
    file,
    "-frames:v",
    "1",
    "-vf",
    "scale=1:1:flags=area,format=rgb24",
    "-f",
    "rawvideo",
    "-",
  ]);
  return [...out];
}
const frames = async (file) =>
  createHash("sha256")
    .update(
      (await run(need("ffmpeg"), ["-loglevel", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"])).out,
    )
    .digest("hex");

const RAMP = `<script>film.seek = (t) => { const v = Math.round(255 * t / film.seconds); document.body.style.background = \`rgb(\${v},\${v},\${v})\`; };</script>`;

test("a page is filmed at the right length and the right moment", { skip }, async () => {
  const d = film("ramp", { seconds: 2, page: "index.html" }, { "index.html": RAMP });
  const r = await shoot(d),
    i = await probe(r.out);
  assert.equal(i.video.frames, 40);
  assert.deepEqual([i.video.width, i.video.height], [320, 180]);
  const [half] = await colour(r.out, 1);
  assert.ok(Math.abs(half - 127) < 6, `half way should be half grey, got ${half}`);
});

test("many windows and one window film the same thing", { skip }, async () => {
  const page = `<canvas></canvas><script>const [c,W,H]=film.canvas(); film.seek=(t)=>{ c.fillStyle='#fff'; c.fillRect(0,0,W,H); const r=film.rand(3); for(let i=0;i<40;i++){ c.fillStyle=film.mix('#b3261e','#1d4ed8',r()); c.fillRect(r()*W+film.noise(t,i)*20, r()*H, 12, 12);} }</script>`;
  const d = film("same", { seconds: 1.5, page: "index.html" }, { "index.html": page });
  const a = await frames((await shoot(d, { workers: 4, name: "a", fresh: true })).out),
    b = await frames((await shoot(d, { workers: 1, name: "b", fresh: true })).out);
  assert.equal(a, b);
});

test("ordinary web code is held to film time", { skip }, async () => {
  const page = `<style>@keyframes k{from{background:#000}to{background:#fff}} body{animation:k 2s linear forwards}</style><p id=x></p><script>let n=0; setInterval(()=>{n++; x.textContent=n},100)</script>`;
  const d = film("web", { seconds: 2, page: "index.html" }, { "index.html": page }),
    r = await shoot(d),
    [g] = await colour(r.out, 1);
  assert.ok(Math.abs(g - 127) < 8, `css animation half way, got ${g}`);
});

test("only a changed shot is filmed again", { skip }, async () => {
  const d = film(
      "cache",
      {
        shots: [
          { name: "a", page: "a.html", seconds: 0.5 },
          { name: "b", page: "b.html", seconds: 0.5 },
        ],
      },
      { "a.html": RAMP, "b.html": RAMP },
    ),
    said = [];
  await shoot(d);
  writeFileSync(join(d, "b.html"), readFileSync(join(d, "b.html"), "utf8").replace("255", "100"));
  await shoot(d, { say: (m) => said.push(m) });
  assert.ok(said.some((m) => /^a: unchanged/.test(m)) && !said.some((m) => /^b: unchanged/.test(m)), said.join("\n"));
});

test("a picture that was missing and turns up is filmed", { skip }, async () => {
  const d = film(
      "late",
      { seconds: 0.5, page: "index.html" },
      { "index.html": `<body style="margin:0;background:#000"><img src="late.svg" style="width:100vw;height:100vh">` },
    ),
    said = [];
  const before = (await colour((await shoot(d)).out, 0.2))[0];
  writeFileSync(
    join(d, "late.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#fff"/></svg>`,
  );
  const after = (await colour((await shoot(d, { say: (m) => said.push(m) })).out, 0.2))[0];
  assert.ok(!said.some((m) => /unchanged/.test(m)) && after > before + 100, `${before} → ${after}: ${said.join(" ")}`);
});

test("a command can be a shot, and settings reach it", { skip }, async () => {
  const d = film(
    "cmd",
    {
      shots: [
        {
          name: "c",
          run: `"${need("ffmpeg")}" -y -loglevel error -f lavfi -i color=red:s=$FILM_WIDTHx$FILM_HEIGHT:r=$FILM_FPS:d=$FILM_SECONDS "$FILM_OUT"`.replace(
            "$FILM_WIDTHx",
            "${FILM_WIDTH}x",
          ),
          seconds: 1,
        },
      ],
    },
    {},
  );
  const [r, g] = await colour((await shoot(d)).out, 0.5);
  assert.ok(r > 230 && g < 25);
});

test("forms and props change the film", { skip }, async () => {
  const d = film(
    "forms",
    {
      seconds: 0.5,
      page: "index.html",
      props: { c: "#000000" },
      forms: { tall: { size: [180, 320], props: { c: "#ffffff" } } },
    },
    { "index.html": `<script>film.seek=()=>{document.body.style.background=film.props.c}</script>` },
  );
  const r = await shoot(d, { form: "tall" }),
    i = await probe(r.out);
  assert.deepEqual([i.video.width, i.video.height], [180, 320]);
  assert.ok((await colour(r.out, 0.2))[0] > 240);
  assert.ok((await colour((await shoot(d, { props: { c: "#ff0000" } })).out, 0.2))[1] < 20);
});

test("check finds a hole, an odd frame and text off the screen", { skip }, async () => {
  const d = film(
    "bad",
    { size: [640, 360], seconds: 4, page: "index.html" },
    {
      "index.html": `<h1 style="position:absolute;left:500px;top:40px;font:700 40px sans-serif;white-space:nowrap">This runs off the edge</h1><div id=b style="position:absolute;inset:150px 0 0"></div><script>film.seek=(t)=>{ const f=Math.round(t*20), hole=f>=30&&f<50; document.querySelector('h1').style.opacity=hole?0:1; b.style.background=hole?'#fff':'linear-gradient(90deg,#222,#eee)'; b.style.transform='translateX('+Math.sin(t)*90+'px)'; document.body.style.background=f===65?'#000':'#fff'; }</script>`,
    },
  );
  const r = await check((await shoot(d)).out, { dir: d });
  assert.ok(!r.pass);
  assert.ok(
    r.bad.some((x) => /empty screen in the middle/.test(x)),
    r.bad.join("\n"),
  );
  assert.ok(
    r.bad.some((x) => /odd frame/.test(x)),
    r.bad.join("\n"),
  );
  assert.ok(
    r.mind.some((x) => /runs off the screen/.test(x)),
    r.mind.join("\n"),
  );
});

test("sheet and cuts are made", { skip }, async () => {
  const f = join(dir, "ramp/out/film.mp4");
  assert.equal((await sheet(f, join(dir, "sheet.jpg"), { count: 6 })).times.length, 6);
  const made = await cut(f, ["poster", "gif", "square"]);
  assert.equal(made.length, 3);
  assert.equal((await probe(made[2])).video.width, 180);
});

test("notes are in tune and the mix lands at −14 LUFS", { skip: !find("ffmpeg") && "no ffmpeg" }, async () => {
  assert.equal(hz("A4"), 440);
  assert.ok(Math.abs(hz("C4") - 261.63) < 0.01);
  const m = join(dir, "m.wav"),
    o = join(dir, "o.wav"),
    score = {
      seconds: 8,
      bpm: 60,
      parts: [
        { play: "pad", notes: [[0, ["C4", "E4", "G4"], 7, 0.7]] },
        {
          play: "piano",
          notes: [
            [0, "C5", 2],
            [2, "E5", 2],
            [4, "G5", 3],
          ],
        },
      ],
    };
  await play(score, m);
  writeFileSync(join(dir, "cues.json"), JSON.stringify({ seconds: 8, music: [{ file: "m.wav", gain: -12 }] }));
  await mix(join(dir, "cues.json"), o);
  const { err } = await run(need("ffmpeg"), ["-hide_banner", "-nostats", "-i", o, "-af", "ebur128", "-f", "null", "-"]),
    lufs = +err.slice(err.lastIndexOf("Summary:")).match(/I:\s+(-?[\d.]+)/)[1];
  assert.ok(Math.abs(lufs + 14) < 1.2, `got ${lufs}`);
});
