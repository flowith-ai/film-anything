// desk.js: the printout as a thing: a wide sheet, unfolded, on a desk at night, one lamp. Filmed through lens.js.
// Scene units: 1 = 20 cm = 1000 units of the sheet. x right, z down the sheet, y up.
import * as THREE from "three";
import { lens, studio } from "./lens.js";
import { makeInk } from "./ink.js";

film.wait((async () => {
  const W = film.width, H = film.height, P = film.props, num = (k, d) => (P[k] !== undefined ? +P[k] : d);
  const { draw, L, pen: marks } = await makeInk();
  const { clamp, lerp, ease, noise } = film, V = (x, y, z) => new THREE.Vector3(x, y, z);

  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(devicePixelRatio); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.append(renderer.domElement);
  const scene = new THREE.Scene(), FOV = 27, camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 40);
  scene.background = new THREE.Color("#050506");
  // what shiny things see: the lamp, and a cold window far behind
  scene.environment = studio(renderer, [
    { at: [-6, 6, -1], size: [2.4, 2.4], power: 16, color: "#ffc98c" },
    { at: [7, 3.5, -7], size: [2.2, 4.5], power: 2.2, color: "#8fb0e8" }, { at: [9.6, 3.5, -4.4], size: [1.6, 4.5], power: 1.6, color: "#8fb0e8" },
  ], { room: 0x060708 });
  scene.environmentIntensity = 0.28;

  /* ---------------- light: one warm lamp at the left, a trace of night from everywhere else ---------------- */
  const lampAt = V(-3.0, 2.25, -0.75), lampTo = V(-0.45, 0, 1.0);
  const key = new THREE.SpotLight("#ffd2a0", 41, 0, 0.86, 1, 2); key.position.copy(lampAt); key.target.position.copy(lampTo);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.00012; key.shadow.normalBias = 0.004; key.shadow.camera.near = 1; key.shadow.camera.far = 11;
  const sky = new THREE.DirectionalLight("#8aa8e6", 0.2); sky.position.set(0, 10, 0); sky.target.position.set(0, 0, 1.6); sky.castShadow = true; sky.shadow.mapSize.set(2048, 2048);
  sky.shadow.bias = -0.0006; sky.shadow.normalBias = 0.01; Object.assign(sky.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 0.5, far: 30 });
  scene.add(key, key.target, sky, sky.target);

  /* ---------------- the sheet: it was folded in three each way, so it does not lie flat ---------------- */
  const S = { x0: L.sheet.x0 / 1000, x1: L.sheet.x1 / 1000, z0: L.sheet.y0 / 1000, z1: L.sheet.y1 / 1000 };
  const sw = S.x1 - S.x0, sh = S.z1 - S.z0, fX = [S.x0 + sw / 3, S.x0 + sw * 2 / 3], fZ = [S.z0 + sh / 3, S.z0 + sh * 2 / 3];
  const tent = (d, a, l) => a * Math.exp(-(Math.sqrt(d * d + 0.00012) - 0.011) / l);
  const height = (x, z) => {
    let h = 0.034 + tent(x - fX[0], 0.052, 0.5) - tent(x - fX[1], 0.026, 0.45) + tent(z - fZ[0], 0.03, 0.4) + tent(z - fZ[1], 0.036, 0.45);
    h += 0.018 * noise(x * 0.75, z * 0.8, 4) + 0.006 * noise(x * 2.3, z * 2.1, 9);
    const c1 = clamp(1 - Math.hypot(x - S.x1, z - S.z1) / 1.5), c2 = clamp(1 - Math.hypot(x - S.x0, z - S.z0) / 1.2), c3 = clamp(1 - Math.hypot(x - S.x0, z - S.z1) / 1.1), top = clamp(1 - (z - S.z0) / 0.3);
    h += 0.42 * c1 ** 2.4 + 0.3 * c2 ** 2.4 + 0.16 * c3 ** 2.2 + 0.03 * top ** 2 * (1 + noise(x * 1.1, 1, 6));
    return Math.max(0.004, h);
  };
  const at = (wx, wy, up = 0) => V(wx / 1000, height(wx / 1000, wy / 1000) + up, wy / 1000);
  const NX = 420, NZ = 320, geo = new THREE.PlaneGeometry(sw, sh, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate((S.x0 + S.x1) / 2, 0, (S.z0 + S.z1) / 2);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); geo.computeVertexNormals(); }

  // fibres: slope in r and g, height in b. One tile, used at two sizes.
  const fibre = (() => {
    const n = 1024, h = new Float32Array(n * n), rnd = film.rand(11), w = (v) => ((v % n) + n) % n;
    for (let i = 0; i < n * n; i++) h[i] = (rnd() - 0.5) * 0.5;
    for (let k = 0; k < 15000; k++) { // each fibre is a short bent hair
      let x = rnd() * n, y = rnd() * n, a = rnd() * 6.283; const len = 14 + rnd() * 46, bend = (rnd() - 0.5) * 0.09, v = 0.25 + rnd() * 0.65;
      for (let s = 0; s < len; s++) { x += Math.cos(a); y += Math.sin(a); a += bend; const e = v * Math.sin(Math.PI * s / len), i = w(x | 0), j = w(y | 0); h[j * n + i] += e * 0.7; h[j * n + w(i + 1)] += e * 0.35; h[w(j + 1) * n + i] += e * 0.35; }
    }
    const b = new Float32Array(n * n); // soften once
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) b[j * n + i] = h[j * n + i] * 0.4 + (h[j * n + w(i + 1)] + h[j * n + w(i - 1)] + h[w(j + 1) * n + i] + h[w(j - 1) * n + i]) * 0.15;
    const d = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; d[k * 4] = clamp(128 + (b[j * n + w(i + 1)] - b[j * n + w(i - 1)]) * 70, 0, 255); d[k * 4 + 1] = clamp(128 + (b[w(j + 1) * n + i] - b[w(j - 1) * n + i]) * 70, 0, 255); d[k * 4 + 2] = clamp(95 + b[k] * 60, 0, 255); d[k * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
  })();

  // the ink canvas covers only what the lens can see right now, so letters stay sharp from 1 m to 1 cm
  const IW = num("ink", 6144), IH = Math.round(IW * 0.625 / 4) * 4, inkCv = document.createElement("canvas"); inkCv.width = IW; inkCv.height = IH;
  const ictx = inkCv.getContext("2d"), inkTex = new THREE.CanvasTexture(inkCv);
  Object.assign(inkTex, { flipY: false, premultiplyAlpha: true, colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  const uni = { ink: { value: inkTex }, inkRect: { value: new THREE.Vector4(0, 0, 1, 1) }, fib: { value: fibre }, folds: { value: new THREE.Vector4(fX[0], fX[1], fZ[0], fZ[1]).multiplyScalar(1000) } };
  const paperMat = (printed) => {
    const m = new THREE.MeshStandardMaterial({ color: "#e6dfd0", roughness: 0.94, side: THREE.DoubleSide, envMapIntensity: 0.8 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 wp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp = position.xz * 1000.;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec2 wp; uniform sampler2D ink, fib; uniform vec4 inkRect, folds; float inkA;
          vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }`)
        .replace("#include <map_fragment>", `
          vec3 f1 = texture2D(fib, wp / 420.).rgb, f2 = texture2D(fib, wp.yx / 1130. + .37).rgb, f3 = texture2D(fib, wp / 9100. + .11).rgb;
          diffuseColor.rgb *= .93 + .13 * f1.b + .08 * (f2.b - .4);
          diffuseColor.rgb *= mix(vec3(1.02, 1., .965), vec3(.985, 1., 1.02), smoothstep(.3, .5, f3.b));
          vec4 fd = abs(wp.xxyy - folds); float cr = min(min(fd.x, fd.y), min(fd.z, fd.w)), worn = 1. - smoothstep(.6, 3.4 + 4. * f1.b, cr);
          inkA = 0.;
          if (${printed ? "gl_FrontFacing" : "false"}) {
            vec2 q = (wp - inkRect.xy) / inkRect.zw;
            vec4 k = texture2D(ink, q, -.6); if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) k = vec4(0.);
            vec3 tone = lin(clamp(k.rgb / max(k.a, .004), 0., 1.));
            inkA = k.a * (1. - .3 * smoothstep(.5, .78, f1.b)) * (1. - .75 * worn * smoothstep(.3, .55, f1.b));
            diffuseColor.rgb = mix(diffuseColor.rgb, tone, inkA);
          }
          diffuseColor.rgb *= 1. + .05 * worn;`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, .62, inkA);")
        .replace("#include <normal_fragment_maps>", `
          vec2 sl = (f1.rg - .502) * 1.05 + (f2.rg - .502) * .22; sl *= 1. - .5 * inkA;
          normal = normalize(normal - faceDirection * (viewMatrix * vec4(sl.x, 0., sl.y, 0.)).xyz);`);
    };
    m.customProgramCacheKey = () => "paper" + printed; return m;
  };
  const cast = (o, c = true, r = true) => { o.traverse((x) => { if (x.isMesh) { x.castShadow = c; x.receiveShadow = r; } }); scene.add(o); return o; };
  cast(new THREE.Mesh(geo, paperMat(true)));

  /* ---------------- the desk ---------------- */
  const wood = (() => {
    const w = 4096, h = 2048, cv = new OffscreenCanvas(w, h), x = cv.getContext("2d"), im = x.createImageData(w, h), d = im.data, A = [92, 60, 38], B = [32, 20, 13];
    for (let j = 0; j < h; j++) {
      const plank = Math.floor(j / 512), jj = j + plank * 977, seam = Math.min(j % 512, 511 - (j % 512));
      for (let i = 0; i < w; i++) {
        const ii = i + plank * 1733, warp = noise(ii / 900, jj / 170, 3) * 2.6 + noise(ii / 260, jj / 60, 5) * 0.35;
        const ringv = 0.5 + 0.5 * Math.sin((jj / 46 + warp * 2.4) * 2.2), grain = noise(ii / 120, jj / 2.1, 7), pore = noise(ii / 26, jj / 1.3, 8) > 0.5 ? 1 : 0;
        let v = clamp(0.28 + ringv * 0.3 + grain * 0.2 + pore * 0.28 + noise(ii / 600, jj / 300, 12) * 0.2); if (seam < 2) v = 1;
        const k = (j * w + i) * 4; for (let q = 0; q < 3; q++) d[k + q] = lerp(A[q], B[q], v); d[k + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const desk = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 8.2), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5, bumpMap: wood, bumpScale: -1.2, envMapIntensity: 0.7 })); desk.position.set(0, -0.1, 2.2); cast(desk, false);

  /* ---------------- what is on it ---------------- */
  const lathe = (pts, mat, seg = 72) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
  const std = (color, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, side: THREE.DoubleSide, ...o });
  const steel = std("#b9b6b0", 0.24, { metalness: 1 }), black = std("#15161a", 0.38, { clearcoat: 0.4, clearcoatRoughness: 0.3 });
  { // mug, half full
    const g = new THREE.Group(), glaze = std("#4d6a6e", 0.3, { clearcoat: 1, clearcoatRoughness: 0.12 });
    g.add(lathe([[0, 0.012], [0.15, 0.01], [0.172, 0], [0.19, 0.012], [0.2, 0.05], [0.204, 0.42], [0.2, 0.442], [0.193, 0.447], [0.186, 0.44], [0.184, 0.06], [0.16, 0.035], [0, 0.03]], glaze, 96));
    const cup = lathe([[0, 0.33], [0.185, 0.33]], std("#170a04", 0.06)); g.add(cup);
    const hand = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.027, 20, 48, Math.PI * 1.16), glaze); hand.rotation.z = -Math.PI * 0.58; hand.position.set(0.2, 0.235, 0); hand.scale.set(0.95, 1.1, 1.15); g.add(hand);
    g.position.set(1.22, 0, -0.84); g.rotation.y = 0.5; cast(g);
  }
  { // the rest of the roll it was printed on
    const g = new THREE.Group(), r = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 4.4, 72, 1, true), std("#d8d0bf", 0.9)); r.rotation.z = Math.PI / 2; g.add(r);
    for (const s of [-1, 1]) { const rings = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.17, 72, 1), std("#b7ad9a", 0.95)); rings.rotation.y = s * Math.PI / 2; rings.position.x = s * 2.2; g.add(rings); const core = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.4, 48, 1, true), std("#8a6a48", 0.9)); core.rotation.z = Math.PI / 2; if (s > 0) g.add(core); }
    g.position.set(-0.9, 0.17, -1.32); g.rotation.y = 0.05; cast(g);
  }
  const pencilMesh = () => { // hexagonal, sharpened, used
    const g = new THREE.Group(), paint = std("#1f3b33", 0.34, { clearcoat: 0.8, clearcoatRoughness: 0.2, flatShading: true }), hex = (r0, r1, y0, y1, m, n = 6) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, n), m); c.position.y = (y0 + y1) / 2; g.add(c); };
    hex(0.0012, 0.0055, 0, 0.022, std("#2b2b2e", 0.35, { metalness: 0.3 }), 24); hex(0.0055, 0.0185, 0.022, 0.115, std("#c79a68", 0.8), 24); hex(0.02, 0.02, 0.112, 0.79, paint); hex(0.0215, 0.0215, 0.79, 0.85, steel, 32); hex(0.02, 0.0195, 0.85, 0.895, std("#a4574d", 0.9), 32);
    return g;
  };
  const penMesh = () => { // the red fineliner
    const g = new THREE.Group(), red = std("#a5170c", 0.26, { clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 3 });
    g.add(lathe([[0, 0], [0.0007, 0.0002], [0.0009, 0.0012], [0.0009, 0.004]], std("#5a0d07", 0.5), 24), lathe([[0.0009, 0.0035], [0.0019, 0.005], [0.0021, 0.014], [0.005, 0.0165], [0.0062, 0.03], [0.0062, 0.032]], steel, 40));
    g.add(lathe([[0.0062, 0.031], [0.0085, 0.033], [0.0165, 0.085], [0.0205, 0.13], [0.0215, 0.135]], black, 56), lathe([[0.0215, 0.135], [0.0225, 0.138], [0.0225, 0.62], [0.0215, 0.626], [0.0215, 0.632], [0.0225, 0.638], [0.0222, 0.7], [0.019, 0.715], [0, 0.718]], red, 56));
    return g;
  };
  const lay = (o, wx, wy, a, r, len) => { // put a stick on the paper at its own height, both ends touching
    const u = V(Math.cos(a), 0, Math.sin(a)), p = V(wx / 1000, 0, wy / 1000), q = p.clone().addScaledVector(u, len);
    const on = (v) => v.x > S.x0 && v.x < S.x1 && v.z > S.z0 && v.z < S.z1, lv = (v) => (on(v) ? height(v.x, v.z) : 0), ha = lv(p), hb = lv(q);
    let up = 0; for (let i = 0; i <= 30; i++) up = Math.max(up, lv(p.clone().lerp(q, i / 30)) - lerp(ha, hb, i / 30)); // it rests on the highest point under it
    p.y = ha + up + r; q.y = hb + up + r; o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize());
  };
  const pencil = cast(pencilMesh()); lay(pencil, 1640, 190, 0.3, 0.019, 0.89);
  const pen = cast(penMesh());
  { // the lamp itself
    const g = new THREE.Group(), enamel = std("#23282b", 0.35, { clearcoat: 0.6, clearcoatRoughness: 0.2 }), inner = std("#fff2dc", 0.6, { emissive: "#ffb769", emissiveIntensity: 1.6 });
    const axis = lampTo.clone().sub(lampAt).normalize(), head = new THREE.Group(); head.add(lathe([[0.05, -0.36], [0.07, -0.34], [0.09, -0.2], [0.3, 0.06], [0.306, 0.062]], enamel), lathe([[0.04, -0.3], [0.082, -0.19], [0.294, 0.06]], inner));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(9) })); bulb.position.y = -0.06; head.add(bulb);
    head.position.copy(lampAt); head.quaternion.setFromUnitVectors(V(0, 1, 0), axis); g.add(head);
    const rod = (a, b, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 20), steel); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
    const foot = V(-3.1, 0.06, -1.25), elbow = V(-4.3, 2.1, -1.5), top = lampAt.clone().addScaledVector(axis, -0.3); rod(foot, elbow, 0.022); rod(elbow, top, 0.022);
    const base = lathe([[0, 0.07], [0.06, 0.075], [0.3, 0.05], [0.33, 0.03], [0.33, 0]], enamel); base.position.set(foot.x, 0, foot.z); g.add(base);
    cast(g, false); base.castShadow = true;
  }

  /* ---------------- the pen: it rests, it writes one letter, it rests somewhere else ---------------- */
  const penRest = [(p) => lay(p, 1830, 900, -0.12, 0.0225, 0.72), (p) => lay(p, -1800, 2880, 0.34, 0.0225, 0.72)];
  const lean = V(0.62, 0.6, 0.86).normalize(), q0 = new THREE.Quaternion();
  const penTip = (t) => {
    const { caret, hand, along } = marks, air = V(0.75, 0.7, 0.9);
    const A = at(...caret[0]), B = at(...caret.at(-1)), C = at(...hand[0]), D = at(...hand.at(-1));
    if (t < T.caret[0]) return A.add(air.multiplyScalar(1 - film.at(t, T.caret[0] - 1, T.caret[0], "outQuint")));
    if (t < T.caret[1]) return at(...along(caret, film.at(t, ...T.caret, "linear")));
    if (t < T.gWrite[0]) { const u = film.at(t, T.caret[1], T.gWrite[0]); return B.lerp(C, u).add(V(0, 0.006 * Math.sin(Math.PI * u), 0)); }
    if (t < T.gWrite[1]) return at(...along(hand, film.at(t, ...T.gWrite, "linear")));
    return D.add(air.multiplyScalar(film.at(t, T.gWrite[1], T.gWrite[1] + 0.75, "in")));
  };
  const placePen = (t) => {
    pen.visible = t < 20.5 || t > 27 || (t > T.caret[0] - 1 && t < T.gWrite[1] + 0.75);
    if (t < 20.5) return penRest[0](pen); if (t > 27) return penRest[1](pen);
    pen.position.copy(penTip(t)); const w = t - T.caret[0];
    pen.quaternion.setFromUnitVectors(V(0, 1, 0), lean.clone().add(V(0.03 * Math.sin(w * 9), 0, 0.03 * Math.cos(w * 11))).normalize()).multiply(q0.setFromAxisAngle(V(0, 1, 0), 0.8));
  };

  /* ---------------- the camera. Each key: what it looks at, how close, how high, from which side, the stop and the focus ---------------- */
  const cf = 96 * 0.602, typedTo = (t) => clamp((t - T.hashTypeStart) * T.hashRate, 0, 40);
  const open = (t) => { const n = typedTo(t), a = film.at(t, 0, 4); return { x: L.commitName.x + (n - 2.6) * cf, y: 26, z: Math.log(lerp(2.5, 2.05, a)), pitch: lerp(24, 31, a), yaw: lerp(30, 20, a), ap: 0.05, fx: L.commitName.x + (n - 1.4) * cf, fy: 50, ev: 0.15 }; };
  const col = L.cols[1].x, K = (t, x, y, z, pitch, yaw, ap, ev = 0, fx = x, fy = y) => [t, { x, y, z: Math.log(z), pitch, yaw, ap, ev, fx, fy }], H_ = T.hop;
  const keys = [
    [T.pullToCommit[0], null],
    K(T.pullToCommit[1], 10, 200, 0.6, 50, 5, 0.05, 0, 0, 120),
    K(T.toTree[0], 20, 250, 0.63, 47, -5, 0.05, 0, 0, 180),
    K(T.toTree[1], 75, 900, 0.96, 50, -9, 0.045, 0, 0, 860),
    K(T.toWide[0], 70, 890, 1.02, 46, 5, 0.045, 0, 300, 745),
    K(T.toWide[1], 0, 1900, 0.205, 57, 5, 0.05, 0.85, 0, 1500),
    K(T.toLine90[0], -20, 1900, 0.215, 54, -6, 0.05, 0.85, 0, 1500),
    K(T.toLine90[1], L.g.x + 6, L.g.y + 8, 4.0, 47, 13, 0.034, 0.95, L.g.x, L.g.y + 4),
    K(H_[0][0] - 0.05, L.g.x + 4, L.g.y + 6, 4.5, 43, 7, 0.034, 0.95, L.g.x, L.g.y + 4),
    K(H_[0][2] + 0.1, col + 190, L.filesY + 70, 2.15, 45, 3, 0.03, 0.15, col + 190, L.filesY + 22),
    K(H_[0][3], col + 200, L.filesY + 55, 2.2, 45, 2, 0.03, 0.15, col + 190, L.filesY + 22),
    K(H_[1][1] + 0.1, 20, 880, 1.04, 48, -4, 0.055, 0, 0, 745),
    K(H_[2][1] + 0.1, 0, 800, 1.1, 48, -3, 0.055, 0, 0, 665),
    K(H_[3][1] + 0.1, 0, 330, 0.64, 48, 3, 0.045, 0, 0, 170),
    K(H_[4][1] + 0.3, 0, 265, 0.61, 45, 6, 0.04, 0.05, 0, 60),
    K(T.toFinal[0], 0, 270, 0.63, 43, -5, 0.04, 0.05, 0, 60),
    K(T.toFinal[1] - 0.3, -600, 1480, 0.31, 52, -9, 0.05, 0.7, -900, 1500),
    K(T.lastNote[0] + 1.5, -1990, 2655, 1.55, 52, -5, 0.024, 0.55, L.typo.x + 10, L.typo.y + 10),
    K(T.end + 1, -1998, 2650, 1.76, 48, 3, 0.024, 0.55, L.typo.x + 10, L.typo.y + 10),
  ];
  const view = (t) => {
    if (t < keys[0][0]) return open(t);
    const k = (i) => (i === 0 ? open(keys[0][0] ) : keys[i][1]);
    let i = 1; while (i < keys.length - 1 && t > keys[i][0]) i++;
    const a = k(i - 1), b = k(i), u = film.at(t, keys[i - 1][0], keys[i][0], Math.abs(a.z - b.z) > 0.15 ? "inOut" : "soft"), o = {};
    for (const p in a) o[p] = lerp(a[p], b[p], u);
    if (Math.abs(a.z - b.z) > 0.15) { // close in on the one point that stays put, so nothing swings
      const z = Math.exp(o.z), z0 = Math.exp(a.z), z1 = Math.exp(b.z);
      for (const p of ["x", "y"]) { const s = (a[p] * z0 - b[p] * z1) / (z0 - z1); o[p] = s - (s - a[p]) * z0 / z; }
      for (const p of ["fx", "fy"]) { const c = p[1]; o[p] = o[c] + lerp((a[p] - a[c]) * z0, (b[p] - b[c]) * z1, u) / z; } // focus keeps its place in the frame while we travel
    }
    return o;
  };
  const fit = Math.min(W / 1920, H / 1080), tan = Math.tan(FOV * Math.PI / 360), rad = Math.PI / 180;
  const aim = new THREE.Vector3(), place = (t) => {
    const v = view(t), z = Math.exp(v.z) * fit, dist = H / z / 2000 / tan, d = film.drift(t, 0.3, 4), p = (v.pitch + d[0]) * rad, y = (v.yaw + d[1] * 1.4) * rad;
    aim.copy(at(clamp(v.x, L.sheet.x0, L.sheet.x1), clamp(v.y, L.sheet.y0, L.sheet.y1)));
    camera.position.set(aim.x + Math.sin(y) * Math.cos(p) * dist, aim.y + Math.sin(p) * dist, aim.z + Math.cos(y) * Math.cos(p) * dist);
    camera.up.set(0, 1, 0); camera.lookAt(aim); camera.updateMatrixWorld(); return v;
  };

  /* ---------------- which part of the sheet the lens sees ---------------- */
  const ray = new THREE.Vector3(), seen = (t) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const dt of [-0.02, 0, 0.02]) {
      place(t + dt); camera.clearViewOffset(); camera.updateProjectionMatrix();
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
        if (i % 8 && j % 8) continue;
        ray.set((i / 4 - 1) * 1.12, (j / 4 - 1) * 1.12, 0.5).unproject(camera).sub(camera.position).normalize();
        for (const lv of [0, 0.12]) { const s = ray.y < -0.02 ? (lv - camera.position.y) / ray.y : 60; const x = (camera.position.x + ray.x * s) * 1000, y = (camera.position.z + ray.z * s) * 1000; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
    }
    x0 = Math.max(x0, L.sheet.x0); x1 = Math.min(x1, L.sheet.x1); y0 = Math.max(y0, L.sheet.y0); y1 = Math.min(y1, L.sheet.y1);
    return [x0, y0, Math.max(10, x1 - x0), Math.max(10, y1 - y0)];
  };
  const printInk = (t) => {
    const [x, y, w, h] = seen(t); uni.inkRect.value.set(x, y, w, h);
    ictx.setTransform(1, 0, 0, 1, 0, 0); ictx.clearRect(0, 0, IW, IH); ictx.setTransform(IW / w, 0, 0, IH / h, -x * IW / w, -y * IH / h);
    draw(ictx, t, (a, b) => a + b > y && a < y + h); inkTex.needsUpdate = true;
  };

  /* ---------------- words over the picture: small, low left, in the dark of the frame ---------------- */
  const over = document.createElement("canvas"); over.width = Math.round(W * devicePixelRatio); over.height = Math.round(H * devicePixelRatio); over.style.cssText = `width:${W}px;height:${H}px`; document.body.append(over);
  const oc = over.getContext("2d"), CREAM = "#f1e7d3", DIM = "#b9ad98";
  const words = (t) => {
    oc.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); oc.clearRect(0, 0, W, H);
    for (const [a, b, l1, l2] of T.captions) {
      const o = film.span(t, a, b, 0.35, 0.4); if (o <= 0) continue;
      const s = fit, fs = 36 * s, x = 96 * s, y = H - (l2 ? 138 : 92) * s; oc.save(); oc.globalAlpha = o;
      const wide = a === 16.6, top = H * (l2 ? 0.52 : 0.64), g = oc.createLinearGradient(0, top, 0, H); for (let i = 0; i <= 12; i++) { const u = i / 12; g.addColorStop(u, `rgba(9,6,4,${((wide ? 0.55 : 0.86) * ease.soft(Math.min(1, u * 1.18))).toFixed(3)})`); } oc.fillStyle = g; oc.fillRect(0, top, W, H - top); // the lamp does not reach the near edge
      oc.font = `${fs}px Mono`; oc.fillStyle = CREAM; oc.fillText(l1, x, y);
      if (l2) { const k = l2.indexOf("— "), q = k < 0 ? l2 : l2.slice(0, k), r = k < 0 ? "" : l2.slice(k); oc.fillText(q, x, y + fs * 1.35); oc.fillStyle = DIM; oc.fillText(r, x + oc.measureText(q).width, y + fs * 1.35); }
      oc.restore();
    }
  };

  let v = view(0); const focus = new THREE.Vector3();
  const cam = lens(renderer, scene, camera, {
    samples: num("samples", 224), aperture: () => v.ap * num("stop", 1), focus: () => focus, shutter: 0.5, soft: [[key, 0.24]], dome: sky, domeRadius: 12,
    look: P.look || "filmic", exposure: () => v.ev + num("ev", 0.35), grain: 0.022, glow: 0.25, vignette: 0.42,
  });
  film.seek = (t) => {
    v = view(t); focus.copy(at(v.fx, v.fy)); printInk(t);
    cam.shoot(t, (s) => { place(s); placePen(s); });
    words(t);
  };
})());
