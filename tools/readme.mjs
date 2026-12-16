// Writes the film and cost tables in both READMEs from examples/*/example.json. --check only compares.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { examples } from "../site/build.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))),
  FILMS = "https://github.com/flowith-ai/film-anything/raw/films/",
  list = examples(),
  check = process.argv.includes("--check"),
  SITE = "https://flowith-ai.github.io/film-anything/";
const time = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
const films = (l) => {
  const L = l === "zh" ? ["原来的东西", "拍成的片子"] : ["The thing", "The film"];
  return [
    `| ${L[0]} | ${L[1]} |`,
    "| --- | --- |",
    ...list.map(
      (e) =>
        `| <img src="examples/${e.dir}/${e.from.thumb}" width="200" alt=""><br>**${e.name[l]}**<br>“${e.said[l]}” | <a href="${SITE}${l === "zh" ? "?lang=zh" : ""}#${e.dir}"><img src="${FILMS}${e.dir}/${e.film.loop}" width="560" alt="${e.title[l]}"></a><br>**${e.title[l]}** · ${time(e.film.seconds)} · [${l === "zh" ? "怎么做的" : "how it was made"}](examples/${e.dir}) |`,
    ),
  ].join("\n");
};
const costs = (l) => {
  const ran = list.filter((e) => e.run.usd);
  if (!ran.length) return "";
  const u = ran.map((e) => e.run.usd).sort((a, b) => a - b),
    mid = u[u.length >> 1],
    H = l === "zh" ? ["片子", "在哪拍", "模型", "用时", "花费"] : ["Film", "Where", "Model", "Time", "Cost"];
  return [
    l === "zh"
      ? `在 Flowith 上拍的 ${ran.length} 部，一部花 $${u[0].toFixed(2)} 到 $${u.at(-1).toFixed(2)}，中间数 $${mid.toFixed(2)}。**这是 Infinite 会员的价，Agent 按原价的 10% 收。** Ultimate 收 20%，Pro 收 30%，大约是这里的两倍和三倍（2026 年 12 月 16 日，以[定价页](https://flowith.io/pricing/?utm_source=github&utm_medium=readme&utm_campaign=film-anything&utm_content=cost-zh)为准）。`
      : `The ${ran.length} films made on Flowith cost between $${u[0].toFixed(2)} and $${u.at(-1).toFixed(2)} each, $${mid.toFixed(2)} in the middle. **That is on an Infinite plan, where agents run at 10% of list price.** Ultimate pays 20% and Pro 30%, so roughly two and three times as much (December 16, 2026; [current plans](https://flowith.io/pricing/?utm_source=github&utm_medium=readme&utm_campaign=film-anything&utm_content=cost)).`,
    "",
    `| ${H.join(" | ")} |`,
    "| --- | --- | --- | --- | --- |",
    ...list.map(
      (e) =>
        `| ${e.title[l]} | ${l === "zh" ? e.run.where.replace("a Mac mini", "一台 Mac mini") : e.run.where} | ${e.run.agent} | ${e.run.minutes ? `${e.run.minutes} ${l === "zh" ? "分钟" : "min"}` : "–"} | ${e.run.usd ? `$${e.run.usd.toFixed(2)}` : "–"} |`,
    ),
  ].join("\n");
};
let stale = false;
for (const [f, l] of [
  ["README.md", "en"],
  ["README.zh-CN.md", "zh"],
]) {
  const p = join(ROOT, f),
    was = readFileSync(p, "utf8");
  let t = was;
  for (const [k, v] of [
    ["films", films(l)],
    ["costs", costs(l)],
  ])
    t = t.replace(
      new RegExp(`<!-- ${k}:start -->[\\s\\S]*?<!-- ${k}:end -->`),
      () => `<!-- ${k}:start -->\n${v}\n<!-- ${k}:end -->`,
    );
  if (t !== was) {
    if (check) stale = true;
    else writeFileSync(p, t);
  }
}
// each example explains itself: the film, the sentence, what it took, and the director's own notes
for (const e of list) {
  const d = join(ROOT, "examples", e.dir),
    notes = join(ROOT, "films", e.dir, "film/treatment.md"),
    f = join(d, "README.md"),
    was = existsSync(f) ? readFileSync(f, "utf8") : "";
  if (!existsSync(notes)) continue; // the branch `films` is not checked out here, so this page stays as it is
  const t = `# ${e.title.en}\n\n[![${e.title.en}](${e.film.poster})](${FILMS}${e.dir}/${e.film.web})\n\n**Made from:** ${e.name.en} (\`${e.from.file}\`)  \n**The sentence:** “${e.said.en}”  \n**Made by:** ${[e.run.agent, e.run.where, e.run.minutes && `${e.run.minutes} minutes`, e.run.usd && `$${e.run.usd.toFixed(2)} on an Infinite plan`].filter(Boolean).join(" · ")}\n${e.run.note ? `\n${e.run.note.en}\n` : ""}\n**[Download the project](https://github.com/flowith-ai/film-anything/releases/download/v0.1.0/${e.dir}.zip)**: the film at full size, every picture, the data, the sound and the code. Or take only [the source](https://github.com/flowith-ai/film-anything/tree/films/${e.dir}/film), change it and shoot it again:\n\n\`\`\`bash\nnpx degit flowith-ai/film-anything/${e.dir}/film#films film\nnpx github:flowith-ai/film-anything shoot film\n\`\`\`\n\n---\n\n${readFileSync(notes, "utf8").replace(/^# /gm, "## ")}`;
  if (t !== was) {
    if (check) stale = true;
    else writeFileSync(f, t);
  }
}
if (stale) {
  console.error("The README tables are out of date. Run: node tools/readme.mjs");
  process.exitCode = 1;
}
