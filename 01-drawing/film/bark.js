// Birch bark as a surface that can be scratched. Scratches are not a texture: every frame each piece of line is drawn as a
// small groove with real width and depth into a buffer seen by the same camera, and the bark is lit with it. So a close-up stays sharp at any size.
import * as THREE from "three";
export const U = 100, OX = 1000, OY = 850; // photograph pixels to world
export const P3 = (x, y, z = 0) => new THREE.Vector3((x - OX) / U, (OY - y) / U, z / U);
const NOISE = /* glsl */ `
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;

// the fine skin of the bark, baked once: rg slope, b height, a tone. One tile is 320 px of bark.
export function skin(renderer) {
  const N = 2048, mk = (o) => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, ...o });
  const a = mk({}), b = mk({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const vs = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const one = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: `varying vec2 v;
    float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    vec2 h2(vec2 p){ float a = h1(p) * 6.2832; return vec2(cos(a), sin(a)); }
    float pn(vec2 p, vec2 n){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); vec2 a = mod(i, n), b = mod(i + 1., n); return clamp(.5 + .72 * mix(mix(dot(h2(a), f), dot(h2(vec2(b.x,a.y)), f-vec2(1,0)), u.x), mix(dot(h2(vec2(a.x,b.y)), f-vec2(0,1)), dot(h2(b), f-1.), u.x), u.y), 0., 1.); }
    void main(){ vec2 w = vec2(pn(v*vec2(5,9), vec2(5,9)), pn(v*vec2(9,5)+3., vec2(9,5))) - .5;
      float fib = pn(vec2(v.x*110. + w.x*3., v.y*7.), vec2(110,7)) * .55 + pn(vec2(v.x*236. + w.x*5., v.y*15.), vec2(236,15)) * .45;
      float grain = pn(v*420., vec2(420)) * .5 + pn(v*210., vec2(210)) * .5;
      float lump = pn(v*vec2(14,9)+w, vec2(14,9)) * .6 + pn(v*vec2(34,23), vec2(34,23)) * .4;
      float pit = smoothstep(.74, .92, pn(v*vec2(80,46), vec2(80,46))) * smoothstep(.48,.7, pn(v*vec2(9,7), vec2(9,7)));
      float hair = smoothstep(.93, 1., pn(vec2(v.x*64. + w.x*9., v.y*3.), vec2(64,3)));
      gl_FragColor = vec4(fib*.62 + grain*.34 + lump*.50 - pit*.50 - hair*.20, fib, grain, pit + hair*.5); }` });
  const two = new THREE.ShaderMaterial({ uniforms: { m: { value: a.texture } }, vertexShader: vs, fragmentShader: `varying vec2 v; uniform sampler2D m; void main(){ float e = 1./2048.; vec4 c = texture2D(m, v); float r = texture2D(m, v+vec2(e,0)).r, l = texture2D(m, v-vec2(e,0)).r, u = texture2D(m, v+vec2(0,e)).r, d = texture2D(m, v-vec2(0,e)).r;
      gl_FragColor = vec4((r-l)*3.2, (u-d)*3.2, c.g, c.b*.5 + (1.-c.a)*.5); }` });
  for (const [m, t] of [[one, a], [two, b]]) { q.material = m; q.frustumCulled = false; renderer.setRenderTarget(t); renderer.render(q, cam); }
  renderer.setRenderTarget(null); a.dispose(); return b.texture;
}

/* ---------- grooves ---------- */
export class Grooves {
  constructor(renderer, max = 9000) {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.max = max; this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const g = (this.geo = new THREE.InstancedBufferGeometry()); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [n, k] of [["ab", 4], ["wd", 4], ["tp", 2]]) { this[n] = new Float32Array(max * k); const at = new THREE.InstancedBufferAttribute(this[n], k); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at); }
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: {}, vertexShader: `in vec4 ab, wd; in vec2 tp; out vec2 vq; flat out vec4 vab, vwd; flat out vec2 vtp;
      void main(){ vec2 a = ab.xy, b = ab.zw, d = b - a; float l = length(d); d = l > 1e-4 ? d / l : vec2(1,0); vec2 n = vec2(-d.y, d.x); float m = max(wd.x, wd.y) * 2.5 + .5; vec2 p = mix(a - d*m, b + d*m, position.x*.5+.5) + n * position.y * m; vq = p; vab = ab; vwd = wd; vtp = tp; gl_Position = projectionMatrix * viewMatrix * vec4(p / ${U}., 0., 1.); }`,
      fragmentShader: `precision highp float; in vec2 vq; flat in vec4 vab, vwd; flat in vec2 vtp; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      void main(){ vec2 a = vab.xy, d = vab.zw - a, r = vq - a; float t = clamp(dot(r,d)/max(dot(d,d),1e-6),0.,1.); vec2 e = r - d*t; float w = mix(vwd.x,vwd.y,t), D = mix(vwd.z,vwd.w,t), x = length(e), s = x / max(w,.01); if (s > 2.4 || D < .01) discard;
        float cup = s < 1. ? (1.-s*s)*(1.-s*s) : 0., key = s < 1. ? .35 + .6*cup*min(D,1.4)/1.4 + .001 : .34*(1.-(s-1.)/1.4)*min(D,1.4)/1.4; key = clamp(key, .001, .99);
        o0 = vec4(x > 1e-3 ? e/x : vec2(1,0), s, w); o1 = vec4(D, vtp.x, vtp.y, key); gl_FragDepth = 1. - key; }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.n = 0;
  }
  start(n = 0) { this.n = n; }
  // px of the photograph in, y turned up
  put(x0, y0, x1, y1, w0, w1, d0, d1, type, along) {
    if (this.n >= this.max) return; const i = this.n++, a = this.ab, b = this.wd, c = this.tp;
    a[4 * i] = x0 - OX; a[4 * i + 1] = OY - y0; a[4 * i + 2] = x1 - OX; a[4 * i + 3] = OY - y1; b[4 * i] = w0; b[4 * i + 1] = w1; b[4 * i + 2] = d0; b[4 * i + 3] = d1; c[2 * i] = type; c[2 * i + 1] = along;
  }
  end() { this.geo.instanceCount = this.n; for (const n of ["ab", "wd", "tp"]) { const a = this.geo.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
  render(renderer, camera) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, camera); renderer.setRenderTarget(was); }
}

/* ---------- the bark itself ---------- */
const PROFILE = /* glsl */ `
  float prof(float s, float D, float w, float type){ s = abs(s); float c = s < 1. ? (1.-s*s)*(1.-s*s) : 0.; float k = (s-1.22)/.34; return type > .5 ? w*(-.30*(1.-smoothstep(.55,1.,s)) + .16*exp(-k*k*.6)) : D*w*(-.95*c + .30*exp(-k*k)); }
  float slope(float s, float D, float w, float type){ float e = .03; return (prof(s+e,D,w,type)-prof(s-e,D,w,type))/(2.*e*w); }`;
export function barkMaterial(u, { desk = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; uniform sampler2D tSkin, tBark, tEdge, tG0, tG1; uniform vec2 uRes; uniform float uFree, uGobo, uTone, uRelief; uniform vec4 uCrop; ${NOISE} ${PROFILE}
        vec4 g0, g1; vec2 q; vec3 nW; float gShade = 1.;
        float edgeAt(vec2 px){ vec2 c = (px - uCrop.xy) / (uCrop.zw - uCrop.xy); if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1.) return -40.; return (texture2D(tEdge, vec2(c.x, 1.-c.y)).r * 255. - 128.) / 4.; }
        float lit(vec3 L){ if (g1.w < .002) return 1.; float lx = dot(L.xy, g0.xy), k = L.z / max(abs(lx), .02), h = prof(g0.z, g1.x, g0.w, g1.y), o = 0.; for (int i = 1; i < 9; i++) { float a = float(i)*.24; o = max(o, smoothstep(0., g0.w*.16, prof(g0.z + sign(lx)*a, g1.x, g0.w, g1.y) - h - a*g0.w*k)); } return 1. - .92*o; }
        float gobo(vec2 p){ float a = fbm(vec2(p.x*.0021 + p.y*.0009, p.y*.0011 - 3.)), b = fbm(vec2(p.x*.0062 + p.y*.0024, p.y*.0016 + 9.)); return 1. - uGobo * (1. - smoothstep(.36, .56, a*.62 + b*.38)); }`)
      .replace("#include <color_fragment>", desk ? `
        q = vW.xy * ${U}.; vec2 px = vec2(q.x + ${OX}., ${OY}. - q.y); vec4 s1 = texture2D(tSkin, q.yx * vec2(1./260., 1./900.)), s2 = texture2D(tSkin, q.yx*vec2(1./900., 1./2600.) + .3); float ring = fbm(vec2(q.y*.02 + fbm(q*.004)*3., q.x*.0015));
        diffuseColor.rgb = mix(vec3(.016,.009,.005), vec3(.050,.027,.013), clamp(ring*.9 + s1.b*.25 - .1, 0., 1.)); float e = edgeAt(px + vec2(-26., -30.)); diffuseColor.rgb *= mix(1., .16, smoothstep(-16., 12., e)); nW = normalize(vec3(-(s1.yx*.10 + s2.yx*.5), 1.));` : `
        q = vW.xy * ${U}.; vec2 px = vec2(q.x + ${OX}., ${OY}. - q.y); vec2 sc = gl_FragCoord.xy / uRes; g0 = texture2D(tG0, sc); g1 = texture2D(tG1, sc);
        vec4 s1 = texture2D(tSkin, q / 320.), s2 = texture2D(tSkin, vec2(q.x*.94 + q.y*.07, q.y*.97 - q.x*.05) / 1130. + .37), s3 = texture2D(tSkin, q / 91. + .61);
        vec2 c = (px - uCrop.xy) / (uCrop.zw - uCrop.xy), r = (px - vec2(650., 450.)) / vec2(880., 760.); r = 1. - abs(mod(r, 2.) - 1.); vec2 c2 = (vec2(650., 450.) + r*vec2(880., 760.) - uCrop.xy) / (uCrop.zw - uCrop.xy); c = mix(c, c2, step(.5, uFree));
        vec3 base = texture2D(tBark, vec2(c.x, 1.-c.y)).rgb; float lum = dot(base, vec3(.3,.6,.1));
        // the photograph is bright: give the bark back its depth, keep its hue
        float big = fbm(q*.0042 + 5.), mid = fbm(q*.017 + 31.);
        base = mix(base, lum * vec3(1.045, .985, .86), .62); base = pow(base, vec3(1.22, 1.30, 1.42)) * .95; base *= mix(vec3(1.), vec3(.82,.70,.54), smoothstep(.44,.80, big*.7 + mid*.3) * .42); base *= mix(vec3(1.), vec3(.76,.65,.52), smoothstep(.55,.8,mid)*.28);
        base *= .70 + .26*s1.b + .12*(s2.b-.5) + .22*s3.b; base *= mix(.72, 1., smoothstep(.45, .72, s1.a)); base *= uTone;
        vec2 gr = s1.rg * .62 * uRelief + s2.rg * .55 * uRelief + s3.rg * .34 * uRelief; float rough = .74 + .18*s1.b;
        if (g1.w > .001) { float s = g0.z, D = g1.x, w = g0.w; 
          if (g1.y < .5) { float bead = smoothstep(.30,.62, s1.b*.55 + s3.b*.45), in1 = (1.-smoothstep(.62,1.04,s)) * clamp(D*1.35,0.,1.), core = (1.-smoothstep(.0,.75,s))*clamp(D,0.,1.);
            vec3 raw = mix(vec3(.36,.205,.095), vec3(.120,.056,.024), core*.75 + .2*bead); base = mix(base, raw, in1 * mix(.68, 1., bead)); float lip = exp(-pow((s-1.24)/.3,2.)) * clamp(D,0.,1.); base = mix(base, base*1.1 + vec3(.05,.035,.015), lip*.55); gr += g0.xy * slope(s,D,w,0.) * (.8 + .4*bead); rough = mix(rough,.92,in1); }
          else { float in1 = 1.-smoothstep(.80,1.06,s + (s3.b-.5)*.25), rib = s1.b; vec3 dk = mix(vec3(.030,.018,.014), vec3(.105,.058,.040), rib*.8 + .25*s3.b); dk = mix(dk, vec3(.17,.075,.03), smoothstep(.65,.95,s)*.55); base = mix(base, dk, in1 * min(1., D)); float rim = exp(-pow((s-1.25)/.35,2.)); base = mix(base, base*vec3(.80,.66,.50), rim*.6); gr += g0.xy * slope(s,D,w,1.); gr += s1.rg*in1*1.6; rough = mix(rough,.62,in1); } }
        if (uFree < .5) { float e = edgeAt(px) + (s1.b-.5)*2.4 + (s3.b-.5)*1.4; if (e < 0.) discard; base = mix(vec3(.22,.125,.06), base, smoothstep(0., 3.2, e)); float e1 = edgeAt(px+vec2(2,0)) - edgeAt(px-vec2(2,0)), e2 = edgeAt(px-vec2(0,2)) - edgeAt(px+vec2(0,2)); gr += vec2(e1,e2)*.25*(1.-smoothstep(0.,7.,e)); }
        diffuseColor.rgb = base; nW = normalize(vec3(-gr, 1.)); float roughV = rough;`)
      .replace("#include <roughnessmap_fragment>", desk ? "float roughnessFactor = .72;" : "float roughnessFactor = roughV;")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(nW, 0.)).xyz);")
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", `getDirectionalLightInfo( directionalLight, directLight ); { vec3 Lw = normalize((vec4(directLight.direction, 0.) * viewMatrix).xyz); ${desk ? "" : "directLight.color *= lit(Lw);"} if (UNROLLED_LOOP_INDEX == 0) directLight.color *= gobo(q); }`));
  };
  m.customProgramCacheKey = () => "bark" + desk; return m;
}
