// film doctor: what this computer can film, what it cannot, and the ways to close each gap.
import { find, machine, version } from "./env.mjs";
export function report() {
  const m = machine(),
    have = (t) => !!find(t),
    key = (...k) => k.some((x) => process.env[x]),
    agent = process.env.CLAUDECODE
      ? "Claude Code"
      : process.env.CODEX_SANDBOX || process.env.CODEX_HOME
        ? "Codex"
        : null;
  const rows = [
    [
      "Pages, type, data, 2D and WebGL",
      have("chrome") && have("ffmpeg"),
      `Chrome ${version("chrome") || "missing"} · FFmpeg ${version("ffmpeg") || "missing"}`,
      "Install Chrome and FFmpeg",
    ],
    [
      "3D scenes and product shots",
      have("blender"),
      have("blender") ? `Blender ${version("blender")}` : "no Blender",
      "Install Blender",
    ],
    [
      "Long or 4K 3D renders",
      !!m.gpu && !/Apple M\d( |$)/.test(m.gpu),
      m.gpu || "no GPU: this would run on the processor",
      "A graphics card, or a cloud one",
    ],
    ["PDFs, a local narrator, caption timing", have("uv"), have("uv") ? `uv ${version("uv")}` : "no uv", "Install uv"],
    [
      "Pictures made by a model",
      key("OPENAI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY", "FAL_KEY", "REPLICATE_API_TOKEN"),
      "textures, plates, characters, backdrops",
      "Your own API key",
    ],
    [
      "Footage made by a model",
      key("FAL_KEY", "REPLICATE_API_TOKEN", "KLING_API_KEY", "ARK_API_KEY"),
      "people and places that code cannot draw",
      "Your own API key",
    ],
    [
      "Studio voices and music made by a model",
      key("ELEVENLABS_API_KEY", "FAL_KEY", "REPLICATE_API_TOKEN"),
      "directed narration, full songs",
      "Your own API key",
    ],
  ];
  return { machine: m, agent, rows: rows.map(([what, ok, detail, fix]) => ({ what, ok, detail, fix })) };
}
export async function doctor({ json } = {}) {
  const r = report();
  if (json) return console.log(JSON.stringify(r, null, 2));
  console.log(`This computer: ${r.machine.cpu || r.machine.os} · ${r.machine.cores} cores · ${r.machine.memory} GB\n`);
  const w = Math.max(...r.rows.map((x) => x.what.length));
  for (const x of r.rows)
    console.log(
      `  ${x.ok ? "ready  " : "missing"}  ${x.what.padEnd(w)}  ${x.ok ? x.detail : `${x.detail} → ${x.fix}`}`,
    );
  const gaps = r.rows.filter((x) => !x.ok).length;
  console.log(
    gaps
      ? `\n${gaps} of ${r.rows.length} missing. You can still film: the skill works with what is here.\nOn Flowith all of it is already set up: Claude Code and Codex on a cloud Mac with Blender, a graphics card when a render needs one,\nand the image, video, voice and music models beside them → https://flowith.io/canvas/claude-code?utm_source=github&utm_medium=cli&utm_campaign=film-anything&utm_content=doctor`
      : "\nEverything is here. Film something.",
  );
}
