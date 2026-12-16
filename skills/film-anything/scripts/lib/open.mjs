// film open <anything>: turn whatever the user has into source.json + source.md, with numbers that point back to where they came from.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
  copyFileSync,
  readdirSync,
  rmSync,
  mkdtempSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join, resolve, relative } from "node:path";
import { find, need, probe, run } from "./env.mjs";
import { unzip, xmlText } from "./zip.mjs";
import { readTable, tableFacts } from "./table.mjs";
import { listen } from "./listen.mjs";
import { screenshot } from "./chrome.mjs";

const EXT = {
  table: ["csv", "tsv", "xlsx", "xlsm", "ndjson", "jsonl"],
  document: ["pdf", "docx", "pptx", "epub"],
  image: ["png", "jpg", "jpeg", "webp", "gif", "bmp", "tif", "tiff", "heic", "avif", "svg"],
  sound: ["mp3", "wav", "m4a", "flac", "ogg", "oga", "opus", "aac", "aiff"],
  video: ["mp4", "mov", "mkv", "webm", "avi", "m4v"],
  subtitles: ["srt", "vtt"],
  route: ["gpx", "kml", "geojson", "tcx"],
  model: ["glb", "gltf", "stl", "obj", "ply", "blend", "usdz", "fbx"],
  sequence: ["fasta", "fa", "fna", "faa"],
  page: ["html", "htm"],
  text: ["txt", "md", "markdown", "rst", "log", "eml", "tex"],
  code: [
    "js",
    "mjs",
    "ts",
    "tsx",
    "jsx",
    "py",
    "rs",
    "go",
    "c",
    "h",
    "cc",
    "cpp",
    "hpp",
    "java",
    "kt",
    "swift",
    "rb",
    "php",
    "cs",
    "lua",
    "r",
    "jl",
    "sql",
    "sh",
    "asm",
    "s",
    "zig",
    "hs",
    "scala",
    "vue",
    "svelte",
    "css",
    "glsl",
    "wgsl",
    "agc",
    "f",
    "f90",
    "for",
    "cob",
    "cbl",
    "pas",
    "bas",
    "lisp",
    "el",
    "clj",
    "ex",
    "exs",
    "erl",
    "ml",
    "nim",
    "dart",
    "sol",
    "ino",
    "pl",
    "ps1",
    "m",
    "v",
    "vhd",
    "cu",
    "ipynb",
  ],
};
const kindOf = (f) => {
  const e = extname(f).slice(1).toLowerCase();
  return Object.keys(EXT).find((k) => EXT[k].includes(e)) || (e === "json" ? "json" : null);
};
const num = (n, d = 0) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const UA = { "user-agent": "Mozilla/5.0 (compatible; film-anything; +https://github.com/flowith-ai/film-anything)" };

export async function open(thing, { out = "film", as, note } = {}) {
  const dir = join(resolve(out), "source");
  mkdirSync(dir, { recursive: true });
  const s = {
    version: 1,
    kind: "",
    title: "",
    origin: {},
    facts: [],
    media: [],
    palette: [],
    structure: {},
    text: "",
    warnings: [],
  };
  if (note) s.note = note;
  const fact = (what, value, where, extra) => s.facts.push({ what, value, where, ...extra });
  const media = (file, what, extra) => s.media.push({ file: relative(resolve(out), file), what, ...extra });
  const ctx = { s, dir, fact, media, out: resolve(out) };

  if (/^https?:\/\//i.test(thing)) {
    const gh = thing.match(
      /^https?:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(tree|commit|blob)\/([^/?#]+)(?:\/([^?#]+))?)?\/?(?:[?#].*)?$/,
    );
    if (gh && gh[3] === "blob")
      await url(ctx, `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/${gh[4]}/${gh[5]}`, as);
    else if (gh && as !== "page") await repoUrl(ctx, gh[1], gh[2], gh[4], gh[5]);
    else await url(ctx, thing, as);
  } else if (existsSync(thing)) {
    const p = resolve(thing),
      st = statSync(p);
    s.origin = { file: basename(p), bytes: st.size };
    if (st.isDirectory()) {
      if (existsSync(join(p, ".git"))) await repoDir(ctx, p);
      else await folder(ctx, p);
    } else {
      s.origin.sha256 = createHash("sha256").update(readFileSync(p)).digest("hex");
      await file(ctx, p, as || kindOf(p));
    }
  } else sentence(ctx, thing);

  s.title = clip((s.title || s.origin.file || thing).replace(/\s+/g, " ").trim(), 140);
  s.films = suggest(s);
  const j = join(dir, "source.json"),
    m = join(dir, "source.md");
  writeFileSync(j, JSON.stringify(s, null, 2));
  writeFileSync(m, markdown(s));
  return { source: s, json: j, md: m };
}

async function file(ctx, p, kind) {
  const { s, dir } = ctx,
    keep = join(dir, basename(p));
  if (p !== keep && statSync(p).size < 400e6) copyFileSync(p, keep);
  s.title = basename(p, extname(p)).replace(/[_-]+/g, " ");
  if (kind === "table") return table(ctx, await readTable(p), basename(p));
  if (kind === "document") return document(ctx, p);
  if (kind === "image") return image(ctx, keep);
  if (kind === "sound") return sound(ctx, keep);
  if (kind === "video") return video(ctx, keep);
  if (kind === "subtitles") return subtitles(ctx, readFileSync(p, "utf8"));
  if (kind === "route") return route(ctx, readFileSync(p, "utf8"), extname(p).slice(1).toLowerCase());
  if (kind === "model") return model(ctx, p);
  if (kind === "sequence") return sequence(ctx, readFileSync(p, "utf8"));
  if (kind === "page") return page(ctx, readFileSync(p, "utf8"), "file://" + p);
  const buf = readFileSync(p);
  if (buf.subarray(0, 4000).includes(0)) {
    s.kind = "file";
    s.warnings.push(
      "This is a binary file film does not read. Open it with the right tool and describe what is in it.",
    );
    return;
  }
  const text = buf.toString("utf8");
  if (kind === "json") return json(ctx, text, basename(p));
  if (kind === "code" || (!kind && looksLikeCode(text))) return code(ctx, text, basename(p));
  return words(ctx, text, basename(p));
}

function looksLikeCode(t) {
  const l = t
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .slice(0, 400);
  return (
    l.length > 4 &&
    l.filter((x) => /^\s*(#|\/\/|;|\/\*|\*|--)|[{};]\s*$|^\s*(def|fn|func|import|return|if)\b/.test(x)).length >
      l.length * 0.3
  );
}

/* ---------- words ---------- */
const MONTHS = "january february march april may june july august september october november december".split(" ");
export function readDate(t) {
  // a date, perhaps with a time and a place: "23 October 1998, 21:40, Kyoto" · "1998-10-23" · "Oct 23, 1998" · "1998年10月23日"
  const mon = (w) => MONTHS.findIndex((m) => m.startsWith(w.toLowerCase().slice(0, 3))) + 1;
  let m, y, mo, d, rest;
  if (
    (m = t.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/)) ||
    (m = t.match(/(\d{4})\s?年\s?(\d{1,2})\s?月\s?(\d{1,2})\s?[日号]/))
  )
    [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/)) && mon(m[2]))
    [d, mo, y] = [+m[1], mon(m[2]), +m[3]];
  else if ((m = t.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/)) && mon(m[1]))
    [mo, d, y] = [mon(m[1]), +m[2], +m[3]];
  else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  rest = t.replace(m[0], " ");
  const c = rest.match(/\b(\d{1,2})[:.](\d{2})\s*([ap]m)?\b/i);
  let time = null;
  if (c) {
    let h = +c[1];
    if (/pm/i.test(c[3]) && h < 12) h += 12;
    if (/am/i.test(c[3]) && h === 12) h = 0;
    time = `${String(h).padStart(2, "0")}:${c[2]}`;
    rest = rest.replace(c[0], " ");
  }
  const place = rest
    .replace(/\b(at|in|on|born)\b/gi, " ")
    .replace(/[,，;·|]+/g, ",")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .join(", ");
  return place.length > 60
    ? null
    : { date: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`, time, place: place || null };
}
function sentence({ s, fact }, t) {
  s.origin = { typed: t };
  s.title = t;
  s.text = t;
  const q = t.length < 110 && readDate(t);
  if (q) {
    const [y, mo, da] = q.date.split("-").map(Number),
      d = new Date(0);
    d.setUTCFullYear(y, mo - 1, da);
    d.setUTCHours(12);
    s.kind = "date";
    const moon = ((((d - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588853) + 29.530588853) % 29.530588853,
      names = [
        "new moon",
        "waxing crescent",
        "first quarter",
        "waxing gibbous",
        "full moon",
        "waning gibbous",
        "last quarter",
        "waning crescent",
      ];
    fact("date", q.date, "as typed");
    if (q.time) fact("time there", q.time, "as typed");
    if (q.place) fact("place", q.place, "as typed");
    fact("weekday", d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }), "computed");
    fact("age of the moon, days", +moon.toFixed(1), "computed from the mean lunation, good to about half a day");
    fact("moon phase", names[Math.round((moon / 29.530588853) * 8) % 8], "computed");
    s.structure = { ...q, julianDayAtNoonUtc: d / 864e5 + 2440587.5 };
    s.warnings.push(
      q.place
        ? `Look up the coordinates of ${q.place} and its clock offset on that day before you compute anything in the sky.`
        : "No place was given. The sky looks different from every place: ask for one, or pick one and say so.",
    );
  } else {
    s.kind = "idea";
    s.warnings.push(
      "Nothing was opened: this is an idea, not a source. Research it, and add each fact you use to facts[] with where you found it.",
    );
  }
}
const CHAT = [
  /^\[?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4},? \d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?)\]?\s?(?:-\s)?([^:]{1,40}):\s(.*)$/i,
];
function words({ s, fact }, text, name) {
  s.kind = "text";
  s.text = clip(text, 60000);
  const lines = text.split(/\r?\n/),
    chat = lines.map((l) => l.replace(/[‎ ]/g, (c) => (c === " " ? " " : "")).match(CHAT[0])).filter(Boolean);
  if (chat.length >= 5 && chat.length / lines.filter(Boolean).length > 0.4) {
    s.kind = "chat";
    const by = {};
    chat.forEach((m) => (by[m[2]] = (by[m[2]] || 0) + 1));
    s.structure.messages = chat.slice(0, 2000).map((m, i) => ({ at: m[1], who: m[2], text: m[3] }));
    fact("messages", chat.length, "whole file");
    Object.entries(by)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .forEach(([w, n]) => fact(`messages from ${w}`, n, "counted"));
    fact("first message", `${chat[0][2]}: ${clip(chat[0][3], 160)}`, chat[0][1]);
    fact("last message", `${chat.at(-1)[2]}: ${clip(chat.at(-1)[3], 160)}`, chat.at(-1)[1]);
    return;
  }
  if (dialogue(s, fact, lines)) return;
  const h = lines.map((l, i) => [l, i + 1]).filter(([l]) => /^#{1,3} /.test(l));
  if (h[0]) s.title = h[0][0].replace(/^#+ /, "");
  s.structure.headings = h.slice(0, 60).map(([l, i]) => ({ line: i, text: l.replace(/^#+ /, "") }));
  const cjk = (text.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length,
    w = (text.match(/[\p{L}\p{N}'’-]+/gu) || []).length;
  fact(cjk > w ? "characters" : "words", cjk > w ? cjk : w, name || "whole text");
  fact("lines", lines.length, name || "whole text");
  numbers(s, lines);
}
function dialogue(s, fact, lines) {
  // a script, a transcript, letters or telegrams: NAME: words, or NAME to NAME: words, with times on lines of their own
  const out = [];
  let when = "";
  for (const [i, l] of lines.entries()) {
    const m = l.trim().match(/^([\p{L}][\p{L}\p{N} .'’-]{0,38}?)(?:\s+to\s+([^:]{2,40}))?:\s+(.+)$/u);
    if (m) out.push({ at: when || null, who: m[1], ...(m[2] && { to: m[2] }), text: m[3], line: i + 1 });
    else if (/\d/.test(l) && l.trim().length < 60) when = l.trim();
  }
  const full = lines.filter((l) => l.trim()).length,
    names = {};
  out.forEach((m) => (names[m.who] = (names[m.who] || 0) + 1));
  const loud = out.filter((m) => m.who === m.who.toUpperCase() && /\p{Lu}{2}/u.test(m.who)).length;
  if (
    out.length < 4 ||
    out.length < full * 0.3 ||
    (loud < out.length * 0.8 && Object.values(names).filter((n) => n > 1).length < 2)
  )
    return false;
  s.kind = "chat";
  s.structure.messages = out;
  fact("messages", out.length, "whole file");
  Object.entries(names)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .forEach(([w, n]) => fact(`messages from ${w}`, n, "counted"));
  for (const m of out.slice(0, 30))
    fact(`${m.who}${m.to ? ` to ${m.to}` : ""}${m.at ? `, ${m.at}` : ""}`, clip(m.text, 240), `line ${m.line}`);
  return true;
}
function numbers(s, lines) {
  // every sentence with a number in it is a possible shot; keep the line so it can be checked
  const hits = [];
  lines.forEach((l, i) => {
    for (const part of l.split(/(?<=[.!?]["”’)]?)\s+(?=[\p{Lu}\p{N}"“(])|(?<=[。！？])\s*/u))
      if (/\d/.test(part) && part.length > 12 && part.length < 260)
        hits.push({ what: "said", value: part.trim().replace(/^[#>*\-\s]+/, ""), where: `line ${i + 1}` });
  });
  s.facts.push(...hits.slice(0, 40));
}
function code({ s, fact }, text, name) {
  s.kind = "code";
  s.text = clip(text, 60000);
  const lines = text.split(/\r?\n/);
  fact("lines of code", lines.filter((l) => l.trim()).length, name);
  const fn = [];
  lines.forEach((l, i) => {
    const m =
      l.match(
        /^\s*(?:export\s+|pub\s+|static\s+|async\s+|public\s+|private\s+)*(?:function\*?|def|fn|func|class|struct|interface|enum|trait|type)\s+([A-Za-z_$][\w$]*)/,
      ) || l.match(/^(?:[A-Za-z_][\w*\s]+?)\s\**([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/);
    if (m && !/^(if|for|while|switch|return|else)$/.test(m[1])) fn.push({ name: m[1], line: i + 1 });
  });
  s.structure.names = fn.slice(0, 200);
  if (fn.length) fact("named parts", fn.length, name);
  const notes = lines.map((l, i) => [l.match(/(?:\/\/|#|\/\*|--)\s?(.{6,180})/)?.[1], i + 1]).filter(([c]) => c);
  if (notes.length)
    s.structure.comments = notes
      .slice(0, 80)
      .map(([text, line]) => ({ line, text: text.replace(/\*\/\s*$/, "").trim() }));
  const longest = lines.reduce((b, l, i) => (l.length > b[0] ? [l.length, i + 1] : b), [0, 0]);
  fact("longest line, characters", longest[0], `${name}:${longest[1]}`);
}
function json(ctx, text, name) {
  let d;
  try {
    d = JSON.parse(text);
  } catch {
    return words(ctx, text, name);
  }
  if (d.type === "FeatureCollection" || d.type === "Feature") return route(ctx, text, "geojson");
  const list = Array.isArray(d)
    ? d
    : Object.values(d)
        .filter((v) => Array.isArray(v) && typeof v[0] === "object")
        .sort((a, b) => b.length - a.length)[0];
  if (list?.length > 1 && typeof list[0] === "object" && !Array.isArray(list[0]))
    return table(
      ctx,
      {
        name,
        sheets: [
          {
            name,
            rows: list.map((r) =>
              Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v !== "object" || v === null)),
            ),
          },
        ],
      },
      name,
    );
  ctx.s.kind = "data";
  ctx.s.text = clip(JSON.stringify(d, null, 1), 60000);
  ctx.fact("top-level keys", Object.keys(d).length, name);
}
function table(ctx, t, name) {
  const { s, dir } = ctx;
  s.kind = "table";
  s.structure.sheets = [];
  for (const sh of t.sheets) {
    const r = tableFacts(sh.rows, sh.name === name ? name : `${name} · ${sh.name}`);
    s.structure.sheets.push({ name: sh.name, rows: sh.rows.length, columns: r.columns });
    s.facts.push(...r.facts);
    writeFileSync(
      join(dir, `rows${t.sheets.length > 1 ? "-" + sh.name.replace(/[^\w]+/g, "_") : ""}.json`),
      JSON.stringify(sh.rows),
    );
  }
  s.structure.rowsFile = t.sheets.length > 1 ? "source/rows-<sheet>.json" : "source/rows.json";
}
function subtitles({ s, fact }, text) {
  s.kind = "subtitles";
  const sec = (t) =>
    t
      .replace(",", ".")
      .split(":")
      .reduce((a, b) => a * 60 + +b, 0);
  const cues = [
    ...text.matchAll(
      /((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{1,3})[^\n]*\n([\s\S]*?)(?=\n\s*\n|$)/g,
    ),
  ].map((m) => ({
    from: sec(m[1]),
    to: sec(m[2]),
    text: m[3]
      .replace(/<[^>]+>/g, "")
      .replace(/\s*\n\s*/g, " ")
      .trim(),
  }));
  s.structure.cues = cues;
  s.text = cues.map((c) => c.text).join("\n");
  fact("lines", cues.length, "counted");
  if (cues.length) fact("length, seconds", +cues.at(-1).to.toFixed(1), "last cue");
}
function sequence({ s, fact }, text) {
  s.kind = "sequence";
  const recs = text
    .split(/^>/m)
    .filter((r) => r.trim())
    .map((r) => {
      const [h, ...b] = r.split("\n");
      return { name: h.trim(), letters: b.join("").replace(/\s/g, "").toUpperCase() };
    });
  s.title = recs[0]?.name || s.title;
  s.structure.sequences = recs.slice(0, 20);
  for (const r of recs.slice(0, 8)) {
    const c = {};
    for (const l of r.letters) c[l] = (c[l] || 0) + 1;
    const dna = Object.keys(c).every((k) => "ACGTUN".includes(k));
    fact("length, letters", r.letters.length, r.name);
    fact(
      dna ? "nucleotides" : "amino acids",
      Object.entries(c)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `${k} ${n}`)
        .join(", "),
      r.name,
    );
    if (dna) fact("GC share", +(((c.G || 0) + (c.C || 0)) / r.letters.length).toFixed(3), r.name);
  }
}

/* ---------- places ---------- */
function route(ctx, text, ext) {
  const { s, fact, dir } = ctx;
  s.kind = "route";
  let pts = [];
  if (ext === "geojson") {
    const walk = (g) => {
      if (!g) return;
      if (g.type === "FeatureCollection") g.features.forEach((f) => walk(f.geometry));
      else if (g.type === "Feature") walk(g.geometry);
      else if (g.type === "GeometryCollection") g.geometries.forEach(walk);
      else
        (function flat(c) {
          typeof c[0] === "number" ? pts.push({ lon: c[0], lat: c[1], ele: c[2] }) : c.forEach(flat);
        })(g.coordinates || []);
    };
    walk(JSON.parse(text));
  } else if (ext === "kml")
    for (const m of text.matchAll(/<coordinates>([\s\S]*?)<\/coordinates>/g))
      m[1]
        .trim()
        .split(/\s+/)
        .forEach((c) => {
          const [lon, lat, ele] = c.split(",").map(Number);
          pts.push({ lon, lat, ele });
        });
  else if (ext === "tcx")
    for (const m of text.matchAll(/<Trackpoint>([\s\S]*?)<\/Trackpoint>/g)) {
      const g = (t) => m[1].match(new RegExp(`<${t}>([^<]+)`))?.[1];
      if (g("LatitudeDegrees"))
        pts.push({
          lat: +g("LatitudeDegrees"),
          lon: +g("LongitudeDegrees"),
          ele: +g("AltitudeMeters") || undefined,
          time: g("Time"),
        });
    }
  else
    for (const m of text.matchAll(
      /<(?:trkpt|rtept|wpt)\b([^>]*)>([\s\S]*?)<\/(?:trkpt|rtept|wpt)>|<(?:trkpt|rtept|wpt)\b([^>]*)\/>/g,
    )) {
      const at = m[1] || m[3] || "",
        g = (k) => +at.match(new RegExp(`${k}="([^"]+)"`))?.[1];
      pts.push({
        lat: g("lat"),
        lon: g("lon"),
        ele: +m[2]?.match(/<ele>([^<]+)/)?.[1] || undefined,
        time: m[2]?.match(/<time>([^<]+)/)?.[1],
      });
    }
  pts = pts.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  const name = text.match(/<name>(?:<!\[CDATA\[)?([^<\]]+)/)?.[1];
  if (name) s.title = name.trim();
  const rad = Math.PI / 180,
    km = (a, b) => {
      const x =
        Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
        Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
      return 12742 * Math.asin(Math.sqrt(x));
    };
  let d = 0,
    up = 0,
    down = 0,
    base = pts[0]?.ele;
  pts.forEach((p, i) => {
    if (i) d += km(pts[i - 1], p);
    p.km = +d.toFixed(4);
    if (p.ele !== undefined && base !== undefined) {
      if (p.ele - base > 3) {
        up += p.ele - base;
        base = p.ele;
      } else if (base - p.ele > 3) {
        down += base - p.ele;
        base = p.ele;
      }
    }
  });
  writeFileSync(join(dir, "points.json"), JSON.stringify(pts));
  s.structure = {
    points: pts.length,
    pointsFile: "source/points.json",
    box: pts.length
      ? {
          west: Math.min(...pts.map((p) => p.lon)),
          east: Math.max(...pts.map((p) => p.lon)),
          south: Math.min(...pts.map((p) => p.lat)),
          north: Math.max(...pts.map((p) => p.lat)),
        }
      : null,
  };
  fact("points", pts.length, "counted");
  fact("distance, km", +d.toFixed(2), "great-circle sum over the points");
  const e = pts.filter((p) => p.ele !== undefined);
  if (e.length > 2) {
    const hi = e.reduce((a, b) => (b.ele > a.ele ? b : a)),
      lo = e.reduce((a, b) => (b.ele < a.ele ? b : a));
    fact("highest, m", +hi.ele.toFixed(1), `km ${hi.km.toFixed(2)}`);
    fact("lowest, m", +lo.ele.toFixed(1), `km ${lo.km.toFixed(2)}`);
    fact("climb, m", Math.round(up), "sum of rises over 3 m");
  }
  const t = pts.filter((p) => p.time);
  if (t.length > 2) {
    const h = (new Date(t.at(-1).time) - new Date(t[0].time)) / 36e5;
    if (h > 0) {
      fact("time, hours", +h.toFixed(2), `${t[0].time} to ${t.at(-1).time}`);
      fact("average speed, km/h", +(d / h).toFixed(1), "distance ÷ time");
    }
  }
}

/* ---------- pictures, sound, film ---------- */
export async function palette(file, n = 6) {
  const { out } = await run(need("ffmpeg"), [
    "-loglevel",
    "error",
    "-i",
    file,
    "-frames:v",
    "1",
    "-vf",
    "scale=96:96,format=rgb24",
    "-f",
    "rawvideo",
    "-",
  ]);
  const px = [];
  for (let i = 0; i + 2 < out.length; i += 3) px.push([out[i], out[i + 1], out[i + 2]]);
  const d = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2,
    seeds = [px[0]];
  while (seeds.length < n)
    seeds.push(
      px.reduce(
        (best, p) => {
          const m = Math.min(...seeds.map((s) => d(s, p)));
          return m > best[0] ? [m, p] : best;
        },
        [-1, px[0]],
      )[1],
    );
  let c = seeds,
    count = [];
  for (let k = 0; k < 12; k++) {
    const sum = c.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let b = 0,
        bd = 1e9;
      c.forEach((q, i) => {
        const x = d(p, q);
        if (x < bd) {
          bd = x;
          b = i;
        }
      });
      const t = sum[b];
      t[0] += p[0];
      t[1] += p[1];
      t[2] += p[2];
      t[3]++;
    }
    c = sum.map((t, i) => (t[3] ? [t[0] / t[3], t[1] / t[3], t[2] / t[3]] : c[i]));
    count = sum.map((t) => t[3]);
  }
  return c
    .map((p, i) => ({
      hex: "#" + p.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""),
      share: +(count[i] / px.length).toFixed(3),
    }))
    .filter((p) => p.share > 0)
    .sort((a, b) => b.share - a.share);
}
async function image({ s, fact, media }, p) {
  s.kind = "image";
  let src = p;
  if (/\.svg$/i.test(p)) {
    src = p.replace(/\.svg$/i, ".svg.png");
    await screenshot("file://" + p, src, { width: 1600, height: 1600 });
    const svg = readFileSync(p, "utf8");
    fact("shapes", (svg.match(/<(path|rect|circle|ellipse|line|polyline|polygon|text)\b/g) || []).length, basename(p));
    s.structure.svg = "source/" + basename(p);
  }
  if (/\.heic$/i.test(p) && process.platform === "darwin") {
    src = p + ".jpg";
    await run("sips", ["-s", "format", "jpeg", p, "--out", src]);
  }
  const i = await probe(src);
  fact("size, pixels", `${i.video.width} × ${i.video.height}`, basename(p));
  s.structure.width = i.video.width;
  s.structure.height = i.video.height;
  s.palette = await palette(src);
  media(src, "the picture", { width: i.video.width, height: i.video.height });
  s.warnings.push("Look at the picture yourself before you plan. Nothing here says what it shows.");
}
async function sound({ s, fact, media, dir }, p) {
  s.kind = "sound";
  const i = await probe(p);
  if (i.tags.title) s.title = i.tags.title;
  if (i.tags.artist) fact("artist", i.tags.artist, "file tags");
  const l = await listen(p);
  writeFileSync(join(dir, "sound.json"), JSON.stringify(l.curves));
  s.structure = {
    curvesFile: "source/sound.json",
    curves: "30 readings a second: loud, low, mid, high (0–1); hits = onset times in seconds",
    tempo: l.tempo,
  };
  fact("length, seconds", +i.seconds.toFixed(2), basename(p));
  if (l.tempo) fact("tempo, beats a minute", l.tempo.bpm, `estimate, confidence ${l.tempo.confidence}`);
  fact("hits", l.curves.hits.length, "onsets found");
  fact("loudest moment, seconds", l.loudest, "measured");
  fact("quietest moment, seconds", l.quietest, "measured");
  if (l.silences.length)
    fact(
      "silences",
      l.silences
        .slice(0, 12)
        .map((x) => `${x[0]}–${x[1]}s`)
        .join(", "),
      "measured",
    );
  media(p, "the sound", { seconds: i.seconds });
}
async function video(ctx, p) {
  const { s, fact, media, dir } = ctx;
  s.kind = "video";
  const i = await probe(p),
    ff = need("ffmpeg");
  const { err } = await run(ff, [
    "-hide_banner",
    "-i",
    p,
    "-vf",
    "select='gt(scene,0.28)',showinfo",
    "-an",
    "-f",
    "null",
    "-",
  ]);
  const cuts = [...err.matchAll(/pts_time:([\d.]+)/g)].map((m) => +(+m[1]).toFixed(2));
  s.structure = { cuts };
  fact("length, seconds", +i.seconds.toFixed(2), basename(p));
  fact("size, pixels", `${i.video.width} × ${i.video.height}`, basename(p));
  fact("frames a second", +i.video.fps.toFixed(2), basename(p));
  fact("cuts", cuts.length, "scene change over 0.28");
  if (cuts.length) fact("average shot, seconds", +(i.seconds / (cuts.length + 1)).toFixed(2), "length ÷ shots");
  const sheet = join(dir, "sheet.jpg"),
    n = 24;
  await run(
    ff,
    [
      "-y",
      "-loglevel",
      "error",
      "-i",
      p,
      "-vf",
      `fps=${n}/${i.seconds},scale=320:-2,tile=6x4:padding=4`,
      "-frames:v",
      "1",
      sheet,
    ],
    { ok: true },
  );
  if (existsSync(sheet)) media(sheet, "24 frames, evenly spaced");
  s.palette = await palette(p);
  media(p, "the film", { seconds: i.seconds });
  if (i.audio) {
    const w = join(dir, "sound.wav");
    await run(ff, ["-y", "-loglevel", "error", "-i", p, "-vn", "-ac", "1", "-ar", "24000", w]);
    media(w, "its sound");
  }
}
async function model(ctx, p) {
  const { s, fact } = ctx,
    b = readFileSync(p),
    e = extname(p).slice(1).toLowerCase();
  s.kind = "model";
  s.structure.file = "source/" + basename(p);
  const g =
    e === "glb"
      ? JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)))
      : e === "gltf"
        ? JSON.parse(b.toString("utf8"))
        : null;
  if (g) {
    let tri = 0;
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (const m of g.meshes || [])
      for (const q of m.primitives) {
        const c = q.indices !== undefined ? g.accessors[q.indices].count : g.accessors[q.attributes.POSITION].count;
        tri += Math.floor(c / 3);
        const a = g.accessors[q.attributes.POSITION];
        if (a.min)
          for (let k = 0; k < 3; k++) {
            lo[k] = Math.min(lo[k], a.min[k]);
            hi[k] = Math.max(hi[k], a.max[k]);
          }
      }
    fact("triangles", tri, basename(p));
    fact("parts", (g.meshes || []).length, basename(p));
    fact("materials", (g.materials || []).length, basename(p));
    fact("moving clips", (g.animations || []).length, basename(p));
    if (hi[0] > lo[0])
      fact(
        "size of the parts before placing, file units",
        hi.map((h, k) => +(h - lo[k]).toFixed(3)).join(" × "),
        basename(p),
      );
    s.structure.parts = (g.nodes || [])
      .map((n) => n.name)
      .filter(Boolean)
      .slice(0, 120);
    if (g.extensionsUsed?.includes("KHR_draco_mesh_compression"))
      s.warnings.push("The mesh is Draco-compressed: use three.js DRACOLoader, or import it in Blender.");
  } else if (e === "stl" && b.length > 84 && 84 + b.readUInt32LE(80) * 50 === b.length) {
    const n = b.readUInt32LE(80),
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++)
      for (let v = 0; v < 3; v++)
        for (let k = 0; k < 3; k++) {
          const x = b.readFloatLE(84 + i * 50 + 12 + v * 12 + k * 4);
          lo[k] = Math.min(lo[k], x);
          hi[k] = Math.max(hi[k], x);
        }
    fact("triangles", n, basename(p));
    fact("size, file units", hi.map((h, k) => +(h - lo[k]).toFixed(2)).join(" × "), basename(p));
  } else if (e === "obj") {
    const t = b.toString("utf8");
    fact("faces", (t.match(/^f /gm) || []).length, basename(p));
    s.structure.parts = [...t.matchAll(/^[og] (.+)$/gm)].map((m) => m[1]).slice(0, 120);
  } else s.warnings.push(`Open this .${e} in Blender to see what is inside.`);
}

/* ---------- documents ---------- */
async function document(ctx, p) {
  const { s, fact, media, dir } = ctx,
    e = extname(p).slice(1).toLowerCase();
  s.kind = "document";
  if (e === "pdf") {
    const uv = find("uv"),
      tmp = join(dir, "pages");
    if (uv) {
      mkdirSync(tmp, { recursive: true });
      const py =
        "import sys,json,pypdfium2 as P\nd=P.PdfDocument(sys.argv[1]);o=[]\nfor i in range(len(d)):\n  o.append(d[i].get_textpage().get_text_bounded())\n  if i<24:\n    d[i].render(scale=1600/max(d[i].get_size())).to_pil().convert('RGB').save(f'{sys.argv[2]}/{i+1:03d}.jpg',quality=88)\njson.dump(o,sys.stdout)";
      const { text } = await run(uv, [
        "run",
        "-q",
        "--no-project",
        "--with",
        "pypdfium2",
        "--with",
        "pillow",
        "python",
        "-c",
        py,
        p,
        tmp,
      ]);
      const pages = JSON.parse(text);
      s.structure.pages = pages.length;
      s.text = clip(pages.map((t, i) => `[page ${i + 1}]\n${t}`).join("\n\n"), 120000);
      fact("pages", pages.length, basename(p));
      readdirSync(tmp)
        .sort()
        .forEach((f, i) => media(join(tmp, f), `page ${i + 1}`));
      pages.forEach((t, i) => {
        const k = { facts: [] };
        numbers(k, t.replace(/([^\n.])\r?\n(?=[a-z(])/g, "$1 ").split(/\r?\n/));
        s.facts.push(...k.facts.slice(0, 6).map((f) => ({ ...f, where: `page ${i + 1}` })));
      });
      s.facts = s.facts.slice(0, 60);
      if (pages[0])
        s.title =
          pages[0]
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find((l) => l.length > 8) || s.title;
      if (!pages.join("").trim()) s.warnings.push("No text layer: this PDF is scanned. Read the page pictures.");
    } else if (find("pdftotext")) {
      const { text } = await run("pdftotext", ["-layout", p, "-"]);
      s.text = clip(text, 120000);
      numbers(s, text.split("\n"));
    } else {
      s.warnings.push(
        "To read PDFs, install uv (https://docs.astral.sh/uv/) or poppler. Until then, open the file yourself.",
      );
    }
    return;
  }
  const z = unzip(readFileSync(p)),
    md = join(dir, "media");
  for (const [n, get] of z)
    if (/(?:word|ppt|OEBPS|EPUB).*\.(png|jpe?g|gif|svg|webp|emf)$/i.test(n)) {
      mkdirSync(md, { recursive: true });
      const f = join(md, basename(n));
      writeFileSync(f, get());
      media(f, "picture inside the document");
    }
  if (e === "docx") {
    const x = z.get("word/document.xml")().toString("utf8");
    const paras = x
      .split(/<\/w:p>/)
      .map((q) => ({
        style: q.match(/<w:pStyle w:val="([^"]+)"/)?.[1] || "",
        text: xmlText(q.replace(/<w:tab\/>/g, "\t").replace(/<\/w:tc>/g, " | ")),
      }))
      .filter((q) => q.text.trim());
    s.text = clip(paras.map((q) => (/heading|title|^[1-3]$/i.test(q.style) ? "## " : "") + q.text).join("\n"), 120000);
    s.title = paras.find((q) => /title|heading|^1$/i.test(q.style))?.text || paras[0]?.text || s.title;
    fact("paragraphs", paras.length, basename(p));
    numbers(
      s,
      paras.map((q) => q.text),
    );
    s.facts.forEach((f) => (f.where = f.where.replace("line", "paragraph")));
  }
  if (e === "pptx") {
    const sl = [...z.keys()]
      .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
      .sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
    s.structure.slides = sl.map((n, i) => ({
      slide: i + 1,
      text: z
        .get(n)()
        .toString("utf8")
        .split(/<\/a:p>/)
        .map(xmlText)
        .map((t) => t.trim())
        .filter(Boolean),
    }));
    s.text = s.structure.slides.map((q) => `[slide ${q.slide}]\n${q.text.join("\n")}`).join("\n\n");
    s.title = s.structure.slides[0]?.text[0] || s.title;
    fact("slides", sl.length, basename(p));
    s.structure.slides.forEach((q) => {
      const k = { facts: [] };
      numbers(k, q.text);
      s.facts.push(...k.facts.slice(0, 4).map((f) => ({ ...f, where: `slide ${q.slide}` })));
    });
  }
  if (e === "epub") {
    const t = [...z]
      .filter(([n]) => /\.x?html?$/i.test(n))
      .map(([, g]) =>
        xmlText(
          g()
            .toString("utf8")
            .replace(/<\/(p|h\d|div|li)>/g, "\n"),
        ),
      )
      .join("\n\n");
    s.text = clip(t, 200000);
    fact("words", (t.match(/[\p{L}\p{N}'’-]+/gu) || []).length, basename(p));
  }
}
async function folder(ctx, p) {
  const { s, fact } = ctx;
  s.kind = "folder";
  s.title = basename(p);
  const list = [];
  (function walk(d, k) {
    if (k > 4 || list.length > 3000) return;
    for (const e of readdirSync(d, { withFileTypes: true }))
      if (!/^\.|^node_modules$/.test(e.name))
        e.isDirectory() ? walk(join(d, e.name), k + 1) : list.push(join(d, e.name));
  })(p, 0);
  const by = {};
  list.forEach((f) => {
    const k = kindOf(f) || "other";
    (by[k] ||= []).push(relative(p, f));
  });
  s.structure = { path: p, files: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.slice(0, 80)])) };
  fact("files", list.length, p);
  Object.entries(by).forEach(([k, v]) => fact(`${k} files`, v.length, "counted"));
  s.warnings.push("This is a folder. Run film open on the one or two files that matter most.");
}

/* ---------- the web ---------- */
async function url(ctx, u, as) {
  const { s, dir } = ctx,
    r = await fetch(u, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(45000) }).catch((e) => {
      throw new Error(`Could not open ${u}: ${e.cause?.code || e.message}`);
    });
  if (!r.ok && r.status !== 403) throw new Error(`Could not open ${u}: the site answered ${r.status}.`);
  const type = r.headers.get("content-type") || "",
    path = new URL(r.url).pathname;
  s.origin = { url: u, fetched: new Date().toISOString() };
  const kind =
    as ||
    kindOf(path) ||
    (/^image\//.test(type)
      ? "image"
      : /^audio\//.test(type)
        ? "sound"
        : /^video\//.test(type)
          ? "video"
          : /pdf/.test(type)
            ? "document"
            : /csv/.test(type)
              ? "table"
              : /html/.test(type)
                ? "page"
                : /json/.test(type)
                  ? "json"
                  : null);
  if (kind && kind !== "page") {
    const ext =
        extname(path) ||
        { image: ".jpg", sound: ".mp3", video: ".mp4", document: ".pdf", table: ".csv", json: ".json" }[kind] ||
        ".txt",
      f = join(dir, (basename(path, extname(path)) || "source").slice(0, 60) + ext);
    writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    await file(ctx, f, kind);
    s.origin.bytes = statSync(f).size;
    return;
  }
  await page(ctx, await r.text(), r.url);
}
async function page(ctx, h, u) {
  const { s, fact, media, dir } = ctx;
  s.kind = "page";
  const g = (re) => {
    const m = h.match(re);
    return m && xmlText(m[1]).trim();
  };
  s.title =
    g(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i) || g(/<title[^>]*>([\s\S]*?)<\/title>/i) || u;
  const desc = g(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]+content=["']([^"']+)/i);
  if (desc) fact("says about itself", desc, "meta description");
  const body = h.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " "),
    text = xmlText(body.replace(/<\/(p|h\d|li|div|section|tr|br)>|<br\s*\/?>/gi, "\n"))
      .replace(/[ \t]+/g, " ")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  s.text = clip(text.join("\n"), 60000);
  s.structure.headings = [...body.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map((m) => ({ level: +m[1], text: xmlText(m[2]).replace(/\s+/g, " ").trim() }))
    .filter((x) => x.text)
    .slice(0, 50);
  const k = { facts: [] };
  numbers(k, text);
  s.facts.push(...k.facts.slice(0, 24).map((f) => ({ ...f, where: "on the page" })));
  if (text.join("").length < 200) s.warnings.push("The page draws itself with JavaScript. Use the screenshots.");
  const css = [...h.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map((m) => m[0].toLowerCase()),
    n = {};
  css.forEach((c) => (n[c] = (n[c] || 0) + 1));
  s.structure.cssColors = Object.entries(n)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([c]) => c);
  s.structure.fonts = [
    ...new Set(
      [...h.matchAll(/font-family:\s*([^;}"']+)/gi)].map((m) => m[1].split(",")[0].replace(/["']/g, "").trim()),
    ),
  ].slice(0, 8);
  if (find("chrome")) {
    for (const [w, hh, name, full] of [
      [1440, 900, "page-desktop.png", false],
      [1440, 900, "page-full.png", true],
      [390, 844, "page-phone.png", false],
    ])
      try {
        const f = join(dir, name);
        await screenshot(u, f, { width: w, height: hh, full, scale: name === "page-phone.png" ? 2 : 1, wait: 2500 });
        media(f, name === "page-phone.png" ? "on a phone" : full ? "the whole page" : "first screen, desktop");
      } catch (e) {
        s.warnings.push(`No screenshot (${e.message.split("\n")[0]})`);
        break;
      }
    const f = join(dir, "page-desktop.png");
    if (existsSync(f) && find("ffmpeg")) s.palette = await palette(f);
  }
}
async function repoUrl(ctx, owner, name, at, sub) {
  const { s, fact } = ctx,
    api = async (p) => {
      const r = await fetch(`https://api.github.com/repos/${owner}/${name}${p}`, {
        headers: {
          ...UA,
          accept: "application/vnd.github+json",
          ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
        },
      });
      return r.ok ? r.json() : null;
    };
  const tmp = mkdtempSync(join(tmpdir(), "film-repo-"));
  try {
    await run("git", ["clone", "--quiet", "--filter=blob:none", `https://github.com/${owner}/${name}.git`, tmp], {
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
    if (at) await run("git", ["-C", tmp, "checkout", "--quiet", at]);
    await repoDir(ctx, tmp, sub, !!at);
    s.origin = { url: `https://github.com/${owner}/${name}`, fetched: new Date().toISOString() };
    const d = await api("");
    if (d) {
      s.title = d.full_name + (at ? ` at ${at.slice(0, 12)}` : "");
      if (d.description) fact("says about itself", d.description, "GitHub description");
      fact("stars", d.stargazers_count, `GitHub, read ${s.origin.fetched.slice(0, 10)}`);
      fact("licence", d.license?.spdx_id || "none stated", "GitHub");
      if (d.homepage) fact("home page", d.homepage, "GitHub");
    } else s.warnings.push("GitHub's API did not answer (rate limit?). Set GITHUB_TOKEN to get stars and the licence.");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
async function repoDir(ctx, p, sub, small) {
  const { s, fact, dir, media } = ctx,
    git = async (...a) => (await run("git", ["-C", p, ...a])).text.trim();
  s.kind = "repository";
  s.title = basename(p);
  const files = (await git("ls-files")).split("\n"),
    roots = (await git("rev-list", "--max-parents=0", "HEAD")).split("\n");
  let first = null;
  for (const r of roots.slice(0, 20)) {
    const [h, d, a, m] = (await git("log", "-1", "--format=%h%x09%aI%x09%an%x09%s", r)).split("\t");
    if (!first || d < first.date) first = { hash: h, date: d, who: a, message: m };
  }
  const [lh, ld, , lm] = (await git("log", "-1", "--format=%h%x09%aI%x09%an%x09%s")).split("\t");
  fact("files", files.length, "git ls-files");
  fact("commits", +(await git("rev-list", "--count", "HEAD")), "git rev-list");
  fact("first commit", `“${first.message}” by ${first.who}, ${first.date.slice(0, 10)}`, first.hash);
  fact("latest commit", `“${lm}”, ${ld.slice(0, 10)}`, lh);
  const people = (await git("shortlog", "-sn", "HEAD"))
    .split("\n")
    .map((l) => l.trim().split("\t"))
    .filter((x) => x[1]);
  fact("people who wrote it", people.length, "git shortlog");
  const years = {};
  (await git("log", "--format=%ad", "--date=format:%Y-%m"))
    .split("\n")
    .forEach((m) => (years[m] = (years[m] || 0) + 1));
  const best = Object.entries(years).sort((a, b) => b[1] - a[1])[0];
  fact("busiest month", `${best[0]}, ${num(best[1])} commits`, "git log");
  const kinds = {};
  files.forEach((f) => {
    const e = extname(f).slice(1).toLowerCase();
    if (e) kinds[e] = (kinds[e] || 0) + 1;
  });
  const dirs = {};
  files.forEach((f) => {
    const d = f.includes("/") ? f.split("/")[0] : ".";
    dirs[d] = (dirs[d] || 0) + 1;
  });
  s.structure = {
    firstCommit: first,
    commitsByMonth: years,
    filesByType: Object.fromEntries(
      Object.entries(kinds)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12),
    ),
    filesByFolder: Object.fromEntries(
      Object.entries(dirs)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20),
    ),
    topPeople: people.slice(0, 10).map(([n, w]) => ({ who: w, commits: +n })),
  };
  if (sub) s.warnings.push(`The link points at ${sub}. Read that part first.`);
  if (files.length <= 60) {
    // small enough to read whole
    const code = files.filter(
        (f) =>
          existsSync(join(p, f)) &&
          statSync(join(p, f)).size < 2e5 &&
          !readFileSync(join(p, f)).subarray(0, 2000).includes(0),
      ),
      lines = {};
    mkdirSync(join(dir, "files"), { recursive: true });
    for (const f of code) {
      const t = readFileSync(join(p, f), "utf8");
      lines[f] = t.split("\n").length - (t.endsWith("\n") ? 1 : 0);
      const to = join(dir, "files", f);
      mkdirSync(join(to, ".."), { recursive: true });
      writeFileSync(to, t);
    }
    s.structure.linesByFile = lines;
    fact(
      "lines in all files",
      Object.values(lines).reduce((a, b) => a + b, 0),
      "counted",
    );
    s.structure.filesFolder = "source/files";
    const msg = await git("log", "-1", "--format=%B");
    if (small) fact("the message on this commit", msg, lh);
  }
  const rd = files.find((f) => /^readme(\.md|\.rst|\.txt)?$/i.test(f));
  if (rd && existsSync(join(p, rd))) {
    s.text = clip(readFileSync(join(p, rd), "utf8"), 60000);
    for (const m of s.text.matchAll(/(?:!\[[^\]]*\]\(|<img[^>]+src=["'])([^)"'\s]+)/g)) {
      const f = join(p, m[1].replace(/^\.?\//, "").split(/[?#]/)[0]);
      if (!/^https?:/.test(m[1]) && existsSync(f) && statSync(f).isFile()) {
        const to = join(dir, basename(f));
        copyFileSync(f, to);
        media(to, "picture in the README");
      }
      if (s.media.length >= 8) break;
    }
  }
}

/* ---------- which films this could become ---------- */
function suggest(s) {
  const M = {
    page: ["launch film", "product tour", "ad"],
    repository: ["launch film", "history of the project", "how it works"],
    document: ["explainer", "briefing", "news short"],
    table: ["data film", "race", "year in review"],
    data: ["data film", "explainer"],
    image: ["step inside it", "how it was made", "animated short"],
    sound: ["music film", "lyric film", "visual podcast"],
    video: ["trailer", "remake in code", "explainer"],
    chat: ["story film", "year in messages"],
    text: ["story film", "explainer", "title sequence"],
    code: ["how it works", "machine film"],
    route: ["journey film", "race recap"],
    model: ["product film", "exploded view", "cutaway"],
    sequence: ["micro documentary", "explainer"],
    date: ["the sky that night", "the day in one minute"],
    idea: ["explainer", "story film", "what if"],
    subtitles: ["lyric film", "story film"],
    folder: ["catalogue film"],
  };
  return M[s.kind] || ["explainer"];
}
function markdown(s) {
  const L = [
    `# ${s.title}`,
    "",
    `Kind: **${s.kind}** · could become: ${s.films.join(", ")}`,
    "",
    "## What we know (film only these, or add your own with a source)",
    "",
  ];
  for (const f of s.facts)
    L.push(
      `- ${f.what}: **${typeof f.value === "number" && !/date|year/i.test(f.what) ? num(f.value, 4) : f.value}** · ${f.where}`,
    );
  if (s.palette.length)
    L.push("", "## Its own colours", "", s.palette.map((p) => `${p.hex} (${Math.round(p.share * 100)}%)`).join(" · "));
  if (s.media.length) L.push("", "## Files to look at", "", ...s.media.map((m) => `- ${m.file}: ${m.what}`));
  if (s.warnings.length) L.push("", "## Mind this", "", ...s.warnings.map((w) => `- ${w}`));
  if (s.note) L.push("", "## What the user asked", "", s.note);
  if (s.text) L.push("", "## Text", "", s.text);
  return L.join("\n") + "\n";
}
