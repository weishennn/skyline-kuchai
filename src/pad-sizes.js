// Centimetres, width × length × thickness. The visitor needs only dimensions.
const sizes = {
  plush: [152, 190, 13],
  // Seller states Queen and inches. The Malaysian width and length are provisional.
  magic6: [152, 190, 15.24],
  spring8: [152, 190, 20.32],
  cabana: [152, 190, 20],
  hotel: [152, 190, 24.13],
  ezbeli: [152, 190, 25],
  abygda: [150, 200, 16],
  vesteroy: [150, 200, 20],
  valevag: [150, 200, 24],
  king: [180, 200, 20],
}
export function padSize(code) {
  return typeof code === 'string' && Object.hasOwn(sizes, code) ? sizes[code] : undefined
}
export function guestPad(spec) {
  return Object.values(sizes).find((size) => size.join('x') === spec)
}
