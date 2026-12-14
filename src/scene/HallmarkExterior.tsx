import { arcade, storefront } from './Arcade'
import apron from './apron.json'
import { windowBands, bandRange, bandWidth } from './WindowBands'
import { useWallMirror } from './WallMirror'
import { roofLevel } from './Roofs'
import { hall, base, mett as mettId, cap, perimeter, hallTop, mettTop, type Way } from './Footprints'
import { useMemo } from 'react'
import { identity } from './Identity'
import { skies } from './Atmosphere'
import { reflectedSite, cityReflection, glassVertex, glassFragment } from './CurtainGlass'
import { nightAmount, solarUniform } from './SunPosition'
import * as T from 'three'
import { height, type View } from '../model'
import { Draw, Model, pi } from './kit'
import { planter, tree } from './FurnitureLibrary'
export const W = 55,
  D = 35
export function sides(w: number, d: number, fn: (span: number, i: number) => void, b: Draw) {
  for (let i = 0; i < 4; i++)
    b.at([0, w / 2, 0, -w / 2][i], 0, [d / 2, 0, -d / 2, 0][i], (i * pi) / 2, () => fn(i % 2 ? d : w, i))
}
type Wall = { x: number; z: number; a: number; span: number; n: number; fins: boolean; mark?: boolean }
function faces(mett: boolean): Wall[] {
  if (mett)
    return [0, 1, 2, 3].map((i) => ({
      x: [0, 22, 0, -22][i],
      z: [17.5, 0, -17.5, 0][i],
      a: (i * pi) / 2,
      span: i % 2 ? 35 : 44,
      n: i % 2 ? 22 : 28,
      fins: i % 2 === 0,
    }))
  return [
    { x: -26.65, z: -12.55, a: -pi / 2, span: 9.9, n: 7, fins: true },
    { x: -27.5, z: 5.75, a: -pi / 2, span: 23.5, n: 16, fins: false, mark: true },
    { x: -24.25, z: -6.8, a: -pi / 2, span: 1.6, n: 1, fins: false },
    { x: -25.45, z: -7.6, a: 0, span: 2.4, n: 2, fins: false },
    { x: -25.875, z: -6, a: pi, span: 3.25, n: 2, fins: false },
    { x: 0.425, z: -17.5, a: pi, span: 54.15, n: 37, fins: true },
    { x: 0, z: 17.5, a: 0, span: 55, n: 38, fins: true },
    { x: 27.5, z: 0, a: pi / 2, span: 35, n: 24, fins: false, mark: true },
  ]
}
function Glass({
  wall: w,
  y,
  h,
  floors,
  time,
  secondary = 0,
  observed,
  section,
  reflection,
}: {
  wall: Wall
  y: number
  h: number
  floors: number
  time: number
  secondary?: number
  observed?: string
  section?: 'upper' | 'arcade'
  reflection?: ReturnType<typeof useWallMirror>
}) {
  const night = nightAmount(time)
  return (
    <mesh position={[w.x, y + h / 2, w.z]} rotation-y={w.a} castShadow>
      <boxGeometry args={[w.span, h, 0.03]} />
      <shaderMaterial
        vertexShader={glassVertex}
        fragmentShader={glassFragment}
        uniforms={{
          ...skies,
          panorama: { value: cityReflection() },
          sitePlan: { value: reflectedSite() },
          observations: { value: windowBands },
          bandRange: { value: bandRange(observed, section) },
          bandWidth: { value: bandWidth },
          opposite: { value: reflection?.target.texture ?? null },
          planeInfo: { value: reflection?.valid ?? new T.Vector2() },
          sun: solarUniform,
          secondary: { value: secondary },
          gold: { value: T.MathUtils.smoothstep(time, 14, 17.5) * (1 - night) },
          night: { value: night },
          grid: { value: new T.Vector2(w.n, floors) },
          finned: { value: w.fins ? 1 : 0 },
        }}
      />
    </mesh>
  )
}
const graphite = '#252d34'
function Envelope({
  id,
  bottom,
  top,
  floors,
  time,
  highlight,
  reflection,
}: {
  id: Way
  bottom: number
  top: number
  floors: number
  time: number
  highlight?: number
  reflection?: ReturnType<typeof useWallMirror>
}) {
  const shape = useMemo(() => cap(id), [id])
  const walls = useMemo(
    () => perimeter(id).map((w) => ({ ...w, fins: id === base ? w.z > 0 || w.x < -37 : w.fins })),
    [id],
  )
  const podium = id === base
  const edge = podium ? apron.soffit : bottom
  const h = top - edge
  const levels = podium ? floors - 1 : floors
  return (
    <>
      {walls.map((w, i) => (
        <Glass
          key={i}
          wall={w}
          y={edge}
          section={podium ? 'upper' : undefined}
          h={h}
          floors={levels}
          time={time}
          observed={id + '/' + i}
          reflection={reflection}
          secondary={id === base ? 2 : id === mettId ? 1 : 0}
        />
      ))}
      {podium &&
        storefront.map((w, i) => (
          <Glass
            key={'store' + i}
            wall={w}
            y={apron.landing}
            h={apron.soffit - apron.landing}
            floors={1}
            time={time}
            observed={w.observed}
            section="arcade"
            reflection={reflection}
            secondary={2}
          />
        ))}
      <mesh rotation-x={-pi / 2} position-y={roofLevel(id, top)} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#7e8586" />
      </mesh>
      <Model
        deps={[id, highlight]}
        make={(b) => {
          if (podium) arcade(b, highlight)
          for (const w of walls) {
            b.at(w.x, 0, w.z, w.a, () => {
              for (let j = 0; j <= w.n; j++) {
                const u = w.span * (j / w.n - 0.5)
                b.box(u, edge + h / 2, 0.022, 0.054, h, 0.081, graphite, 'metal')
                if (w.fins) {
                  b.box(u, edge + h / 2, 0.147, 0.071, h, 0.216, '#4f5e67', 'metal')
                  b.box(u, edge + h / 2, 0.266, 0.075, h, 0.025, '#9aabae', 'steel')
                }
              }
              for (let i = 0; i < levels; i++) {
                const y = edge + (h * i) / levels
                b.box(0, y, 0.046, w.span, 0.064, 0.04, graphite, 'metal')
                if (highlight === i + (podium ? 1 : 0))
                  for (const offset of [0, h / levels])
                    b.box(0, y + offset, 0.55, w.span, 0.19, 0.14, 'white', 'lit#e9ba6f')
              }
              b.box(0, top - 0.1, 0.1, w.span, 0.22, 0.33, '#666d6f', 'metal')
              // The brand occupies the short corner panel before the recessed return.
              if (id === hall && !w.fins && w.x < 0 && w.span > 9 && w.span < 11)
                identity(b, 0, top - 3.85, 0.24, w.span * 0.94)
              if (id === hall && w.x < 0 && w.z < -8 && w.span < 4)
                b.box(0, edge + h / 2, 0.13, w.span, h, 0.2, '#0c171d', 'metal')
              if (id === hall && w.fins && w.z < 0 && w.span > 25) {
                for (const s of [-1, 1])
                  b.box(s * (w.span / 2 - 0.08), edge + h / 2, 0.29, 0.14, h, 0.6, '#858789', 'steel')
              }
              // White tenant lettering photographed between columns on
              // the boulevard side. No claim is made about current tenancy.
              if (id === mettId && w.x < -33 && w.span > 30) {
                b.sign('Shinhan Bank', -3.26, top - 2.67, 0.55, 17.58, 3.55, 'transparent', '#f5f5f5')
                b.shape('tube', [-13.25, top - 2.7, 0.519], [2.53, 0.148, 2.53], '#eeeeea', 'matte', [
                  Math.PI / 2,
                  0,
                  0,
                ])
                b.sign('S', -13.25, top - 2.7, 0.61, 2.76, 2.74, 'transparent', '#1c3752')
                b.box(5.93, edge + h * 0.5, 0.097, 0.173, h, 0.264, '#19292c')
              }
              if ((id === hall || id === mettId) && w.span > 6) {
                for (const dy of [1.44, 2.64])
                  b.box(0, top - dy, 0.126, w.span, 0.104, 0.145, '#555f66', 'metal')
              }
              if (id === base || id === mettId) {
                for (const i of [0, w.n]) {
                  b.box((i / w.n - 0.5) * w.span, edge + h / 2, 0.19, 0.32, h, 0.41, '#383f40', 'metal')
                }
              }
              if (podium) {
                for (const y of [edge, top - 0.22])
                  b.box(0, y, 0.22, w.span, 0.27, 0.346, '#b4ad9d', 'metal')
                // Textured returns on the side of the podium. One strip
                // over the low windows and taller screens farther back.
                if (w.x < -37 && w.span > 30) {
                  b.box(-7.2, edge + 4.076, 0.213, 13.65, 1.66, 0.182, '#d6ccba', 'stone')
                  for (let j = 0; j < 9; j++) {
                    b.box(-1.371 + j * 1.665, edge + 8.486, 0.301, 0.125, 9.79, 0.388, '#4a4944', 'metal')
                    b.box(-0.54 + j * 1.665, edge + 8.486, 0.237, 1.386, 9.58, 0.217, '#d3c8b0', 'stone')
                  }
                }
                if (w.z < -24 && w.span > 60) {
                  // Short blades in front of the strip above the arcade.
                  for (let j = 0; j <= w.n; j++) {
                    const u = w.span * (j / w.n - 0.5)
                    b.box(u, edge + h / 2, 0.108, 0.061, h, 0.187, '#626c6f', 'metal')
                    b.box(u, edge + h / 2, 0.213, 0.044, h, 0.043, '#c0c2bb', 'steel')
                  }
                  b.box(22.6, edge + 4.305, 0.224, 10.46, 1.297, 0.201, '#bfbcb5', 'metal')
                }
              }
            })
          }
        }}
      />
    </>
  )
}
export function MappedMett({ time }: { time: number }) {
  return <Envelope id={mettId} bottom={0} top={mettTop} floors={23} time={time} />
}

export function Curtain({ mett = false, time }: { mett?: boolean; time: number }) {
  const walls = faces(mett),
    top = mett ? 94.2 : 130,
    y = mett ? 6 : 20.8,
    h = top - y,
    floors = mett ? 21 : 26
  return (
    <>
      {walls.map((wall, i) => (
        <Glass key={i} wall={wall} y={y} h={h} floors={floors} time={time} secondary={mett ? 1 : 0} />
      ))}
      <Model
        deps={[mett]}
        make={(b) => {
          for (const wall of walls) {
            const { span, n, x, z, a, fins } = wall
            b.at(x, 0, z, a, () => {
              for (let i = 0; i <= n; i++) {
                const u = span * (i / n - 0.5)
                b.box(u, y + h / 2, 0.03, 0.044, h, 0.056, graphite, 'metal')
                if (fins) {
                  b.box(u, y + h / 2, 0.235, 0.165, h, 0.42, '#222830', 'metal')
                  b.box(u, y + h / 2, 0.452, 0.151, h, 0.023, '#525b60', 'steel')
                }
                b.box(u, top + 0.755, 0, 0.058, 1.51, 0.075, graphite, 'metal')
              }
              b.box(0, top + 0.76, 0, span, 1.5, 0.024, '#688899', 'glass')
              b.box(0, top + 1.52, 0, span + 0.06, 0.066, 0.109, graphite, 'metal')
              b.box(0, top - 0.06, 0, span, 0.12, 0.105, graphite, 'metal')
              for (let i = 0; i < floors; i++) {
                const band = y + (i * h) / floors
                b.box(0, band, 0.038, span, 0.049, 0.037, '#18242c', 'metal')
                if (!fins) b.box(0, band + 1.09, 0.031, span, 0.041, 0.033, '#131e25', 'metal')
              }
              if (mett && Math.abs(a - pi / 2) < 0.01) {
                b.sign('THE METT', 0, top - 3.03, 0.25, 13.6, 2.14, 'transparent', '#e1e5e1')
              }
              if (wall.mark) {
                const center = -span / 2 + 8.61
                for (const offset of [-2.18, 1.2])
                  b.box(center, top - 5.62 + offset, 0.119, 14.96, 0.105, 0.17, '#232b2f', 'metal')
                identity(b, center, top - 5.09, 0.37, 14.52)
              }
            })
          }
          const w = mett ? 44 : 55
          b.box(0, top - 0.42, 0, w - 0.32, 0.71, 34.77, '#818888')
          b.box(0.8, top + 0.1, 1, w * 0.64, 1.8, 19, '#50575b', 'metal')
          for (let x = -10; x <= 10; x += 4)
            for (const z of [-5, 0, 5]) {
              b.box(x, top + 1.33, z, 3.65, 0.95, 4, '#7c8688', 'steel')
              b.cyl(x, top + 1.855, z, 1.42, 0.13, '#273039')
              for (let k = -5; k <= 5; k++)
                b.box(
                  x + k * 0.24,
                  top + 1.94,
                  z,
                  0.036,
                  0.031,
                  Math.sqrt(1.96 - (k * 0.24) ** 2) * 2,
                  '#a4a8a2',
                )
            }
        }}
      />
    </>
  )
}
const podium: Wall[] = [
  { x: 0, z: 26, a: 0, span: 64, n: 40, fins: true },
  { x: 32, z: 0, a: pi / 2, span: 52, n: 32, fins: true },
  { x: 3, z: -26, a: pi, span: 58, n: 36, fins: true },
  { x: -32, z: 3, a: -pi / 2, span: 46, n: 28, fins: true },
  { x: -29, z: -23, a: (-3 * pi) / 4, span: Math.sqrt(72), n: 5, fins: false },
]
function Podium({ time, orbit }: { time: number; orbit: boolean }) {
  return (
    <>
      {podium.map((wall, i) => (
        <Glass key={i} wall={wall} y={6.46} h={14.23} floors={3} time={time} secondary={2} />
      ))}
      <Model
        deps={[orbit]}
        make={(b) => {
          for (const w of podium)
            b.at(w.x, 0, w.z, w.a, () => {
              const s = w.span
              b.box(0, 20.74, -0.74, s, 0.45, 2.01, '#b6b8ae', 'metal')
              b.box(0, 6.41, -0.63, s, 0.28, 1.82, '#999e99', 'metal')
              b.box(0, 6.244, -0.28, s, 0.035, 0.048, 'white', 'lit#ffd89c')
              if (orbit) {
                b.box(0, 3.14, -1.02, s + 0.86, 6.28, 0.1, '#17313a', 'shiny')
                for (let i = 0; i <= w.n; i++) {
                  const x = s * (i / w.n - 0.5)
                  b.box(x, 3.15, -0.91, 0.086, 6.3, 0.15, '#5c5e5d', 'metal')
                  if (i < w.n) {
                    // Recessed shopfronts behind the colonnade.
                    const cx = x + s / (2 * w.n)
                    b.box(cx, 3.1, -0.955, s / w.n - 0.09, 5.85, 0.022, 'white', 'shopWindow' + (i % 5))
                    b.box(cx, 3.84, -0.886, s / w.n, 0.063, 0.14, '#433e38', 'metal')
                    b.box(cx, 5.89, -0.746, s / w.n - 0.34, 0.046, 0.33, 'white', 'lit#ffdea6')
                    b.box(cx, 1.99, -0.896, 0.035, 3.81, 0.041, '#514e43', 'metal')
                  }
                  if (i % 4 === 0) b.box(x, 3.15, -0.411, 0.425, 6.3, 0.74, '#726b64', 'stone')
                }
              }
              for (let i = 0; i <= w.n; i++) {
                const x = s * (i / w.n - 0.5)
                b.box(x, 13.53, 0.071, 0.096, 14.2, 0.172, '#495258', 'metal')
                if (i % 2 === 0 && w.fins) b.box(x, 13.53, 0.31, 0.213, 14.2, 0.495, '#84898a', 'metal')
                b.box(x, 21.57, 0.05, 0.039, 1.19, 0.055, '#545953', 'metal')
                if (w.a === -pi / 2 && i > 20)
                  b.box(x - 0.8, 15.32, 0.178, 1.56, 10.15, 0.24, '#aaa9a2', 'metal')
              }
              b.box(0, 21.57, 0.01, s, 1.22, 0.04, '#93adba', 'glass')
              b.box(0, 22.175, 0.024, s, 0.033, 0.072, '#787d76', 'metal')
              for (let i = 0; i < 3; i++)
                b.box(0, 6.65 + i * 4.68, 0.12, s, 0.072, 0.103, '#646e71', 'metal')
              if (w.fins) {
                b.box(0, 21.14, -1.41, s - 1, 0.58, 1.36, '#908b7a', 'stone')
                for (let j = 0; j < w.n; j++) {
                  const x = s * ((j + 0.5) / w.n - 0.5)
                  b.shape('plane', [x, 21.65, -1.41], [2.22, 1.34, 1], '#bdd583', 'canopy', [0, 0.1, 0])
                  if (j % 5 === 2)
                    tree(b, x, 21.27, -1.43, 2.88 + Math.sin(j * 6.71) * 0.83, false, j % 3 === 0)
                }
              }
            })
          b.box(0.25, 20.42, 0, 51.48, 0.74, 51.77, '#8b8d82')
          b.box(-0.05, 20.41, 3, 63.75, 0.74, 45.73, '#8b8d82')
          for (const z of [-22, 22])
            for (const x of [-19, -2, 17]) {
              b.box(x, 23.61, z, 6, 0.143, 3.81, '#efe7d2')
              for (const s of [-1, 1])
                b.beam([x + s * 2.12, 20.78, z], [x + s * 2.9, 23.59, z], 0.079, '#ded4b7')
            }
        }}
      />
    </>
  )
}
export function HallmarkExterior({ view: v }: { view: View }) {
  const orbit = v.mode === 'City Orbit',
    show = orbit || (v.floor === 1 && v.mode === 'Walkthrough')
  const reflection = useWallMirror(orbit, v.time)
  if (!show) return null
  if (orbit) {
    const selected = v.labels || v.panel ? v.floor : 0
    return (
      <>
        <Envelope
          reflection={reflection}
          id={base}
          bottom={0}
          top={19}
          floors={4}
          time={v.time}
          highlight={selected - 1}
        />
        <Envelope
          reflection={reflection}
          id={hall}
          bottom={19}
          top={hallTop}
          floors={26}
          time={v.time}
          highlight={selected - 5}
        />
        <Model
          make={(b) => {
            // Main entrance facing the oval service drive.
            for (let j = -10; j <= 10; j++) {
              b.box(j * 1.38, 5.9, 20.5, 1.36, 0.092, 7.72, '#89a8b7', 'glass')
              b.box(j * 1.38 + 0.67, 5.8, 20.5, 0.106, 0.19, 7.72, '#84837e', 'metal')
            }
            identity(b, -2.64, 4.55, 17.17, 3.38, true)
          }}
        />
      </>
    )
  }
  return (
    <>
      <Curtain time={v.time} />
      <Podium orbit={orbit} time={v.time} />
      <Model
        make={(b) => {
          for (let j = -11; j < 11; j++) {
            const x = (j + 0.5) * 1.35
            for (let k = 0; k < 4; k++)
              b.box(x, 5.835, 27.015 + k * 1.93, 1.33, 0.054, 1.917, '#74bdbe', 'glass')
            b.box(x - 0.675, 5.711, 29.85, 0.135, 0.321, 7.76, graphite, 'steel')
            b.box(x - 0.675, 5.546, 29.85, 0.211, 0.038, 7.76, '#35484c', 'metal')
          }
          for (let j = 0; j <= 4; j++)
            b.box(0, 5.787, 26.054 + j * 1.93, 29.81, 0.089, 0.066, graphite, 'metal')
          for (const x of [-14.85, -5.85, 5.85, 14.85]) {
            b.wall(x, 2.828, 26.5, 0.672, 5.656, 1.07, '#414d4c', 'steel')
            b.box(x, 2.86, 27.04, 0.042, 5.71, 0.031, '#9fa399', 'metal')
          }
          b.box(0, 5.747, 33.87, 30.11, 0.472, 0.21, graphite, 'metal')
          b.box(0, 5.522, 33.87, 30.11, 0.034, 0.22, '#b5b7ae', 'metal')
          b.box(0, 5.947, 33.984, 30.11, 0.039, 0.04, '#b5b7ae', 'metal')
          for (const x of [-11.75, 11.75]) {
            b.shape('bevel', [x, 0.883, 31.85], [0.912, 1.765, 0.249], '#464d4d', 'steel', [0, 0, 0], true)
            b.box(x, 0.667, 31.968, 0.877, 0.826, 0.126, '#ddd8cf', 'stone')
            identity(b, x, 1.417, 32.001, 0.604, true)
          }
          b.box(0, 4.327, 26.108, 11.1, 1.72, 0.124, '#343e42', 'shiny')
          identity(b, 0, 4.37, 26.241, 2.918, true)
          for (let i = -10; i <= 10; i++)
            b.box(i * 1.45, 12.92, 26.478, 1.432, 12.41, 0.134, '#5b5c58', 'steel')
          for (let i = 0; i < 94; i++)
            b.box(0, 6.74 + i * 0.134, 26.561, 30.4, 0.058, 0.105, graphite, 'metal')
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
    </>
  )
}
