// Tables: read csv, tsv, xlsx, ndjson, then find what is worth filming in the numbers.
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { unzip, xmlText } from "./zip.mjs";

export function parseCsv(text, sep) {
  text = text.replace(/^﻿/, "");
  const head = text.slice(0, 5000).split(/\r?\n/).slice(0, 5).join("\n");
  sep ||= [",", "\t", ";", "|"].map((c) => [head.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
  const rows = [];
  let row = [],
    cell = "",
    q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += c;
    } else if (c === '"' && cell === "") q = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const value = (v) => {
  if (typeof v !== "string") return v;
  const t = v.trim();
  if (t === "" || /^(na|n\/a|null|none|-|—)$/i.test(t)) return null;
  const n = t.replace(/^[$€£¥]\s?/, "").replace(/,(?=\d{3}\b)/g, "");
  if (/^-?\d*\.?\d+(e[+-]?\d+)?$/i.test(n) && !/^0\d+$/.test(n)) return +n;
  if (/^-?\d*\.?\d+%$/.test(n)) return +n.slice(0, -1);
  return t;
};
function toRows(grid) {
  // the header is the first row that is mostly filled and mostly words
  const width = Math.max(...grid.slice(0, 50).map((r) => r.filter((c) => String(c ?? "").trim()).length));
  let h = grid.findIndex((r) => {
    const f = r.filter((c) => String(c ?? "").trim());
    return f.length >= width * 0.6 && f.filter((c) => typeof value(c) === "string").length >= f.length * 0.5;
  });
  if (h > 20) h = -1;
  const seen = {},
    head = (h >= 0 ? grid[h] : grid[0].map((_, i) => `column ${i + 1}`)).map((c, i) => {
      let n = String(c ?? "").trim() || `column ${i + 1}`;
      if (seen[n]) n += ` (${++seen[n]})`;
      else seen[n] = 1;
      return n;
    });
  return grid.slice(h + 1).map((r) => Object.fromEntries(head.map((k, i) => [k, value(r[i] ?? null)])));
}
function xlsx(buf) {
  const z = unzip(buf),
    get = (n) => z.get(n)?.().toString("utf8"),
    ss = [...(get("xl/sharedStrings.xml") || "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) =>
      [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => xmlText(t[1])).join(""),
    ),
    wb = get("xl/workbook.xml"),
    rel = get("xl/_rels/workbook.xml.rels"),
    st = get("xl/styles.xml") || "";
  const fmts = Object.fromEntries(
      [...st.matchAll(/<numFmt [^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].map((m) => [m[1], m[2]]),
    ),
    xfs = [...(st.match(/<cellXfs[\s\S]*?<\/cellXfs>/)?.[0] || "").matchAll(/<xf [^>]*numFmtId="(\d+)"/g)].map(
      (m) => +m[1],
    ),
    isDate = (i) => {
      const f = xfs[i];
      return (f >= 14 && f <= 22) || /[ymd]/i.test((fmts[f] || "").replace(/\[[^\]]*\]|"[^"]*"/g, ""));
    };
  return [...wb.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)]
    .map(([, name, id]) => {
      const target =
        rel.match(new RegExp(`<Relationship [^>]*Id="${id}"[^>]*Target="([^"]+)"`))?.[1] ||
        rel.match(new RegExp(`<Relationship [^>]*Target="([^"]+)"[^>]*Id="${id}"`))?.[1];
      const x = get("xl/" + target.replace(/^\/?xl\//, "")) || "",
        grid = [];
      for (const r of x.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
        const row = [];
        for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const col = [...c[1]].reduce((a, l) => a * 26 + l.charCodeAt(0) - 64, 0) - 1,
            t = c[2].match(/t="(\w+)"/)?.[1],
            si = +(c[2].match(/s="(\d+)"/)?.[1] ?? -1),
            v = c[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
          row[col] =
            t === "s"
              ? ss[+v]
              : t === "inlineStr"
                ? xmlText(c[3] || "")
                : t === "str"
                  ? xmlText(v || "")
                  : v === undefined
                    ? null
                    : isDate(si) && +v > 59
                      ? new Date(Math.round((+v - 25569) * 864e5)).toISOString().slice(0, 10)
                      : v;
        }
        grid.push(Array.from(row, (c) => c ?? null));
      }
      return {
        name: xmlText(name),
        rows: grid.length ? toRows(grid.filter((r) => r.some((c) => c !== null && c !== ""))) : [],
      };
    })
    .filter((s) => s.rows.length);
}
export async function readTable(p) {
  const e = extname(p).slice(1).toLowerCase(),
    name = basename(p);
  if (e.startsWith("xls")) return { name, sheets: xlsx(readFileSync(p)) };
  const t = readFileSync(p, "utf8");
  if (e === "ndjson" || e === "jsonl")
    return {
      name,
      sheets: [
        {
          name,
          rows: t
            .split("\n")
            .filter((l) => l.trim())
            .map((l) => JSON.parse(l)),
        },
      ],
    };
  return { name, sheets: [{ name, rows: toRows(parseCsv(t, e === "tsv" ? "\t" : undefined)) }] };
}
const isTime = (v) =>
  typeof v === "string"
    ? /^\d{4}([-/]\d{1,2}){0,2}/.test(v) || (/\d{4}/.test(v) && !Number.isNaN(Date.parse(v)))
    : Number.isInteger(v) && v >= 1500 && v <= 2200;
export function tableFacts(rows, where) {
  const cols = Object.keys(rows[0] || {}),
    facts = [{ what: "rows", value: rows.length, where }],
    columns = [];
  for (const c of cols) {
    const v = rows.map((r) => r[c]).filter((x) => x !== null && x !== ""),
      n = v.filter((x) => typeof x === "number"),
      time =
        v.length > 1 &&
        v.filter(isTime).length > v.length * 0.9 &&
        (typeof v[0] === "string" || /year|date|年|时间|日期/i.test(c));
    columns.push({
      name: c,
      type: time ? "time" : n.length > v.length * 0.8 && n.length ? "number" : "label",
      filled: v.length,
      distinct: new Set(v).size,
    });
  }
  const time = columns.find((c) => c.type === "time"),
    label = columns.filter((c) => c.type === "label" && c.distinct > 1).sort((a, b) => b.distinct - a.distinct)[0];
  const name = (r) =>
    [label && r[label.name], time && r[time.name]]
      .filter((x) => x !== null && x !== undefined && x !== "")
      .join(", ") || `row ${rows.indexOf(r) + 1}`;
  // how the rows fall into groups and years is often the whole film
  for (const c of columns
    .filter((c) => c.type === "label" && c.distinct > 1 && c.distinct <= 40 && c.filled >= c.distinct * 3)
    .slice(0, 4)) {
    const n = {};
    rows.forEach((r) => {
      if (r[c.name] !== null && r[c.name] !== "") n[r[c.name]] = (n[r[c.name]] || 0) + 1;
    });
    const top = Object.entries(n).sort((a, b) => b[1] - a[1]);
    c.groups = Object.fromEntries(top);
    top.slice(0, 4).forEach(([k, v]) =>
      facts.push({
        what: `rows where ${c.name} is ${k}`,
        value: v,
        where: `${Math.round((v / c.filled) * 100)}% of ${c.filled}`,
      }),
    );
  }
  if (time && time.distinct > 2 && time.distinct < time.filled * 0.6 && time.distinct <= 400) {
    const n = {};
    rows.forEach((r) => {
      if (r[time.name] !== null) n[r[time.name]] = (n[r[time.name]] || 0) + 1;
    });
    const o = Object.keys(n).sort(),
      best = o.reduce((a, b) => (n[b] > n[a] ? b : a));
    time.perPeriod = n;
    facts.push(
      { what: `rows in the first ${time.name}`, value: n[o[0]], where: o[0] },
      { what: `most rows in one ${time.name}`, value: n[best], where: best },
      { what: `rows in the last ${time.name}`, value: n[o.at(-1)], where: o.at(-1) },
    );
  }
  for (const c of columns
    .filter(
      (c) =>
        c.type === "number" &&
        !/^(ra|dec|id|lat|lon|lng|zip|code|phone|.*[ _](id|lat|lon|lng|zip|code)|latitude|longitude|rank|index|#)$/i.test(
          c.name,
        ),
    )
    .slice(0, 8)) {
    const r = rows.filter((x) => typeof x[c.name] === "number");
    if (r.length < 2) continue;
    const f = (a) => a[c.name],
      hi = r.reduce((a, b) => (f(b) > f(a) ? b : a)),
      lo = r.reduce((a, b) => (f(b) < f(a) ? b : a)),
      sum = r.reduce((a, b) => a + f(b), 0),
      at = (x) => `${where}, row ${rows.indexOf(x) + 2}`;
    facts.push(
      { what: `highest ${c.name}`, value: f(hi), where: at(hi), who: name(hi) },
      { what: `lowest ${c.name}`, value: f(lo), where: at(lo), who: name(lo) },
    );
    const s = r.map(f).sort((a, b) => a - b),
      med = s[s.length >> 1];
    facts.push({ what: `middle ${c.name}`, value: med, where: "median" });
    if (med > 0 && f(hi) / med >= 3)
      facts.push({
        what: `${c.name}: the top against the middle`,
        value: `${(f(hi) / med).toLocaleString("en-US", { maximumFractionDigits: f(hi) / med < 100 ? 1 : 0 })}×`,
        where: "highest ÷ median",
        who: name(hi),
      });
    if (
      /(^|[^a-z])(n|count|counts|total|amount|sum|sales|revenue|cost|costs|spend|spent|spending|income|profit|quantity|qty|units|users|visits|visitors|passengers|guests|students|members|customers|views|births|deaths|cases|population|people|votes|tonnes|kwh|orders|downloads|goals|points|minutes|hours)([^a-z]|$)|金额|数量|收入|支出|销量|人数|次数|总/i.test(
        c.name,
      ) &&
      lo[c.name] >= 0
    ) {
      const top = [...r].sort((a, b) => f(b) - f(a)).slice(0, Math.max(1, Math.round(r.length * 0.1)));
      facts.push({ what: `total ${c.name}`, value: +sum.toPrecision(12), where: "sum" });
      if (r.length >= 20 && sum)
        facts.push({
          what: `${c.name} held by the top tenth`,
          value: `${Math.round((top.reduce((a, b) => a + f(b), 0) / sum) * 100)}%`,
          where: "sum of the top 10% ÷ sum",
        });
    }
    if (time && new Set(r.map((x) => x[time.name])).size > r.length * 0.8) {
      const o = [...r].sort((a, b) => (a[time.name] > b[time.name] ? 1 : -1));
      facts.push({
        what: `${c.name}: first to last`,
        value: `${f(o[0])} → ${f(o.at(-1))}`,
        where: `${o[0][time.name]} → ${o.at(-1)[time.name]}`,
      });
      let j = [0, null];
      for (let i = 1; i < o.length; i++) {
        const d = f(o[i]) - f(o[i - 1]);
        if (Math.abs(d) > Math.abs(j[0])) j = [d, o[i], o[i - 1]];
      }
      if (j[1])
        facts.push({
          what: `${c.name}: biggest single step`,
          value: +j[0].toPrecision(6),
          where: `${j[2][time.name]} → ${j[1][time.name]}`,
        });
    }
  }
  return { columns, facts };
}
