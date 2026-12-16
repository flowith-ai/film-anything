// Films the wall at the top of the README from the examples, with the same tool that made them. node docs/wall/make.mjs
// node docs/wall/make.mjs post   makes a taller one with music, to post: docs/wall/work/out/post.mp4
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { need, run } from "../../skills/film-anything/scripts/lib/env.mjs";
import { shoot } from "../../skills/film-anything/scripts/lib/shoot.mjs";
import { examples, media } from "../../site/build.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = join(HERE, "../.."),
  WORK = join(HERE, "work"),
  POST = process.argv[2] === "post",
  SECONDS = POST ? 20 : 12,
  COLS = POST ? 3 : 4,
  WIDE = POST ? 1620 : 1600,
  GAP = 10;
rmSync(WORK, { recursive: true, force: true });
mkdirSync(WORK, { recursive: true });
const list = [];
for (const e of examples()) {
  const d = join(ROOT, "examples", e.dir),
    src = media(e, e.film.web),
    clip = `${e.dir}.mp4`;
  await run(need("ffmpeg"), [
    "-y",
    "-loglevel",
    "error",
    "-stream_loop",
    "-1",
    "-ss",
    String(Math.max(0, Math.min((e.film.best ?? 0) - 4, e.film.seconds - SECONDS))),
    "-t",
    String(SECONDS),
    "-i",
    src,
    "-an",
    "-vf",
    "fps=30,scale=640:-2",
    "-c:v",
    "libx264",
    "-g",
    "1",
    "-crf",
    "16",
    join(WORK, clip),
  ]);
  if (e.from.image) copyFileSync(join(d, e.from.thumb || e.from.image), join(WORK, `${e.dir}-from.jpg`));
  list.push({ clip, image: e.from.image && `${e.dir}-from.jpg`, text: e.from.text });
}
copyFileSync(join(HERE, "index.html"), join(WORK, "index.html"));
copyFileSync(join(ROOT, "skills/film-anything/runtime/film.js"), join(WORK, "film.js"));
writeFileSync(join(WORK, "list.json"), JSON.stringify(list));
// every cell is 16:9, so no film loses its edges
const rows = Math.ceil(list.length / COLS),
  cell = ((WIDE - GAP * (COLS + 1)) / COLS) * (9 / 16),
  high = 2 * Math.round((rows * cell + GAP * (rows + 1)) / 2);
writeFileSync(
  join(WORK, "film.json"),
  JSON.stringify({
    title: "The wall",
    size: [WIDE, high],
    fps: 30,
    seconds: SECONDS,
    page: "index.html",
    props: { cols: COLS },
  }),
);
const r = await shoot(WORK, { say: console.error, workers: 4 }),
  OUT = join(ROOT, "docs/media"),
  ff = (...a) => run(need("ffmpeg"), ["-y", "-loglevel", "error", "-i", r.out, ...a]);
mkdirSync(OUT, { recursive: true });
if (POST) {
  const song = join(ROOT, "films/06-song/film/source/aria.ogg"),
    fade = `loudnorm=I=-15:TP=-1.5,afade=t=in:d=0.3,afade=t=out:st=${SECONDS - 2.5}:d=2.5`;
  const out = join(WORK, "out/post.mp4");
  await ff(
    "-i",
    song,
    "-t",
    String(SECONDS),
    "-map",
    "0:v",
    "-map",
    "1:a",
    "-c:v",
    "copy",
    "-af",
    fade,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-movflags",
    "+faststart",
    out,
  );
  console.log(`${list.length} films on the wall → ${out}`);
  process.exit(0);
}
// the moving picture at the top of the README, its still, the link preview, and a copy for posts
await ff(
  "-an",
  "-vf",
  "fps=10,scale=1200:-2:flags=lanczos",
  "-c:v",
  "libwebp_anim",
  "-q:v",
  "52",
  "-compression_level",
  "4",
  "-loop",
  "0",
  join(OUT, "wall.webp"),
);
await ff("-ss", "8", "-frames:v", "1", "-vf", "scale=1600:-2", "-q:v", "3", join(OUT, "wall.jpg"));
await ff(
  "-ss",
  "8",
  "-frames:v",
  "1",
  "-vf",
  "scale=1180:-2,pad=1200:630:-1:-1:white",
  "-q:v",
  "3",
  join(ROOT, "site/social.jpg"),
);
console.log(`${list.length} films on the wall → docs/media`);
