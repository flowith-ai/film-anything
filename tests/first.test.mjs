import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { find, probe } from "../skills/film-anything/scripts/lib/env.mjs";
import { first } from "../skills/film-anything/scripts/lib/first.mjs";
import * as pick from "../skills/film-anything/runtime/pick.js";

const dir = mkdtempSync(join(tmpdir(), "film-first-test-"));
after(() => rmSync(dir, { recursive: true, force: true }));

test("the pencil finds the number that does not belong", () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ id: i * 1000, name: "n" + i, days: 3 + (i % 5), year: 2021 }));
  rows[17].days = 402000000;
  const t = pick.table(rows);
  assert.equal(t.markRow, 17);
  assert.equal(t.columns[t.markColumn], "days");
});

test("the pencil finds the line somebody would read twice", () => {
  const l = [
    "int main() {",
    "  // increment the counter by one here",
    "  // magic. do not touch, nobody knows why",
    "  return 0;",
    "}",
  ];
  assert.equal(pick.lines(l, { code: true }).markLine, 2);
});

test("the pencil goes round the first ATG, across groups of ten", () => {
  for (const before of [0, 8, 9, 50, 57, 75]) {
    const t = pick.sequence("C".repeat(before) + "ATG" + "C".repeat(80)),
      [a, n] = t.markPart;
    assert.equal(t.lines[t.markLine].slice(a, a + n).replace(" ", ""), "ATG", `after ${before} letters`);
  }
});

test(
  "a first shot is eight seconds with sound",
  { skip: !(find("chrome") && find("ffmpeg")) && "needs Chrome and FFmpeg" },
  async () => {
    writeFileSync(join(dir, "note.txt"), "Back at six.\nThe cat is in the piano again.\nWhy is it always the piano?\n");
    const r = await first(join(dir, "note.txt"), { out: join(dir, "first.mp4"), draft: true, size: [640, 360] }),
      i = await probe(r.out);
    assert.ok(Math.abs(i.seconds - 8) < 0.1, `${i.seconds} s`);
    assert.ok(i.audio, "has sound");
  },
);
