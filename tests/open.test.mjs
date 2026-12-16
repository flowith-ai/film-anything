import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { open, readDate } from "../skills/film-anything/scripts/lib/open.mjs";
import { parseCsv, readTable } from "../skills/film-anything/scripts/lib/table.mjs";
import { find } from "../skills/film-anything/scripts/lib/env.mjs";

const dir = mkdtempSync(join(tmpdir(), "film-test-"));
after(() => rmSync(dir, { recursive: true, force: true }));
let n = 0;
const put = (name, text) => (writeFileSync(join(dir, name), text), join(dir, name));
const read = async (thing, o) => (await open(thing, { out: join(dir, `out-${++n}`), ...o })).source;
const fact = (s, what) => s.facts.find((f) => f.what === what)?.value;

test("csv keeps quotes, commas and line breaks inside cells", () => {
  assert.deepEqual(parseCsv('a,b\n"x, ""y""","1\n2"\n'), [
    ["a", "b"],
    ['x, "y"', "1\n2"],
  ]);
  assert.deepEqual(parseCsv("a;b\n1;2"), [
    ["a", "b"],
    ["1", "2"],
  ]);
});

test("a table gives facts that point back to a row", async () => {
  const rows = Array.from(
    { length: 30 },
    (_, i) => `${1990 + (i % 10)},Ship ${i},${i === 12 ? 900 : i},${i % 3 ? "steam" : "sail"}`,
  );
  const s = await read(put("ships.csv", "year,name,passengers,kind\n" + rows.join("\n")));
  assert.equal(s.kind, "table");
  assert.equal(fact(s, "rows"), 30);
  assert.equal(fact(s, "highest passengers"), 900);
  assert.match(s.facts.find((f) => f.what === "highest passengers").where, /row 14$/);
  assert.equal(fact(s, "rows where kind is steam"), 20);
  assert.equal(fact(s, "most rows in one year"), 3);
});

test("no totals for things that do not add up", async () => {
  const s = await read(put("t.csv", "city,temperature,visitors\nOslo,4,100\nRome,19,300\nCairo,28,200"));
  assert.equal(fact(s, "total temperature"), undefined);
  assert.equal(fact(s, "total visitors"), 600);
});

test("messages are found in telegrams, scripts and phone exports", async () => {
  const wire = await read(
    put(
      "wire.txt",
      "10.25 p.m.\nTITANIC to ALL SHIPS: C.Q.D. 41.46 north, 50.14 west.\n\nFRANKFURT to TITANIC: What is the matter?\n\n11.47 p.m.\nTITANIC to ALL SHIPS: Engine room getting flooded.\n\nVIRGINIAN: Signals ended abruptly.",
    ),
  );
  assert.equal(wire.kind, "chat");
  assert.deepEqual(wire.structure.messages[0], {
    at: "10.25 p.m.",
    who: "TITANIC",
    to: "ALL SHIPS",
    text: "C.Q.D. 41.46 north, 50.14 west.",
    line: 2,
  });
  const phone = await read(
    put(
      "chat.txt",
      Array.from({ length: 8 }, (_, i) => `[12/03/2024, 09:1${i}:00] ${i % 2 ? "Ada" : "Grace"}: hello ${i}`).join(
        "\n",
      ),
    ),
  );
  assert.equal(phone.kind, "chat");
  assert.equal(fact(phone, "messages from Ada"), 4);
});

test("an article with colons is not a conversation", async () => {
  const s = await read(
    put(
      "a.md",
      "# Notes\n\nTitle: a thing\nAuthor: someone\n\nIt weighed 41.5 tonnes in 1912. Nobody knew. It took 3 days to cross.",
    ),
  );
  assert.equal(s.kind, "text");
  assert.ok(
    s.facts.some((f) => f.value === "It weighed 41.5 tonnes in 1912."),
    "a decimal point does not end a sentence",
  );
});

test("code is recognised, with or without a known extension", async () => {
  const s = await read(put("ignite.agc", "# BURN, BABY, BURN\n\tBANK\t36\n\tCA\tFLAG\n"));
  assert.equal(s.kind, "code");
  const t = await read(put("thing.xyz", "// a\nint main() {\n  return 0;\n}\n// b\n"));
  assert.equal(t.kind, "code");
});

test("dates in many spellings, with a time and a place", () => {
  assert.deepEqual(readDate("23 October 1998, 21:40, Kyoto"), { date: "1998-10-23", time: "21:40", place: "Kyoto" });
  assert.deepEqual(readDate("Oct 23, 1998 at 9:40 pm in Kyoto"), { date: "1998-10-23", time: "21:40", place: "Kyoto" });
  assert.deepEqual(readDate("1998年10月23日"), { date: "1998-10-23", time: null, place: null });
  assert.equal(readDate("the last lighthouse keeper"), null);
});

test("the moon is right for two eclipses", async () => {
  assert.equal(fact(await read("1999-08-11"), "moon phase"), "new moon"); // solar eclipse
  assert.equal(fact(await read("2000-01-21"), "moon phase"), "full moon"); // lunar eclipse
});

test("a route is measured", async () => {
  const s = await read(
    put(
      "r.gpx",
      '<gpx><trk><name>Equator</name><trkseg><trkpt lat="0" lon="0"><ele>10</ele><time>2026-01-01T00:00:00Z</time></trkpt><trkpt lat="0" lon="1"><ele>60</ele><time>2026-01-01T01:00:00Z</time></trkpt><trkpt lat="0" lon="2"><ele>20</ele><time>2026-01-01T02:00:00Z</time></trkpt></trkseg></trk></gpx>',
    ),
  );
  assert.equal(s.title, "Equator");
  assert.ok(Math.abs(fact(s, "distance, km") - 222.39) < 0.1);
  assert.equal(fact(s, "climb, m"), 50);
});

test("sequence, subtitles, data, idea", async () => {
  assert.equal(fact(await read(put("x.fasta", ">one\nACGT\nGG")), "length, letters"), 6);
  assert.equal(
    (await read(put("x.srt", "1\n00:00:01,000 --> 00:00:02,500\nHello\n\n2\n00:00:03,000 --> 00:00:04,000\nThere\n")))
      .structure.cues[0].to,
    2.5,
  );
  assert.equal((await read(put("x.json", '[{"a":1,"b":"x"},{"a":2,"b":"y"}]'))).kind, "table");
  const idea = await read("What if the Moon were as close as the space station?");
  assert.equal(idea.kind, "idea");
  assert.equal(idea.facts.length, 0, "nothing is invented for an idea");
});

test("a folder is listed, not swallowed", async () => {
  const s = await read(dir);
  assert.equal(s.kind, "folder");
  assert.ok(s.warnings.length);
});

test("a picture gives its own colours", { skip: !find("ffmpeg") && "no ffmpeg" }, async () => {
  const ppm = Buffer.concat([
    Buffer.from("P6 64 64 255\n"),
    Buffer.alloc(64 * 64 * 3).map((_, i) => [200, 30, 20][i % 3]),
  ]);
  const { run, need } = await import("../skills/film-anything/scripts/lib/env.mjs");
  writeFileSync(join(dir, "red.ppm"), ppm);
  await run(need("ffmpeg"), ["-y", "-loglevel", "error", "-i", join(dir, "red.ppm"), join(dir, "red.png")]);
  const s = await read(join(dir, "red.png"));
  assert.equal(s.kind, "image");
  assert.match(s.palette[0].hex, /^#c[78]1[de]1[345]$/);
  assert.ok(s.warnings.some((w) => /Look at the picture/.test(w)));
});

test("source.md holds the facts in words", async () => {
  const r = await open(put("c.csv", "city,visitors\nOslo,100\nRome,300"), { out: join(dir, "md") });
  assert.ok(existsSync(r.md));
  assert.match(readFileSync(r.md, "utf8"), /highest visitors: \*\*300\*\* · c\.csv, row 3/);
  assert.equal((await readTable(join(dir, "c.csv"))).sheets[0].rows.length, 2);
});
