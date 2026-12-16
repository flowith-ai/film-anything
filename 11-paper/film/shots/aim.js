import { world, at } from "../world.js";
import { over, L0 } from "./over.js";
import { aim as q } from "../cues.js";
export default async function () {
  const w = await world({ L0, shadow: .66 }), foc = at(310.4, 34, 1, L0), a = w.spot(241, 34, 0);
  const here = w.words("Aimed here.", { lon: 296.3, lat: 29.0, size: .98, start: q.type1, rate: .062 });
  const there = w.words("Wanted here.", { lon: 226.6, lat: 29.0, size: .98, start: q.type2, rate: .062 });
  const cam = w.cam({ samples: (t) => film.fps < 20 ? 24 : 72, aperture: .011, focus: () => foc });
  film.seek = (t) => cam.shoot(t, (t) => {
    const m = q.flight(t), k = w.fly(m, { line: .0034 }), g = film.at(t, q.leave, q.arrive, "inOut");
    here.material.userData.now.value = t; there.material.userData.now.value = t; w.stamp.visible = m >= 6.594;
    const L = film.lerp(305.8 + t * .12, 241 + .25 * m - 3.9, g), rise = Math.sin(Math.PI * film.at(t, q.leave, q.arrive, "soft")); 
    over(w, { L, lat: 33.2, dist: .62 + .20 * rise - .012 * t * (1 - g), tilt: 40 - 9 * rise });
    foc.copy(k.aim).lerp(w.spot(241, 34, m), g).normalize();
  });
}
