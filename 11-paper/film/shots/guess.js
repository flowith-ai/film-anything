import { world, V, D } from "../world.js";
import { guess as q } from "../cues.js";
export default async function () {
  const w = await world({ L0: 180, shadow: .55, keyAt: [-8.5, 4.2, 2.5], back: "#59624f" }); w.machine.visible = false; w.globe.visible = false;
  const W = 2541, H = 3300, box = (x0, y0, x1, y1, at, n) => ({ box: [x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H], at, n, rate: .075 });
  const page = await w.sheet("art/p23.png", { w: 1.5, ratio: H / W, scale: 2.9, bump: .8, curl: .006, seed: 4,
    strikes: [box(1066, 482, 1206, 536, q.type[0], 5), box(1490, 482, 1634, 540, q.type[1], 5), box(1918, 482, 2060, 544, q.type[2], 5), box(1290, 1050, 1452, 1124, q.type[3], 6)] });
  await w.sheet("art/s21.png", { x: .22, z: .14, y: -.0035, turn: 5, seed: 12 });
  const at = (x, y) => V((x / W - .5) * 1.5, -1.445, (y / H - .5) * 1.5 * H / W), look = V(0, 0, 0);
  const stops = [at(905, 535), at(1330, 545), at(1740, 552), at(1180, 1082)], cam = w.cam({ samples: (t) => film.fps < 20 ? 24 : 64, aperture: .011, focus: () => look });
  film.seek = (t) => cam.shoot(t, (t) => {
    look.copy(stops[0]); q.slide.forEach((s, i) => look.lerp(stops[i + 1], film.at(t, s[0], s[1], "inOut"))); look.x += (t - 5) * .0022;
    page.now.value = t; const d = .62 - .010 * t;
    w.camera.position.copy(look).add(V(-.10 * d, .80 * d, .62 * d)); w.camera.up.set(0, 1, 0); w.camera.lookAt(look);
    w.key.target.position.copy(look); w.key.position.copy(look).add(V(-8.5, 4.2, 2.5)); w.sky.target.position.copy(look); for (const l of [w.key, w.sky]) { l.target.updateMatrixWorld(); l.updateMatrixWorld(); }
  });
}
