// Everything the film is made of: the report's paper, its ink, the graphite map, and the machine that draws the orbit.
import * as THREE from "three";
import { lens, studio } from "./lens.js";
import { A, sat, plane } from "./orbit.js";
export { THREE, A, sat, plane };
export const D = Math.PI / 180;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const INK = "#15161b", PAPER = "#efe7d6", RED = "#d4200f", LEAD = "#4a4d55";
// a point over longitude/latitude, with the longitude L0 facing +z
export const at = (L, lat, r, L0) => V(Math.cos(lat * D) * Math.sin((L - L0) * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos((L - L0) * D)).multiplyScalar(r);

const SKIN = `
uniform float uB; 
vec3 skin(vec3 p){ float b = max(uB, 2e-3), w = mix(1., cos(p.y), uB), a = p.x*b, c = p.y*b; return vec3(w*sin(a)/b, sin(c)/b, w*(cos(a)-1.)/b + (cos(c)-1.)/b + 1.); }
vec3 skinN(vec3 p){ float b = max(uB, 2e-3), a = p.x*b, c = p.y*b; vec3 e = vec3(cos(a), 0., -sin(a)), n = vec3(-uB*sin(p.y)*sin(a)/b, cos(c), -uB*sin(p.y)*(cos(a)-1.)/b - sin(c)); return normalize(cross(e, n)); }
`;
const uB = { value: 1 }, uT = { value: 0 }, uLine = { value: 0.0026 }, uMap = { value: 1 }, uPaper = { value: null }, uLand = { value: null }, uType = { value: null };

const TILE = `
uniform sampler2D uPaper;
vec3 tile(vec3 q, vec3 n, out vec3 slope){ vec3 w = pow(abs(n), vec3(5.)); w /= w.x+w.y+w.z;
  vec3 x = texture2D(uPaper, q.yz).rgb, y = texture2D(uPaper, q.zx).rgb, z = texture2D(uPaper, q.xy).rgb;
  vec3 q2 = mat3(.36,.48,-.8, -.8,.6,0., .48,.64,.6)*q*.29; vec3 nn = abs(mat3(.36,.48,-.8, -.8,.6,0., .48,.64,.6)*n); float big = nn.z > nn.x && nn.z > nn.y ? texture2D(uPaper, q2.xy).b : nn.x > nn.y ? texture2D(uPaper, q2.yz).b : texture2D(uPaper, q2.zx).b;
  slope = w.x*vec3(0., x.r-.5, x.g-.5) + w.y*vec3(y.g-.5, 0., y.r-.5) + w.z*vec3(z.r-.5, z.g-.5, 0.); vec3 o = w.x*x + w.y*y + w.z*z; float lod = clamp(length(fwidth(q))*9., 0., 1.); o.b = mix(o.b, .5, lod*.8)*.72 + big*.28; slope *= 1. - .8*lod; return o; }
`;
// paper: pulp and fibre you can see when the lamp is low. `scale` is tiles per unit
function paperMaterial({ color = PAPER, scale = 2.6, rough = 0.93, bump = 0.55, globe = false, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, side });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uB, uMap, uPaper, uLand });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ, vP, vQn;\n" + (globe ? SKIN : ""))
      .replace("#include <beginnormal_vertex>", globe ? "vec3 objectNormal = skinN(position);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif" : "#include <beginnormal_vertex>")
      .replace("#include <begin_vertex>", globe
        ? "vec3 transformed = skin(position); vP = position; vQ = vec3(cos(position.y)*sin(position.x), sin(position.y), cos(position.y)*cos(position.x)); vQn = vQ;"
        : "#include <begin_vertex>\nvP = vec3(0.); vQ = position + vec3(instanceOffset()); vQn = normal;".replace("vec3(instanceOffset())", "vec3(0.)"));
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ, vP, vQn; uniform float uMap, uB; uniform sampler2D uLand;\n" + TILE + `
      float g21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(g21(i),g21(i+vec2(1,0)),f.x),mix(g21(i+vec2(0,1)),g21(i+vec2(1,1)),f.x),f.y); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 slope; vec3 tl = tile(vQ*${scale.toFixed(3)}, normalize(vQn), slope); diffuseColor.rgb *= .86 + .28*tl.b;
        ${globe ? `float lon = vP.x + 3.14159265; vec2 ll = vec2(lon/6.2831853, vP.y/3.14159265+.5);
        float land = texture2D(uLand, ll).r; vec2 h = vec2(vP.x*cos(vP.y*.8), vP.y); vec2 r = mat2(.64,.77,-.77,.64)*h;
        float stroke = vn(vec2(r.x*26., r.y*620.))*.6 + vn(vec2(r.x*60., r.y*1300.))*.4; float tooth = smoothstep(.30,.72, tl.b + (stroke-.5)*.55 + land*.28 - .12);
        float lead = land*(.22+.62*tooth)*(.65+.5*stroke)*uMap; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085,.09,.105), clamp(lead*.62,0.,.8));
        float gore = abs(fract(lon/6.2831853*9.+.5)-.5)/9.*6.2831853*cos(vP.y); diffuseColor.rgb *= 1. - .10*(1.-smoothstep(.0006,.0022,gore))*uB;` : ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float far = length(vViewPosition); float k = ${bump.toFixed(3)} / (1. + far*far*.12); normal = normalize(normal - normalize(normalMatrixV * slope + 1e-6) * length(slope) * k); }`.replace("normalMatrixV", "mat3(viewMatrix)"));
  };
  m.customProgramCacheKey = () => `paper${globe}${scale}${bump}`;
  return m;
}

// lines that lie on the skin and bend with it: ink, graphite or red pencil
function ribbon(lines, { color = INK, width = 0.0015, kind = "ink", lift = 0.0005, order = 2, time = null, opacity = 1, uW = null, rough = 0.62 } = {}) {
  const pos = [], nor = [], info = [], idx = []; let n = 0;
  for (const [k, l] of lines.entries()) {
    const p = l.map(([lo, la]) => [(lo - 180) * D, la * D]); let run = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], c = Math.max(0.15, Math.cos(p[i][1]));
      let dx = (b[0] - a[0]) * c, dy = b[1] - a[1]; const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q;
      if (i) run += Math.hypot((p[i][0] - p[i - 1][0]) * c, p[i][1] - p[i - 1][1]);
      for (const s of [-1, 1]) { pos.push(p[i][0], p[i][1], 0); nor.push((-dy * s) / c, dx * s, s); info.push(time ? time[k][i] : 0, run); }
      if (i) idx.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2;
    }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(info, 2));
  const m = new THREE.MeshStandardMaterial({ color, roughness: kind === "ink" ? rough : 0.8, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -order * 2, opacity, envMapIntensity: .12, side: THREE.DoubleSide });
  m.specularIntensity = .5; const w = uW || { value: width }; m.userData.w = w; m.userData.fade = { value: 1 }; m.userData.until = { value: 1e9 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uB, uT: time ? uT : m.userData.until, uW: w, uPaper, uFade: m.userData.fade });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec4 vI; varying vec3 vSide; uniform float uW;\n" + SKIN)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = skinN(position);")
      .replace("#include <begin_vertex>", `vec3 pp = vec3(position.xy + normal.xy*uW, 0.); vec3 transformed = skin(pp) + objectNormal*${lift.toFixed(5)}; vI = vec4(uv, normal.z, uW); vQ = vec3(cos(pp.y)*sin(pp.x), sin(pp.y), cos(pp.y)*cos(pp.x)); vSide = normalMatrix*(skin(position+vec3(normal.xy*normal.z*.001,0.))-skin(position));`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec4 vI; varying vec3 vSide; uniform float uT, uFade;\n" + TILE)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 slope; vec3 tl = tile(vQ*2.6, normalize(vQ), slope); vec3 t2 = tile(vQ*9., normalize(vQ), slope);
        float e = abs(vI.z), aa = max(fwidth(vI.z), .02), wet = 0.;
        ${kind === "ink" ? `float rag = (tl.b-.5)*.5 + (t2.b-.5)*.35; float al = 1.-smoothstep(1.-aa*1.2-.10, 1.+aa*.2, e + rag*.35);
          ${time ? "if (vI.x > uT) discard; wet = exp(-(uT-vI.x)/1.6);" : "if (vI.y > uT) discard;"} al *= mix(.93, 1., wet);`
        : kind === "lead" ? `float al = (1.-smoothstep(.15,1.,e)) * smoothstep(.30,.62,tl.b*.6+t2.b*.4+.13) * .9; if (vI.y > uT) discard;`
        : `float al = (1.-smoothstep(.55,1.,e)) * smoothstep(.22,.50,tl.b*.5+t2.b*.5+.13); if (vI.y > uT) discard;`}
        diffuseColor.a *= al*uFade;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${time ? "roughnessFactor = mix(roughnessFactor, .10, wet);" : ""}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${kind === "ink" ? `normal = normalize(normal + normalize(vSide+1e-7)*vI.z*(.12${time ? "+.75*wet" : ""}));` : ""}`);
  };
  m.customProgramCacheKey = () => `rib${kind}${!!time}${lift}`;
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.receiveShadow = true; o.material.shadowSide = THREE.DoubleSide; return o;
}

// words in the report's own typewriter: every letter is cut from the scan
let type;
function words(str, { lon, lat, size, color = INK, start = 0, rate = 0.045, order = 6, wobble = 1, flat = false }) {
  const pos = [], uv = [], inf = [], nor = [], idx = [], strikes = []; const [cw, ch] = type.cell, k = size / type.cap, c = flat ? 1 : Math.cos(lat * D); let n = 0, t = start;
  const R = film.rand(str.length * 7 + 3);
  str.split("\n").forEach((row, r) => { [...row].forEach((g, i) => {
    t += g === " " ? rate * 1.25 : rate * (0.75 + 0.5 * R()); if (g === " ") return; const q = type.order.indexOf(g); if (q < 0) throw new Error(`no letter ${g}`);
    strikes.push(t); const jx = (R() - .5) * 3 * wobble, jy = (R() - .5) * 4 * wobble, dens = 1 - 0.12 * R() * wobble;
    const x0 = (i * type.pitch + jx - (cw - type.pitch) / 2) * k, y0 = (type.baseline + jy) * k - r * type.pitch * 2.05 * k, gx = q % type.cols, gy = Math.floor(q / type.cols), N = flat ? 1 : 3;
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const u = a / N, v = b / N; pos.push((lon - 180 + (x0 + u * cw * k) / c) * D, (lat + y0 - v * ch * k) * D, 0); uv.push((gx + u) / type.cols, 1 - (gy + v) / type.rows); inf.push(t, dens, 0); }
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const p = n + a * (N + 1) + b; idx.push(p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1); } n += (N + 1) ** 2;
  }); if (r < str.split("\n").length - 1) t += rate * 5; });
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(inf, 3));
  const m = new THREE.MeshStandardMaterial({ color, roughness: .6, envMapIntensity: .12, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -order * 2, side: THREE.DoubleSide }); m.userData.now = { value: 1e9 }; m.userData.fade = { value: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uB, uType, uNow: m.userData.now, uPaper, uFade: m.userData.fade });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec2 vU; varying vec2 vJ;\n" + SKIN).replace("#include <beginnormal_vertex>", "vec3 objectNormal = skinN(position);")
      .replace("#include <begin_vertex>", "vec3 transformed = skin(position) + objectNormal*.0006; vU = uv; vJ = normal.xy; vQ = vec3(cos(position.y)*sin(position.x), sin(position.y), cos(position.y)*cos(position.x));");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vQ; varying vec2 vU; varying vec2 vJ; uniform float uNow, uFade; uniform sampler2D uType;\n" + TILE)
      .replace("#include <color_fragment>", `#include <color_fragment>
        if (vJ.x > uNow) discard; vec3 slope; vec3 tl = tile(vQ*2.6, normalize(vQ), slope); vec3 t2 = tile(vQ*9., normalize(vQ), slope); float d = texture2D(uType, vU).r; float w = clamp(fwidth(d)*1.1, .03, .5);
        float al = smoothstep(.46-w, .46+w, d + (tl.b-.5)*.22 + (t2.b-.5)*.14) * mix(.88, 1., smoothstep(.30,.55,tl.b*.5+t2.b*.5)) * vJ.y; diffuseColor.a *= al*uFade;`);
  };
  m.customProgramCacheKey = () => "words";
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order; o.receiveShadow = true; o.strikes = strikes; return o;
}

const steel = (c = "#c9ccd0", r = 0.22) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r });
export async function world(o = {}) {
  const load = (f, { srgb = false, red = false, wrap = false } = {}) => film.wait(new THREE.TextureLoader().loadAsync(f).then((t) => { t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (red) t.format = THREE.RedFormat; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }));
  const json = (f) => film.wait(fetch(f).then((r) => r.json()));
  const [pa, la, ty, tj, map, fig] = await Promise.all([load("art/paper.png", { wrap: true }), load("art/land.png", { red: true }), load("art/type.png", { red: true }), json("art/type.json"), json("art/map.json"), json("art/fig5.json")]);
  uPaper.value = pa; uLand.value = la; uType.value = ty; type = tj;

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(devicePixelRatio); renderer.setSize(film.width, film.height); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(27, film.width / film.height, 0.02, 60);
  const back = new THREE.Color(o.back || "#6b7566"); scene.background = back; scene.fog = new THREE.Fog(back, 9, 26);
  scene.environment = studio(renderer, [{ at: [-7, 6, 5], size: [7, 5], power: 6, color: "#fff0d8" }, { at: [8, 3, 2], size: [2.2, 8], power: 4, color: "#eaf2ff" }, { at: [0, 9, -5], size: [10, 2.5], power: 3 }, { at: [0, -5, 0], size: [24, 24], power: .62, color: "#efe2c8" }], { room: 0x6a6c64 }); scene.environmentIntensity = 0.42;
  const lamp = (color, power, at, size, map = 2048) => { const l = new THREE.DirectionalLight(color, power); l.position.set(...at); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.004; Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 40 }); scene.add(l, l.target); return l; };
  const key = lamp("#ffebd0", o.key ?? 2.55, o.keyAt || [-7, 6.2, 5.5], o.shadow ?? 2.2), sky = lamp("#e9efff", o.fill ?? 1.35, [0, 10, 0], o.shadow ?? 2.2, 1024);
  scene.add(new THREE.HemisphereLight("#0b0b0d", "#b8a988", 0.5));

  // ---- the paper Earth ----
  const matte = (o) => { if (o.material.color.r > .5) { o.material.emissive.set(RED); o.material.emissiveIntensity = .34; } return matte_(o); };
  const matte_ = (o) => { o.material.envMap = scene.environment; o.material.envMapIntensity = .07; return o; }; // ink does not mirror the room
  const globe = new THREE.Group(); scene.add(globe);
  const sg = new THREE.BufferGeometry(); { const P = [], I = [], X = 288, Y = 144; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) P.push((i / X - .5) * 2 * Math.PI, (j / Y - .5) * Math.PI, 0); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const p = j * (X + 1) + i; I.push(p, p + 1, p + X + 1, p + 1, p + X + 2, p + X + 1); } sg.setIndex(I); sg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); }
  const skin = new THREE.Mesh(sg, paperMaterial({ globe: true, side: o.flat ? THREE.DoubleSide : THREE.FrontSide })); skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true;
  skin.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); skin.customDepthMaterial.onBeforeCompile = (s) => { s.uniforms.uB = uB; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + SKIN).replace("#include <begin_vertex>", "vec3 transformed = skin(position);"); };
  globe.add(skin);
  const dense = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const grid = []; for (let lo = 0; lo <= 360; lo += 40) grid.push(dense([lo, -60], [lo, 60], 60)); for (let la = -60; la <= 60; la += 20) grid.push(dense([0, la], [360, la], 180));
  const net = ribbon(grid, { width: 0.0011, order: 2, opacity: .82 }), coast = ribbon([...map.coast, ...map.lake], { color: LEAD, kind: "lead", width: 0.0021, order: 3 }), states = ribbon([...map.states, ...map.borders], { color: LEAD, kind: "lead", width: 0.0013, order: 3, opacity: .62 });
  globe.add(matte(net), matte(coast), matte(states));
  // the trace, split where the chart is cut at Greenwich
  const tr = [[]], tt = [[]], end = A.t2e + 3 * A.T; { let last = null; for (let t = 0; t <= end + 1e-6; t += 0.1) { const s = sat(Math.min(t, end)); if (last !== null && Math.abs(s.lon - last) > 180) { const b = s.lon < last ? 360 : 0; tr.at(-1).push([b, s.lat]); tt.at(-1).push(t); tr.push([[360 - b, s.lat]]); tt.push([t]); } tr.at(-1).push([s.lon, s.lat]); tt.at(-1).push(t); last = s.lon; } }
  const trace = ribbon(tr, { time: tt, uW: uLine, order: 5, lift: .0007 }); globe.add(matte(trace));
  const loop = (c, r, n, rot = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = ((i / n) * 360 + rot) * D; return [c[0] + (r * Math.cos(a)) / Math.cos(c[1] * D), c[1] + r * Math.sin(a)]; });
  const poly = (c, r, n, rot) => { const k = loop(c, r, n, rot), q = []; for (let i = 0; i < n; i++) q.push(...dense(k[i], k[i + 1], 8).slice(i ? 1 : 0)); return q; };
  const diamond = ribbon([poly(A.target, 1.75, 4, 0)], { color: RED, kind: "red", width: 0.0046, order: 7, lift: .0008 }), start = ribbon([loop(A.start, .8, 48)], { width: 0.0022, order: 6 }); const stamp = ribbon([(() => { const [x, y] = [308.661, 33.914], h = 1.45, g = h / Math.cos(y * D), c = [[x - g, y - h], [x + g, y - h], [x + g, y + h], [x - g, y + h], [x - g, y - h]], q = []; for (let i = 0; i < 4; i++) q.push(...dense(c[i], c[i + 1], 8).slice(i ? 1 : 0)); return q; })()], { width: 0.0021, order: 6, lift: .0008 });
  globe.add(matte(diamond), matte(start), matte(stamp));

  // ---- the machine: a ring that does not turn, a bead that does nothing else ----
  const machine = new THREE.Group(); scene.add(machine);
  const ringPts = Array.from({ length: 240 }, (_, i) => { const th = (i / 240) * 360, r = plane(0, th).r; return V(r * Math.cos(th * D), r * Math.sin(th * D), 0); });
  const ring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts, true), 480, o.ring ?? 0.0042, 14, true), steel("#b9bcc0", .26)); ring.matrixAutoUpdate = false; ring.castShadow = ring.receiveShadow = true;
  const bead = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(o.ball ?? 0.021, 48, 32), steel("#e6e8ea", .12)), needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0006, 1, 16), steel("#8d9196", .3)); ball.castShadow = needle.castShadow = true; bead.add(ball, needle);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0085, .052, 24), steel("#a98f58", .3)); collar.castShadow = true; bead.add(collar);
  // the frame: where they aimed. It hangs from the ring and stays with it.
  const gate = new THREE.Group(); { const m = steel("#3a3c40", .38), S = .042, w = .0027, b = (x, y, sx, sy) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, w), m); q.position.set(x, y, 0); q.castShadow = true; gate.add(q); }, g = .0042;
    b(0, S, 2 * S + w, w); b(0, -S, 2 * S + w, w); for (const s of [-1, 1]) for (const v of [-1, 1]) b(s * S, v * (S + g) / 2, w, S - g); 
    const arch = new THREE.CatmullRomCurve3([V(0, S, 0), V(0, S * 1.02, .03), V(0, S * .72, .07), V(0, 0, .086), V(0, -S * .72, .07), V(0, -S * 1.02, .03), V(0, -S, 0)]); const t = new THREE.Mesh(new THREE.TubeGeometry(arch, 60, .0017, 10), m); t.castShadow = true; gate.add(t); }
  machine.add(ring, bead, gate);
  const stand = new THREE.Group(); { const dark = new THREE.MeshStandardMaterial({ color: "#1c1d1f", roughness: .42 }), arcR = 1.108;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(arcR, .0155, 16, 160, Math.PI), steel("#8f9498", .34)); arc.rotation.z = Math.PI; arc.scale.z = .62; stand.add(arc);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .075, 28), dark); c.rotation.z = Math.PI / 2; c.position.set(s * (arcR - .018), 0, 0); stand.add(c); }
    const prof = [[0, 0], [.46, 0], [.475, .008], [.48, .022], [.478, .045], [.465, .058], [.30, .082], [.10, .105], [.052, .14], [.042, .2], [.042, .30], [.05, .315], [.05, .34], [0, .34]].map((p) => new THREE.Vector2(...p));
    const base = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), dark); base.position.y = -1.45; stand.add(base);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .13, 20), steel()); pin.position.y = -1.05; const top = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .07, 20), steel()); top.position.y = 1.02; const nut = new THREE.Mesh(new THREE.SphereGeometry(.021, 24, 16), steel("#a98f58", .3)); nut.position.y = 1.055; stand.add(pin, top, nut);
    stand.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); }
  machine.add(stand);

  // ---- the desk and the report lying on it ----
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#66705f", roughness: .62 })); desk.rotation.x = -Math.PI / 2; desk.position.y = -1.45; desk.receiveShadow = true; scene.add(desk);
  async function sheet(file, { w = 1.5, x = 0, y = 0, z = 0, turn = 0, curl = .02, seed = 1, ratio = 11 / 8.5, scale = 1.1, bump = .3, strikes = [], warp = null, parent = scene } = {}) {
    const t = await load(file, { red: true }), h = w * ratio, g = new THREE.PlaneGeometry(w, h, 24, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w, b = p.getY(i) / h; p.setZ(i, curl * (Math.max(0, a * 2 - .2) ** 2 * (b > 0 ? b * 2 : 0) + .25 * film.noise(a * 2.2 + seed, b * 2.2, seed))); } if (warp) for (let i = 0; i < p.count; i++) p.setXYZ(i, ...warp(g.attributes.uv.getX(i), g.attributes.uv.getY(i))); g.computeVertexNormals();
    const N = Math.max(1, strikes.length), inkU = { value: 1 }, nowU = { value: 1e9 }, boxU = { value: strikes.length ? strikes.map((q) => new THREE.Vector4(...q.box)) : [new THREE.Vector4()] }, whenU = { value: strikes.length ? strikes.map((q) => new THREE.Vector3(q.at, q.rate ?? .07, q.n)) : [new THREE.Vector3(-1, 0, 1)] };
    const m = paperMaterial({ scale, bump, side: THREE.DoubleSide }), was = m.onBeforeCompile; m.onBeforeCompile = (s) => { was(s); s.uniforms.uPage = { value: t }; Object.assign(s.uniforms, { uInk: inkU, uNow: nowU, uBox: boxU, uWhen: whenU }); s.vertexShader = s.vertexShader.replace("varying vec3 vQ,", "varying vec2 vPg; varying vec3 vQ,").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPg = uv;"); s.fragmentShader = s.fragmentShader.replace("varying vec3 vQ,", `uniform sampler2D uPage; uniform float uInk, uNow; uniform vec4 uBox[${N}]; uniform vec3 uWhen[${N}]; varying vec2 vPg; varying vec3 vQ,`).replace("#include <roughnessmap_fragment>", `float pk = texture2D(uPage, vPg).r, pw = clamp(fwidth(pk)*1.2,.06,.5); for (int i = 0; i < ${N}; i++) { vec4 b = uBox[i]; if (vPg.x > b.x && vPg.x < b.z && vPg.y > b.y && vPg.y < b.w) { float c = floor((vPg.x-b.x)/(b.z-b.x)*uWhen[i].z); if (uNow < uWhen[i].x + c*uWhen[i].y) pk = 0.; } } float ik = smoothstep(.45-pw,.45+pw,pk + (tl.b-.5)*.16)*.95*uInk; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008,.008,.011), ik);\n#include <roughnessmap_fragment>`); }; m.customProgramCacheKey = () => "sheet" + N + scale + bump;
    const q = new THREE.Mesh(g, m); q.rotation.set(-Math.PI / 2, 0, turn * D); q.position.set(x, -1.45 + .004 + y, z); q.castShadow = q.receiveShadow = true; parent.add(q); q.ink = inkU; q.now = nowU; q.h = h; return q;
  }

  // ---- put the world in place for a moment of the flight ----
  const M = new THREE.Matrix4(), up = V(0, 1, 0), e = V(0, 0, 0), n = V(0, 0, 0), r = V(0, 0, 0);
  const L0 = o.L0 ?? 310, nodeAz = (A.node - L0) * D; stand.rotation.y = nodeAz - Math.PI / 2;
  function stick(g, p) { r.copy(p).normalize(); e.crossVectors(up, r).normalize(); n.crossVectors(r, e); M.makeBasis(e, n, r); g.quaternion.setFromRotationMatrix(M); g.position.copy(p); }
  function fly(t, { bend = 1, line = .0026, drawn = t, mapInk = 1, spin = t } = {}) {
    uB.value = bend; uT.value = drawn; uLine.value = line; uMap.value = mapInk; coast.material.userData.fade.value = mapInk; states.material.userData.fade.value = mapInk;
    if (bend === 1) globe.rotation.set(0, (180 + A.turn * spin - L0) * D, 0);
    const N = (A.node + A.dO * t - L0) * D, w = (A.w + A.dw * t) * D, i = A.i * D, nn = V(Math.sin(N), 0, Math.cos(N)), mm = V(Math.cos(i) * Math.cos(N), Math.sin(i), -Math.cos(i) * Math.sin(N));
    const p = nn.clone().multiplyScalar(Math.cos(w)).addScaledVector(mm, Math.sin(w)), q = nn.clone().multiplyScalar(-Math.sin(w)).addScaledVector(mm, Math.cos(w)), z = p.clone().cross(q);
    ring.matrix.makeBasis(p, q, z); ring.matrixWorldNeedsUpdate = true;
    const s = sat(t), P = at(s.L, s.lat, s.r, L0); stick(bead, P); const gap = s.r - 1; needle.scale.y = gap; needle.rotation.x = Math.PI / 2; needle.position.z = -gap / 2;
    // the collar follows the ring
    const s2 = sat(t + .05), P2 = at(s2.L, s2.lat, s2.r, L0).sub(P).normalize(); collar.quaternion.copy(bead.quaternion).invert().multiply(new THREE.Quaternion().setFromUnitVectors(up, P2));
    const k = plane(t, A.th2e); stick(gate, at(k.L, k.lat, 1.0075, L0)); gate.children.at(-1).position.z = 0;
    return { s, P, aim: at(k.L, k.lat, 1, L0) };
  }
  const spot = (lon, lat, t, r = 1) => at(lon + A.turn * t, lat, r, L0); // a place on the Earth at flight time t
  const cam = (opt) => lens(renderer, scene, camera, { samples: 48, aperture: .01, shutter: .5, soft: [[key, 1.0]], dome: sky, domeRadius: 12, look: "neutral", grain: .010, ...opt });
  return { renderer, scene, camera, globe, skin, net, coast, states, trace, diamond, start, stamp, machine, ring, bead, gate, stand, desk, key, sky, fig, fly, spot, cam, L0, words: (s, q) => { const w = matte(words(s, q)); (q.parent || globe).add(w); return w; }, ribbon: (l, q) => { const w = matte(ribbon(l, q)); (q.parent || globe).add(w); return w; }, sheet, load, paperMaterial, uniforms: { uB, uT, uMap, uPaper, uLand }, dense };
}
