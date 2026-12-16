// Language, films that play while you look at them, and the order form. Nothing leaves the page.
import { read } from "./read.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  zh = () => document.documentElement.lang === "zh";
const speak = (l) => {
  document.documentElement.lang = l;
  $("#lang").textContent = l === "zh" ? "English" : "中文";
  $("#what").placeholder = $("#what").dataset[l];
  try {
    localStorage.lang = l;
  } catch {}
  if (current) order(current);
};
let current = null;

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const eye = new IntersectionObserver(
  (es) =>
    es.forEach(({ target: v, isIntersecting: on, intersectionRatio: r }) => {
      if (on && r > 0.4 && !still) v.play().catch(() => {});
      else v.pause();
    }),
  { threshold: [0, 0.4, 0.8] },
);
$$(".film").forEach((f) => {
  const v = f.querySelector("video"),
    b = f.querySelector(".sound");
  eye.observe(v);
  const loud = (on) => {
    v.muted = !on;
    b.setAttribute("aria-pressed", on);
  };
  b.onclick = (e) => {
    e.stopPropagation();
    const on = v.muted;
    $$(".film").forEach((x) => {
      x.querySelector("video").muted = true;
      x.querySelector(".sound").setAttribute("aria-pressed", false);
    });
    if (on) {
      v.currentTime = 0;
      v.play();
    }
    loud(on);
  };
  v.onclick = () => (v.paused ? v.play() : v.pause());
});

const KINDS = {
  page: [
    /^https?:\/\//i,
    "A link",
    "一个链接",
    [
      ["launch film", "发布片"],
      ["product tour", "产品演示"],
      ["ad", "广告"],
    ],
  ],
  repo: [
    /^https?:\/\/github\.com\/[^/]+\/[^/]+/i,
    "A repository",
    "一个代码仓库",
    [
      ["launch film", "发布片"],
      ["how it works", "原理片"],
      ["its history", "它的历史"],
    ],
  ],
  table: [
    /\.(csv|tsv|xlsx?|json)$/i,
    "A table",
    "一张表",
    [
      ["data film", "数据片"],
      ["the odd row", "最特别的那一行"],
      ["year in review", "年度回顾"],
    ],
  ],
  document: [
    /\.(pdf|docx?|pptx?|epub)$/i,
    "A document",
    "一份文档",
    [
      ["explainer", "讲解片"],
      ["briefing", "汇报片"],
      ["news short", "新闻短片"],
    ],
  ],
  image: [
    /\.(png|jpe?g|webp|gif|heic|svg|avif)$/i,
    "A picture",
    "一张图",
    [
      ["step inside it", "走进去"],
      ["animated short", "动画短片"],
      ["how it was made", "它是怎么画出来的"],
    ],
  ],
  sound: [
    /\.(mp3|wav|m4a|flac|ogg|aac)$/i,
    "A sound",
    "一段声音",
    [
      ["music film", "音乐片"],
      ["lyric film", "歌词片"],
      ["visual podcast", "看得见的播客"],
    ],
  ],
  video: [
    /\.(mp4|mov|webm|mkv)$/i,
    "A video",
    "一段视频",
    [
      ["trailer", "预告片"],
      ["explainer", "讲解片"],
      ["remake in code", "用代码重拍"],
    ],
  ],
  route: [
    /\.(gpx|kml|geojson|tcx)$/i,
    "A route",
    "一条路线",
    [
      ["journey film", "旅程片"],
      ["race recap", "比赛回放"],
    ],
  ],
  model: [
    /\.(glb|gltf|stl|obj|blend|usdz|fbx)$/i,
    "A 3D model",
    "一个 3D 模型",
    [
      ["product film", "产品片"],
      ["exploded view", "拆解片"],
      ["cutaway", "剖面片"],
    ],
  ],
  sequence: [/\.(fasta|fa)$/i, "A sequence", "一段基因序列", [["micro documentary", "微纪录片"]]],
  code: [
    /\.(js|ts|tsx|py|rs|go|c|cc|cpp|h|java|swift|rb|php|cs|sh|sql|agc|css)$/i,
    "Some code",
    "一段代码",
    [
      ["how it works", "原理片"],
      ["machine film", "机器片"],
    ],
  ],
  chat: [
    /\.(txt|srt|vtt|log|md)$/i,
    "Some words",
    "一段文字",
    [
      ["story film", "故事片"],
      ["explainer", "讲解片"],
      ["title sequence", "片头"],
    ],
  ],
  idea: [
    /./,
    "An idea",
    "一个想法",
    [
      ["what if", "如果……"],
      ["explainer", "讲解片"],
      ["story film", "故事片"],
    ],
  ],
};
const REPO = "https://github.com/flowith-ai/film-anything";
function order({ name, file, pick = 0 }) {
  const kind = [
      "repo",
      "page",
      "table",
      "document",
      "image",
      "sound",
      "video",
      "route",
      "model",
      "sequence",
      "code",
      "chat",
      "idea",
    ].find((k) => KINDS[k][0].test(name)),
    [, en, cn, films] = KINDS[kind];
  current = { name, file, pick };
  $("#order").hidden = false;
  $("#seen").textContent = zh() ? `${cn}。想拍成什么？` : `${en}. What should it become?`;
  $("#films").replaceChildren(
    ...films.map((f, i) => {
      const b = document.createElement("button");
      b.textContent = f[zh() ? 1 : 0];
      b.setAttribute("aria-pressed", i === pick);
      b.onclick = () => order({ name, file, pick: i });
      return b;
    }),
  );
  const [fe, fc] = films[pick],
    what = file
      ? [`the attached ${name}`, `我附上的 ${name} `]
      : kind === "idea" || kind === "chat"
        ? [`this: “${name}”`, `「${name}」`]
        : [name, ` ${name} `];
  const t = zh()
    ? `用 ${REPO} 里的 film-anything 技能，把${what[1]}拍成一部${fc}。`
    : `Use the film-anything skill from ${REPO}. Make a ${fe}${/film|ad|trailer|documentary|short|story|sequence|podcast/.test(fe) ? "" : " film"} from ${what[0]}`.replace(
        / a (explainer|ad|animated|exploded)/,
        " an $1",
      ) + (zh() ? "" : ".");
  $("#prompt").textContent = t;
  $("#run").href =
    `https://flowith.io/canvas/claude-code/?utm_source=github&utm_medium=gallery&utm_campaign=film-anything&utm_content=yours-${kind}`;
}
// the first shot of what you dropped, filmed in this tab by the same page the command line uses
let turn = 0;
async function roll(what) {
  const n = ++turn,
    box = $("#first"),
    frame = box.querySelector("iframe");
  let thing = null;
  try {
    thing = await read(what);
  } catch {}
  if (n !== turn) return;
  if (!thing) {
    box.hidden = true;
    frame.removeAttribute("src");
    return;
  }
  const tall = innerWidth < 700;
  box.classList.toggle("tall", tall);
  box.hidden = false;
  const hear = (e) => {
    if (e.source !== frame.contentWindow) return;
    if (n !== turn) return removeEventListener("message", hear);
    if (e.data === "ready")
      frame.contentWindow.postMessage({ thing }, location.origin === "null" ? "*" : location.origin);
    if (e.data?.failed) box.hidden = true;
  };
  addEventListener("message", hear);
  frame.src = `first/first.html?n=${n}${tall ? "&form=tall" : ""}`;
}
const copy = async (b) => {
  try {
    await navigator.clipboard.writeText($("#prompt").textContent);
    if (b) {
      const s = b.innerHTML;
      b.textContent = zh() ? "已复制" : "Copied";
      setTimeout(() => (b.innerHTML = s), 1400);
    }
  } catch {}
};
$("#copy").onclick = (e) => copy(e.currentTarget);
$("#run").addEventListener("click", () => copy());
let wait;
$("#what").oninput = (e) => {
  clearTimeout(wait);
  const v = e.target.value.trim();
  if (!v) return ($("#order").hidden = true);
  wait = setTimeout(() => {
    order({ name: v });
    roll(v);
  }, 500);
};
$("#pick").onclick = () => $("#file").click();
const took = (f) => {
  if (!f) return;
  $("#what").value = f.name;
  order({ name: f.name, file: true });
  roll(f);
};
$("#file").onchange = (e) => took(e.target.files[0]);
for (const ev of ["dragenter", "dragover"])
  addEventListener(ev, (e) => {
    e.preventDefault();
    $("#slot").classList.add("over");
  });
for (const ev of ["dragleave", "drop"])
  addEventListener(ev, (e) => {
    e.preventDefault();
    $("#slot").classList.remove("over");
  });
addEventListener("drop", (e) => {
  took(e.dataTransfer.files[0]);
  $("#yours").scrollIntoView();
});
$("#lang").onclick = () => speak(zh() ? "en" : "zh");
let l;
try {
  l = localStorage.lang;
} catch {}
speak(new URLSearchParams(location.search).get("lang") || l || (/^zh/i.test(navigator.language) ? "zh" : "en"));
