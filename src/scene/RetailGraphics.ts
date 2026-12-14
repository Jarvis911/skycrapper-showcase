import * as T from 'three'
import { paint, random } from './kit'

// Printed panels and shelf facings are drawn locally. One shared texture
// represents a row of small goods behind each three-dimensional shelf lip.
export function retailGraphics(key: string) {
  const kind = key.slice(7)
  const logo = kind === 'logo'
  const goods = kind.startsWith('goods')
  const poster = kind === 'coffee' || kind === 'offer'
  const map = paint(1024, poster ? 1280 : goods ? 128 : 512, (c) => {
    const text = (s: string, x: number, y: number, px: number, color = 'white', w = 950) => {
      c.font = 'bold ' + px + 'px Arial, sans-serif'
      c.textAlign = 'center'
      c.fillStyle = color
      c.fillText(s, x, y, w)
    }
    const rect = (x: number, y: number, w: number, h: number, color: string) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    if (kind === 'scan') {
      const r = random(543)
      rect(0, 0, 1024, 512, '#fff')
      // Non-functional decoration, with no embedded target.
      for (let i = 0; i < 21; i++)
        for (let j = 0; j < 21; j++) if (r() < 0.53) rect(50 + i * 44, 25 + j * 22, 44, 22, '#12232f')
      for (const [x, y] of [
        [50, 25],
        [50, 333],
        [666, 25],
      ]) {
        rect(x, y, 308, 154, '#142533')
        rect(x + 44, y + 22, 220, 110, 'white')
        rect(x + 88, y + 44, 132, 66, '#142533')
      }
    } else if (logo) {
      text('GS', 263, 403, 386, '#fbffff', 510)
      text('25', 765, 403, 391, '#21c5ed', 509)
    } else if (goods) {
      const seed = Number(kind.slice(5)),
        r = random(93 + seed)
      const colors = [
        '#edb52d',
        '#edf1e9',
        '#c82824',
        '#15664b',
        '#349ec5',
        '#342e4b',
        '#fd7635',
        '#e5465a',
      ]
      rect(0, 0, 1024, 128, '#222125')
      const count = [14, 13, 17, 10, 12][seed],
        wide = 1024 / count
      let tone = colors[seed]
      for (let j = 0; j < count; j++) {
        const x = j * wide,
          w = wide - 4,
          h = 98 + r() * 29
        if (r() < 0.48) tone = colors[Math.floor(r() * 8)]
        const bottle = seed === 0 || seed === 2,
          stack = seed === 3
        const g = c.createLinearGradient(x, 0, x + w, 0)
        g.addColorStop(0, '#251b22aa')
        g.addColorStop(0.28, '#fff5')
        g.addColorStop(0.55, '#fff0')
        g.addColorStop(1, '#160904ad')
        const label = (y: number, height: number) => {
          c.fillStyle = tone
          c.beginPath()
          c.roundRect(x, y, w, height, bottle ? [17, 17, 6, 6] : 4)
          c.fill()
          if (bottle) {
            rect(x + w * 0.32, y - 17, w * 0.36, 18, tone)
            rect(x + w * 0.29, y - 21, w * 0.42, 8, '#e7eeee')
            rect(x, y + 27, w, height * 0.41, colors[(j + seed) % 8])
          } else {
            rect(x, y + 4, w, 4, '#fff9')
            rect(x, y + height - 7, w, 3, '#e6a42a')
          }
          text(
            ['Pop', 'Xoài', 'Mì', 'Tea', 'Café', 'Soda', 'Gạo', 'Choco'][(seed + Math.floor(j / 3)) % 8],
            x + w * 0.5,
            y + height * 0.55,
            stack ? 28 : 23,
            tone === '#edf1e9' ? '#453431' : '#fffbd3',
            w - 5,
          )
          c.fillStyle = colors[(seed + j) % 8]
          c.beginPath()
          c.ellipse(x + w * 0.5, y + height * 0.76, w * 0.26, height * 0.117, -0.14, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = g
          c.fillRect(x, y, w, height)
        }
        if (stack) {
          label(6, 57)
          label(67, 59)
        } else label(128 - h + (bottle ? 21 : 0), h - (bottle ? 21 : 0))
      }
    } else if (poster) {
      const coffee = kind === 'coffee'
      rect(0, 0, 1024, 1280, coffee ? '#004582' : '#dc3829')
      text(coffee ? 'CAFE25' : 'GS25', 512, 148, 82)
      text(coffee ? 'CÀ PHÊ SỮA' : 'MUA 1 TẶNG 1', 512, 340, 126, '#fffbc8')
      c.fillStyle = coffee ? '#04aed4' : '#f69829'
      c.beginPath()
      c.arc(512, 731, 404, 0, Math.PI * 2)
      c.fill()
      for (let j = 0; j < 2; j++) {
        c.save()
        c.translate(343 + 342 * j, 740)
        c.rotate(j ? 0.14 : -0.19)
        c.fillStyle = j ? '#50261a' : '#bc6936'
        c.beginPath()
        c.moveTo(-166, -212)
        c.lineTo(166, -212)
        c.lineTo(125, 253)
        c.lineTo(-125, 253)
        c.closePath()
        c.fill()
        rect(-180, -238, 360, 41, '#f5e2c6')
        rect(-148, -63, 296, 172, '#f9f6ea')
        text('CAFE25', 0, 42, 56, '#423124')
        rect(-106, -191, 15, 392, '#ffffff42')
        c.restore()
      }
      text('FRESH EVERY DAY', 512, 1221, 51)
    } else if (kind === 'menu') {
      rect(0, 0, 1024, 512, '#fff6ed')
      rect(0, 0, 1024, 77, '#0c5f91')
      text('CAFE25     /     COFFEE & TEA', 512, 53, 39)
      for (const [i, title] of ['Cà phê đen', 'Cà phê sữa', 'Latte', 'Trà đào'].entries()) {
        const x = i * 246 + 143
        rect(x - 61, 173, 122, 172, ['#452c22', '#bd7446', '#e1ad77', '#d49024'][i])
        rect(x - 69, 166, 138, 19, '#493627')
        rect(x - 61, 223, 122, 79, '#f9efe2')
        text('CAFE25', x, 269, 23, '#382b1f')
        text(title, x, 416, 33, '#393336')
        text(['15.000', '19.000', '25.000', '22.000'][i], x, 465, 30, '#cd4b32')
      }
    } else {
      rect(0, 0, 1024, 512, '#db3e27')
      text('K-STREET FOOD', 512, 98, 84, '#ffdf86')
      const r = random(37)
      for (let j = 0; j < 3; j++) {
        const x = j * 323 + 189
        c.beginPath()
        c.arc(x, 266, 134, 0, Math.PI * 2)
        c.fillStyle = '#fff3c8'
        c.fill()
        for (let k = 0; k < 45; k++) {
          const a = k * 2.4,
            s = 95 * r()
          c.beginPath()
          c.ellipse(x + s * Math.cos(a), 266 + s * Math.sin(a), 37, 14, a, 0, Math.PI * 2)
          c.fillStyle = ['#eb9a2e', '#952421', '#e35917', '#f8ca58', '#4c832d'][k % 5]
          c.fill()
        }
        text(['Gà rán', 'Tokbokki', 'Mì trộn'][j], x, 469, 43)
      }
    }
  })
  return new T.MeshBasicMaterial({
    map,
    alphaTest: logo ? 0.35 : 0,
    color: new T.Color().setScalar(logo ? 2.1 : goods ? 0.91 : 1.27),
  })
}
