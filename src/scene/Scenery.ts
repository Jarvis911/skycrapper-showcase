import * as T from 'three'
import { paint, pi, random } from './kit'

export function cityMaterial(k: string) {
  const r = random(151 + Number(k.at(-1)) * 871)
  const night = k.includes('night'),
    n = Number(k.at(-1)),
    rows = [10, 22, 31, 44][n]
  const map = paint(512, 1024, (c) => {
    c.fillStyle = night ? '#172332' : ['#decbb9', '#c5c1b8', '#abc4ce', '#7996a8'][n]
    c.fillRect(0, 0, 512, 1024)
    const w = 512 / (10 + n * 3),
      h = 1024 / rows
    for (let y = 0; y < 1023; y += h) {
      c.fillStyle = '#05182864'
      c.fillRect(0, y, 512, h * 0.21)
      for (let x = 0; x < 511; x += w) {
        const lit = night && r() > 0.74 + 0.145 * Math.sin((0.65 * y) / h + n)
        c.fillStyle = lit
          ? r() > 0.25
            ? '#ffdca3'
            : '#fff6d5'
          : night
            ? '#0b1420'
            : r() > 0.7
              ? '#668091'
              : '#294354'
        c.fillRect(x + 1, y + h * 0.2, w * (n >= 2 ? 0.94 : 0.75), h * (n >= 2 ? 0.72 : 0.59))
        if (r() > 0.6) {
          c.fillStyle = '#fef5e94a'
          c.fillRect(x + 1, y + h * 0.2, w * 0.65, h * r() * 0.57)
        }
        if (lit) {
          c.fillStyle = r() > 0.36 ? '#44322995' : '#23444591'
          c.fillRect(x + 1, y + h * (0.34 + r() * 0.31), w * (0.41 + r() * 0.52), h * 0.31)
          c.fillStyle = '#161e2ab5'
          c.fillRect(x + w * 0.47, y + h * 0.18, 2, h * 0.72)
        }
        c.fillStyle = '#14243560'
        c.fillRect(x + 2, y + h * 0.2, 2, h * 0.6)
      }
    }
    for (let x = 0; x < 512; x += 128) {
      c.fillStyle = '#1021337f'
      c.fillRect(x, 0, 9, 1024)
      c.fillStyle = '#fff4df66'
      c.fillRect(x + 9, 0, 5, 1024)
    }
    const fog = c.createLinearGradient(0, 0, 0, 1024)
    fog.addColorStop(0, night ? '#06152618' : '#cde8f446')
    fog.addColorStop(1, '#081c31a3')
    c.fillStyle = fog
    c.fillRect(0, 0, 512, 1024)
  })
  return new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: night ? '#ffdfbe' : '#000',
    emissiveIntensity: 0.51,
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

export function streetMap() {
  const r = random(456)
  const map = paint(2048, 2048, (c) => {
    c.fillStyle = '#697052'
    c.fillRect(0, 0, 2048, 2048)
    for (let i = 0; i < 75000; i++) {
      c.fillStyle = r() > 0.5 ? '#454b3536' : '#cad08930'
      c.fillRect(2048 * r(), 2048 * r(), r() * 15, r() * 13)
    }
    for (let i = 0; i < 2048; i += 128)
      for (let j = 0; j < 2048; j += 112) {
        c.fillStyle = '#656966'
        c.fillRect(i, j, 128, 9)
        c.fillRect(i, j, 8, 112)
        c.fillStyle = '#d3cabb'
        c.fillRect(i, j, 128, 1)
        c.fillRect(i + 8, j, 1, 112)
        for (let k = 0; k < 24; k++) {
          const x = i + 11 + r() * 89,
            y = j + 13 + r() * 77,
            w = 5 + r() * 20,
            d = 6 + r() * 15
          c.fillStyle = '#131b2566'
          c.fillRect(x - 3, y + 3, w, d)
          c.fillStyle = ['#afa796', '#88867f', '#887364', '#c0b9a9', '#767774'][Math.floor(r() * 5)]
          c.fillRect(x, y, w, d)
        }
        for (let k = 0; k < 60; k++) {
          c.beginPath()
          c.arc(i + 9 + 115 * r(), j + 11 + r() * 96, 1 + r() * 6, 0, pi * 2)
          c.fillStyle = ['#31472b', '#56633e', '#415630', '#193421'][k % 4]
          c.fill()
        }
      }
  })
  return new T.MeshLambertMaterial({ map })
}
