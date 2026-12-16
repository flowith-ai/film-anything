import { world, V } from "../world.js";
import { ring as q } from "../cues.js";
export default async function () {
  const w = await world({ L0: 310.4, shadow: 2.45, ball: .024, ring: .005 });
  await w.sheet("art/s08.png", { x: -.62, z: .42, turn: 14, seed: 3 }); await w.sheet("art/s30.png", { x: .75, z: .15, turn: -9, seed: 5, y: .004 }); await w.sheet("art/s11.png", { x: 1.55, z: -1.2, turn: 24, seed: 8 });
  await w.sheet("art/s03.png", { x: -1.9, z: -.5, turn: -6, seed: 9, y: .002 }); await w.sheet("art/s12.png", { x: -.4, z: 2.0, turn: 5, seed: 11, y: .002 });
  const look = V(0, 0, 0), from = V(0, 0, 0), foc = V(0, 0, 0);
  const cam = w.cam({ samples: (t) => film.fps < 20 ? 24 : 64, aperture: .03, focus: () => foc });
  film.seek = (t) => cam.shoot(t, (t) => {
    const m = q.flight(t); w.fly(m, { line: .0048 }); w.stamp.visible = m >= 6.594;
    const g = film.at(t, 5.0, 12.2, "inOut"), a = film.lerp(-.30 + t * .012, -.06, g);
    look.set(film.lerp(-.12, .06, g), film.lerp(-.13, .50, g), film.lerp(0, .72, g)); const d = film.lerp(6.5, 2.15, g);
    from.set(Math.sin(a) * d, film.lerp(1.55, 1.42, g), Math.cos(a) * d + film.lerp(0, .45, g)); w.camera.position.copy(from); w.camera.up.set(0, 1, 0); w.camera.lookAt(look); foc.set(0, film.lerp(.3, .56, g), film.lerp(.9, .83, g));
  });
}
