import { world, V, THREE, D, A, RED, PAPER } from "../world.js";
import { flat as q, PASS } from "../cues.js";
export default async function () {
  const w = await world({ L0: 180, shadow: 5.6, flat: true, keyAt: [-9, 8.5, 6.5] }), inv = w.fig.inv;
  w.machine.visible = false; w.desk.position.y = -1.03; w.scene.fog.near = 18; w.scene.fog.far = 46; w.stamp.visible = true;
  // the printed page, laid so that its own hand-drawn grid falls on ours
  const lay = new THREE.Group(); w.scene.add(lay); lay.add(w.globe);
  const ll = (x, y) => { const f = [1, x, y, x * y, x * x, y * y]; return [0, 1].map((k) => f.reduce((s, v, i) => s + v * inv[i][k], 0)); };
  const page = await w.sheet("art/p32.png", { w: 1, ratio: 2542 / 3301, scale: 2.6, bump: .55, warp: (u, v) => { const [lo, la] = ll(u, (1 - v) * 2542 / 3301); return [(lo - 180) * D, la * D, 0]; } });
  page.rotation.set(-Math.PI / 2, 0, 0); page.position.set(0, -1.02, 0);
  // a red pencil
  const pen = new THREE.Group(); { const red = new THREE.MeshPhysicalMaterial({ color: "#b51d12", roughness: .42, clearcoat: .35, clearcoatRoughness: .3, flatShading: true }), wood = new THREE.MeshStandardMaterial({ color: "#d9b483", roughness: .8 }), lead = new THREE.MeshStandardMaterial({ color: RED, roughness: .6 });
    const add = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = true; pen.add(o); return o; };
    add(new THREE.CylinderGeometry(.012, .003, .05, 20), lead, .025); add(new THREE.CylinderGeometry(.075, .012, .27, 24), wood, .185); add(new THREE.CylinderGeometry(.079, .079, 4.6, 6), red, 2.62); w.scene.add(pen); }
  const pts = [[243.4, 36.6], [263.56, 35.2], [286.12, 35.2], [307.6, 38.4]], arc = (i, u) => { const a = pts[i], b = pts[i + 1]; return [film.lerp(a[0], b[0], u), film.lerp(a[1], b[1], u) + 4.6 * Math.sin(Math.PI * u) ** .8]; };
  const dia = [[245.5, 34.1], [241, 38.6], [236.5, 34.1], [241, 29.6], [245.5, 34.1]], mark = w.ribbon([dia.slice(0, 4).flatMap((a, i) => w.dense(a, dia[i + 1], 10).slice(i ? 1 : 0))], { color: RED, kind: "red", width: .0098, order: 9 });
  const arcs = [0, 1, 2].map((i) => w.ribbon([Array.from({ length: 61 }, (_, k) => arc(i, k / 60))], { color: RED, kind: "red", width: .0105, order: 9 }));
  const len = arcs.map((o) => { const u = o.geometry.attributes.uv; return u.getY(u.count - 1); });
  const bits = []; for (let i = 0; i <= 16; i++) for (let j = 0; j <= 8; j++) bits.push([(i / 16 - .5) * 2 * Math.PI, (j / 8 - .5) * Math.PI]);
  const low = (b, rx) => { const c = Math.cos(rx), s = Math.sin(rx); let m = 9; for (const [x, y] of bits) { const ww = film.lerp(1, Math.cos(y), b), Y = Math.sin(y * b) / b, Z = (ww * (Math.cos(x * b) - 1) + Math.cos(y * b) - 1) / b + 1; m = Math.min(m, Y * c - Z * s); } return m; };
  const look = V(0, 0, 0), foc = V(0, 0, 0), tip = V(0, 0, 0);
  const onDesk = (lo, la, h = 0) => V((lo - 180) * D, la * D, 1 + h).applyMatrix4(lay.matrixWorld);
  const cam = w.cam({ samples: (t) => film.fps < 20 ? 24 : 64, aperture: (t) => film.lerp(.05, .022, film.at(t, ...q.push)), focus: () => foc, soft: [[w.key, 1.6]] });
  film.seek = (t) => cam.shoot(t, (t) => {
    const g = film.at(t, ...q.open, "inOut"), b = Math.max(1 - g, .0004), pr = film.at(t, ...q.print), push = film.at(t, ...q.push, "inOut");
    w.fly(PASS[3], { bend: Math.min(b, .9999), line: film.lerp(.006, .0052, g), mapInk: 1 - film.at(t, q.print[0] - .5, q.print[0] + .7), drawn: 1e6 });
    w.globe.rotation.set(0, film.lerp(-74 + t * 9, 0, film.at(t, 0, q.open[0] + 1.5, "inOut")) * D, 0);
    lay.rotation.x = -90 * D * film.at(t, q.open[0] - .3, q.open[1] - 1.1, "inOut"); lay.position.y = -1.014 - low(b, lay.rotation.x); lay.updateMatrixWorld(true);
    page.ink.value = pr;
    const f = 1 - pr; w.skin.material.transparent = pr > 0; w.skin.material.opacity = f; w.skin.visible = f > .001; for (const o of [w.net, w.trace, w.start, w.stamp]) { o.material.userData.fade.value = f; } w.diamond.material.userData.fade.value = f; mark.visible = pr > 0; mark.material.userData.until.value = pr * 99; mark.material.userData.fade.value = pr;
    arcs.forEach((o, i) => { const u = film.at(t, q.count[i], q.count[i] + q.hop, "soft"); o.visible = u > 0; o.material.userData.until.value = u * len[i]; });
    // the hand we never see
    const k = q.count.findLastIndex((c) => t >= c); let p, up = 0;
    if (k < 0) { p = arc(0, 0); up = 1 - film.at(t, q.count[0] - .95, q.count[0] - .08, "outQuint"); } else { const u = film.at(t, q.count[k], q.count[k] + q.hop, "soft"); p = arc(k, u); if (k === 2) up = film.at(t, q.there + .25, q.there + 1.4, "inOut"); }
    tip.copy(onDesk(p[0], p[1])); pen.position.copy(tip).add(V(1.6, 1.5, 1.4).multiplyScalar(up)); pen.visible = up < 1 && t > q.count[0] - 1;
    pen.quaternion.setFromUnitVectors(V(0, 1, 0), V(.60, .74, .78).normalize());
    const c0 = V(0, -1.015, .12), c1 = V((277 - 180) * D, -1.015, -33.5 * D);
    look.set(0, -.1, 0).lerp(c0, g).lerp(c1, push);
    const far = V(film.lerp(-.4, -.1, g), film.lerp(1.3, 7.9, g), film.lerp(6.0, 3.9, g)), near = V(c1.x - .28 + t * .012, 1.55, c1.z + 1.75);
    w.camera.position.copy(far).lerp(near, push); w.camera.up.set(0, 1, 0); w.camera.lookAt(look); foc.copy(look); if (g < .5) foc.z += 1 - g * 2;
  });
}
