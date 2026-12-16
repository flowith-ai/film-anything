// The timeline. plan(t) returns the whole state of the world at second t. Nothing is remembered between frames.
const { lerp, clamp, at, keys, mix, span, drift, ease } = film, R = Math.PI / 180;
export const T = { out: 0, reck: 10.5, ice: 23.5, dry: 29.7, wave: 36.4, mount: 48.6, end: 58.2, over: 68.5 };
export const NOTES = [64.0, 64.45, 64.9, 65.35, 65.95]; // the five suns, lit again one by one
export function scenario(W) {
  const { XY, S, SUN, dayS, onPath, heading, P } = W;
  // camera on a sphere round a point: az 0 stands south and looks north, 90 stands east and looks west
  const orbit = (c, d, az, el) => [c[0] + d * Math.sin(az * R) * Math.cos(el * R), c[1] + d * Math.sin(el * R), c[2] + d * Math.cos(az * R) * Math.cos(el * R)];
  // a point on the paper in front of a camera that stands at az: r to its right, n towards it
  const by = (c, az, r, n) => [c[0] + r * Math.cos(az * R) + n * Math.sin(az * R), c[c.length - 1] - r * Math.sin(az * R) + n * Math.cos(az * R)];
  const base = (t) => ({
    sea: t + 20, swell: 0.15, chop: 0.05, crumple: 1, relief: 0.36, foam: 0.5, wet: 0, wave: null, calm: null, boatS: 0.46, heel: 0, ride: 0.0, boatOn: true, sail: "full", men: 3, ice: 0, anchor: false,
    lineW: 0.017, dotK: 1, ring: null, ringK: [1, 1], labels: [], iceOn: [0, 0, 0, 0], reach: 5, sun: { az: 8, el: 17, power: 0, color: "#ffc07a" }, dome: { power: 1.6, color: "#d9dcdb" }, hemi: 0.3, cloud: { az: -38, el: 17, power: 3.4, color: "#ebe9e2" },
    gate: [0, 1, 99, 1.2], dapple: 0, fog: 0.09, sky: ["#d2cebf", "#6f7675"], skyK: 0.62, pale: [0, 0.03, 0.03, -1], paleC: "#ffdca6", paleD: [0, -1], table: -4, aperture: 0.012, fov: 30, exposure: 0.75, glow: 0, up: null, roll: 0, shutter: 0.35, thin: 0.35, white: 0, salt: 0,
  });
  const dots = (d, gold = 1) => XY.map(([x, z], i) => [x, z, SUN.has(i) ? 1 + gold : i === 14 ? 0.2 : 0, i === 15 ? 0 : clamp((d - i) / 0.1 + 0.15)]);
  // writing: starts at `from`, takes `secs`, is gone by `to`
  const write = (t, id, from, secs, to, o) => ({ id, show: clamp((t - from) / secs), a: at(t, from - 0.01, from, "linear") * (1 - at(t, to - 0.45, to)), ...o });
  // put everything that follows from the day into the state
  const sail = (s, d, g = 1) => { s.day = d; s.line = dayS(d); s.boat = onPath(s.line); s.head = heading(s.line); s.dots = dots(d, g); s.focus = s.boat; s.grid = [...s.boat, 0.12]; return s; };
  // how far out the reckoning could be: a tenth of the way sailed since the sun was last seen
  const ring = (s, since, close = 0) => { const r = (0.2 + (s.line - dayS(since)) * 0.11) * (1 - close); s.ring = [...s.boat, Math.max(0.02, r), 0.95 * (1 - at(close, 0.85, 1, "linear"))]; };
  // a camera in a boat of its own: it rides the swell it stands over, so no wave hides what we came to see
  const afloat = (s, k = 0.9) => { const h = [0, 0.3, 0.6].map((q) => W.seaAt(lerp(s.eye[0], s.look[0], q), lerp(s.eye[2], s.look[2], q), s)[1] * (1 - q * 0.8)); s.eye[1] += Math.max(...h, -0.05) * k; return s; };
  const breath = (t, k, seed) => { const [a, b] = drift(t, k, seed); return [a, b]; };

  // a place on the paper that sits at (sx, sy) of the frame, −1…1, when the film reaches second `when`; wide = share of the frame's width
  let pinning = false; const pins = new Map();
  const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const pin = (id, shot, when, sx, sy, wide, stretch = 0.8, calm = 0.7) => {
    const key = id + shot; if (pinning) return {}; if (pins.has(key)) return pins.get(key);
    pinning = true; const s = shots[shot](when); pinning = false;
    const E = new W.V(...s.eye), f = new W.V(...s.look).sub(E).normalize(), r = new W.V(0, 1, 0).cross(f).negate().normalize(), u = r.clone().cross(f), k = Math.tan(s.fov * R / 2), d = f.clone().addScaledVector(r, sx * k * 16 / 9).addScaledVector(u, sy * k).normalize(), h = [0, 0, 0, 0].reduce((y) => { const m = (y - E.y) / d.y; return W.seaAt(E.x + d.x * m, E.z + d.z * m, s)[1] * calm; }, 0), n = (h - E.y) / d.y, w = 2 * n * k * 16 / 9 * wide * f.dot(d), size = w / W.H.at[id].ratio;
    const o = { x: E.x + d.x * n, z: E.z + d.z * n, size, tall: stretch / Math.max(0.12, -d.y), rot: Math.atan2(r.z, r.x) }; pins.set(key, o); return o;
  };
  const shots = {
    /* the boat climbs a swell off Elephant Island; the camera keeps rising until the sea is a chart */
    out(t) {
      const s = sail(base(t), keys(t, [[0, 0.3], [10.5, 1.02, "linear"]])), [x, z] = s.boat, a = at(t, 4.3, 9.9, "soft"), d0 = lerp(1.08, 1.5, at(t, 0, 4.5, "soft")), d = d0 * (27.5 / d0) ** a, w = clamp((d - d0) / (27.5 - d0)) ** 0.9;
      const c = [lerp(x, 0.1, w), lerp(0.09, 0, a), lerp(z, 0.25, w)], az = lerp(126, 0, at(t, 2.6, 8.6, "inOut")), [dx, dy] = breath(t, 0.5, 3);
      s.eye = orbit(c, d, az + dx, lerp(8, 68, at(t, 4, 9.3, "soft")) + dy * 0.6); s.look = [c[0], c[1] + 0.02, c[2]]; s.fov = 34; s.fog = lerp(0.1, 0.0015, a ** 0.6); s.reach = lerp(3.4, 15, a); s.aperture = lerp(0.013, 0.03, a); s.men = 6;
      s.swell = lerp(0.2, 0.1, a); s.foam = lerp(0.7, 0.3, a); s.grid = [lerp(x, 0, a), lerp(z, 0, a), lerp(0.1, 0.72, a)]; s.table = lerp(-4, -0.45, at(t, 5, 8)); s.lineW = lerp(0.018, 0.05, a); s.dotK = lerp(1, 1.6, a); s.boatS = lerp(0.46, 0.66, a); s.crumple = lerp(1, 0.14, at(t, 4.6, 8)); s.chop = lerp(0.05, 0.012, at(t, 4.6, 8));
      s.labels = [write(t, "six", 0.4, 1.9, 4.6, pin("six", "out", 2.4, -0.84, -0.42, 0.62)), write(t, "far", 7.1, 1.6, 10.6, { x: -5.6, z: 2.3, size: 2.15, rot: -0.6 })];
      s.ring = [9.2, -6.0, 1.75, at(t, 8.7, 8.71, "linear")]; s.ringK = [0, at(t, 8.7, 9.7, "inOut")]; return afloat(s, 1 - a);
    },
    /* noon by noon: the ring of doubt grows under cloud and closes when the sun is seen */
    reck(t) {
      const s = sail(base(t), keys(t, [[10.5, 1.24], [14.7, 2, "inOut"], [18.1, 2], [19.3, 3], [20.3, 4, "linear"], [23.5, 5.15, "linear"]]));
      const on = Math.max(span(t, 14.3, 17.4, 1.1, 0.8), at(t, 21.4, 22.4)), close = t < 18 ? at(t, 14.9, 15.5, "inOut") : at(t, 21.9, 22.4, "inOut"), [x, z] = s.boat; ring(s, t < 18 ? 0 : 2, close); if (t > 15.5 && t < 18.6) s.ring = null; if (t > 22.4) s.ring = null;
      const lead = 1.5 * (1 - at(t, 10.5, 14.9, "inOut")), c = [x + 0.25 + lead, 0, z + 0.12], [dx, dy] = breath(t, 0.6, 9); s.eye = orbit(c, keys(t, [[10.5, 4.9], [14.4, 4.1], [16.6, 2.9], [19, 3.1], [23.5, 4.2]]), keys(t, [[10.5, -8], [16.6, 14], [23.5, -4]]) + dx, keys(t, [[10.5, 56], [14.4, 46], [16.6, 29], [19, 38], [23.5, 47]]) + dy); s.look = c; s.fov = 32; s.reach = 5; s.fog = 0.05; s.aperture = 0.02;
      s.swell = keys(t, [[14, 0.14], [17.6, 0.15], [18.4, 0.27], [20, 0.16]]); s.chop = keys(t, [[17, 0.045], [18.4, 0.09], [20, 0.05]]); s.foam = keys(t, [[17, 0.4], [18.4, 1], [20, 0.5]]); s.sail = t > 17.3 && t < 19.6 ? "reef" : "full";
      s.sun.power = 9.5 * on; s.gate = [0, -1, lerp(-9, 12, on) - z, 1.1]; s.cloud.power = lerp(3.2, 0.8, on); s.dome.power = lerp(1.6, 0.8, on);
      s.labels = [write(t, "guess", 10.8, 2.2, 14.6, pin("guess", "reck", 12.9, -0.74, -0.4, 0.7)), write(t, "sun1", 15.2, 0.9, 17.5, pin("sun1", "reck", 16.4, -0.02, -0.4, 0.4)), write(t, "hove", 17.6, 1.2, 19.9, pin("hove", "reck", 18.5, -0.62, -0.42, 0.6))]; return s;
    },
    /* ice */
    ice(t) {
      const s = sail(base(t), keys(t, [[23.5, 6.05], [29.7, 6.95, "linear"]])), u = (t - 23.5) / 6.2, c = [s.boat[0] + 0.03, 0.09, s.boat[1]], [dx, dy] = breath(t, 0.5, 21); s.sail = "bare"; s.anchor = true; s.ice = keys(t, [[23.5, 0.15], [28.2, 1.15, "linear"]]); s.ride = -0.04 * s.ice; s.head = -0.62 + 0.1 * Math.sin(t * 0.9); s.heel = 0.09 * Math.sin(t * 1.15 + 1);
      s.eye = orbit(c, lerp(1.75, 1.32, at(t, 23.5, 29.7, "soft")), lerp(24, 6, u) + dx, lerp(26, 20, u) + dy); s.look = c; s.fov = 30; s.reach = 3.4; s.swell = 0.17; s.chop = 0.04; s.foam = 0.9; s.iceOn = [...s.boat, keys(t, [[23.5, 0.1], [28.8, 2.7, "linear"]]), 1];
      s.dome = { power: 1.35, color: "#cfdbe4" }; s.cloud = { az: -64, el: 13, power: 3.2, color: "#dfe9f0" }; s.sky = ["#b4bec2", "#5d686e"]; s.fog = 0.13; s.aperture = 0.013; s.exposure = 0.62; s.labels = [write(t, "iced", 24.6, 1.2, 29.9, pin("iced", "ice", 27.2, -0.8, -0.46, 0.5))]; return afloat(s);
    },
    /* the long low sun of 3 May */
    dry(t) {
      const s = sail(base(t), keys(t, [[29.7, 9.04], [36.4, 9.32, "linear"]])), u = (t - 29.7) / 6.7, on = at(t, 29.5, 31.6), [x, z] = s.boat, c = [x + 0.26, 0.1, z - 0.04], [dx, dy] = breath(t, 0.5, 33); s.swell = 0.14; s.chop = 0.03; s.foam = 0.2; s.wet = 0.25 * (1 - on);
      s.eye = orbit(c, lerp(2.3, 1.75, at(t, 29.7, 36.4, "soft")), lerp(-30, -8, u) + dx, lerp(13, 17, u) + dy); s.look = c; s.fov = 30; s.reach = 4; s.sun = { az: 16, el: 15, power: 10.5 * on, color: "#ffb266" }; s.cloud.power = lerp(1.8, 0.5, on); s.dome.power = lerp(1.4, 0.8, on); s.dome.color = "#cdd9e6"; s.gate = [0, -1, lerp(-6, 16, on) - z, 1.2];
      s.sky = ["#e6cfa2", "#8f9c9e"]; s.skyK = lerp(0.5, 0.85, on); s.pale = [1.1 * on, 0.05, 0.07, -0.2]; s.paleD = [0.27, -0.96]; s.fog = 0.1; s.aperture = 0.017; s.ice = 0.42 * (1 - at(t, 29.7, 33)); 
      s.labels = [write(t, "dry", 30.6, 1.5, 36.6, pin("dry", "dry", 33.6, -0.19, -0.4, 0.5)), write(t, "dry2", 32.2, 1.5, 36.6, pin("dry2", "dry", 33.6, -0.17, -0.66, 0.5))]; return afloat(s);
    },
    /* midnight, 5 May. Every pale line so far has been the sun */
    wave(t) {
      const s = sail(base(t), keys(t, [[36.4, 11.42], [48.6, 11.75, "linear"]])), [x, z] = s.boat, az = 112, dir = [Math.cos(-20 * R), Math.sin(-20 * R)], rise = at(t, 40.2, 45, "inOut"), fall = at(t, 46.1, 48.2, "in");
      const g = s.wave = { dx: dir[0], dz: dir[1], ox: x, oz: z, at: lerp(lerp(-8.2, -1.95, at(t, 36.4, 45.4, "inOut")), 1.2, fall), H: lerp(0.55, 2.5, rise) * (1 + 0.16 * fall), lean: lerp(0.12, 0.4, at(t, 42, 45.5)) + 0.7 * fall, W: lerp(1.5, 1.1, rise) };
      const c = [x - 0.1, lerp(0.3, 0.92, at(t, 40.2, 44.6, "inOut")) + 0.25 * fall, z], [dx, dy] = breath(t, 0.5, 41); s.eye = orbit([x, 0.1, z], lerp(2.5, 3.3, at(t, 36.4, 45)), az + dx, 8 + dy); s.look = c; s.fov = lerp(32, 45, at(t, 40.2, 44.6, "inOut"));
      s.swell = 0.11; s.chop = 0.035; s.foam = 1; s.reach = 7; s.sail = "reef"; s.dome = { power: 1.15, color: "#8fa8bd" }; s.hemi = 0.25; s.cloud = { az: 60, el: 24, power: 1.9, color: "#8ba3b8" }; s.sun = { az: 252, el: 7, power: 7, color: "#dbe6ea" }; s.gate = [1, 0, 99, 1]; s.thin = 0.8; s.wet = 0.5; s.salt = 0.16; s.white = at(t, 47.2, 48.3, "soft"); const q0 = pin("line", "wave", 39, -0.84, -0.56, 0.7, 0.8, 0.1); if (q0.x) s.calm = { x: q0.x - 0.25, z: q0.z - 0.65, r: 1.5, w: 0.96 * (1 - at(t, 41.5, 43)) };
      s.sky = ["#222d35", "#0c1216"]; s.skyK = 0.6; s.fog = 0.03; s.exposure = 0.4 + 2.1 * at(t, 47.6, 48.6, "in"); s.aperture = 0.009;
      // words up the face: they keep their height on the wave, not their place on the paper
      const face = (id, yy, r, size, from, secs) => { const q = g.W * 0.62 * Math.acosh(Math.max(1, yy ** (-1 / 1.5))) / 1.25 + g.at, rt = [Math.cos(az * R), -Math.sin(az * R)]; return write(t, id, from, secs, 47.1, { x: x + dir[0] * q + rt[0] * r, z: z + dir[1] * q + rt[1] * r, size, tall: 0.42, rot: -az * R, salt: 1 }); };
      s.grid = [x + dir[0] * g.at * 0.8, z + dir[1] * g.at * 0.8, 0.2, -20 * R]; s.labels = [write(t, "line", 37.2, 1.7, 42, { ...q0, salt: 1 }), face("w1", 0.74, -3.15, 0.52, 43, 0.8), face("w2", 0.52, -3.15, 0.52, 43.8, 0.7), face("w3", 0.33, -3.15, 0.52, 44.5, 0.8)]; return s;
    },
    /* the pencil runs on up the mountains; the boat is still at sea */
    mount(t) {
      const s = sail(base(t), keys(t, [[48.6, 12.7], [49.7, 13.0, "out"], [50.2, 13.02, "linear"], [53, 14, "inOut"]])), tip = onPath(s.line), true8 = P(-54.386, -37.59), pull = at(t, 53.2, 56.4, "inOut"), f = at(t, 51.5, 56, "inOut"), c = [lerp(tip[0], XY[14][0] - 0.3, f), lerp(0.03, 0.06, f), lerp(tip[1], XY[14][1] + 0.1, f)], az = lerp(-40, -50, at(t, 48.6, 58)), [dx, dy] = breath(t, 0.5, 51);
      s.boatOn = t > 53.4; { const back = lerp(1.15, 0, at(t, 53.6, 58.2, "out")), ux = XY[14][0] - XY[13][0], uz = XY[14][1] - XY[13][1], ul = Math.hypot(ux, uz); s.boat = [true8[0] - ux / ul * back, true8[1] - uz / ul * back]; s.head = Math.atan2(uz, ux); } s.boatS = 0.3; s.eye = orbit(c, lerp(1.9, 2.15, pull), az + dx, lerp(27, 21, pull) + dy); s.look = c; s.fov = 32; s.focus = [XY[14][0], XY[14][1]]; s.grid = [XY[14][0], XY[14][1], 0.1]; s.reach = 3.4; s.swell = 0.1; s.chop = 0.03; s.relief = 0.3; s.fog = lerp(0.16, 0.1, pull); s.sharp = new W.V(...lerp3([c[0], 0.05, c[2]], [true8[0] + 0.12, 0.05, true8[1]], at(t, 54.4, 56))); s.aperture = 0.013;
      const mist = span(t, 49.0, 51.2, 0.7, 0.9), on = at(t, 55.4, 57.2) + mist; s.sun = { az: lerp(-14, 30, mist), el: 17, power: lerp(9, 6, mist) * on, color: "#ffc07a" }; s.gate = mist ? [0, -1, 99, 1] : [-0.5, -0.86, lerp(-4, 9, on) + 1.2, 0.8]; s.cloud.power = lerp(3.2, 1.2, on); s.dome.power = lerp(1.5, 1, on); s.exposure = lerp(1.3, 0.75, at(t, 48.6, 49.4, "out"));
      s.dots[13][3] = at(t, 49.2, 49.9, "linear");
      s.ring = [...XY[14], 0.15, at(t, 52.7, 52.71, "linear")]; s.ringK = [0, at(t, 52.7, 53.6, "inOut")];
      s.labels = [write(t, "here", 50.7, 1.1, 54.9, pin("here", "mount", 53, -0.1, -0.36, 0.42)), write(t, "here2", 51.8, 1.1, 54.9, pin("here2", "mount", 53, -0.1, -0.64, 0.46)), write(t, "was", 55.5, 1.2, 99, pin("was", "mount", 57.2, -0.2, -0.62, 0.5))]; return afloat(s, 0.5);
    },
    /* the sheet, flat, in the sun */
    end(t) {
      const s = sail(base(t), 14), a = at(t, 59.6, 63.2, "soft"), d = 2.1 * (34.5 / 2.1) ** a, w = clamp((d - 2.1) / 32.4) ** 0.9, bay = P(-54.185, -37.44), c = [lerp(bay[0], 0, w), 0, lerp(bay[1], 0, w)], [dx, dy] = breath(t, 0.35, 61); s.boat = bay; s.head = -0.1; s.boatS = lerp(0.24, 0.5, a);
      s.eye = orbit(c, d * lerp(1, 0.965, at(t, 63, 68, "linear")), lerp(-24, 0, a) + dx * (1 - a), lerp(33, 86, a) + dy * 0.5); s.look = c; s.fov = 30; s.fog = lerp(0.06, 0.001, a); s.reach = lerp(3, 16, a); s.focus = [c[0], c[2]]; s.grid = [c[0], c[2], lerp(0.1, 0.75, a)];
      s.swell = 0.06 * (1 - a); s.chop = 0.02 * (1 - a); s.foam = 0; s.crumple = lerp(0.8, 0.13, a); s.relief = 0.3; s.sun = { az: lerp(-20, 18, a), el: 17, power: 9, color: "#ffcb8e" }; s.cloud.power = 0.8; s.dome.power = lerp(1, 1.5, a); s.table = lerp(-4, -0.12, a); s.lineW = lerp(0.018, 0.055, a); s.dotK = lerp(1, 2.5, a); s.aperture = 0.016;
      s.dots[15] = [bay[0], bay[1], 0, 1]; [2, 5, 9, 10, 13].forEach((i, k) => { const p = t - (NOTES[k]); s.dots[i][2] = 1 + lerp(1, 0.55, a) + (p > 0 ? 0.6 * Math.min(1, p / 0.12) + 1.5 * Math.min(1, p / 0.1) * Math.exp(-p * 3.2) : 0); });
      s.labels = [write(t, "ashore", 58.6, 0.7, 60.6, pin("ashore", "end", 59.2, -0.72, -0.5, 0.36)), write(t, "end1", 62.9, 0.6, 99, { x: -2.9, z: 0.7, size: 2.05, rot: 0 }), write(t, "end2", 63.7, 0.9, 99, { x: -2.9, z: 2.45, size: 2.05, rot: 0 })]; return s;
    },
  };
  return (t) => shots[t < T.reck ? "out" : t < T.ice ? "reck" : t < T.dry ? "ice" : t < T.wave ? "dry" : t < T.mount ? "wave" : t < T.end ? "mount" : "end"](t);
}
