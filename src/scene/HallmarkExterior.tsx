import { useMemo, useEffect } from 'react'
import * as T from 'three'
import { height, type View } from '../model'
import { Draw, Model, paint, pi, random } from './kit'
import { planter, tree } from './FurnitureLibrary'
export const W = 50,
  D = 40
export function sides(w: number, d: number, fn: (span: number, i: number) => void, b: Draw) {
  for (let i = 0; i < 4; i++)
    b.at([0, w / 2, 0, -w / 2][i], 0, [d / 2, 0, -d / 2, 0][i], (i * pi) / 2, () => fn(i % 2 ? d : w, i))
}
function facadeTexture(mett: boolean, side: number, evening: number, night: number) {
  const r = random(side + 118)
  return paint(1024, 2048, (c) => {
    let g = c.createLinearGradient(0, 0, 100, 2048)
    const palette =
      side % 2 === 0
        ? ['#5894bc', '#a3c8e4', '#769bb1', '#193446']
        : ['#1e567a', '#407da4', '#285779', '#102c41']
    if (mett)
      palette.splice(
        0,
        4,
        ...(side % 2
          ? ['#405e70', '#517b8b', '#274356', '#172735']
          : ['#779bad', '#aac2c8', '#628390', '#2d4855']),
      )
    palette.forEach((a, i) =>
      g.addColorStop(
        [0, 0.29, 0.49, 1][i],
        new T.Color(a)
          .lerp(new T.Color(['#766e98', '#ffca91', '#a17368', '#332b43'][i]), evening)
          .lerp(new T.Color(i === 0 ? '#122341' : '#061425'), night)
          .getStyle(),
      ),
    )
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 2048)
    for (let i = 0; i < 55; i++) {
      const x = r() * 1100 - 50,
        y = 600 + r() * 960,
        w = 28 + r() * 120
      c.fillStyle = 'rgba(16,45,62,' + (0.08 + r() * 0.25) + ')'
      c.fillRect(x, y, w, 1800)
      for (let j = y; j < 1800; j += 17) {
        c.fillStyle = '#cbeaff22'
        c.fillRect(x, j, w, 3)
      }
    }
    const rows = mett ? 21 : 26,
      cols = side % 2 ? 26 : 32,
      ww = 1024 / cols,
      hh = 2048 / rows
    for (let f = 0; f < rows; f++) {
      const y = f * hh
      let bright = false
      for (let j = 0; j < cols; j++) {
        const x = j * ww
        if (j % 4 === 0) bright = r() < 0.37 * night + 0.04
        if (bright) {
          c.fillStyle = 'rgba(255,213,146,' + (0.15 + r() * 0.52) + ')'
          c.fillRect(x, y, ww, hh)
        }
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,' + r() * 0.13 + ')' : 'rgba(0,20,41,' + r() * 0.2 + ')'
        c.fillRect(x, y, ww, hh)
        if (r() < 0.22) {
          c.fillStyle = '#fff6df35'
          c.fillRect(x, y, ww, hh * r() * 0.78)
        }
        if (r() < 0.44) {
          c.fillStyle = bright ? '#ffedbc' : '#fffffe66'
          c.fillRect(x + 5, y + hh * 0.25, ww * 0.55, 2)
        }
        c.fillStyle = '#041c3299'
        c.fillRect(x, y, 1.7, hh)
        c.fillStyle = '#e5f9ff88'
        c.fillRect(x + 2, y, 1, hh)
      }
      c.fillStyle = '#07213490'
      c.fillRect(0, y + hh * 0.78, 1024, hh * 0.22)
      c.fillStyle = '#051f30'
      c.fillRect(0, y + hh * 0.77, 1024, 2.7)
      c.fillStyle = '#d0edffad'
      c.fillRect(0, y, 1024, 2)
    }
  })
}
export function Curtain({ mett = false, time }: { mett?: boolean; time: number }) {
  const w = mett ? 44 : W,
    d = mett ? 35 : D,
    h = mett ? 86.1 : 109.2,
    y = mett ? 6 : 20.8
  const night = T.MathUtils.smoothstep(time, 17.5, 19.8),
    gold = T.MathUtils.smoothstep(time, 14, 17.5) * (1 - night)
  const maps = useMemo(
    () => [0, 1, 2, 3].map((i) => facadeTexture(mett, i, gold, night)),
    [mett, Math.round(gold * 10), Math.round(night * 10)],
  )
  useEffect(() => () => maps.forEach((map) => map.dispose()), [maps])
  return (
    <>
      {maps.map((map, i) => (
        <mesh
          key={i}
          position={[[0, w / 2, 0, -w / 2][i], y + h / 2, [d / 2, 0, -d / 2, 0][i]]}
          rotation-y={(i * pi) / 2}
          castShadow
        >
          <boxGeometry args={[i % 2 ? d : w, h, 0.03]} />
          <meshStandardMaterial
            map={map}
            color="#a2b5c7"
            roughness={0.22}
            metalness={0.28}
            emissiveMap={map}
            emissiveIntensity={0.34 + night * 0.83}
            emissive="white"
          />
        </mesh>
      ))}
      <Model
        make={(b) => {
          const top = y + h,
            metal = mett ? '#9cabb2' : '#bdcbd4'
          sides(
            w,
            d,
            (span, i) => {
              const count = i % 2 ? 26 : 32
              for (let j = 0; j <= count; j++) {
                const x = -span / 2 + (span * j) / count
                b.box(x, y + h / 2, 0.085, mett ? 0.11 : 0.085, h, 0.18, metal, 'metal')
                if (j === 0 || j === count || (!mett && (j === 1 || j === count - 1 || j === count / 2))) {
                  b.box(x, y + h / 2, 0.23, 0.32, h + 0.45, 0.44, '#dde2e2', 'metal')
                  b.box(x, y + h / 2, 0.47, 0.06, h, 0.04, 'white', 'lit#ffe0a0')
                }
              }
              for (let f = 0; f < (mett ? 21 : 26); f++) {
                const yy = y + f * (mett ? 4.1 : 4.2)
                b.box(0, yy, 0.14, span, 0.13, 0.3, metal, 'metal')
                if (mett || f === 0 || f === 25) b.box(0, yy + 0.22, 0.19, span, 0.22, 0.48, metal, 'metal')
              }
              b.box(0, top - 1.76, 0.18, span, 3.45, 0.24, '#203c50', 'metal')
              for (let j = 0; j < 8; j++)
                b.box(0, top - j * 0.45, 0.34, span, 0.07, 0.12, '#97a7aa', 'metal')
              b.box(0, top, 0.17, span + 0.6, 0.42, 0.64, metal, 'metal')
              if (i === 0 || i === 1)
                b.sign(
                  mett ? 'The METT' : 'T H E   H A L L M A R K',
                  span / 2 - 11,
                  top - 1.7,
                  0.49,
                  mett ? 13 : 16,
                  2.66,
                  '#223947',
                  '#fff2cc',
                )
            },
            b,
          )
          b.box(0, top - 0.32, 0, w, 0.6, d, '#737e84')
          b.box(0, top + 1, 0, w * 0.62, 2, d * 0.55, '#657682', 'metal')
          for (let x = -10; x <= 10; x += 4)
            for (let z = -5; z <= 5; z += 5) {
              b.box(x, top + 2, z, 3.6, 1.5, 4, '#abb3b2')
              b.cyl(x, top + 2.8, z, 1.4, 0.15, '#434e55')
            }
          for (const x of [-16, 16]) b.cyl(x, top + 2, 0, 0.06, 6, '#777777')
        }}
      />
    </>
  )
}
export function HallmarkExterior({ view: v }: { view: View }) {
  const orbit = v.mode === 'City Orbit',
    show = orbit || (v.floor === 1 && v.mode === 'Walkthrough')
  if (!show) return null
  return (
    <>
      <Curtain time={v.time} />
      <Model
        deps={[orbit]}
        make={(b) => {
          sides(
            64,
            52,
            (s) => {
              if (orbit) {
                b.box(0, 3.45, 0, s, 6.9, 0.08, '#213748', 'shiny')
                for (let i = -s / 2; i <= s / 2; i += 2)
                  b.box(i, 3.45, 0.09, 0.09, 6.9, 0.12, '#b7a489', 'metal')
                for (let i = -s / 2; i <= s / 2; i += 8) b.box(i, 3.45, 0.18, 0.62, 6.9, 0.58, '#c7b896')
              }
              b.box(0, 13.8, 0, s, 13.6, 0.12, '#305468', 'shiny')
              for (let i = -s / 2; i <= s / 2; i += 1.6)
                b.box(i, 13.8, 0.2, 0.13, 13.6, 0.4, '#b3a692', 'metal')
              for (let j = 0; j <= 3; j++) {
                b.box(0, 7 + j * 4.6, 0.45, s + 1.3, 0.6, 1.1, '#c7c1af')
                b.box(0, 6.65 + j * 4.6, 0.45, s + 1.3, 0.1, 1.2, 'white', 'lit#ffd89c')
              }
            },
            b,
          )
          b.box(0, 20.6, 0, 64, 0.42, 52, '#909287')
          for (let i = -28; i <= 28; i += 4)
            for (const s of [-1, 1]) tree(b, i, 20.8, 23.5 * s, 2.7 + Math.sin(i), false)
          b.box(0, 5.32, 29, 29, 0.18, 11, '#7399a8', 'shiny')
          for (let x = -14; x < 15; x += 2) b.box(x, 5.5, 29, 0.13, 0.55, 11, '#b6ae9d', 'metal')
          b.box(0, 5.34, 34.55, 29, 0.72, 0.19, '#e0ddcc', 'metal')
          b.sign('T H E   H A L L M A R K', 0, 5.33, 34.67, 10, 0.69)
          b.sign('THE HALLMARK', -19, 3, 26.4, 8, 4, '#132f42', '#ffd292')
          for (const x of [-22, 22]) {
            planter(b, x, 0, 31, 11, 4)
            tree(b, x, 0.7, 31, 6)
          }
          for (let x = -15; x <= 15; x += 3) b.box(x, 0.018, 30, 2.98, 0.025, 10, '#e8e4db', 'stone')
          for (let i = 0; i < 64; i++) {
            const a = (2 * pi * i) / 64
            b.box(
              23 * Math.cos(a),
              0.022,
              38.6 + 6 * Math.sin(a),
              5,
              0.036,
              5.1,
              '#797b7b',
              'stone',
              false,
              -a,
            )
            b.box(
              23 * Math.cos(a),
              0.046,
              38.6 + 6 * Math.sin(a),
              0.16,
              0.012,
              1.1,
              '#ddd9ce',
              'matte',
              false,
              -a,
            )
          }
        }}
      />
      {orbit && v.floor > 0 && (
        <Model
          deps={[v.floor]}
          make={(b) => {
            const f = v.floor,
              y = height(f),
              h = f === 1 ? 7 : f < 5 ? 4.6 : 4.2
            sides(
              f < 5 ? 64 : W,
              f < 5 ? 52 : D,
              (s) => {
                b.box(0, y + h / 2, 0.61, s + 1.22, h, 0.03, '#ffc34f', 'frost')
                for (const yy of [y, y + h]) b.box(0, yy, 0.66, s + 1.32, 0.22, 0.13, 'white', 'lit#ffbc48')
              },
              b,
            )
          }}
        />
      )}
    </>
  )
}
