// Drives Chrome directly over its debugging protocol: no Puppeteer, no Playwright, nothing to install.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import {
  createReadStream,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { need } from "./env.mjs";

const CLOCK = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "clock.js"), "utf8");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".wasm": "application/wasm",
  ".hdr": "application/octet-stream",
};

// Serves one folder on this machine only, so modules, fetch and textures work as they do on the web.
export function serve(root) {
  const base = resolve(root),
    used = new Set();
  const server = createServer((q, r) => {
    const p = resolve(join(base, decodeURIComponent(new URL(q.url, "http://x").pathname)));
    if ((p !== base && !p.startsWith(base + sep)) || !existsSync(p) || !statSync(p).isFile()) {
      if (p.startsWith(base + sep) && !existsSync(p)) used.add(p); // asked for and not there yet
      r.writeHead(404).end();
      return;
    }
    used.add(p);
    const size = statSync(p).size,
      range = q.headers.range?.match(/bytes=(\d*)-(\d*)/),
      head = {
        "content-type": MIME[extname(p).toLowerCase()] || "application/octet-stream",
        "accept-ranges": "bytes",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      };
    if (range) {
      const a = range[1] ? +range[1] : Math.max(0, size - +range[2]),
        b = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
      r.writeHead(206, { ...head, "content-range": `bytes ${a}-${b}/${size}`, "content-length": b - a + 1 });
      createReadStream(p, { start: a, end: b }).pipe(r);
    } else {
      r.writeHead(200, { ...head, "content-length": size });
      createReadStream(p).pipe(r);
    }
  });
  return new Promise((ok) =>
    server.listen(0, "127.0.0.1", () =>
      ok({
        url: `http://127.0.0.1:${server.address().port}`,
        used,
        close: () => {
          server.closeAllConnections?.();
          server.close();
        },
      }),
    ),
  );
}

export async function chrome() {
  const bin = need("chrome"),
    profile = mkdtempSync(join(tmpdir(), "film-chrome-")),
    mac = process.platform === "darwin",
    // On Linux with an NVIDIA card, Chrome's own choice falls back to the processor. EGL gets the card.
    nvidia = process.platform === "linux" && existsSync("/dev/nvidia0"),
    bare = !!process.env.FILM_SOFTWARE; // draw as a computer with no graphics card would
  const p = spawn(
    bin,
    [
      ...(/headless.shell/.test(bin) ? [] : ["--headless=new"]),
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      ...(bare
        ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
        : mac
          ? ["--use-angle=metal"]
          : nvidia
            ? ["--use-gl=angle", "--use-angle=gl-egl"]
            : ["--use-angle=default", "--enable-unsafe-swiftshader"]),
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--enable-unsafe-webgpu",
      "--hide-scrollbars",
      "--mute-audio",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--disable-sync",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--force-color-profile=srgb",
      "--font-render-hinting=none",
      "--autoplay-policy=no-user-gesture-required",
      ...(process.getuid?.() === 0 || process.env.CI || process.env.FILM_NO_SANDBOX ? ["--no-sandbox"] : []),
      ...(process.platform === "linux" ? ["--disable-dev-shm-usage"] : []),
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const kill = () => {
    try {
      p.kill("SIGKILL");
      // its drawing process can outlive it by seconds and would keep us waiting on these
      for (const s of p.stdio) s?.destroy();
      p.unref();
    } catch {}
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
    } catch {}
  };
  process.once("exit", kill);
  const ws = new WebSocket(
    await new Promise((ok, no) => {
      let t = "";
      const stop = setTimeout(() => no(new Error("Chrome did not start in 60 s")), 60000);
      p.stderr.on("data", (d) => {
        t += d;
        const m = t.match(/ws:\/\/[^\s]+/);
        if (m) {
          clearTimeout(stop);
          ok(m[0]);
        }
      });
      p.on("exit", (c) => no(new Error(`Chrome stopped (exit ${c})\n${t.slice(-600)}`)));
    }),
  );
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = () => no(new Error("Could not talk to Chrome"));
  });
  let seq = 0;
  const waiting = new Map(),
    ears = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      m.error ? w?.no(new Error(`${w.method}: ${m.error.message}`)) : w?.ok(m.result);
    } else ears.forEach((f) => f(m));
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, no) => {
      const id = ++seq;
      waiting.set(id, { ok, no, method });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  async function page({ width, height, scale = 1, film = null, clear = false }) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank", newWindow: true, width, height }),
      { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }),
      S = (m, q) => send(m, q, sessionId),
      log = [];
    ears.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === "Runtime.consoleAPICalled" && /error|warn/.test(m.params.type))
        log.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
      if (m.method === "Runtime.exceptionThrown")
        log.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (
        m.method === "Network.responseReceived" &&
        m.params.response.status >= 400 &&
        !/favicon/.test(m.params.response.url)
      )
        log.push(`${m.params.response.status} ${m.params.response.url}`);
      if (m.method === "Network.loadingFailed" && !m.params.canceled && m.params.type !== "Ping")
        log.push(`failed to load (${m.params.errorText})`);
    });
    await Promise.all([
      S("Runtime.enable"),
      S("Page.enable"),
      S("Network.enable"),
      S("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false }),
    ]);
    if (clear) await S("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
    if (film)
      await S("Page.addScriptToEvaluateOnNewDocument", {
        source: `window.__FILM__=${JSON.stringify(film)};\n${CLOCK}`,
      });
    const js = async (expression) => {
      const r = await S("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails)
        throw new Error(
          `The page stopped: ${(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).split("\n").slice(0, 4).join("\n")}${log.length ? "\n" + log.slice(-6).join("\n") : ""}`,
        );
      return r.result.value;
    };
    return {
      log,
      js,
      async go(url, wait = 60000) {
        const loaded = new Promise((ok) => {
          const f = (m) => {
            if (m.sessionId === sessionId && m.method === "Page.loadEventFired") {
              ears.delete(f);
              ok();
            }
          };
          ears.add(f);
        });
        const r = await S("Page.navigate", { url });
        if (r.errorText) throw new Error(`Could not open ${url}: ${r.errorText}`);
        let stop;
        await Promise.race([loaded, new Promise((ok) => (stop = setTimeout(ok, wait)))]);
        clearTimeout(stop);
      },
      shot: async (o = {}) =>
        Buffer.from(
          (
            await S("Page.captureScreenshot", {
              format: o.format || "png",
              quality: o.quality,
              optimizeForSpeed: true,
              fromSurface: true,
              captureBeyondViewport: !!o.clip,
              clip: o.clip,
            })
          ).data,
          "base64",
        ),
      size: (w, h) =>
        S("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: scale, mobile: false }),
      close: () => send("Target.closeTarget", { targetId }).catch(() => {}),
    };
  }
  return {
    page,
    close: () => {
      process.off("exit", kill);
      try {
        ws.close();
      } catch {}
      kill();
    },
  };
}

export async function screenshot(url, out, { width = 1440, height = 900, scale = 1, full = false, wait = 400 } = {}) {
  const c = await chrome();
  try {
    const p = await c.page({ width, height, scale });
    await p.go(url, 30000);
    await new Promise((r) => setTimeout(r, wait));
    let clip;
    if (full) {
      const h = Math.min(
        await p.js("Math.max(document.body?.scrollHeight||0,document.documentElement.scrollHeight)"),
        8000,
      );
      clip = { x: 0, y: 0, width, height: h, scale: 1 };
    }
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(
      out,
      await p.shot({
        clip,
        format: /\.jpe?g$/.test(out) ? "jpeg" : "png",
        quality: /\.jpe?g$/.test(out) ? 90 : undefined,
      }),
    );
    return out;
  } finally {
    c.close();
  }
}
