// lens.js: a film camera for three.js. Every frame is many renders added together, each from a slightly different
// point on the lens, the light and the shutter. That gives real depth of field, soft shadows, motion blur and clean
// edges from any three.js scene, with no post-processing tricks. `dome` is one directional light that visits the whole
// sky during a frame: that is what makes things sit on the ground and corners go dark. Deterministic, so it works with `film shoot`. MIT.
//
//   import { lens } from "./lens.js";
//   const cam = lens(renderer, scene, camera, { samples: 48, aperture: 0.04, focus: () => target, shutter: 0.5, soft: [[key, 0.6]], dome: sky });
//   film.seek = (t) => cam.shoot(t, (t) => { /* move things and the camera for time t */ });
import * as THREE from "three";

const halton = (i, b) => {
  let f = 1,
    r = 0;
  for (i++; i > 0; i = Math.floor(i / b)) {
    f /= b;
    r += f * (i % b);
  }
  return r;
};
const disc = (u, v) => {
  const r = Math.sqrt(u),
    a = 2 * Math.PI * v;
  return [r * Math.cos(a), r * Math.sin(a)];
};
const LOOKS = { none: "c", neutral: "neutral(c)", agx: "agx(c)", filmic: "filmic(c)" };

export function lens(renderer, scene, camera, o = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()),
    target = (type) =>
      new THREE.WebGLRenderTarget(size.x, size.y, {
        type,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
      });
  const one = target(THREE.HalfFloatType),
    sum = target(THREE.FloatType);
  sum.depthBuffer = false;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    room = new THREE.Scene();
  quad.frustumCulled = false;
  room.add(quad);
  const vs = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const add = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, w: { value: 1 }, top: { value: 24 } },
    vertexShader: vs,
    fragmentShader:
      "varying vec2 v; uniform sampler2D map; uniform float w, top; void main(){ vec4 c = texture2D(map, v); c.rgb = min(max(c.rgb, 0.), vec3(top)); gl_FragColor = c * w; }",
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const end = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: null },
      ev: { value: 1 },
      seed: { value: 0 },
      grain: { value: 0 },
      vignette: { value: 0 },
      px: { value: new THREE.Vector2(1 / size.x, 1 / size.y) },
      glow: { value: 0 },
    },
    vertexShader: vs,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    transparent: true,
    fragmentShader: `
    varying vec2 v; uniform sampler2D map; uniform float ev, seed, grain, vignette, glow; uniform vec2 px;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 neutral(vec3 c){ float s = .8 - .04, d = .15, x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float e = 1. - s, n = 1. - e * e / (p + e - s); c *= n / p; float g = 1. - 1. / (d * (p - n) + 1.); return mix(c, vec3(n), g); }
    vec3 filmic(vec3 c){ c = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * c; }
    vec3 agx(vec3 c){ c = mat3(.842479,.0423283,.0423757,.0784336,.878469,.0784336,.0792237,.0791661,.879142) * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 a = c * c, b = a * a; c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + .4298 * a + .1191 * c - .00232; c = mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107) * c; return pow(max(c, 0.), vec3(2.2)); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    void main(){ vec4 m = texture2D(map, v); vec3 c = m.rgb;
      if (glow > 0.) { vec3 g = vec3(0.); float w = 0.; for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) * 9.; vec3 q = texture2D(map, v + vec2(cos(a), sin(a)) * r * px * 1.6).rgb; float k = exp(-r * r / 1800.); g += max(q - 1., 0.) * k; w += k; } c += g / w * glow; }
      c *= ev; vec2 q = v - .5; c *= 1. - vignette * smoothstep(.25, .95, length(q) * 1.4); c = ${LOOKS[o.look || "neutral"]}; c = srgb(clamp(c, 0., 1.));
      float n = h(v / px + seed) + h(v / px * 1.31 + seed * 1.7) - 1.; c += n * (grain + 1. / 255.) * (1. - .6 * dot(c, vec3(.333)));
      gl_FragColor = vec4(c, o_alpha); }`.replace("o_alpha", o.clear ? "m.a" : "1."),
  });
  // The sky lamp may only light surfaces softly. Its mirror image would show up as a string of dots on anything glossy.
  const skyDir = { value: new THREE.Vector3(9, 9, 9) },
    patched = new WeakSet(),
    patch = (m) => {
      if (!m || patched.has(m) || !(m.isMeshStandardMaterial || m.isMeshPhongMaterial)) return;
      patched.add(m);
      const was = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        was?.call(m, s, r);
        s.uniforms.filmSky = skyDir;
        const part = m.isMeshPhongMaterial ? "lights_phong_pars_fragment" : "lights_physical_pars_fragment";
        let code = THREE.ShaderChunk[part]
          .replace(/(reflectedLight\.directSpecular \+= )([^;]+);/g, "$1( $2 ) * filmGloss;")
          .replace(/(clearcoatSpecularDirect \+= )([^;]+);/g, "$1( $2 ) * filmGloss;")
          .replace(/(sheenSpecularDirect \+= )([^;]+);/g, "$1( $2 ) * filmGloss;")
          .replace(
            /(void RE_Direct_(?:Physical|BlinnPhong)\([^{]*\{)/,
            "$1 float filmGloss = step( 1e-3, distance( directLight.direction, filmSky ) );",
          );
        s.fragmentShader = s.fragmentShader.replace(`#include <${part}>`, "uniform vec3 filmSky;\n" + code);
      };
      const key = m.customProgramCacheKey;
      m.customProgramCacheKey = () => "film-sky" + (was ? was.toString() : "") + (key ? key.call(m) : "");
      m.needsUpdate = true;
    };
  const right = new THREE.Vector3(),
    up = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    from = new THREE.Vector3(),
    aim = new THREE.Vector3();
  return {
    lens: o,
    // move(t) puts everything in place for time t. It is called many times a frame, so keep it free of memory: same t, same world.
    shoot(t, move) {
      const n = Math.max(1, Math.round(typeof o.samples === "function" ? o.samples(t) : (o.samples ?? 32))),
        fps = window.film?.fps || 30,
        val = (x) => (typeof x === "function" ? x(t) : x),
        old = [renderer.autoClear, renderer.toneMapping, renderer.getRenderTarget()];
      if (o.dome) scene.traverse((x) => (Array.isArray(x.material) ? x.material.forEach(patch) : patch(x.material)));
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(sum);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.autoClear = true;
      for (let i = 0; i < n; i++) {
        const a = halton(i, 2),
          b = halton(i, 3),
          k5 = (i * (n % 37 ? 37 : 41) + 11) % n, // a sunflower on the lens: thin lines out of focus stay one soft line instead of three
          [lx, ly] = [Math.sqrt((k5 + 0.5) / n) * Math.cos(k5 * 2.399963), Math.sqrt((k5 + 0.5) / n) * Math.sin(k5 * 2.399963)],
          s = halton(i, 11);
        move(t + ((s - 0.5) * (val(o.shutter) ?? 0.5)) / fps);
        camera.updateMatrixWorld();
        camera.setViewOffset(size.x, size.y, a - 0.5, b - 0.5, size.x, size.y);
        const keep = [camera.position.clone(), camera.quaternion.clone()],
          ap = val(o.aperture) || 0;
        if (ap > 0) {
          const f = val(o.focus) ?? 5;
          camera.getWorldDirection(dir);
          from.setFromMatrixPosition(camera.matrixWorld);
          const dist = f.isVector3 ? Math.max(0.01, aim.copy(f).sub(from).dot(dir)) : f;
          aim.copy(from).addScaledVector(dir, dist);
          right.setFromMatrixColumn(camera.matrixWorld, 0);
          up.setFromMatrixColumn(camera.matrixWorld, 1);
          camera.position.addScaledVector(right, lx * ap).addScaledVector(up, ly * ap);
          const u = camera.up.clone();
          camera.up.copy(up);
          camera.lookAt(aim);
          camera.up.copy(u);
          camera.updateMatrixWorld();
        }
        const lamps = (o.soft || []).map(([l, r], k) => {
          const p = l.position.clone(),
            [x, y] = disc((halton(i, 13) + k * 0.37) % 1, (halton(i, 17) + k * 0.61) % 1),
            z = new THREE.Vector3().subVectors(l.position, l.target?.position || new THREE.Vector3()).normalize(),
            e = Math.abs(z.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
            g = new THREE.Vector3().crossVectors(z, e).normalize(),
            h = new THREE.Vector3().crossVectors(z, g);
          l.position.addScaledVector(g, x * r).addScaledVector(h, y * r);
          l.updateMatrixWorld();
          return [l, p];
        });
        if (o.dome) {
          const u1 = (i + 0.5) / n,
            w = 2 * Math.PI * halton(i, 2),
            q = Math.sqrt(1 - u1),
            c = o.dome.target?.position || new THREE.Vector3(),
            R = o.domeRadius || 12;
          lamps.push([o.dome, o.dome.position.clone()]);
          o.dome.position.set(
            c.x + R * q * Math.cos(w),
            c.y + R * Math.max(0.06, Math.sqrt(u1)),
            c.z + R * q * Math.sin(w),
          );
          o.dome.updateMatrixWorld();
          skyDir.value.subVectors(o.dome.position, c).normalize();
        }
        if (o.dome) {
          camera.updateMatrixWorld();
          camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
          skyDir.value.transformDirection(camera.matrixWorldInverse);
        }
        renderer.setRenderTarget(one);
        renderer.clear();
        renderer.render(scene, camera);
        lamps.forEach(([l, p]) => l.position.copy(p));
        camera.position.copy(keep[0]);
        camera.quaternion.copy(keep[1]);
        quad.material = add;
        add.uniforms.map.value = one.texture;
        add.uniforms.w.value = 1 / n;
        renderer.autoClear = false;
        renderer.setRenderTarget(sum);
        renderer.render(room, flat);
        renderer.autoClear = true;
      }
      camera.clearViewOffset();
      move(t);
      quad.material = end;
      const u = end.uniforms;
      u.map.value = sum.texture;
      u.ev.value = 2 ** (val(o.exposure) || 0);
      u.seed.value = Math.round(t * fps) * 0.137;
      u.grain.value = val(o.grain) ?? 0.012;
      u.vignette.value = val(o.vignette) ?? 0;
      u.glow.value = val(o.glow) ?? 0;
      renderer.setRenderTarget(null);
      renderer.render(room, flat);
      [renderer.autoClear, renderer.toneMapping] = old;
      renderer.setRenderTarget(old[2]);
    },
  };
}

// A photo studio as light: big soft boxes in a dark room, for reflections. boxes: [{ at: [x, y, z], size: [w, h], power, color }]
export function studio(renderer, boxes, { room = 0x0b0b0c } = {}) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(room);
  for (const b of boxes) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(...b.size),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(b.color || 0xffffff).multiplyScalar(b.power ?? 6),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    m.position.set(...b.at);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer),
    t = g.fromScene(s, b0(boxes)).texture;
  g.dispose();
  return t;
}
const b0 = (b) => (b.length ? 0.015 : 0);
