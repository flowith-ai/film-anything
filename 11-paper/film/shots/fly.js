import { world, at, A } from "../world.js";
import { over, L0 } from "./over.js";
import { fly as q } from "../cues.js";
export default async function () {
  const w = await world({ L0, shadow: .66 }), foc = at(310.4, 34, 1, L0);
  const n = [286.1, 263.55].map((lon, i) => w.words(String(i + 1), { lon: lon - 5.4, lat: 30.2, size: 2.0, start: q.pass[i + 1] + .04 }));
  const T = { lon: 218.2, size: .74 };
  const x = w.ribbon([[[240.62 - .17, 33.98 - .14], [240.62 + .17, 33.98 + .14]], [[240.62 - .17, 33.98 + .14], [240.62 + .17, 33.98 - .14]]], { width: .0007, order: 8 });
  const lead = w.ribbon([w.dense([240.36, 34.2], [236.2, 40.6], 12)], { width: .0005, order: 8 });
  const miss = w.words("18.6 nautical miles", { ...T, lat: 40.9, start: q.miss, rate: .052 }), good = w.words("This agreement is\nconsidered good.", { ...T, lat: 38.3, start: q.good, rate: .055 }), by = w.words("T. H. Skopinski and\nKatherine G. Johnson", { ...T, lon: 220.6, lat: 29.6, start: q.by, rate: .050 });
  const cam = w.cam({ samples: (t) => film.fps < 20 ? 24 : 72, aperture: (t) => film.lerp(.011, .006, film.at(t, ...q.lean)), focus: () => foc });
  film.seek = (t) => cam.shoot(t, (t) => {
    const m = q.flight(Math.min(t, q.pass[3])), k = w.fly(m, { line: .0034 }), g = film.at(t, q.lean[0], q.lean[1], "inOut"); w.stamp.visible = m >= 6.594;
    for (const o of [...n, miss, good, by]) o.material.userData.now.value = t; x.visible = t >= q.miss - .15; lead.visible = t >= q.miss - .05;
    over(w, { L: film.lerp(305.8 + t * .05, 302.6 + t * .03, g), lat: film.lerp(33.2, 35.2, g), dist: film.lerp(.61, .58, g), tilt: film.lerp(40, 28, g) });
    foc.copy(k.aim).normalize();
  });
}
