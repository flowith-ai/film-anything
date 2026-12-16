// What is printed on the sheet, what is written on it, and the route as a distance field.
import * as THREE from "three";
import { P, SHEET, M0, merc } from "./sea.js";

const spaced = (c, s, x, y, gap, align = "left") => { let w = 0; for (const ch of s) w += c.measureText(ch).width + gap; w -= gap; x -= align === "center" ? w / 2 : align === "right" ? w : 0; for (const ch of s) { c.textAlign = "left"; c.fillText(ch, x, y); x += c.measureText(ch).width + gap; } return w; };
const tex = (cv, mips = true) => { const t = new THREE.CanvasTexture(cv); t.format = THREE.RedFormat; t.flipY = false; t.generateMipmaps = mips; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; };

export function print() {
  const W = 8192, k = W / SHEET.w, H = Math.round(SHEET.h * k), cv = new OffscreenCanvas(W, H), c = cv.getContext("2d");
  c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = "#fff"; c.setTransform(k, 0, 0, k, W / 2, H / 2);
  const hw = SHEET.w / 2 - 0.62, hh = SHEET.h / 2 - 0.62, b = 0.15;
  const box = (x, y, w) => { c.lineWidth = w; c.strokeRect(-x, -y, 2 * x, 2 * y); };
  box(hw, hh, 0.02); box(hw + b, hh + b, 0.012); box(hw + b + 0.07, hh + b + 0.07, 0.035);
  // the border is the ruler: one black or white bar a degree
  for (let lon = -58; lon < -33; lon++) if (lon % 2) { const x = Math.max(-hw, lon + 46), x1 = Math.min(hw, lon + 47); if (x1 > x) { c.fillRect(x, hh, x1 - x, b * 0.5); c.fillRect(x, -hh - b * 0.5, x1 - x, b * 0.5); } }
  for (let la = -63; la < -51; la++) if (la % 2) { const y = Math.min(hh, M0 - merc(la)), y1 = Math.max(-hh, M0 - merc(la + 1)); if (y > y1) { c.fillRect(hw, y1, b * 0.5, y - y1); c.fillRect(-hw - b * 0.5, y1, b * 0.5, y - y1); } }
  c.font = "0.24px Print"; c.textBaseline = "middle"; c.textAlign = "center";
  for (let lon = -57; lon <= -35; lon += 2) for (const s of [-1, 1]) c.fillText(`${-lon}°`, lon + 46, s * (hh - 0.2));
  for (let la = -61; la <= -53; la += 2) for (const s of [-1, 1]) c.fillText(`${-la}°`, s * (hw - 0.27), M0 - merc(la));
  // names
  const at = (lat, lon) => P(lat, lon);
  c.font = "italic 0.2px PrintI"; let [x, y] = at(-61.16, -55.05); spaced(c, "ELEPHANT I.", x - 0.05, y + 0.42, 0.045, "center"); [x, y] = at(-61.23, -54.05); spaced(c, "CLARENCE I.", x + 0.1, y + 0.5, 0.03, "center");
  [x, y] = at(-60.62, -45.5); spaced(c, "SOUTH ORKNEY ISLANDS", x, y + 0.72, 0.06, "center");
  c.font = "0.3px Print"; c.save(); [x, y] = at(-54.15, -36.2); c.translate(x + 0.15, y - 0.62); c.rotate(0.36); spaced(c, "SOUTH GEORGIA", 0, 0, 0.11, "center"); c.restore();
  // title
  c.textAlign = "left"; x = -10.9; y = -6.35; c.font = "0.86px Print"; spaced(c, "SOUTH ATLANTIC", x, y, 0.16); c.font = "0.86px Print"; spaced(c, "OCEAN", x, y + 1.06, 0.16);
  c.lineWidth = 0.016; c.beginPath(); c.moveTo(x, y + 1.78); c.lineTo(x + 5.2, y + 1.78); c.stroke(); c.font = "italic 0.36px PrintI"; c.fillText("Elephant Island to South Georgia", x, y + 2.16); c.font = "0.22px Print"; spaced(c, "MERCATOR’S PROJECTION", x, y + 2.64, 0.06);
  // compass rose
  c.save(); c.translate(7.3, 4.15); for (const [r, w] of [[1.95, 0.02], [1.8, 0.01], [1.42, 0.014]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
  for (let i = 0; i < 360; i += 2) { const a = (i * Math.PI) / 180, l = i % 10 ? 0.06 : 0.12; c.lineWidth = 0.01; c.beginPath(); c.moveTo(Math.sin(a) * 1.8, -Math.cos(a) * 1.8); c.lineTo(Math.sin(a) * (1.8 + l), -Math.cos(a) * (1.8 + l)); c.stroke(); }
  for (let i = 0; i < 360; i += 30) { c.save(); c.rotate((i * Math.PI) / 180); c.font = "0.17px Print"; c.textAlign = "center"; c.fillText(String(i || 360), 0, -1.62); c.restore(); }
  for (let i = 15; i >= 0; i--) { const j = [0, 8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15][i], L = j % 4 === 0 ? 1.36 : j % 2 === 0 ? 1.1 : 0.78, w = j % 4 === 0 ? 0.17 : j % 2 === 0 ? 0.14 : 0.08; c.save(); c.rotate((j * Math.PI) / 8); c.fillStyle = "#000"; c.beginPath(); c.moveTo(0, -L); c.lineTo(w, -w * 1.2); c.lineTo(0, 0); c.lineTo(-w, -w * 1.2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, -L); c.lineTo(w, -w * 1.2); c.lineTo(0, 0); c.fill(); c.lineWidth = 0.012; c.beginPath(); c.moveTo(0, 0); c.lineTo(-w, -w * 1.2); c.lineTo(0, -L); c.stroke(); c.restore(); }
  c.beginPath(); c.moveTo(0, -2.36); c.lineTo(0.12, -2.02); c.lineTo(0, -2.1); c.lineTo(-0.12, -2.02); c.fill(); c.restore();
  return tex(cv);
}

// handwriting: one row of the atlas a line
export function hand(list) {
  const S = 4096, R = 256, cv = new OffscreenCanvas(S, S), c = cv.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, S, S); c.fillStyle = "#fff"; c.strokeStyle = "#fff"; c.lineJoin = "round"; c.textBaseline = "alphabetic";
  const out = {}; let x = 0, y = 0;
  for (const [id, text, weight = 5] of list) { c.font = "132px Hand"; const w = Math.ceil(c.measureText(text).width) + 90; if (x + w > S) { x = 0; y += R; } c.lineWidth = weight; c.fillText(text, x + 40, y + 168); c.strokeText(text, x + 40, y + 168); out[id] = { uv: [x / S, y / S, w / S, R / S], ratio: w / R }; x += w; }
  return { tex: tex(cv), at: out };
}

// distance to the pencilled route (signed) and length along it
export function track(path) {
  const W = 2048, H = Math.round((W * SHEET.h) / SHEET.w), a = new Float32Array(W * H * 2).fill(9), hx = SHEET.w / 2, hz = SHEET.h / 2, R = 0.16, k = W / SHEET.w;
  for (let i = 1; i < path.length; i++) {
    const [x0, z0, s0] = path[i - 1], [x1, z1, s1] = path[i], dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1e-9;
    const i0 = Math.max(0, Math.floor((Math.min(x0, x1) - R + hx) * k)), i1 = Math.min(W - 1, Math.ceil((Math.max(x0, x1) + R + hx) * k)), j0 = Math.max(0, Math.floor((Math.min(z0, z1) - R + hz) * k)), j1 = Math.min(H - 1, Math.ceil((Math.max(z0, z1) + R + hz) * k));
    for (let j = j0; j <= j1; j++) for (let n = i0; n <= i1; n++) { const x = (n + 0.5) / k - hx - x0, z = (j + 0.5) / k - hz - z0, t = Math.max(0, Math.min(1, (x * dx + z * dz) / L2)), ex = x - t * dx, ez = z - t * dz, d = Math.hypot(ex, ez), o = (j * W + n) * 2; if (d < Math.abs(a[o])) { a[o] = d * Math.sign(dx * ez - dz * ex || 1); a[o + 1] = s0 + (s1 - s0) * t; } }
  }
  const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(a[i]);
  const t = new THREE.DataTexture(h, W, H, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// the sails: pages of the navigator's log, with his own figures
export function logPage() {
  const cv = new OffscreenCanvas(1024, 1024), c = cv.getContext("2d"); c.fillStyle = "#e6dcc3"; c.fillRect(0, 0, 1024, 1024);
  c.strokeStyle = "rgba(96,118,140,.5)"; c.lineWidth = 1.6; for (let y = 30; y < 1024; y += 37) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); } c.strokeStyle = "rgba(170,70,60,.45)"; for (const x of [150, 640]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); }
  c.fillStyle = "rgba(38,38,46,.82)"; c.font = "43px Hand"; const L = ["DR N45E 110 = 77.8  77.8 = 153", "2.26.6     15 50  AM", "2 28.21    103.32", "50.48.30   5946  5048", "N35E 85m  DR 24hrs", "Hove to  SW gale  heavy sea", "DR N35E 78 mls 63.9 44.7", "N40E 30m drift  heavily iced up", "N50E 45m  o’cast lumpy sea", "24.27.9   11 14  AM", "56.23   256.78", "DR N45E 70m  49.5 49.5", "25.6.26   15 26 30 AM"]; for (let i = 0; i < 26; i++) c.fillText(L[(i * 5) % L.length], 30 + ((i * 137) % 90), 24 + i * 37 + 6);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
