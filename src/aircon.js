import { BoxGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { block, mat, mesh } from './models.js'

// Reuse one mesh per grille and one for the illuminated segments on every unit.
const bars = (parts) =>
  mergeGeometries(parts.map(([x, y, z, w, h, d]) => new BoxGeometry(w, h, d).translate(x, y, z)))
const intake = bars([
  ...Array.from({ length: 8 }, (_, n) => [0, 0, n * 1.15 - 4.025, 74, 0.2, 0.39]),
  ...[-27, -14, 0, 14, 27].map((x) => [x, 0, 0, 0.55, 0.2, 9]),
])
const vanes = bars([
  ...Array.from({ length: 15 }, (_, n) => [5 * (n - 7), 0, 0, 0.28, 5.2, 1.7]),
  ...[-1, 0.9].map((y) => [0, y, 0, 76, 0.25, 2]),
])
const display = bars([
  ...[-1, 0, 1].map((y) => [-0.88, y, 0, 1.25, 0.17, 0.04]),
  [0.88, 0, 0, 1.25, 0.17, 0.04],
  ...[[-1.45, -0.5], [-0.31, 0.5], [0.31, 0.5], [1.45, 0.5], [1.45, -0.5]].map(([x, y]) => [
    x, y, 0, 0.17, 0.9, 0.04,
  ]),
  [2.1, 0.95, 0, 0.37, 0.37, 0.04],
])

// 85 × 23 × 29 cm. The mounting plate ends at -11.5 and the outlet faces +Z.
export function splitAC(p) {
  const enamel = '#f8f7f1'
  const trim = '#dcdedb'
  block(p, '#656966', 0, 14.5, -10.95, 80.5, 25.4, 1.1, 0.5)
  block(p, '#eeeee9', 0, 14.4, -1.75, 85, 28.8, 18.1, 2.6)
  block(p, '#565e60', 0, 28.8, -3.5, 75, 0.15, 9.5, 0.07)
  mesh(p, intake, trim, 0, 28.9, -3.5)

  // Rounded end caps around the recessed outlet, with a tilted swing blade.
  for (const x of [-40.2, 40.2]) block(p, enamel, x, 6.8, 4.55, 4.4, 13.2, 10.4, 2)
  block(p, '#21272a', 0, 4.47, 7.05, 77, 6.4, 1.6, 0.65)
  mesh(p, vanes, '#50585c', 0, 4.45, 8.37)
  block(p, trim, 0, 1.87, 9.43, 76, 0.58, 3.85, 0.27).rotation.x = 0.43
  block(p, '#bfc4c2', 0, 8, 7.97, 82.7, 1.65, 5.3, 0.8)
  block(p, enamel, 0, 18.3, 6.9, 84.85, 20.9, 8.7, 2.1)
  block(p, '#a4aba9', 0, 8.88, 10.83, 80, 0.21, 0.54)
  block(p, '#344246', 30, 13.2, 11.31, 7.8, 3.36, 0.19, 0.08)
  mesh(p, display, mat('#bdf5fd', '', true), 29.65, 13.2, 11.48)
}
