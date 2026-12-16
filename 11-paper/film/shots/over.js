// The camera of the first and the last shot: south of the frame, looking north, close enough to see the fibre in the paper.
import { V, D, at } from "../world.js";
export const L0 = 310.4;
export function over(w, { L, lat, dist = 0.62, tilt = 40, side = 0, lamp = null }) {
  const P = at(L, lat, 1, L0), n = P.clone(), south = V(0, -1, 0).addScaledVector(n, n.y).normalize(), east = V(0, 1, 0).cross(n).normalize();
  w.camera.position.copy(P).addScaledVector(n, Math.cos(tilt * D) * dist).addScaledVector(south, Math.sin(tilt * D) * dist).addScaledVector(east, side * dist);
  w.camera.up.set(0, 1, 0); w.camera.lookAt(P);
  // the lamp keeps its place beside the camera
  const a = (L - L0 + (lamp ?? 4.6)) * D, k = V(-8.5, 5.2, 4.2), c = Math.cos(a), s = Math.sin(a);
  w.key.position.set(k.x * c + k.z * s, k.y, -k.x * s + k.z * c).add(P); w.key.target.position.copy(P); w.key.target.updateMatrixWorld();
  w.sky.target.position.copy(P); w.sky.target.updateMatrixWorld(); w.key.updateMatrixWorld();
  return P;
}
