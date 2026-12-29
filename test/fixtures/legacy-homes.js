// Imported only by regression tests that exercise older saved homes.
import { gifts, make } from '../../src/plan.js'

function studioLayout(mode) {
  const solo = mode === 'solo',
    roomy = mode === 'roomy'
  const at = (key, x, z, r = 0, props = {}) => make(key, 'master', x + 10, z + 54, r, props)
  const other = legacyHome('home')
    .filter((i) => i.room !== 'master' && i.key !== 'pax')
    .map((i) => {
      if (i.room === 'second' && i.key === 'small') return make('office', 'second', 398, 171, 180)
      const finish = {
        sofa: '#b6a794',
        diningchair: '#9e8c77',
        table: '#825a42',
        tvunit: '#79523b',
        queen: '#4b372c',
        slim: '#76543d',
        vanity: '#875f46',
        stool: '#766d60',
        base: '#876851',
      }[i.key]
      return finish ? { ...i, color: finish } : i
    })
  // The full-size frame leaves just 52 cm behind a 70 cm deep desk.
  // A 70 cm wheelbase must be tucked, including 21.5 cm under the desk.
  const station = (x, chair) => [at('magnus', x, 37), at(chair, x, roomy ? 81 : 85.5, 180)]
  const store = { hidden: true, parked: true }
  return [
    ...(!solo ? station(79, 'regular') : []),
    ...station(231, solo ? 'regular' : 'small'),
    at('malm', 205, 221.5, 270, { color: '#292421', ...(roomy ? store : {}) }),
    at('pax', 33, 344, 90, { color: '#684534', ...(roomy ? store : {}) }),
    ...(roomy ? [at('queen', 206.5, 241, 270, { color: '#342924' }), at('slimpax', 20.5, 344, 90)] : []),
    at('cabinet', 19.5, 182.5, 90, { color: '#776150' }),
    ...(solo
      ? [at('cabinet', 19.5, 60.5, 90, { color: '#776150' })]
      : [at('pegboard', 7.5, 69, 90, { y: 114 })]),
    at('pegboard', 302.5, 69, 270, { y: 114 }),
    at('collectors', 166, 9, 0, { y: 242 }),
    at('showcase', 13, 123, 90, { y: 207, w: 238 }),
    at('showcase', 297, 103, 270, { y: 207 }),
    ...other,
  ]
}
export function legacyHome(mode) {
  if (['twin', 'solo', 'roomy'].includes(mode)) return studioLayout(mode)
  if (mode === 'home' || mode === 'entry') {
    const keep = legacyHome('aisle').filter((i) => i.room !== 'second')
    const windowDesk = mode === 'home'
    return [
      ...keep.filter((i) => !i.gift),
      make('queen', 'second', windowDesk ? 518 : 493.5, windowDesk ? 269.5 : 137, windowDesk ? 180 : 270),
      make('desk', 'second', windowDesk ? 420 : 516, windowDesk ? 96 : 332, windowDesk ? 0 : 180),
      make('small', 'second', windowDesk ? 398 : 516, windowDesk ? 161 : 267, windowDesk ? 180 : 0),
      make('slim', 'second', 360, 254, 90, { w: 60 }),
      make('queen', 'third', 418, 621.5, 0, { color: '#997356' }),
      make('slim', 'third', 576, 647, 270),
      make('vanity', 'third', 576, 731, 270),
      make('stool', 'third', 576, 731, 90),
      make('sofa', 'living', 870, 246, 270),
      make('tvunit', 'living', 638, 246, 90),
      make('tv', 'living', 638, 246, 90, { y: 50 }),
      make('table', 'dining', 747, 630, 90),
      ...[-1, 1].flatMap((side) =>
        [-1, 1].map((end) =>
          make('diningchair', 'dining', 747 + side * 70, 630 + end * 40, side < 0 ? 90 : 270),
        ),
      ),
      make('plant', 'balcony', 875, 46),
      // The old 200 cm wardrobe is available to try again at its original size.
      make('pax', 'second', 372, 159, 90, { hidden: true, parked: true }),
      ...keep.filter((i) => i.gift),
    ]
  }
  const kit = gifts()
  if (mode === 'shell') return kit
  const master = (k, x, z, r = 0) => make(k, 'master', x + 10, z + 54, r)
  // Clear aisle keeps the reference bed and desk. With PAX in Bedroom 2
  // the two shallow display cabinets leave 62 cm at the foot of the bed.
  if (mode === 'aisle')
    return [
      master('malm', 205, 221.5, 270),
      master('desk', 81, 41),
      master('regular', 58, 97, 180),
      master('cabinet', 19.5, 258.5, 90),
      master('cabinet', 19.5, 381.5, 90),
      make('pax', 'second', 372, 159, 90),
      make('desk', 'second', 510, 96),
      make('small', 'second', 510, 190, 180),
      ...kit,
    ]
  if (!['plan', 'split', 'compact'].includes(mode)) throw Error('Unknown legacy layout')
  const split = mode === 'split',
    compact = mode === 'compact'
  return [
    master('malm', 205, split ? 109.5 : 221.5, 270),
    master('pax', 33, 344, 90),
    ...(split
      ? [
          make('desk', 'second', 468, 96),
          make('desk', 'third', 467, 731, 180),
          make('regular', 'second', 468, 185, 180),
          make('small', 'third', 467, 645),
          master('cabinet', 19.5, 61.5, 90),
          master('cabinet', 19.5, 183, 90),
        ]
      : compact
        ? [
            {
              ...master('desk', 83, 30),
              w: 140,
              d: 60,
              name: 'Compact desk',
              detail: 'Alternative · 140 × 60 cm',
            },
            {
              ...master('desk', 227, 30),
              w: 140,
              d: 60,
              name: 'Compact desk',
              detail: 'Alternative · 140 × 60 cm',
            },
            master('regular', 83, 87, 180),
            master('small', 227, 87, 180),
          ]
        : // Keep the chair left of the bed so its 70 cm base clears the frame when pulled back.
          [master('desk', 81, 41), master('regular', 58, 97, 180)]),
    ...kit,
  ]
}
