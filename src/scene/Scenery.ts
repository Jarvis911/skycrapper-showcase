import * as T from 'three'
import { paint, pi, random } from './kit'

export function cityMaterial(k: string) {
  const n = Number(k.at(-1)),
    night = k.includes('night')
  const r = random(312 + n * 937)
  const rows = [8, 19, 4, 19, 5][n],
    cols = [12, 16, 20, 14, 4][n]
  const retail = n === 2 || n === 4
  const map = paint(1024, 1024, (ctx) => {
    const w = 1024 / cols,
      h = 1024 / rows
    const rect = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    rect(0, 0, 1024, 1024, night ? '#443f3c' : '#988877')
    for (let j = 0; j < rows; j++) {
      const y = j * h
      const level = r()
      let bright = false
      for (let i = 0; i < cols; i++) {
        const x = i * w
        if (i % 2 === 0 || r() < 0.31) bright = r() > (retail ? 0.31 : 0.78)
        const lit = bright && night
        const hall = ctx.createLinearGradient(0, y, 0, y + h)
        hall.addColorStop(0, lit ? '#ab805a' : night ? '#182029' : '#263640')
        hall.addColorStop(0.29, lit ? (r() < 0.71 ? '#ffe1af' : '#f0f7fa') : night ? '#38404d' : '#8397a5')
        hall.addColorStop(0.78, lit ? '#ba8d69' : night ? '#192435' : '#334953')
        hall.addColorStop(1, lit ? '#795241' : '#263540')
        ctx.fillStyle = hall
        ctx.fillRect(x, y, w, h)
        // Deep reveals, sheers and furniture silhouettes below a lit soffit.
        const curtain = r() ** 2 * 0.7
        if (!retail) {
          rect(x, y, w * curtain, h * 0.82, lit ? '#ffedc9b2' : '#ccc5ad4a')
          for (let l = 0; l < curtain; l += 0.073) rect(x + l * w, y, w * 0.018, h * 0.83, '#31251c43')
          if (r() < 0.46) rect(x, y, w, h * (0.15 + r() * 0.54), '#e8d9bd79')
        }
        if (lit || retail) {
          rect(x + w * 0.32, y + h * 0.17, w * 0.31, h * 0.049, lit ? '#fffeeb' : '#dbceac95')
          for (let k = 0; k < 6; k++)
            rect(
              x + k * 0.16 * w,
              y + h * 0.78,
              w * 0.148,
              -h * (0.07 + r() * 0.38),
              r() > 0.63 ? '#242128ae' : '#40281c67',
            )
        }
        rect(x, y, w * 0.062, h, '#101925a9')
        rect(x + w * 0.52, y, w * 0.033, h, '#0f202bd7')
        rect(x + w * 0.56, y, w * 0.012, h, '#e9e6d28f')
        rect(x, y, w, h * 0.11, '#14212b99')
        rect(x, y + h * 0.65, w, h * 0.271, retail ? '#34404d3c' : '#1727387f')
        rect(x, y + h * 0.64, w, h * 0.023, '#0e1a21d5')
        rect(x, y + h * 0.93, w, h * 0.07, night ? '#846f58' : '#cbbbaa')
        if (level < 0.31) rect(x, y, w, h, '#25354335')
      }
    }
    const reflected = ctx.createLinearGradient(0, 0, 480, 1024)
    reflected.addColorStop(0, night ? '#a6bcf137' : '#cce7ff67')
    reflected.addColorStop(0.6, '#30405704')
    reflected.addColorStop(1, '#15182059')
    ctx.fillStyle = reflected
    ctx.fillRect(0, 0, 1024, 1024)
  })
  return new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: night ? '#ffefe1' : '#000',
    emissiveIntensity: night ? 0.51 : 0,
  })
}

export function leaves(k: string) {
  const r = random(3719)
  const map = paint(512, 512, (c) => {
    if (k === 'frond') {
      c.lineWidth = 6
      c.strokeStyle = '#a9bf67'
      c.beginPath()
      c.moveTo(256, 510)
      c.lineTo(256, 5)
      c.stroke()
      for (let y = 16; y < 493; y += 6)
        for (const s of [-1, 1]) {
          const w = (0.7 + r() * 0.3) * 244 * Math.sin((pi * y) / 510) ** 0.6
          c.beginPath()
          c.moveTo(256, y)
          c.quadraticCurveTo(256 + s * w * 0.46, y - 8, 256 + s * w, y - 46)
          c.quadraticCurveTo(256 + s * w * 0.44, y + 13, 256, y + 7)
          c.fillStyle = ['#678335', '#4f7634', '#799644', '#3f602b'][Math.floor(4 * r())]
          c.fill()
        }
    } else {
      for (let i = 0; i < 310; i++) {
        const a = r() * pi * 2,
          d = Math.sqrt(r()) * 213
        const x = 256 + Math.cos(a) * d,
          y = 256 + Math.sin(a) * d
        const b = (y / 520) * -0.17 + r() * 0.21 + 0.22
        for (let j = 0; j < 46; j++) {
          const ox = r() * 73 - 37,
            oy = r() * 72 - 36
          c.fillStyle =
            'hsl(' +
            (75 + r() * 22) +
            ', ' +
            (25 + r() * 28) +
            '%, ' +
            Math.round(100 * (b - oy / 490 + r() * 0.12)) +
            '%)'
          c.beginPath()
          c.ellipse(x + ox, y + oy, 4 + r() * 10, 3 + r() * 3, r() * pi, 0, 2 * pi)
          c.fill()
        }
      }
    }
  })
  return new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: '#5b614a',
    emissiveIntensity: 0.8,
    side: T.DoubleSide,
    alphaTest: 0.35,
  })
}
export function shadowMaterial() {
  const map = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#100b08d6')
    g.addColorStop(0.4, '#130e0a84')
    g.addColorStop(0.75, '#160e091f')
    g.addColorStop(1, '#0b090600')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
}
