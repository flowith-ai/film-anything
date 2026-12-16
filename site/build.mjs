// Builds the gallery from examples/*/example.json into site/out. No packages. node site/build.mjs [--base https://…/]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = dirname(HERE),
  OUT = join(HERE, "out");
// films and their sources are heavy, so they live on the branch `films`, checked out beside this folder: git worktree add films films
export const FILMS = join(ROOT, "films"),
  media = (e, f) => (existsSync(join(FILMS, e.dir, f)) ? join(FILMS, e.dir, f) : join(ROOT, "examples", e.dir, f));
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const examples = () =>
  readdirSync(join(ROOT, "examples"))
    .filter((d) => existsSync(join(ROOT, "examples", d, "example.json")))
    .map((d) => ({ dir: d, ...JSON.parse(readFileSync(join(ROOT, "examples", d, "example.json"), "utf8")) }))
    .sort((a, b) => a.order - b.order);
const time = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
const two = (o) => `<span lang="en">${esc(o.en)}</span><span lang="zh">${esc(o.zh)}</span>`;

const row = (e) => `
<article class="row" id="${e.dir}">
  <figure class="from ${e.from.look || ""}">
    ${e.from.text ? `<pre>${esc(e.from.text)}</pre>` : `<img src="${e.dir}/${e.from.image}" alt="${esc(e.from.alt?.en || e.name.en)}" loading="lazy" decoding="async">`}
    <figcaption><b>${two(e.name)}</b><small>${esc(e.from.file)}</small></figcaption>
  </figure>
  <div class="to">
    <div class="film" style="aspect-ratio:${e.film.width}/${e.film.height}">
      <video src="${e.dir}/${e.film.web}" poster="${e.dir}/${e.film.poster}" muted loop playsinline preload="none" aria-label="${esc(e.title.en)}"></video>
      <button class="sound" aria-pressed="false" aria-label="Sound"><i></i></button>
    </div>
    <div class="say">
      <h2>${two(e.title)}</h2>
      <blockquote>${two(e.said)}</blockquote>
      <p class="facts">${[
        time(e.film.seconds),
        e.run.agent,
        e.run.minutes && `${e.run.minutes} min`,
        e.run.usd && `$${e.run.usd.toFixed(2)}`,
      ]
        .filter(Boolean)
        .map((x) => `<span>${esc(x)}</span>`)
        .join("")}</p>
      <p class="links"><a href="https://github.com/flowith-ai/film-anything/tree/main/examples/${e.dir}"><span lang="en">How it was made</span><span lang="zh">怎么做的</span></a></p>
    </div>
  </div>
</article>`;

export function build({ base = "" } = {}) {
  const list = examples();
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(HERE))
    if (/\.(css|js|woff2|svg|png|jpg|webp)$/.test(f)) cpSync(join(HERE, f), join(OUT, f));
  for (const e of list) {
    mkdirSync(join(OUT, e.dir), { recursive: true });
    for (const f of [e.film.poster, e.from.image, e.film.web].filter(Boolean)) cpSync(media(e, f), join(OUT, e.dir, f));
  }
  // the first shot runs live in the page: the same files the command line uses
  mkdirSync(join(OUT, "first"), { recursive: true });
  for (const f of ["first.html", "film.js", "lens.js", "pick.js", "plex-mono-1.woff2", "plex-mono-2.woff2"])
    cpSync(join(ROOT, "skills/film-anything/runtime", f), join(OUT, "first", f));
  writeFileSync(
    join(OUT, "first/film.json"),
    JSON.stringify({
      size: [1280, 720],
      fps: 30,
      seconds: 8,
      page: "first.html",
      forms: { tall: { size: [900, 1125] } },
    }),
  );
  const html = readFileSync(join(HERE, "page.html"), "utf8")
    .replaceAll("{{base}}", base)
    .replace("{{chips}}", list.map((e) => `<a href="#${e.dir}">${two(e.kind)}</a>`).join(""))
    .replace("{{rows}}", list.map(row).join("\n"))
    .replaceAll("{{count}}", list.length);
  writeFileSync(join(OUT, "index.html"), html);
  writeFileSync(join(OUT, ".nojekyll"), "");
  return { out: OUT, films: list.length };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--base"),
    r = build({ base: i > 0 ? process.argv[i + 1] : "" });
  console.log(`${r.films} films → ${r.out}`);
}
