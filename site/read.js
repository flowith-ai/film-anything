// Reads what you dropped, in the browser, into what the first shot prints. Nothing leaves this computer, except that a
// GitHub link asks GitHub for the README.
import * as pick from "./first/pick.js";

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
function date(t) {
  let m;
  const mon = (w) => MONTHS.indexOf(w.slice(0, 3).toLowerCase()) + 1;
  if (
    (m = t.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/)) ||
    (m = t.match(/(\d{4})\s?年\s?(\d{1,2})\s?月\s?(\d{1,2})/))
  )
    return [+m[1], +m[2], +m[3]];
  if ((m = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/)) && mon(m[2]))
    return [+m[3], mon(m[2]), +m[1]];
  if ((m = t.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/)) && mon(m[1]))
    return [+m[3], mon(m[1]), +m[2]];
  return null;
}
function csv(text, sep) {
  const rows = [];
  let row = [],
    cell = "",
    q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) c === '"' ? (text[i + 1] === '"' ? ((cell += '"'), i++) : (q = false)) : (cell += c);
    else if (c === '"' && !cell) q = true;
    else if (c === sep) (row.push(cell), (cell = ""));
    else if (c === "\n") (row.push(cell.replace(/\r$/, "")), rows.push(row), (row = []), (cell = ""));
    else cell += c;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()) && !r[0].startsWith("#"));
  return body.map((r) =>
    Object.fromEntries(
      head.map((h, i) => [
        h.trim() || `column ${i + 1}`,
        /^-?[\d,]*\.?\d+(e-?\d+)?$/i.test((r[i] || "").trim()) ? +r[i].replaceAll(",", "") : r[i] || "",
      ]),
    ),
  );
}
async function picture(url, title) {
  const i = new Image();
  i.src = url;
  await i.decode();
  const c = new OffscreenCanvas(48, 48),
    g = c.getContext("2d");
  g.drawImage(i, 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data;
  return {
    title,
    note: "picture",
    image: url,
    shape: pick.pictureShape(i.naturalWidth, i.naturalHeight),
    mark: pick.busy(
      Float32Array.from({ length: 48 * 48 }, (_, k) => d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11),
    ),
  };
}
async function sound(file) {
  const a = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await file.arrayBuffer()),
    x = a.getChannelData(0),
    n = Math.round(a.sampleRate / 30),
    loud = [];
  for (let i = 0; i < x.length; i += n) {
    let s = 0;
    for (let j = i; j < Math.min(x.length, i + n); j++) s += x[j] ** 2;
    loud.push(Math.sqrt(s / n));
  }
  const top = Math.max(...loud) || 1;
  return { title: file.name, note: `${Math.round(a.duration)} seconds`, ...pick.sound(loud.map((v) => v / top)) };
}
const points = (text) =>
  [...new DOMParser().parseFromString(text, "text/xml").querySelectorAll("trkpt, rtept, wpt")].map((p) => {
    const e = p.querySelector("ele");
    return { lat: +p.getAttribute("lat"), lon: +p.getAttribute("lon"), ele: e ? +e.textContent : undefined };
  });
const CODE =
  /\.(js|mjs|ts|tsx|jsx|py|rs|go|c|cc|cpp|h|hpp|java|kt|swift|rb|php|cs|sh|sql|agc|css|html|lua|zig|r|jl|asm|s)$/i;

export async function read(what) {
  if (typeof what === "string") {
    const repo = what.match(/^https?:\/\/github\.com\/([\w.-]+)\/([\w.-]+)/i);
    if (repo) {
      const r = await fetch(`https://api.github.com/repos/${repo[1]}/${repo[2].replace(/\.git$/, "")}/readme`, {
        headers: { Accept: "application/vnd.github.raw+json" },
      });
      return r.ok
        ? {
            title: `${repo[1]}/${repo[2]}`,
            note: "README",
            ...pick.lines((await r.text()).split(/\r?\n/).filter((l) => !/^\s*(<|!\[|\[!\[)/.test(l))),
          }
        : null;
    }
    if (/^https?:\/\//i.test(what)) return null;
    const month = what.length < 110 && date(what);
    return month
      ? { title: what, month, shape: 0.8 }
      : what.length < 180
        ? { title: "", note: "", big: what }
        : { title: "Your words", ...pick.lines(what.split(/\r?\n/)) };
  }
  const { name } = what,
    title = name;
  if (what.size > 80e6) return null;
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(name)) return picture(URL.createObjectURL(what), title);
  if (/\.glb$/i.test(name)) return { title, note: "3D model", model: URL.createObjectURL(what) };
  if (/\.(mp3|wav|m4a|flac|ogg|aac)$/i.test(name)) return sound(what);
  if (/\.(pdf|docx?|pptx?|xlsx?|epub|zip|mp4|mov|webm|mkv|heic|stl|obj|blend|fbx|usdz)$/i.test(name)) return null;
  const text = await what.text();
  if (text.slice(0, 2000).includes("\0")) return null;
  if (/\.(csv|tsv)$/i.test(name))
    return { title, ...pick.table(csv(text, /\.tsv$/i.test(name) || text.split("\n")[0].includes("\t") ? "\t" : ",")) };
  if (/\.json$/i.test(name)) {
    const j = JSON.parse(text),
      rows = Array.isArray(j) ? j : Object.values(j).find(Array.isArray);
    if (rows?.length > 2 && typeof rows[0] === "object") return { title, ...pick.table(rows) };
  }
  if (/\.gpx$/i.test(name)) return { title, note: "route", ...pick.route(points(text)) };
  if (/\.(fasta|fa|fna)$/i.test(name))
    return {
      title: text.match(/^>(.*)/)?.[1] || title,
      ...pick.sequence(text.replace(/^>.*$/gm, "").replace(/\s/g, "")),
    };
  return { title, note: "", ...pick.lines(text.split(/\r?\n/), { code: CODE.test(name) }) };
}
