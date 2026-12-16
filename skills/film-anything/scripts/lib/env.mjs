// What this machine has: Chrome, FFmpeg, Blender, uv, a GPU. Looks, never installs.
import { spawnSync, spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir, platform, cpus, totalmem } from "node:os";
import { join } from "node:path";

const isMac = platform() === "darwin",
  isWin = platform() === "win32";
const cache = new Map();

export function which(name) {
  const r = spawnSync(isWin ? "where" : "which", [name], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}
const first = (list) => list.find((p) => p && existsSync(p)) || null;

function chromeIn(dir) {
  // ~/.cache/puppeteer and ~/.cache/ms-playwright keep browsers a few folders down
  if (!existsSync(dir)) return null;
  const names = new Set([
    "chrome",
    "chrome.exe",
    "chrome-headless-shell",
    "chrome-headless-shell.exe",
    "headless_shell",
    "Google Chrome for Testing",
  ]);
  const walk = (d, depth) => {
    if (depth > 7) return null;
    let list;
    try {
      list = readdirSync(d, { withFileTypes: true });
    } catch {
      return null;
    }
    for (const e of list) if (!e.isDirectory() && names.has(e.name)) return join(d, e.name);
    for (const e of list)
      if (e.isDirectory()) {
        const hit = walk(join(d, e.name), depth + 1);
        if (hit) return hit;
      }
    return null;
  };
  return walk(dir, 0);
}

export function find(tool) {
  if (cache.has(tool)) return cache.get(tool);
  let p = null;
  if (tool === "chrome") {
    p =
      first([process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH]) ||
      (isMac &&
        first([
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          join(homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
          "/Applications/Chromium.app/Contents/MacOS/Chromium",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        ])) ||
      (isWin &&
        first(
          [process.env["PROGRAMFILES"], process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
            .filter(Boolean)
            .map((d) => join(d, "Google/Chrome/Application/chrome.exe")),
        )) ||
      which("google-chrome-stable") ||
      which("google-chrome") ||
      which("chromium") ||
      which("chromium-browser") ||
      which("chrome-headless-shell") ||
      chromeIn(join(homedir(), ".cache/puppeteer")) ||
      chromeIn(join(homedir(), ".cache/ms-playwright")) ||
      chromeIn(join(homedir(), "Library/Caches/ms-playwright"));
  } else if (tool === "blender") {
    p =
      first([process.env.BLENDER_PATH, isMac && "/Applications/Blender.app/Contents/MacOS/Blender"]) ||
      which("blender");
  } else {
    p = first([process.env[tool.toUpperCase() + "_PATH"]]) || which(tool);
  }
  cache.set(tool, p);
  return p;
}

const HOW = {
  chrome:
    "Install Google Chrome, or run: npx -y @puppeteer/browsers install chrome-headless-shell@stable --path ~/.cache/puppeteer",
  ffmpeg: "Install FFmpeg: brew install ffmpeg · apt install ffmpeg · winget install ffmpeg",
  ffprobe: "ffprobe comes with FFmpeg: brew install ffmpeg · apt install ffmpeg · winget install ffmpeg",
  blender: "Install Blender from https://www.blender.org/download/ (or set BLENDER_PATH)",
  uv: "Install uv: curl -LsSf https://astral.sh/uv/install.sh | sh",
};
export function need(tool) {
  const p = find(tool);
  if (!p)
    throw new Error(
      `${tool} is not on this machine.\n  ${HOW[tool] || ""}\n  Or film it on Flowith, where it is already set up: https://flowith.io/canvas/claude-code?utm_source=github&utm_medium=cli&utm_campaign=film-anything&utm_content=${tool}`,
    );
  return p;
}

export function version(tool) {
  const p = find(tool);
  if (!p) return null;
  const r = spawnSync(p, [tool === "ffmpeg" || tool === "ffprobe" ? "-version" : "--version"], {
    encoding: "utf8",
    timeout: 20000,
  });
  return ((r.stdout || r.stderr || "").split("\n")[0].match(/\d+(\.\d+)+/) || [""])[0];
}

export function machine() {
  const m = {
    os: `${platform()} ${process.arch}`,
    cores: cpus().length,
    memory: Math.round(totalmem() / 2 ** 30),
    cpu: cpus()[0]?.model?.trim() || "",
  };
  const n = spawnSync("nvidia-smi", ["--query-gpu=name,memory.total", "--format=csv,noheader"], { encoding: "utf8" });
  if (n.status === 0 && n.stdout.trim()) m.gpu = n.stdout.trim().split("\n")[0];
  else if (isMac && process.arch === "arm64") m.gpu = `${m.cpu} (built in, Metal)`;
  else m.gpu = null;
  return m;
}

export function run(cmd, args, opts = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts });
    const out = [],
      err = [];
    p.stdout?.on("data", (d) => out.push(d));
    p.stderr?.on("data", (d) => err.push(d));
    p.on("error", rej);
    p.on("close", (code) => {
      const o = Buffer.concat(out),
        e = Buffer.concat(err).toString();
      code === 0 || opts.ok
        ? res({ code, out: o, text: o.toString(), err: e })
        : rej(
            new Error(
              `${cmd.split(/[\\/]/).pop()} stopped (exit ${code})\n${(e || o.toString()).trim().split("\n").slice(-12).join("\n")}`,
            ),
          );
    });
  });
}

export async function probe(file) {
  const { text } = await run(need("ffprobe"), ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]);
  const d = JSON.parse(text),
    v = d.streams.find((s) => s.codec_type === "video"),
    a = d.streams.find((s) => s.codec_type === "audio");
  const rate = (s) => {
    const [n, m] = (s || "0/1").split("/").map(Number);
    return m ? n / m : 0;
  };
  const rot = Math.abs(+(v?.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? v?.tags?.rotate ?? 0));
  const turned = rot === 90 || rot === 270;
  return {
    seconds: +(d.format.duration || v?.duration || a?.duration || 0),
    bytes: +d.format.size,
    format: d.format.format_name,
    tags: d.format.tags || {},
    video: v && {
      width: turned ? v.height : v.width,
      height: turned ? v.width : v.height,
      fps: rate(v.avg_frame_rate) || rate(v.r_frame_rate),
      codec: v.codec_name,
      frames: +v.nb_frames || null,
    },
    audio: a && { codec: a.codec_name, rate: +a.sample_rate, channels: a.channels },
  };
}
