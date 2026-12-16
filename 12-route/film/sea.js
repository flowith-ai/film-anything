// The sea that is a chart. One sheet of paper, displaced by real wave physics and real elevation, printed, pencilled, salted and iced.
import * as THREE from "three";

export const D2R = Math.PI / 180;
export const merc = (lat) => Math.asinh(Math.tan(lat * D2R)) / D2R;
export const LON0 = -46, M0 = merc(-57.8);
export const P = (lat, lon) => [lon - LON0, M0 - merc(lat)]; // x east, z south, 1 unit = 1 degree of longitude
export const SHEET = { w: 25, h: 17.6 };

/* ---------- waves: the same sum in GLSL (paper) and JS (boat) ---------- */
const G = 0.72; // gravity at the boat's scale: 22 ft is 0.42 units
const WAVES = [ // degrees from the main direction, length, share, sharpness, which dial
  [4, 3.3, 0.52, 0.55, 0], [-27, 2.25, 0.36, 0.6, 0], [38, 1.6, 0.24, 0.6, 0],
  [-9, 1.02, 0.5, 0.65, 1], [52, 0.71, 0.3, 0.6, 1], [-48, 0.47, 0.17, 0.5, 1], [17, 0.33, 0.1, 0.4, 1],
].map(([deg, L, a, q, dial], i) => {
  const th = (-40 + deg) * D2R, k = (2 * Math.PI) / L;
  return { x: Math.cos(th), z: Math.sin(th), k, w: Math.sqrt(G * k), a, q, dial, ph: i * 2.399 };
});

export const U = {
  uT: { value: 0 }, uSwell: { value: 0.1 }, uChop: { value: 0.03 }, uDemH: { value: 0.32 },
  uWv: { value: new THREE.Vector4(-99, 0, 0.8, 1.3) }, // where the crest is, height, lean, width
  uWd: { value: new THREE.Vector4(1, 0, 0, 0) }, // direction, origin
  uCalm: { value: new THREE.Vector4(0, 0, 1, 0) }, uBoat: { value: new THREE.Vector4(0, 0, 1, 0) }, uBoatS: { value: 0.42 },
  uFocus: { value: new THREE.Vector3(0, 0, 0.3) }, uTurn: { value: new THREE.Vector2(1, 0) },
  tSG: { value: null }, tEI: { value: null }, tSO: { value: null }, bSG: { value: null }, bEI: { value: null }, bSO: { value: null },
  tChart: { value: null }, tLab: { value: null }, tTrack: { value: null }, tCrumple: { value: null }, tGrain: { value: null }, tFrost: { value: null },
  uCrumple: { value: 0.5 }, uLineW: { value: 0.02 }, uS: { value: 0 }, uPrint: { value: 1 },
  uDot: { value: [] }, uDotK: { value: 1 }, uRing: { value: new THREE.Vector4(0, 0, 0.3, 0) }, uRingK: { value: new THREE.Vector2(1, 1) },
  uLabP: { value: [] }, uLabR: { value: [] }, uLabUV: { value: [] }, uLabA: { value: [] },
  uFoam: { value: 0 }, uIce: { value: new THREE.Vector4(0, 0, 0, 0) }, uWet: { value: 0 }, uWhite: { value: 0 }, uSalt: { value: 0 },
  uGate: { value: new THREE.Vector4(1, 0, 99, 1.5) }, uDapple: { value: 0 }, uThin: { value: 0.35 },
  uFog: { value: 0.05 }, uSkyLo: { value: new THREE.Color() }, uSkyHi: { value: new THREE.Color() },
  uLine: { value: new THREE.Vector4(0, 0.03, 0.03, 0) }, uLineC: { value: new THREE.Color() }, uLineD: { value: new THREE.Vector3(0, 0, -1) },
};

// water lies quiet round the islands: centre and reach of each
export const LEE = [[-61.13, -55.08, 1.0], [-61.22, -54.05, 0.6], [-60.63, -45.6, 1.5], [-54.22, -37.2, 0.85], [-54.55, -36.4, 0.95]].map(([la, lo, r]) => [...P(la, lo), r]);
const lee = (x, z) => LEE.reduce((m, [a, b, r]) => m * (1 - 0.94 * Math.exp(-((((x - a) ** 2 + (z - b) ** 2) / (r * r)) ** 1.5))), 1);

const f = (x) => { const s = String(+x.toFixed(5)); return /[.e]/.test(s) ? s : s + "."; };
export const COMMON = /* glsl */ `
uniform float uT, uSwell, uChop, uDemH, uBoatS; uniform vec4 uWv, uWd, uCalm, uBoat;
uniform sampler2D tSG, tEI, tSO; uniform vec4 bSG, bEI, bSO;
const vec2 HALF = vec2(${f(SHEET.w / 2)}, ${f(SHEET.h / 2)});
float dem1(sampler2D t, vec4 b, vec2 p, float l) { vec2 u = (p - b.xy) / (b.zw - b.xy); vec2 m = step(vec2(.002), u) * step(u, vec2(.998)); return m.x * m.y > 0. ? textureLod(t, u, l).r : 0.; }
float dem(vec2 p, float l) { return dem1(tSG, bSG, p, l) + dem1(tEI, bEI, p, l) + dem1(tSO, bSO, p, l) * .8; }
vec3 sea(vec2 p, out float foam) {
  vec3 d = vec3(0.); foam = 0.;
  float e = min(HALF.x - abs(p.x), HALF.y - abs(p.y)), calm = smoothstep(.0, 2.2, e);
  calm *= 1. - uCalm.w * exp(-dot(p - uCalm.xy, p - uCalm.xy) / (uCalm.z * uCalm.z));
  float land = dem(p, 1.2), lq;
  ${LEE.map(([a, b, r]) => `lq = dot(p - vec2(${f(a)}, ${f(b)}), p - vec2(${f(a)}, ${f(b)})) / ${f(r * r)}; calm *= 1. - .94 * exp(-pow(lq, 1.5));`).join(" ")}
  float ph, a, c, s, st = 0.;
  ${WAVES.map((w) => `ph = ${f(w.k)} * (${f(w.x)} * p.x + ${f(w.z)} * p.y) - ${f(w.w)} * uT + ${f(w.ph)}; a = ${f(w.a)} * ${w.dial ? "uChop" : "uSwell"} * calm; s = sin(ph); c = cos(ph); d.y += a * s; d.xz += vec2(${f(w.x)}, ${f(w.z)}) * (${f(w.q)} * a * c); st += ${f(w.k)} * a * s;`).join("\n  ")}
  foam = clamp(st * .62, 0., 1.);
  if (uWv.y > 0.) {
    vec2 r = p - uWd.zw; float q = dot(r, uWd.xy) - uWv.x, l = dot(r, vec2(-uWd.y, uWd.x));
    float H = uWv.y * (1. - .16 * smoothstep(1., 7., abs(l + .6)) + .03 * sin(l * 1.3 + .6) + .014 * sin(l * 3.7 + uT * .7) + .006 * sin(l * 13.1) + .004 * sin(l * 31.));
    q += .16 * sin(l * .8 + 1.) + .03 * sin(l * 3.1);
    float s1 = q > 0. ? q / (uWv.w * .62) : q / (uWv.w * 1.7), y = pow(1. / cosh(s1 * 1.25), 1.5), top = y * y * y * y;
    d.y = d.y * (1. - .55 * y) + H * y - H * .1 * exp(-pow((s1 - 1.9) / .8, 2.));
    float lean = uWv.z * top * H * (q > 0. ? 1. : .9);
    d.xz += uWd.xy * lean; d.y -= .13 * uWv.z * H * smoothstep(.86, 1., y) * smoothstep(-.12, .22, s1);
    foam = max(foam, smoothstep(.5, 1., y) * .98);
  }
  // the paper gives way to the hull and bunches a little round it
  vec2 b = p - uBoat.xy; b = vec2(b.x * uBoat.z + b.y * uBoat.w, -b.x * uBoat.w + b.y * uBoat.z) / uBoatS; float k = length(b / vec2(.5, .155));
  d.y += uBoatS * (-.1 * smoothstep(.95, .55, k) + .03 * exp(-pow((k - 1.18) * 4., 2.)) * (1. + .9 * smoothstep(.1, .5, b.x)));
  d.y += land * uDemH;
  return d;
}`;

// what the boat feels
export function seaAt(x, z, s) {
  let X = 0, Y = 0, Z = 0;
  const c = s.calm?.w ? 1 - s.calm.w * Math.exp(-((x - s.calm.x) ** 2 + (z - s.calm.z) ** 2) / s.calm.r ** 2) * 1 : 1, quiet = lee(x, z);
  for (const w of WAVES) {
    const ph = w.k * (w.x * x + w.z * z) - w.w * s.sea + w.ph, a = w.a * (w.dial ? s.chop : s.swell) * c * quiet;
    Y += a * Math.sin(ph); X += w.x * w.q * a * Math.cos(ph); Z += w.z * w.q * a * Math.cos(ph);
  }
  const g = s.wave;
  if (g && g.H > 0) {
    const rx = x - g.ox, rz = z - g.oz, l = -rx * g.dz + rz * g.dx;
    let q = rx * g.dx + rz * g.dz - g.at + 0.16 * Math.sin(l * 0.8 + 1) + 0.03 * Math.sin(l * 3.1);
    const s1 = q > 0 ? q / (g.W * 0.62) : q / (g.W * 1.7), y = (1 / Math.cosh(s1 * 1.25)) ** 1.5;
    Y = Y * (1 - 0.55 * y) + g.H * y - g.H * 0.1 * Math.exp(-(((s1 - 1.9) / 0.8) ** 2));
    X += g.dx * g.lean * y ** 4 * g.H; Z += g.dz * g.lean * y ** 4 * g.H;
  }
  return [x + X, Y, z + Z];
}

/* ---------- light that clouds can cut, and air ---------- */
export const AIR = /* glsl */ `
uniform vec4 uGate; uniform float uDapple, uFog; uniform vec3 uSkyLo, uSkyHi, uLineC, uLineD; uniform vec4 uLine; uniform sampler2D tGrain;
float gate(vec3 w) { vec2 q = w.xz + vec2(0., w.y * 1.2); float n = texture2D(tGrain, q * .021 + .3).g - .5, k = dot(q, uGate.xy);
  float g = smoothstep(-uGate.w, uGate.w, uGate.z - k + n * 2.6); return g * mix(1., smoothstep(.3, .62, texture2D(tGrain, q * .032 + vec2(uT * .012, .1)).g), uDapple); }
vec3 skyAt(vec3 d) { float h = max(d.y, 0.); vec2 q = vec2(atan(d.x, -d.z) * .16, h * .95 + .2); float r1 = texture2D(tGrain, q * .7 + .13).g; q += (r1 - .5) * .11; float w = texture2D(tGrain, q * vec2(1., 1.35) + .13).g, w2 = texture2D(tGrain, q * vec2(1.6, 4.) + .41).b;
  vec3 c = mix(uSkyLo, uSkyHi, smoothstep(.02, .5, h + (w - .5) * .3 * smoothstep(.0, .09, h))); float bloom = smoothstep(.035, .0, abs(w - .5 + (w2 - .5) * .08)); float up = smoothstep(.0, .09, h); c *= 1. + up * ((w - .5) * .62 - .09 * bloom + (w2 - .5) * .14);
  float a = smoothstep(uLine.w, 1., dot(normalize(vec3(d.x, 0., d.z)), uLineD)), l = exp(-pow((h - uLine.y - (w2 - .5) * .02 * up) / uLine.z, 2.)); return c + uLineC * uLine.x * a * l; }
vec3 air(vec3 c, vec3 w) { vec3 v = w - cameraPosition; float r = length(v), k = 1. - exp(-pow(r * uFog, 1.6)); return mix(c, skyAt(normalize(vec3(v.x, max(v.y, 0.) * .6, v.z))), k); }`;

const GATED = THREE.ShaderChunk.lights_fragment_begin.replace(
  "getDirectionalLightInfo( directionalLight, directLight );",
  `getDirectionalLightInfo( directionalLight, directLight );
		#if UNROLLED_LOOP_INDEX == 0
		float fGate = gate(vW); directLight.color *= fGate; vec3 sunCol = directLight.color, sunDir = directLight.direction;
		#endif`,
).replace(/#if \( NUM_RECT_AREA_LIGHTS > 0 \)/, `
#ifdef THIN
	{ float th = max(0., dot(-normal, sunDir)); DirectionalLightShadow ds = directionalLightShadows[0];
	float sh = getShadow(directionalShadowMap[0], ds.shadowMapSize, ds.shadowIntensity, -THIN, ds.shadowRadius, vDirectionalShadowCoord[0]);
	reflectedLight.directDiffuse += sunCol * sh * th * thinK * material.diffuseColor * RECIPROCAL_PI * vec3(1., .9, .72); }
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 )`);

// any ordinary material: the same clouds and the same air as the sea
export function weather(m, { thin = 0, frag = "", head = "" } = {}) {
  m.onBeforeCompile = (s) => {
    for (const k of ["uGate", "uDapple", "uFog", "uSkyLo", "uSkyHi", "uLineC", "uLineD", "uLine", "tGrain", "uT", "uIce", "tFrost"]) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vW, vO;\nvoid main() {").replace("#include <fog_vertex>", "vW = (modelMatrix * vec4(transformed, 1.)).xyz; vO = position;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec3 vW, vO; uniform float uT; ${AIR}\n${head}\n${thin ? `#define THIN .004\nconst float thinK = ${f(thin)};` : ""}\nvoid main() {`)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + frag)
      .replace("#include <lights_fragment_begin>", GATED)
      .replace("#include <opaque_fragment>", "outgoingLight = air(outgoingLight, vW);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "weather" + thin + frag + head;
  return m;
}

/* ---------- the sheet ---------- */
export const NLAB = 10, NDOT = 16;
export function sheet(nx = 820, nz = 620) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i += 3) { pos[i] = (k / (nx - 1)) * 2 - 1; pos[i + 2] = (j / (nz - 1)) * 2 - 1; }
  for (let j = 0, i = 0; j < nz - 1; j++) for (let k = 0; k < nx - 1; k++) { const a = j * nx + k; idx[i++] = a; idx[i++] = a + nx; idx[i++] = a + 1; idx[i++] = a + 1; idx[i++] = a + nx; idx[i++] = a + nx + 1; }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  // the grid is dense where we look and loose far away; the surface itself is a function of the place, so nothing swims
  const place = `uniform vec3 uFocus; uniform vec2 uTurn;
  vec2 put(vec2 g) { vec2 a = mix(g, g * g * g, 1. - uFocus.z), c = clamp(uFocus.xy, -HALF, HALF), r = a * (HALF + abs(c)) * (1. + .6 * abs(uTurn.y)); return clamp(c + vec2(r.x * uTurn.x - r.y * uTurn.y, r.x * uTurn.y + r.y * uTurn.x), -HALF, HALF); }`;
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.86, side: THREE.DoubleSide });
  m.defines.USE_UV = ""; delete m.defines.USE_UV;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("void main() {", `${COMMON}\n${place}\nvarying vec2 vP; varying vec3 vW, vTx, vTz; varying float vFoam;\nvoid main() {
      vec2 pp = put(position.xz); float fo, fx; vec3 d0 = sea(pp, fo), dx = sea(pp + vec2(.007, 0.), fx), dz = sea(pp + vec2(0., .007), fx);
      vec3 base = vec3(pp.x, 0., pp.y) + d0, tx = (vec3(.007, 0., 0.) + dx - d0) / .007, tz = (vec3(0., 0., .007) + dz - d0) / .007; vP = pp; vFoam = fo; vTx = tx; vTz = tz;`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(cross(tz, tx));")
      .replace("#include <begin_vertex>", "vec3 transformed = base;")
      .replace("#include <fog_vertex>", "vW = base;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", `${COMMON}\n${AIR}\n#define THIN .006\nuniform float uThin;\nfloat landK = 0.;\n#define thinK (uThin * (1. - .85 * landK))\n${PAPER}\nvoid main() {`)
      .replace("#include <color_fragment>", PAPER_MAIN)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;")
      .replace("#include <normal_fragment_maps>", "{ vec3 nw = normalize(cross(vTz, vTx)), bn = normalize(nw - (normalize(vTx) * bump.x + normalize(vTz) * bump.y)); normal = normalize((viewMatrix * vec4(bn, 0.)).xyz) * faceDirection; }")
      .replace("#include <lights_fragment_begin>", GATED)
      .replace("#include <opaque_fragment>", "outgoingLight = air(outgoingLight - totalSpecular * (1. - shine), vW);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "sheet";
  const dm = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  dm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("void main() {", `${COMMON}\n${place}\nvoid main() {`).replace("#include <begin_vertex>", "float fo; vec2 pp = put(position.xz); vec3 transformed = vec3(pp.x, 0., pp.y) + sea(pp, fo);");
  };
  const mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}

const PAPER = /* glsl */ `
varying vec2 vP; varying vec3 vW, vTx, vTz; varying float vFoam;
uniform sampler2D tChart, tLab, tTrack, tCrumple, tFrost;
uniform float uCrumple, uLineW, uS, uPrint, uDotK, uFoam, uWet; uniform vec4 uRing, uIce; uniform vec2 uRingK; uniform float uWhite, uSalt;
uniform vec4 uDot[${NDOT}], uLabP[${NLAB}], uLabUV[${NLAB}], uLabA[${NLAB}]; uniform vec2 uLabR[${NLAB}];
const float M0 = ${f(M0)};
float hair(float d, float w, float fw) { return clamp((w * .5 - abs(d)) / max(fw, 1e-5) + .5, 0., 1.) * min(1., w / max(fw, 1e-5) + .25); }
float latOf(float z) { return degrees(atan(sinh(radians(M0 - z)))); }
float lead(float cov, float tooth, float press) { return cov * smoothstep(1. - press - .3, 1. - press + .3, tooth); }`;

const PAPER_MAIN = /* glsl */ `
  vec2 p = vP, dX = dFdx(p), dY = dFdy(p); float fw = max(length(vec2(dX.x, dY.x)), length(vec2(dX.y, dY.y)));
  vec2 ragged = vec2(texture2D(tGrain, p.yy * .31 + .2).b, texture2D(tGrain, p.xx * .31 + .7).b) - .5;
  vec2 rag2 = vec2(texture2D(tGrain, p.yy * .07 + .4).b, texture2D(tGrain, p.xx * .07 + .9).b) - .5; if (abs(p.x) > HALF.x - .08 + ragged.x * .035 + rag2.x * .12 || abs(p.y) > HALF.y - .08 + ragged.y * .035 + rag2.y * .12) discard;
  vec3 gr = texture2D(tGrain, p * .62).rgb, gr2 = texture2D(tGrain, p * 2.3 + .37).rgb; float tooth = mix(gr.r, gr2.r, .6), stain = texture2D(tGrain, p * .046 + .11).g, stain2 = texture2D(tGrain, p * .13 + .52).g;
  vec3 c0 = texture2D(tCrumple, p * .058 + .21).rgb, c1 = texture2D(tCrumple, mat2(.83, .56, -.56, .83) * p * .171).rgb, c2 = texture2D(tCrumple, p * .53 + .37).rgb;
  vec2 bump = (c0.rg - .5) * .6 * min(1., uCrumple * 2.) + ((c1.rg - .5) * 1.05 + (c2.rg - .5) * .75) * uCrumple; float crease = max(c0.b * .6, max(c1.b * .8, c2.b * .6) * min(1., uCrumple * 1.5));
  // folds of a sheet that has been in a pocket
  vec2 fp = p / vec2(${f(SHEET.w / 6)}, ${f(SHEET.h / 4)}) + vec2(0., 0.), fd = (fract(fp + .5) - .5) * vec2(${f(SHEET.w / 6)}, ${f(SHEET.h / 4)}); vec2 fl = exp(-pow(fd / .035, vec2(2.))); bump += sign(fd) * exp(-abs(fd) / .09) * .16; crease = max(crease, max(fl.x, fl.y) * .7);
  bump += (vec2(dFdx(tooth), dFdy(tooth))) * .0;
  float edge = min(HALF.x - abs(p.x), HALF.y - abs(p.y));
  vec3 paper = vec3(.79, .69, .52); paper *= mix(.8, 1.1, stain) * mix(.9, 1.07, stain2); paper = mix(paper, paper * vec3(.72, .6, .46), smoothstep(1.1, 0., edge + (stain2 - .5) * 1.2) * .75);
  float tide = smoothstep(.035, 0., abs(stain - .46 + (stain2 - .5) * .12)) * .5 + smoothstep(.02, 0., abs(stain2 - .62)) * .35; paper *= 1. - .16 * tide;
  paper *= 1. + (tooth - .5) * .16; paper = mix(paper, vec3(.86, .82, .72), crease * .34);
  float rough = .88, land = dem(p, 0.), inkA = 0.;
  // print
  vec2 uv = (p + HALF) / (2. * HALF); float pxs = fw / (2. * HALF.x) * 8192., v = texture2D(tChart, uv).r; v = mix(smoothstep(.5 - max(.09, pxs * .5), .5 + max(.09, pxs * .5), v), v, smoothstep(.6, 1.5, pxs));
  inkA = v * .92;
  vec2 neat = HALF - .62; if (abs(p.x) < neat.x && abs(p.y) < neat.y && land <= 0.0002) {
    float la = latOf(p.y), gx = p.x - floor(p.x + .5), gz = (la - floor(la + .5)) / cos(radians(la)), x5 = abs(fract((p.x - 1.) / 5. + .5) - .5) * 5., z5 = abs(fract(la / 5. + .5) - .5) * 5.;
    inkA = max(inkA, max(hair(gx, x5 < .4 ? .008 : .005, fw) * (x5 < .4 ? 1. : .7), hair(gz, z5 < .4 ? .008 : .005, fw) * (z5 < .4 ? 1. : .7)) * .55); }
  // land: coast, contours every 250 m, hachures down the slope
  float L2 = dem(p, 2.5); if (L2 > 0.00001) { float e = .004; vec2 gd = vec2(dem(p + vec2(e, 0.), 1.) - dem(p - vec2(e, 0.), 1.), dem(p + vec2(0., e), 1.) - dem(p - vec2(0., e), 1.)) / (2. * e); float sl = length(gd);
    float c0 = land - .0012, cw = max(fwidth(land), 1e-5); inkA = max(inkA, clamp(1.4 - abs(c0) / (cw * 1.5 + .0006), 0., 1.) * .95);
    float n = land * 3000. / 250., cf = abs(fract(n + .5) - .5) / max(fwidth(n), 1e-4); inkA = max(inkA, (1. - smoothstep(.3, 1.1, cf)) * step(.0015, land) * .42);
    vec2 dir = gd / max(sl, 1e-4); float ac = dot(p, vec2(-dir.y, dir.x)) * 120.; inkA = max(inkA, smoothstep(.62, .9, sin(ac) * .5 + .5) * smoothstep(1.2, 5., sl) * .3 * smoothstep(.012, .004, fw));
    paper = mix(paper, vec3(.86, .83, .76), smoothstep(.0003, .003, land) * .6); bump *= mix(1., .35, smoothstep(0., .002, land)); landK = smoothstep(0., .002, land); }
  // coast shading, three lines out to sea as engravers did it
  float sh5 = dem(p, 5.2); if (land <= .0002 && sh5 > .00004) { float q = sh5 * 900.; inkA = max(inkA, (hair(q - 1.4, .24, fwidth(q)) + hair(q - .6, .14, fwidth(q)) + hair(q - .24, .07, fwidth(q))) * .0); }
  inkA *= uPrint * (.78 + .5 * tooth) * (1. - crease * .55); vec3 col = mix(paper, vec3(.085, .07, .06), clamp(inkA, 0., .95));
  // pencil
  float g = 0.; vec2 wob = (vec2(gr.b, texture2D(tGrain, p * .62 + .5).b) - .5) * .016; vec4 tr = texture2D(tTrack, (p + wob + HALF) / (2. * HALF));
  float w = uLineW * (.85 + .5 * stain2); if (tr.g < uS) { float cv = clamp((w * .5 - abs(tr.r)) / max(fw, .003) + .5, 0., 1.); g = max(g, lead(cv, tooth, .78)); g = max(g, lead(clamp((w * .9 - abs(tr.r)) / .02, 0., 1.), tooth, .25) * .5); }
  vec3 gold = vec3(0.); float goldA = 0.;
  for (int i = 0; i < ${NDOT}; i++) { vec4 d = uDot[i]; if (d.w <= 0.) continue; float r = length(p + wob * .6 - d.xy); if (r > .8 * uDotK) continue; float k = uDotK;
    if (d.z > .5) { float rr = .085 * k; float a = atan(p.y - d.y, p.x - d.x) / 6.2832 + .5; float on = step(a, d.w * 1.05); g = max(g, lead(clamp((.011 * k - abs(r - rr)) / max(fw, .003) + .5, 0., 1.) * on, tooth, .85)); g = max(g, lead(clamp((.02 * k - r) / max(fw, .003) + .5, 0., 1.), tooth, .95));
      float gk = k * (.8 + .22 * (d.z - 1.)), ga = smoothstep(.15 * gk, .10 * gk, r + (stain2 - .5) * .07 * k + (gr.b - .5) * .02 * k) * smoothstep(.4, 1., d.w) * min(1., d.z - 1.); goldA = max(goldA, ga * (.72 + .28 * smoothstep(.085 * k, .135 * k, r))); }
    else { if (d.z > .1) { k *= 2.1; } g = max(g, lead(clamp((.0085 * k - abs(r - .042 * k)) / max(fw, .003) + .5, 0., 1.) * d.w, tooth, .85)); } }
  if (uRing.w > 0.) { float r = length(p + wob * 1.5 - uRing.xy), th = atan(p.y - uRing.y, p.x - uRing.x) / 6.28319 + .5, rr = uRing.z * (1. + .012 * sin(th * 12.6 + 1.)), a = th * max(8., floor(rr * 34.)), dash = mix(1., step(.36, fract(a)), uRingK.x) * step(th, uRingK.y);
    g = max(g, lead(clamp((uLineW * (.42 + .4 * (1. - uRingK.x)) - abs(r - rr)) / max(fw, .003) + .5, 0., 1.) * dash, tooth, .78) * uRing.w); col *= 1. - .17 * uRingK.x * uRing.w * smoothstep(rr * 1.02, rr * .75, r) * (.55 + .9 * tooth); }
  float salt = 0., ink2 = 0., shine = .12;
  for (int i = 0; i < ${NLAB}; i++) { vec4 a = uLabA[i]; if (a.x <= 0.) continue; vec4 lp = uLabP[i]; vec2 r = p + wob * .25 - lp.xy, cs = uLabR[i]; vec2 q = vec2(r.x * cs.x + r.y * cs.y, -r.x * cs.y + r.y * cs.x) / lp.zw; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue;
    vec2 s = uLabUV[i].zw; vec2 gx = vec2(dX.x * cs.x + dX.y * cs.y, -dX.x * cs.y + dX.y * cs.x) / lp.zw * s, gy = vec2(dY.x * cs.x + dY.y * cs.y, -dY.x * cs.y + dY.y * cs.x) / lp.zw * s;
    float m = textureGrad(tLab, uLabUV[i].xy + q * s, gx, gy).r * smoothstep(0., .02, a.y * 1.04 - q.x - (q.y - .5) * .012) * a.x; m = smoothstep(.1, .72, m); if (a.z > .5) salt = max(salt, m * smoothstep(.05, .4, tooth + m * .35)); else ink2 = max(ink2, lead(m, tooth, .97)); }
  // gold wash under the pencil: only the sun has colour
  col = mix(col, vec3(.93, .46, .055) * (.75 + .5 * tooth), goldA * .9);
  col = mix(col, vec3(.07, .072, .082), clamp(g, 0., 1.) * .93); 
  // wet paper is darker
  col *= mix(1., .62 + .2 * stain2, uWet);
  // ice
  if (uIce.w > 0.) { float r = length(p - uIce.xy), reach = uIce.z * (1. + (stain2 - .5) * .9) - r; vec3 f1 = texture2D(tFrost, p * .42).rgb, f2 = texture2D(tFrost, mat2(.8, .6, -.6, .8) * p * 1.05 + .3).rgb; float fr = max(f1.r, f2.r * .85);
    float a = smoothstep(.0, .5, reach) , thick = smoothstep(.0, 1.6, reach); float ic = clamp(smoothstep(1. - a * .95, 1.16 - a * .95, fr + thick * .14) , 0., 1.) * uIce.w; col = mix(col, vec3(.84, .88, .9) * (.78 + .3 * fr), ic * (.62 + .3 * thick)); bump += ((f1.gb - .5) * .9 + (f2.gb - .5) * .8) * ic; rough = mix(rough, .42, ic); shine = mix(shine, 1., ic); }
  // salt: foam on this sea is dry
  float fo = clamp(vFoam * uFoam, 0., 1.); fo = max(fo, uWhite * 1.25); if (fo > .2 || salt > 0.) { vec2 fp2 = mat2(.64, .77, -.77, .64) * p; if (uWv.y > 0.) { vec2 rr = p - uWd.zw; fp2 = vec2(dot(rr, uWd.xy) * .42 - uWv.x * .3, dot(rr, vec2(-uWd.y, uWd.x)) * 2.1 + .3 * gr.b); } float n = texture2D(tGrain, fp2 * vec2(.9, .34) + .6).b * .62 + gr.b * .2 + gr2.r * .18;
    float a = max(smoothstep(0., .07, fo * 1.12 - .22 - n), salt); col = mix(col, vec3(.95, .915, .84), a * .97); bump += (vec2(gr2.r, gr.r) - .5) * 1.1 * a; rough = mix(rough, .6, a); }
  col = mix(col, vec3(.045, .046, .055), clamp(ink2, 0., 1.) * .96);
  bump += (vec2(gr.r - texture2D(tGrain, p * .62 + vec2(.0009, 0.)).r, gr.r - texture2D(tGrain, p * .62 + vec2(0., .0009)).r)) * .5 * smoothstep(.012, .003, fw);
  diffuseColor.rgb = col; totalEmissiveRadiance += vec3(.5, .56, .58) * salt * uSalt;`;

/* ---------- sky: a wash on paper ---------- */
export function sky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: U,
    vertexShader: "varying vec3 vD; void main() { vD = position; vec4 q = projectionMatrix * viewMatrix * vec4(position * 1. + cameraPosition, 1.); gl_Position = q.xyww; }",
    fragmentShader: `varying vec3 vD; uniform float uT; ${AIR}\nvoid main() { gl_FragColor = vec4(skyAt(normalize(vD)), 1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
