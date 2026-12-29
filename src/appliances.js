import * as T from 'three'
import { block, cyl, mesh } from './models.js'

// All components, including feet, hinges and door rims, stay inside the
// catalogue box. furniture() applies the selected model's outside dimensions.
const finishes = new Map()
const charcoal = '#24272a'
const disk = new T.CylinderGeometry(1, 1, 1, 56)
function finish(color, map = null) {
  const id = color + (map?.uuid || '')
  if (!finishes.has(id)) {
    finishes.set(id, new T.MeshStandardMaterial({ color, map, metalness: 0.12, roughness: 0.31 }))
  }
  return finishes.get(id)
}

// Shared small textures keep the fine grain of the steel and the perforated
// drum visible up close without hundreds of individual meshes on phones.
const maps = new Map()
function surface(name, draw) {
  if (typeof document === 'undefined') return null
  if (!maps.has(name)) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    draw(canvas.getContext('2d'))
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    maps.set(name, map)
  }
  return maps.get(name)
}
function brushed(ctx) {
  const light = ctx.createLinearGradient(0, 0, 256, 45)
  for (const [at, gray] of [
    [0, '#d8d9da'],
    [0.3, '#ffffff'],
    [0.7, '#dadada'],
    [1, '#eff0f1'],
  ])
    light.addColorStop(at, gray)
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y++) {
    ctx.fillStyle = 'rgba(23,29,34,' + ((y * 47) % 19) / 440 + ')'
    ctx.fillRect(0, y, 256, 1)
  }
}
function porthole(ctx) {
  const liner = ctx.createRadialGradient(124, 104, 15, 128, 128, 128)
  for (const [at, tone] of [
    [0, '#141717'],
    [0.55, '#273136'],
    [0.76, '#566368'],
    [0.86, '#15191b'],
    [1, '#293137'],
  ])
    liner.addColorStop(at, tone)
  ctx.fillStyle = liner
  ctx.fillRect(0, 0, 256, 256)
  ctx.translate(128, 128)
  for (let n = 0; n < 54; n++) {
    ctx.rotate(Math.PI / 27)
    ctx.fillStyle = '#10181c99'
    for (let radius = 75; radius <= 96; radius += 7) {
      ctx.beginPath()
      ctx.arc(radius, radius % 2 ? 0 : 4, 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.rotate(0.43)
  const light = ctx.createLinearGradient(0, -128, 0, 128)
  light.addColorStop(0, '#c8dbec77')
  light.addColorStop(0.45, '#b9d1e106')
  light.addColorStop(1, '#c1d7de42')
  ctx.fillStyle = light
  ctx.fillRect(-180, -180, 360, 360)
  ctx.fillStyle = '#f3fbff23'
  ctx.fillRect(-95, -110, 39, 120)
  ctx.fillRect(-51, -110, 21, 120)
}

export function refrigerator(p, item) {
  const front = finish(item.color, surface('brushed', brushed))
  const body = finish(item.color)
  const edge = finish('#adb1b3')
  block(p, charcoal, 0, 2, -1, 84, 4, 63, 1)
  block(p, body, 0, 91.5, -4.5, 90, 177, 63, 1.2)
  block(p, charcoal, 0, 91, 28, 88.6, 175, 3.2, 0.6)
  if (item.w >= 80) {
    for (const side of [-1, 1]) {
      block(p, front, 22.9 * side, 91.5, 32.4, 44.2, 176.6, 7.2, 1.1)
      block(p, charcoal, 1.2 * side, 91, 32.1, 1.15, 175, 4, 0.4)
      block(p, edge, 1.9 * side, 91, 34.95, 0.65, 174, 0.9, 0.25)
    }
  } else {
    block(p, front, 0, 63, 32.4, 90, 120, 7.2, 1.1)
    block(p, front, 0, 153, 32.4, 90, 54, 7.2, 1.1)
    block(p, charcoal, 0, 124.5, 31.3, 89.5, 3.5, 5.2, 0.6)
    block(p, edge, 0, 122.8, 35.1, 88, 0.55, 1.1, 0.2)
  }
  block(p, edge, 32, 170, 35.92, 12, 1.6, 0.16, 0.07)
}

export function laundry(p, item) {
  const dryer = item.detail?.startsWith('Dryer')
  const combo = item.detail?.startsWith('Washer dryer')
  const body = finish(item.color)
  const metal = finish('#c1c8c9', surface('brushed', brushed))
  const rim = finish(dryer ? '#887e70' : combo ? '#536c70' : '#656a6d')
  const dark = finish('#191d21')
  const dial = (c, x, y, z, r, depth) => {
    const wheel = mesh(p, disk, c, x, y, z)
    wheel.scale.set(r, depth, r)
    wheel.rotation.x = Math.PI / 2
  }
  for (const x of [-24, 24]) for (const z of [-24, 21]) cyl(p, charcoal, x, 1, z, 2.3, 2)
  block(p, body, 0, 42.3, -2.7, 59.8, 81.4, 56.6, 1)
  block(p, body, 0, 84, -2, 60, 2, 58, 0.6)
  // A recessed fascia, detergent drawer and selector above the loading door.
  block(p, dark, 0, 77.3, 26.45, 59.4, 10.7, 1.9, 0.45)
  block(p, body, -19.9, 77.35, 27.45, 18.8, 10, 0.7, 0.3)
  block(p, charcoal, -19.9, 74.3, 27.84, 14, 1.35, 0.23, 0.1)
  dial(metal, -3.5, 77.4, 28.4, 4.4, 2.8)
  dial(rim, -3.5, 77.4, 29.8, 3.8, 0.35)
  block(p, '#ecf6f9', -3.5, 80.4, 30, 0.38, 1.2, 0.1)
  const led = dryer ? '#f4bc75' : '#99d4e4'
  for (let n = 0; n < 5; n++)
    block(p, n === 1 || (combo && n === 3) ? led : '#777d80', 6 + 4 * n, 77.5, 27.46, 2.6, 0.55, 0.15)
  dial(metal, 26.1, 77.5, 27.5, 1.6, 0.3)
  dial(dark, 26.1, 77.5, 27.7, 1.32, 0.2)
  dial(rim, 0, 43.5, 27.1, 23.7, 1.8)
  dial(dark, 0, 43.5, 28.3, 23.1, 2.2)
  dial(rim, 0, 43.5, 29.65, 19.6, 0.65)
  dial(charcoal, 0, 43.5, 30.2, 19, 0.65)
  dial(finish('#ffffff', surface('glass', porthole)), 0, 43.5, 30.7, 17.5, 0.6)
  if (dryer) {
    block(p, rim, 0, 8, 26.6, 57, 9.5, 0.5, 0.22)
    for (let n = 0; n < 5; n++) block(p, body, 0, 4.4 + 1.8 * n, 26.97, 56, 1.1, 0.38)
  } else {
    dial(rim, 20.5, 10, 26.63, 5.4, 0.3)
    dial(body, 20.5, 10, 26.86, 5.1, 0.4)
  }
}
