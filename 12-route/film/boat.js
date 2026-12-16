// A model of the James Caird: double-ended whaler, raised sides, canvas deck, jib, main lug, mizzen. Length 1, bow towards +x.
import * as THREE from "three";
import { weather, U } from "./sea.js";

const surf = (nu, nv, fn, col) => {
  const p = [], uv = [], c = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; p.push(...fn(u, v)); uv.push(u, v); if (col) c.push(...col(u, v)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const beam = (u) => 0.142 * Math.max(0, 1 - Math.abs(u) ** 2.5) ** 0.72, keel = (u) => -0.085 + 0.06 * Math.abs(u) ** 7, sheer = (u) => 0.078 + 0.05 * u * u + 0.03 * u ** 4 + (u > 0 ? 0.012 * u ** 3 : 0);
const hullAt = (u, v, side, grow = 0) => { const y = keel(u) + (sheer(u) - keel(u)) * v, b = (beam(u) + grow) * Math.sin((Math.PI / 2) * Math.min(1, v ** 0.62)) * (1 + 0.05 * v); return [u * 0.5 * (0.955 + 0.045 * v) + Math.sign(u) * grow, y, side * b]; };

export function boat(sailArt) {
  const g = new THREE.Group(), shade = (o) => { o.castShadow = o.receiveShadow = true; return o; };
  // planks: painted once, long ago
  const plank = weather(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72, side: THREE.DoubleSide }), {
    head: "varying vec2 vQ; float hn(vec2 p) { return texture2D(tGrain, p).r; }",
    frag: `float st = vQ.y * 9., seam = smoothstep(.0, .09, abs(fract(st) - .02)) * smoothstep(1., .93, fract(st)), id = floor(st); vec3 wood = mix(vec3(.13, .066, .033), vec3(.25, .135, .07), texture2D(tGrain, vec2(vQ.x * .9 + id * .37, vQ.y * 3.1)).b); wood *= .8 + .4 * hn(vec2(vQ.x * 1.2 + id * .21, vQ.y * 9.));
      float worn = smoothstep(.3, .5, texture2D(tGrain, vec2(vQ.x * .22 + id * .13, vQ.y * .3)).b * .8 + .2 * texture2D(tGrain, vec2(vQ.x * .9, vQ.y * 4.)).r); vec3 paint = vec3(.5, .49, .44) * (.85 + .3 * texture2D(tGrain, vec2(vQ.x * .5, vQ.y * 2.)).g); float band = step(6., id) * step(id, 7.5); diffuseColor.rgb = mix(wood, paint, worn * band * .9) * mix(.28, 1., seam); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .032, .02), step(8., id) * .85);`,
  });
  const key = plank.onBeforeCompile; plank.onBeforeCompile = (s) => { key(s); s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 vQ;\nvoid main() { vQ = uv;"); };
  for (const side of [-1, 1]) g.add(shade(new THREE.Mesh(surf(72, 18, (u, v) => hullAt(u * 2 - 1, v, side), null), plank)));
  // stem and stern posts, keel
  const dark = weather(new THREE.MeshStandardMaterial({ color: "#2e1b10", roughness: 0.75 })), spar = weather(new THREE.MeshStandardMaterial({ color: "#6b4526", roughness: 0.6 }));
  const rod = (a, b, r, m, r2 = r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = shade(new THREE.Mesh(new THREE.CylinderGeometry(r2, r, A.distanceTo(B), 10), m)); q.position.copy(A).add(B).multiplyScalar(0.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return q; };
  for (const s of [-1, 1]) g.add(rod([s * 0.478, keel(s), 0], [s * 0.503, sheer(s) + 0.022, 0], 0.008, dark));
  for (const side of [-1, 1]) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 20 - 1, h = hullAt(u, 1, side); pts.push(new THREE.Vector3(h[0], h[1] + 0.002, h[2])); } g.add(shade(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0062, 8), dark))); }
  // the canvas deck, with a well aft
  const canvasM = weather(new THREE.MeshStandardMaterial({ color: "#8d8067", roughness: 0.95, side: THREE.DoubleSide }), { frag: `float q = texture2D(tGrain, vO.xz * 2.3).b; diffuseColor.rgb *= .7 + .6 * q; diffuseColor.rgb *= mix(1., .55, smoothstep(.1, .0, abs(fract(vO.x * 6.) - .5)) * .5);` });
  g.add(shade(new THREE.Mesh(surf(60, 12, (u, v) => { const U = u * 1.94 - 0.97, b = hullAt(U, 0.97, 1), w = v * 2 - 1, well = Math.exp(-(((U + 0.5) / 0.15) ** 4) - (w / 0.75) ** 6); return [b[0], b[1] - 0.004 + 0.018 * (1 - w * w) * (1 - U * U) + 0.005 * Math.sin(U * 19) * (1 - w * w) - well * 0.07, b[2] * w]; }), canvasM)));
  // masts and rig
  g.add(rod([0.1, 0.03, 0], [0.085, 0.66, 0], 0.0095, spar, 0.006), rod([-0.3, 0.03, 0], [-0.315, 0.43, 0], 0.0075, spar, 0.005));
  const rope = weather(new THREE.MeshStandardMaterial({ color: "#3a2e20", roughness: 1 })), line = (a, b) => g.add(rod(a, b, 0.0017, rope));
  line([0.503, 0.185, 0], [0.087, 0.63, 0]); for (const s of [-1, 1]) { line([0.06, 0.09, s * 0.14], [0.087, 0.62, 0]); line([0.13, 0.09, s * 0.14], [0.087, 0.62, 0]); line([-0.32, 0.1, s * 0.115], [-0.314, 0.41, 0]); }
  g.add(rod([-0.49, 0.04, 0], [-0.515, 0.14, 0], 0.012, dark), rod([-0.5, 0.15, 0], [-0.37, 0.165, 0.012], 0.005, spar));
  // sails cut from the log itself
  const sailM = weather(new THREE.MeshStandardMaterial({ color: "#ffffff", map: sailArt, roughness: 0.92, side: THREE.DoubleSide }), { thin: 0.75, frag: `float q = texture2D(tGrain, vO.xy * 1.7).b, q2 = texture2D(tGrain, vO.xy * .6 + .3).g; diffuseColor.rgb *= vec3(1., .95, .85) * (.72 + .3 * q + .14 * q2);` });
  const sail = (A, B, C, D, belly, off = 0) => { // tack, clew, peak, throat
    const geo = surf(26, 26, (u, v) => { const l = (a, b, t) => a + (b - a) * t, x = l(l(A[0], B[0], u), l(D[0], C[0], u), v), y = l(l(A[1], B[1], u), l(D[1], C[1], u), v), s = Math.sin(Math.PI * u ** 0.8) * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.1)); return [x, y + 0.012 * Math.sin(Math.PI * u) * (1 - v), off + belly * s + 0.005 * Math.sin(u * 22) * (1 - v) ** 2 + 0.22 * belly * u * v]; });
    const uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 0.45) * 0.95, p.getY(i) * 1.35); return shade(new THREE.Mesh(geo, sailM));
  };
  const full = new THREE.Group(), reef = new THREE.Group();
  full.add(sail([0.15, 0.14], [-0.235, 0.15], [-0.235, 0.685], [0.13, 0.54], 0.075, 0.012), rod([0.15, 0.535, 0.012], [-0.255, 0.695, 0.03], 0.006, spar), rod([0.17, 0.137, 0.012], [-0.25, 0.147, 0.014], 0.005, spar));
  reef.add(sail([0.15, 0.14], [-0.235, 0.15], [-0.2, 0.4], [0.135, 0.33], 0.055, 0.012), rod([0.15, 0.327, 0.012], [-0.22, 0.408, 0.026], 0.006, spar), rod([0.17, 0.137, 0.012], [-0.25, 0.147, 0.014], 0.0085, spar));
  const jib = sail([0.49, 0.19], [0.13, 0.165], [0.1, 0.57], [0.11, 0.585], 0.05), miz = new THREE.Group(); miz.add(sail([-0.285, 0.145], [-0.5, 0.165], [-0.475, 0.425], [-0.3, 0.36], 0.04, 0.01), rod([-0.285, 0.355, 0.01], [-0.49, 0.432, 0.02], 0.005, spar));
  g.add(full, reef, jib, miz);
  // men: a hood, shoulders, knees under canvas
  const coat = weather(new THREE.MeshStandardMaterial({ color: "#3b352c", roughness: 1 }), { frag: "diffuseColor.rgb *= .7 + .6 * texture2D(tGrain, vO.xy * 6. + vO.z).b;" }), face = weather(new THREE.MeshStandardMaterial({ color: "#8a5a40", roughness: 0.9 })), pale = weather(new THREE.MeshStandardMaterial({ color: "#6f6450", roughness: 1 }));
  const man = (x, z, turn, lean, s = 1, m = coat) => { const q = new THREE.Group(), prof = [[0, -0.02], [0.034, -0.02], [0.037, 0.01], [0.033, 0.035], [0.024, 0.052], [0.012, 0.06], [0, 0.061]].map((a) => new THREE.Vector2(...a)), body = shade(new THREE.Mesh(new THREE.LatheGeometry(prof, 20), m)); body.scale.z = 0.78;
    const hood = shade(new THREE.Mesh(new THREE.SphereGeometry(0.0185, 18, 14), m)); hood.position.set(0.003, 0.071, 0); hood.scale.set(1, 1.14, 0.95); const fa = shade(new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 12), face)); fa.position.set(0.0105, 0.07, 0); const arm = rod([0.0, 0.04, 0.026], [0.034, 0.012, 0.022], 0.0085, m), arm2 = rod([0.0, 0.04, -0.026], [0.034, 0.012, -0.022], 0.0085, m);
    q.add(body, hood, fa, arm, arm2); q.position.set(x, 0.083, z); q.rotation.set(0, turn, lean); q.scale.setScalar(s); g.add(q); return q; };
  const crew = [man(-0.4, 0.0, 0, 0.05, 1.06), man(-0.235, 0.05, 2.6, 0.1, 1, pale), man(-0.2, -0.052, -0.4, 0.04), man(0.22, 0.03, 0.2, 0.08, 0.95), man(0.0, -0.06, 0.7, 0.02, 0.96, pale), man(0.32, -0.018, -0.15, 0.12, 0.95)];
  // ice: a second skin that grows in patches
  const iceA = { value: 0 }, iceM = weather(new THREE.MeshStandardMaterial({ color: "#dfeaf2", roughness: 0.3, side: THREE.DoubleSide }), { head: "uniform float uIceA;", frag: "float q = texture2D(tGrain, vO.xy * 1.6 + vO.z * .7).b * .6 + texture2D(tGrain, vO.xz * 4.).b * .4; if (q > uIceA) discard; diffuseColor.rgb *= .7 + .6 * q;" });
  const ik = iceM.onBeforeCompile; iceM.onBeforeCompile = (s) => { ik(s); s.uniforms.uIceA = iceA; };
  const ice = new THREE.Group(), lump = (x, y, z) => { const n = Math.sin(x * 61 + y * 37) * Math.sin(z * 71 + x * 23); return n; };
  for (const side of [-1, 1]) ice.add(shade(new THREE.Mesh(surf(90, 16, (u, v) => { const U = u * 2 - 1, q = hullAt(U, 0.34 + v * 0.7, side, 0.009), k = 0.009 * lump(...q) + 0.004 * lump(q[0] * 2.3, q[1] * 2, q[2] * 2); return [q[0], q[1], q[2] + side * k]; }), iceM)));
  ice.add(shade(new THREE.Mesh(surf(80, 14, (u, v) => { const U = u * 1.96 - 0.98, b = hullAt(U, 1.02, 1), w = v * 2 - 1, well = Math.exp(-(((U + 0.5) / 0.17) ** 4)); return [b[0], b[1] + 0.02 * (1 - w ** 4) * (1 - well) - well * 0.06 + 0.005 * lump(b[0], b[2] * w, w), b[2] * w]; }), iceM)));
  const rnd = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), icy = weather(new THREE.MeshStandardMaterial({ color: "#e6f0f6", roughness: 0.22 }));
  for (let i = 0; i < 74; i++) { const u = rnd() * 1.8 - 0.9, side = i % 2 ? 1 : -1, h = hullAt(u, 0.98, side, 0.006), L = 0.012 + 0.04 * rnd() ** 2, c = shade(new THREE.Mesh(new THREE.ConeGeometry(0.0032 + 0.002 * rnd(), L, 6), icy)); c.rotation.x = Math.PI; c.position.set(h[0], h[1] - L / 2, h[2] + side * 0.003); ice.add(c); }
  for (const [a, b, r] of [[[0.503, 0.19, 0], [0.3, 0.405, 0], 0.0055], [[0.1, 0.1, 0], [0.088, 0.6, 0], 0.0125], [[0.06, 0.1, 0.139], [0.078, 0.42, 0.05], 0.005], [[0.13, 0.1, -0.139], [0.1, 0.45, -0.045], 0.005], [[-0.3, 0.1, 0], [-0.313, 0.4, 0], 0.01]]) ice.add(rod(a, b, r, icy, r * 0.5));
  g.add(ice);
  // the sea anchor's line
  const warp = new THREE.Group(); { const pts = [[0.5, 0.17, 0], [0.62, 0.1, 0.01], [0.8, 0.035, 0.0], [1.15, 0.0, -0.02]].map((a) => new THREE.Vector3(...a)); warp.add(shade(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.004, 6), rope))); } g.add(warp);
  return { group: g, set(o) { full.visible = o.sail === "full"; reef.visible = o.sail === "reef"; jib.visible = o.sail !== "bare"; miz.visible = true; crew.forEach((c, i) => (c.visible = i < o.men)); iceA.value = Math.min(0.6, o.ice * 0.62); ice.visible = o.ice > 0.02; icy.visible = o.ice > 0.5; warp.visible = !!o.anchor; } };
}
