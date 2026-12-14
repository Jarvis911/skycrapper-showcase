import { maps } from './Atmosphere'
import { paint, random } from './kit'
import * as T from 'three'

// Layered, smoothly interpolated noise for stone, timber and brushed finishes.
const randomNumber = random(416)
const table = Float32Array.from({ length: 65536 }, () => randomNumber() - 0.5)
function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const a = x - i,
    b = y - j,
    u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b)
  const idx = ((j & 255) << 8) + (i & 255)
  return (
    ((1 - u) * table[idx] + u * table[(idx + 1) & 65535]) * (1 - v) +
    v * ((1 - u) * table[(idx + 256) & 65535] + u * table[(idx + 257) & 65535])
  )
}
export function surface(type: string) {
  const r = random(219)
  return paint(512, 512, (c) => {
    if (type === 'wood' && maps.oak.image) c.drawImage(maps.oak.image, 0, 0, 512, 512)
    const image = c.getImageData(0, 0, 512, 512),
      data = image.data
    const wood = type === 'wood',
      marble = type === 'marble',
      rug = type === 'carpet'
    const base =
      type === 'screed'
        ? [99, 103, 102]
        : type === 'travertine'
          ? [209, 187, 166]
          : type === 'breccia'
            ? [224, 218, 201]
            : marble
              ? [226, 218, 204]
              : wood
                ? [195, 151, 107]
                : rug
                  ? [120, 120, 114]
                  : type === 'steel'
                    ? [206, 211, 212]
                    : type === 'stone'
                      ? [203, 199, 190]
                      : [232, 231, 224]
    for (let y = 0; y < 512; y++) {
      const band = r()
      for (let x = 0; x < 512; x++) {
        const i = (512 * y + x) * 4
        let light = 0
        if (type === 'foil') {
          const v = y + noise(x * 0.013, y * 0.016) * 58 + noise(x * 0.031, y * 0.062) * 15
          light =
            45 * noise(x * 0.011, v * 0.172) +
            57 * noise(x * 0.16, v * 0.12) +
            32 * noise(x * 0.51, v * 0.71) +
            14 * Math.sin(0.049 * v) +
            36 * Math.sin(x * 0.32 + v * 0.09) * noise(x * 0.13, v * 0.12) -
            39 * Math.pow(Math.abs(Math.sin(noise(0.039 * x, 0.037 * y) * 7)), 10) +
            12 * (r() - 0.5)
        } else if (type === 'screed') {
          light =
            7 * noise(x * 0.011, y * 0.017) +
            7 * noise(x * 0.04, y * 0.04) +
            19 * (r() - 0.5) +
            7 * noise(x * 0.3, y * 0.018)
          if (x % 64 === 0 || y % 64 === 0) light -= 29
          if (r() < 0.00043 || (x % 64 === 3 && y % 64 === 3)) light += 53
        } else if (type === 'travertine') {
          const v = y + 0.018 * x + noise(x * 0.005, y * 0.02) * 4
          light =
            9 * noise(x * 0.006, v * 0.6) +
            13 * noise(x * 0.004, v * 0.106) +
            15 * noise(x * 0.002, v * 0.045) +
            5 * (r() - 0.5)
          light -= Math.max(0, noise(x * 0.018, v * 0.12) - 0.285) * 65
        } else if (type === 'breccia') {
          const dr = noise(x * 0.086, y * 0.05) * 5
          light =
            noise(x * 0.071, y * 0.069) * 29 +
            noise(x * 0.85, y * 0.61) * 21 +
            noise(x * 0.021, y * 0.035) * 29 -
            31 * Math.exp(-Math.abs(noise((x + dr) * 0.032, y * 0.027)) * 63) +
            r() * 16 -
            9
        } else if (wood) {
          const yy = y + noise(x * 0.006, y * 0.02) * 8 + noise(x * 0.018, y * 0.034) * 1.6
          light =
            12 * noise(x * 0.01, yy * 0.28) +
            13 * noise(x * 0.015, yy * 0.07) +
            16 * noise(x * 0.018, yy) +
            r() * 8 -
            7
          if (maps.oak.image) light = light * 0.49 + (data[4 * (512 * y + x)] - 94) * 1.57
        } else if (marble) {
          let warp = 0
          for (let step = 1; step <= 128; step *= 2) warp += noise(x / step, y / step) * step * 0.88
          const d = Math.abs(noise((x + warp) * 0.009, (y + warp * 0.3) * 0.004))
          light =
            12 * noise(x * 0.009, y * 0.013) + 4 * r() - 28 * Math.exp(-d * 18) - 46 * Math.exp(-d * 160)
        } else if (rug) {
          const tx = Math.floor(x / 64),
            ty = Math.floor(y / 64)
          const vertical = (tx + ty) % 2 === 0
          light =
            24 * noise(tx * 3, ty * 3) +
            17 * noise(x * 0.053, y * 0.061) +
            12 * noise(x * 0.17, y * 0.034) +
            noise(vertical ? x : y, (vertical ? y : x) * 0.04) * 24 +
            26 * (r() - 0.5)
          if (x % 64 === 0 || y % 64 === 0) light -= 12
        } else if (type === 'steel') light = 12 * band + 7 * r() + 23 * Math.sin(x * 0.012 + 1) - 10
        else {
          const tile = type === 'tile' ? 8 : 4
          light =
            6 * noise(x * 0.033, y * 0.036) +
            14 * (r() - 0.5) +
            9 * noise(Math.floor((x * tile) / 512), Math.floor((y * tile) / 512))
          if (x % (512 / tile) === 0 || y % (512 / tile) === 0) light -= 38
        }
        data[i] = base[0] + light
        data[i + 1] = base[1] + light
        data[i + 2] = base[2] + light
        data[i + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
}
export function fabric(mesh: boolean) {
  const map = paint(256, 256, (c) => {
    const r = random(701)
    c.fillStyle = '#c6c5be'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 2) {
      c.fillStyle = i % 4 ? '#27252055' : '#ffffff23'
      c.fillRect(i, 0, 1, 256)
      c.fillRect(0, i, 256, 1)
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = r() < 0.5 ? '#0f10132b' : '#ffffff32'
      c.fillRect(r() * 256, r() * 256, 2, 1)
    }
    if (mesh) for (let x = 0; x < 256; x += 4) for (let y = 0; y < 256; y += 5) c.clearRect(x, y, 2, 3)
  })
  if (!mesh) map.repeat.set(6, 6)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.89,
    bumpMap: map,
    bumpScale: 0.005,
    alphaTest: mesh ? 0.32 : 0,
  })
}

// Six printed wrappers share a material per flavour across the whole shop.
export function wrapper(id: number) {
  const map = paint(256, 256, (c) => {
    const colors = ['#912c23', '#b26518', '#225f49', '#2c627c', '#553953', '#9f4326']
    const r = random(77 + id)
    const g = c.createLinearGradient(0, 0, 0, 250)
    g.addColorStop(0, '#fbe3a2')
    g.addColorStop(0.068, colors[id])
    g.addColorStop(0.5, colors[id])
    g.addColorStop(1, '#f3ae42')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = ['#e48b23', '#ffda84', '#c17b22', '#ffe5a0'][i % 4]
      c.beginPath()
      c.ellipse(123 + (r() - 0.5) * 160, 165 + (r() - 0.5) * 72, 31, 15, r() * 3, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#ae5714'
      c.stroke()
    }
    c.fillStyle = '#fff9ec'
    c.textAlign = 'center'
    c.font = 'italic bold 48px Georgia'
    c.fillText(['Chilli', 'Corn', 'Lime', 'Sea Salt', 'Plum', 'BBQ'][id], 128, 83, 220)
    c.font = 'bold 14px Arial'
    c.fillText('S A I G O N', 128, 39)
    c.fillText('CRISPY SNACKS    •    80 g', 128, 236)
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.08 })
}
