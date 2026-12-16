import * as THREE from "three";
import { lens } from "./lens.js";
import { U, P, SHEET, sheet, sky, seaAt, weather, NLAB, NDOT, D2R } from "./sea.js";
import { boat as makeBoat } from "./boat.js";
import { scenario } from "./film-plan.js";
import { print, hand, track, logPage } from "./chart.js";

const { lerp, clamp, at, keys, mix } = film, V = (x, y, z) => new THREE.Vector3(x, y, z);
const font = async (n, f) => { const x = new FontFace(n, `url(fonts/${f})`); document.fonts.add(await x.load()); };
await Promise.all([font("Print", "OldStandard-Regular.ttf"), font("PrintI", "OldStandard-Italic.ttf"), font("Hand", "LaBelleAurore.ttf")]);

/* ---------- route ---------- */
const PTS = await (await fetch("source/points.json")).json(), XY = PTS.map((p) => P(p.lat, p.lon));
// index: 0 = 24 April … 14 = 8 May, 15 = 10 May. Sun sights, from the log: 26 and 29 April, 3, 4 and 7 May.
const SUN = new Set([2, 5, 9, 10, 13]);
const fine = []; for (let i = 1; i <= 14; i++) { const [a, b] = XY[i - 1], [c, d] = XY[i], L = Math.hypot(c - a, d - b), n = Math.ceil(L / 0.015); for (let k = 0; k < n; k++) fine.push([lerp(a, c, k / n), lerp(b, d, k / n)]); } fine.push(XY[14]);
const path = fine.map((_, i) => { const w = Math.min(4, i, fine.length - 1 - i); let x = 0, z = 0; for (let k = -w; k <= w; k++) { x += fine[i + k][0]; z += fine[i + k][1]; } return [x / (2 * w + 1), z / (2 * w + 1), 0]; });
for (let i = 1; i < path.length; i++) path[i][2] = path[i - 1][2] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
const S = XY.slice(0, 15).map(([x, z]) => path.reduce((b, p) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < b[0] ? [d, p[2]] : b; }, [9, 0])[1]); S[3] = S[2];
const onPath = (s) => { s = clamp(s, 0, path.at(-1)[2]); let lo = 0, hi = path.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; path[m][2] <= s ? (lo = m) : (hi = m); } const k = (s - path[lo][2]) / Math.max(1e-6, path[hi][2] - path[lo][2]); return [lerp(path[lo][0], path[hi][0], k), lerp(path[lo][1], path[hi][1], k)]; };
const dayS = (d) => { const i = clamp(Math.floor(d), 0, 13), k = clamp(d - i); return lerp(S[i], S[i + 1], k); };
const heading = (s) => { const a = onPath(s - 0.42), b = onPath(s + 0.42); return Math.atan2(b[1] - a[1], b[0] - a[0]); };

/* ---------- world ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(devicePixelRatio); renderer.setSize(film.width, film.height); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, film.width / film.height, 0.05, 120);
const img = (u) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; });
const dem = async (n, w, h, W, E, SS, N) => { const b = new Uint16Array(await (await fetch(`data/${n}.f16`)).arrayBuffer()), t = new THREE.DataTexture(b, w, h, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; const a = P(N, W), c = P(SS, E); return [t, new THREE.Vector4(a[0], a[1], c[0], c[1])]; };
[[U.tSG.value, U.bSG.value], [U.tEI.value, U.bEI.value], [U.tSO.value, U.bSO.value], U.tCrumple.value, U.tGrain.value, U.tFrost.value] = await Promise.all([dem("sg", 2048, 1592, -38.5, -35.3, -55.15, -53.7), dem("ei", 1536, 1160, -55.8, -53.6, -61.6, -60.8), dem("so", 1024, 544, -46.9, -44.2, -61, -60.3), img("data/crumple.png"), img("data/grain.png"), img("data/frost.png")]);
U.tChart.value = print(); U.tTrack.value = track(path);

const WORDS = [
  ["six", "Six men in a 22-foot open boat"], ["far", "1,578 km to South Georgia", 3], ["men", "24 April 1916"],
  ["guess", "Under cloud, every noon is a guess"], ["sun1", "26 April. The sun!"], ["hove", "27 April. Hove to, going nowhere"],
  ["iced", "1 May. “Heavily iced up”"], ["dry", "3 May. “Able to reduce some parts"], ["dry2", "of our clothing from wet to damp”"],
  ["line", "Midnight, 5 May. “A line of clear sky”"], ["w1", "“not a rift in the clouds"], ["w2", "but the white crest of"], ["w3", "an enormous wave”"],
  ["here", "Noon, 8 May. By the log"], ["here2", "they are on this mountain"], ["was", "The boat was here, 20 miles back"], ["ashore", "10 May. Ashore"], ["end1", "16 days"], ["end2", "The sun on five"],
];
const H = hand(WORDS); U.tLab.value = H.tex;
const art = logPage(), paper = sheet(), B = makeBoat(art); scene.add(sky(), paper, B.group);
const table = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), weather(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.62 }), { frag: "vec2 q = vO.xz; float id = floor(q.y / 2.3), sm = smoothstep(.0, .02, abs(fract(q.y / 2.3) - .004)); float a = texture2D(tGrain, vec2(q.x * .03 + id * .37, q.y * .42)).b, b2 = texture2D(tGrain, vec2(q.x * .11 + id * .2, q.y * 1.9)).r; diffuseColor.rgb = mix(vec3(.028, .017, .011), vec3(.085, .05, .03), a * .8 + b2 * .3) * mix(.25, 1., sm);" }));
table.receiveShadow = true; scene.add(table);

const lamp = (color) => { const l = new THREE.DirectionalLight(color, 1); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.camera.near = 0.5; l.shadow.camera.far = 60; scene.add(l, l.target); return l; };
const key = lamp("#ffffff"), dome = lamp("#ffffff"), hemi = new THREE.HemisphereLight("#ffffff", "#8a7a5c", 0.4); scene.add(hemi);
const cloud = new THREE.DirectionalLight("#ffffff", 1); scene.add(cloud, cloud.target); // the bright side of an overcast sky: gives the paper its form
U.uDot.value = Array.from({ length: NDOT }, () => new THREE.Vector4()); for (const k of ["uLabP", "uLabUV", "uLabA"]) U[k].value = Array.from({ length: NLAB }, () => new THREE.Vector4()); U.uLabR.value = Array.from({ length: NLAB }, () => new THREE.Vector2(1, 0));

/* ---------- the film: everything that is true at second t ---------- */
const plan = scenario({ XY, S, SUN, dayS, onPath, heading, seaAt, H, V: THREE.Vector3, P });
const tmp = V(0, 0, 0);
let NOW = null;
const move = (t) => {
  const s = (NOW = plan(t));
  U.uT.value = s.sea; U.uSwell.value = s.swell; U.uChop.value = s.chop; U.uCrumple.value = s.crumple; U.uDemH.value = s.relief; U.uFoam.value = s.foam; U.uThin.value = s.thin; U.uWhite.value = s.white; U.uSalt.value = s.salt; U.uWet.value = s.wet;
  const g = s.wave; g && g.H > 0 ? (U.uWv.value.set(g.at, g.H, g.lean, g.W), U.uWd.value.set(g.dx, g.dz, g.ox, g.oz)) : U.uWv.value.set(-99, 0, 0.8, 1);
  s.calm ? U.uCalm.value.set(s.calm.x, s.calm.z, s.calm.r, s.calm.w) : U.uCalm.value.set(0, 0, 1, 0);
  // boat
  const L = s.boatS, [bx, bz] = s.boat, hd = s.head, c = Math.cos(hd), n = Math.sin(hd), q = (f, r) => seaAt(bx + c * f * L - n * r * L, bz + n * f * L + c * r * L, s), b0 = q(0, 0), bow = q(0.4, 0), st = q(-0.4, 0), pt = q(0, -0.22), sb = q(0, 0.22);
  const fwd = V(...bow).sub(tmp.set(...st)).normalize(), side = V(...sb).sub(tmp.set(...pt)).normalize(), up = V(0, 0, 0).crossVectors(side, fwd).normalize().lerp(V(0, 1, 0), 0.25).normalize(), z = V(0, 0, 0).crossVectors(fwd, up).normalize();
  B.group.matrixAutoUpdate = false; B.group.matrix.makeBasis(fwd, V(0, 0, 0).crossVectors(z, fwd), z).multiply(new THREE.Matrix4().makeRotationX(s.heel)).scale(tmp.set(L, L, L)).setPosition((b0[0] * 2 + bow[0] + st[0]) / 4, (b0[1] * 2 + bow[1] + st[1]) / 4 + s.ride * L, (b0[2] * 2 + bow[2] + st[2]) / 4);
  B.group.visible = s.boatOn; B.set(s); U.uBoat.value.set(bx, bz, c, n); U.uBoatS.value = s.boatOn ? L : 1e-3; s.boatPos = V(0, 0, 0).setFromMatrixPosition(B.group.matrix);
  // pencil
  U.uS.value = s.line; U.uLineW.value = s.lineW; U.uDotK.value = s.dotK; s.dots.forEach((d, i) => U.uDot.value[i].set(...d)); s.ring ? U.uRing.value.set(...s.ring) : U.uRing.value.set(0, 0, 1, 0); U.uRingK.value.set(...(s.ringK || [1, 1]));
  for (let i = 0; i < NLAB; i++) { const l = s.labels[i]; if (!l || l.a <= 0) { U.uLabA.value[i].set(0, 0, 0, 0); continue; } const h = H.at[l.id]; U.uLabP.value[i].set(l.x, l.z, l.size * h.ratio, l.size * (l.tall || 1)); U.uLabR.value[i].set(Math.cos(l.rot), Math.sin(l.rot)); U.uLabUV.value[i].set(...h.uv); U.uLabA.value[i].set(l.a, l.show, l.salt ? 1 : 0, 0); }
  U.uIce.value.set(...s.iceOn);
  // light and air
  const R = s.reach, f = s.focus, el = s.sun.el * D2R, az = s.sun.az * D2R;
  key.color.set(s.sun.color); key.intensity = s.sun.power; key.target.position.set(f[0], 0, f[1]); key.position.set(f[0] + Math.sin(az) * Math.cos(el) * 26, Math.sin(el) * 26, f[1] - Math.cos(az) * Math.cos(el) * 26); key.target.updateMatrixWorld();
  dome.color.set(s.dome.color); dome.intensity = s.dome.power; dome.target.position.set(f[0], 0, f[1]); dome.position.set(f[0], 20, f[1]); dome.target.updateMatrixWorld(); hemi.intensity = s.hemi; hemi.color.set(s.dome.color);
  for (const l of [key, dome]) { const k = l.shadow.camera; if (k.right !== R) { k.left = -R; k.right = R; k.top = R; k.bottom = -R; k.updateProjectionMatrix(); } }
  { const e = s.cloud.el * D2R, a = s.cloud.az * D2R; cloud.color.set(s.cloud.color); cloud.intensity = s.cloud.power; cloud.target.position.set(0, 0, 0); cloud.position.set(Math.sin(a) * Math.cos(e) * 10, Math.sin(e) * 10, -Math.cos(a) * Math.cos(e) * 10); }
  U.uGate.value.set(...s.gate); U.uDapple.value = s.dapple; U.uFog.value = s.fog; U.uSkyLo.value.set(s.sky[0]).multiplyScalar(s.skyK); U.uSkyHi.value.set(s.sky[1]).multiplyScalar(s.skyK); U.uLine.value.set(...s.pale); U.uLineC.value.set(s.paleC); U.uLineD.value.set(s.paleD[0], 0, s.paleD[1]).normalize();
  U.uFocus.value.set(...s.grid.slice(0, 3)); U.uTurn.value.set(Math.cos(s.grid[3] || 0), Math.sin(s.grid[3] || 0)); table.position.y = s.table;
  // camera
  camera.position.set(...s.eye); camera.up.set(0, 1, 0); if (s.up) camera.up.set(...s.up); camera.lookAt(...s.look); if (s.roll) camera.rotateZ(s.roll); if (camera.fov !== s.fov) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
};
const cam = lens(renderer, scene, camera, { samples: () => film.props.samples || 40, aperture: () => NOW.aperture, focus: () => NOW.sharp || NOW.boatPos, shutter: () => NOW.shutter, soft: [[key, 0.55]], dome, domeRadius: 24, look: "filmic", exposure: () => NOW.exposure, grain: 0.016, glow: () => NOW.glow, vignette: 0.28 });
move(0);
film.seek = (t) => { move(t); cam.shoot(t, move); };
