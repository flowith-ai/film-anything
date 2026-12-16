// film first: eight seconds of anything, with no agent and no model. The thing is printed on paper, a lens moves over it,
// and a red pencil goes around the one place that stands out. The choice of place is simple arithmetic, not taste.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { find, need, run } from "./env.mjs";
import { open } from "./open.mjs";
import { shoot } from "./shoot.mjs";
import { RATE, encode, render } from "./sound.mjs";
import * as pick from "../../runtime/pick.js";

const RUNTIME = join(dirname(fileURLToPath(import.meta.url)), "../../runtime");

async function busy(file) {
  const { out } = await run(need("ffmpeg"), [
    "-loglevel",
    "error",
    "-i",
    file,
    "-frames:v",
    "1",
    "-vf",
    "scale=48:48,format=gray",
    "-f",
    "rawvideo",
    "-",
  ]);
  return pick.busy(out);
}
// a page of a PDF with the first number worth a second look, and where it sits
async function pageWithNumber(pdf) {
  const py =
    "import sys,re,json,pypdfium2 as P\nd=P.PdfDocument(sys.argv[1])\nfor i in list(range(min(len(d),12))):\n  t=d[i].get_textpage();s=t.get_text_range();w,h=d[i].get_size()\n  for m in re.finditer(r'[^.\\n\\r]{0,60}\\b\\d[\\d,.]*\\s?(%|percent|million|billion|km|miles|deg|°|kg|years|days|hours|people|users)[^.\\n\\r]{0,30}',s):\n    b=[t.get_charbox(k) for k in range(m.start(),m.end()) if s[k].strip()]\n    y=b[0][1]; b=[q for q in b if abs(q[1]-y)<6]\n    if len(b)>8: print(json.dumps({'page':i+1,'mark':[min(q[0] for q in b)/w,1-max(q[3] for q in b)/h,(max(q[2] for q in b)-min(q[0] for q in b))/w,(max(q[3] for q in b)-min(q[1] for q in b))/h]}));sys.exit()\nprint(json.dumps({'page':1}))";
  try {
    return JSON.parse(
      (await run(find("uv"), ["run", "-q", "--no-project", "--with", "pypdfium2", "python", "-c", py, pdf])).text
        .trim()
        .split("\n")
        .at(-1),
    );
  } catch {
    return { page: 1 };
  }
}

// turns source.json into what first.html prints
export async function thingOf(s, dir) {
  const at = (f) => join(dirname(dir), f),
    t = { title: s.origin.file || s.title, note: s.kind },
    pic = async (file, full) => {
      const { out } = await run(need("ffprobe"), [
          "-v",
          "error",
          "-select_streams",
          "v",
          "-show_entries",
          "stream=width,height",
          "-of",
          "csv=p=0",
          file,
        ]),
        [w, h] = out.toString().trim().split(",").map(Number);
      return { ...t, file, image: "picture" + extname(file), full, shape: pick.pictureShape(w, h) };
    };
  if (s.kind === "table") {
    return {
      ...t,
      ...pick.table(
        JSON.parse(
          readFileSync(
            join(
              dir,
              s.structure.sheets.length > 1
                ? `rows-${s.structure.sheets[0].name.replace(/[^\w]+/g, "_")}.json`
                : "rows.json",
            ),
            "utf8",
          ),
        ),
      ),
    };
  }
  if (s.kind === "document" && s.media.some((m) => /pages\//.test(m.file))) {
    const p = await pageWithNumber(join(dir, s.origin.file)),
      f = at(`source/pages/${String(p.page).padStart(3, "0")}.jpg`);
    return { ...(await pic(existsSync(f) ? f : at(s.media[0].file), true)), mark: p.mark || [0.12, 0.1, 0.5, 0.05] };
  }
  if (s.kind === "image" || s.kind === "page" || s.kind === "video") {
    const m =
      s.kind === "image"
        ? s.media[0]
        : s.kind === "page"
          ? s.media.find((x) => /desktop/.test(x.file))
          : s.media.find((x) => /sheet/.test(x.file));
    if (m) return { ...(await pic(at(m.file), s.kind === "page")), mark: await busy(at(m.file)) };
  }
  if (s.kind === "sound") {
    const c = JSON.parse(readFileSync(join(dir, "sound.json"), "utf8")).loud;
    return {
      ...t,
      note: `${Math.round(c.length / 30)} seconds`,
      ...pick.sound(c),
      audio: at(s.media[0].file),
      loudest: s.facts.find((f) => /^loudest/.test(f.what))?.value || 0,
    };
  }
  if (s.kind === "route") {
    return {
      ...t,
      title: s.title,
      note: s.facts.filter((f) => /distance/.test(f.what)).map((f) => `${f.value} km`)[0],
      ...pick.route(JSON.parse(readFileSync(join(dir, "points.json"), "utf8"))),
    };
  }
  if (s.kind === "date") return { ...t, month: s.structure.date.split("-").map(Number), shape: 0.8 };
  if (s.kind === "model" && /\.(glb|gltf)$/i.test(s.structure.file))
    return { ...t, title: s.title, model: "model" + extname(s.structure.file), file: at(s.structure.file) };
  if (s.kind === "idea") return { ...t, big: s.title };
  if (s.kind === "sequence") {
    const q = s.structure.sequences[0];
    return { ...t, title: q.name || s.title, ...pick.sequence(q.letters) };
  }
  let lines = s.text.split(/\r?\n/),
    mark = -1,
    size;
  if (s.kind === "repository") {
    const f = s.structure.firstCommit;
    lines = [
      `commit ${f.hash}`,
      `Author: ${f.who}`,
      `Date:   ${f.date}`,
      "",
      `    ${f.message}`,
      "",
      ...s.facts.filter((x) => typeof x.value === "number").map((x) => `${String(x.value).padStart(9)}  ${x.what}`),
      "",
      ...Object.entries(s.structure.linesByFile || s.structure.filesByFolder)
        .slice(0, 26)
        .map(([k, v]) => `${String(v).padStart(9)}  ${k}`),
    ];
    mark = 4;
    t.title = s.title;
    size = 0.0165;
  } else if (s.kind === "chat" && s.structure.messages?.[0]?.line)
    mark =
      [...s.structure.messages]
        .filter((m) => m.text.trim().split(/\s+/).length > 1)
        .sort((a, b) => a.text.length - b.text.length)[0]?.line - 1;
  return { ...t, ...pick.lines(lines, { code: s.kind === "code", mark, size }) };
}

function score(seconds, under) {
  // a room, two low notes, a pencil
  const [L, R] = render({
      seconds,
      bpm: 60,
      room: 0.42,
      fadeOut: 1.2,
      parts: [
        {
          play: "pad",
          gain: -17,
          notes: [
            [0, ["D3", "A3"], seconds - 2, 0.5],
            [seconds * 0.6, ["F3", "C4"], seconds * 0.4, 0.5],
          ],
        },
        {
          play: "piano",
          gain: -6,
          notes: [
            [0.25, "D4", 2, 0.45],
            [1.75, "A4", 2, 0.35],
            [seconds * 0.61, ["F3", "C5"], 3, 0.6],
            [seconds * 0.61 + 0.9, "E5", 2.5, 0.4],
          ],
        },
      ],
    }),
    a = seconds * 0.45,
    b = seconds * 0.6;
  let x1 = 0,
    x2 = 0,
    l = 0,
    s = 9;
  for (let i = Math.floor(a * RATE); i < b * RATE; i++) {
    const u = (i / RATE - a) / (b - a),
      speed = 4 * u * (1 - u),
      turn = under ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(u * 6.6));
    s = (s * 1664525 + 1013904223) >>> 0;
    const n = s / 2 ** 31 - 1,
      w = (2 * Math.PI * (900 + 2600 * speed)) / RATE;
    x1 += w * x2;
    x2 += w * (n - x1 - 0.8 * x2);
    l += 0.002 * (Math.abs(n) - l);
    const v = x2 * 0.075 * Math.sqrt(speed) * turn * (0.7 + 0.3 * Math.sin(i * 0.0021));
    L[i] += v * 0.9;
    R[i] += v * 1.1;
  }
  return [L, R];
}

export async function first(what, { out, size, form, seconds = 8, draft, keep, say = () => {} } = {}) {
  const work = keep ? resolve(keep) : mkdtempSync(join(tmpdir(), "film-first-"));
  try {
    const { source } = await open(what, { out: work }),
      thing = await thingOf(source, join(work, "source"));
    for (const f of ["film.js", "lens.js", "first.html", "plex-mono-1.woff2", "plex-mono-2.woff2"])
      copyFileSync(join(RUNTIME, f), join(work, f));
    if (thing.file) copyFileSync(thing.file, join(work, thing.image || thing.model));
    const audio = thing.audio;
    delete thing.file;
    delete thing.audio;
    mkdirSync(join(work, "sound"), { recursive: true });
    if (audio)
      await run(need("ffmpeg"), [
        "-y",
        "-loglevel",
        "error",
        "-ss",
        String(Math.max(0, thing.loudest - seconds * 0.55)),
        "-t",
        String(seconds),
        "-i",
        audio,
        "-af",
        `afade=t=in:d=0.6,afade=t=out:st=${seconds - 1}:d=1`,
        "-ar",
        "48000",
        "-ac",
        "2",
        join(work, "sound/mix.wav"),
      ]);
    else await encode(score(seconds), join(work, "sound/mix.wav"), { lufs: -18 });
    writeFileSync(join(work, "thing.json"), JSON.stringify(thing));
    writeFileSync(
      join(work, "film.json"),
      JSON.stringify(
        {
          title: source.title,
          size: [1920, 1080],
          fps: 24,
          seconds,
          page: "first.html",
          props: { thing: "thing.json" },
          sound: "sound/mix.wav",
          forms: { tall: { size: [1080, 1920] } },
        },
        null,
        2,
      ),
    );
    const name = (source.origin.file ? basename(source.origin.file, extname(source.origin.file)) : source.title)
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .slice(0, 48)
        .replace(/^-|-$/g, ""),
      r = await shoot(work, { out: resolve(out || `${name}-first.mp4`), form, size, draft, say });
    return { ...r, source };
  } finally {
    if (!keep) rmSync(work, { recursive: true, force: true });
  }
}
