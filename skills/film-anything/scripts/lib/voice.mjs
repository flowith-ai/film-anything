// film say: a narrator that runs on this computer (Kokoro, Apache-2.0). film words: when each word is spoken (Whisper, MIT).
import { existsSync, mkdirSync, writeFileSync, renameSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { need, run } from "./env.mjs";
const HOME = join(homedir(), ".cache/film-anything"),
  FILES = {
    "kokoro-v1.0.onnx":
      "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
    "voices-v1.0.bin": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
  };
async function fetchOnce(name, say) {
  const to = join(HOME, name);
  if (existsSync(to)) return to;
  mkdirSync(HOME, { recursive: true });
  say?.(`Getting ${name} once (kept in ~/.cache/film-anything)…`);
  const r = await fetch(FILES[name]);
  if (!r.ok) throw new Error(`Could not get ${name}: ${r.status}`);
  writeFileSync(to + ".part", Buffer.from(await r.arrayBuffer()));
  renameSync(to + ".part", to);
  return to;
}
export async function speak(text, out, { voice = "af_heart", speed = 1, lang, say } = {}) {
  const uv = need("uv"),
    m = await fetchOnce("kokoro-v1.0.onnx", say),
    v = await fetchOnce("voices-v1.0.bin", say);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const l =
    lang ||
    { a: "en-us", b: "en-gb", e: "es", f: "fr-fr", h: "hi", i: "it", j: "ja", p: "pt-br", z: "cmn" }[voice[0]] ||
    "en-us";
  const py =
    "import sys,json,soundfile as sf\nfrom kokoro_onnx import Kokoro\na=json.load(sys.stdin)\nk=Kokoro(a['m'],a['v'])\nw,r=k.create(a['t'],voice=a['voice'],speed=a['s'],lang=a['l'])\nsf.write(a['o'],w,r)\nprint(len(w)/r)";
  const { spawn } = await import("node:child_process");
  const p = spawn(
    uv,
    [
      "run",
      "-q",
      "--no-project",
      "--python",
      "3.12",
      "--with",
      "kokoro-onnx",
      "--with",
      "soundfile",
      "python",
      "-W",
      "ignore",
      "-c",
      py,
    ],
    { stdio: ["pipe", "pipe", "pipe"] },
  );
  let o = "",
    e = "";
  p.stdout.on("data", (d) => (o += d));
  p.stderr.on("data", (d) => (e += d));
  p.stdin.end(JSON.stringify({ m, v, t: text, voice, s: speed, l, o: resolve(out) }));
  const c = await new Promise((ok) => p.on("close", ok));
  if (c) throw new Error(`The voice stopped:\n${e.trim().split("\n").slice(-6).join("\n")}`);
  return { out, seconds: +(+o.trim().split("\n").at(-1)).toFixed(2) };
}
export async function words(file, { lang, model = "small" } = {}) {
  // FFmpeg decodes, so this does not depend on which audio library Whisper was built with
  const raw = join(tmpdir(), `film-words-${process.pid}.s16`);
  await run(need("ffmpeg"), [
    "-y",
    "-loglevel",
    "error",
    "-i",
    file,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "16000",
    "-f",
    "s16le",
    raw,
  ]);
  const py =
    "import sys,json,numpy as n\nfrom faster_whisper import WhisperModel\na=n.fromfile(sys.argv[1],dtype='<i2').astype('float32')/32768\nm=WhisperModel(sys.argv[2],compute_type='int8')\ns,i=m.transcribe(a,word_timestamps=True,language=sys.argv[3] or None)\nprint(json.dumps({'language':i.language,'words':[{'text':w.word.strip(),'from':round(float(w.start),3),'to':round(float(w.end),3)} for q in s for w in q.words]},ensure_ascii=False))";
  try {
    const { text } = await run(need("uv"), [
      "run",
      "-q",
      "--no-project",
      "--python",
      "3.12",
      "--with",
      "faster-whisper",
      "--with",
      "numpy",
      "python",
      "-W",
      "ignore",
      "-c",
      py,
      raw,
      model,
      lang || "",
    ]);
    return JSON.parse(text.trim().split("\n").at(-1));
  } finally {
    rmSync(raw, { force: true });
  }
}
