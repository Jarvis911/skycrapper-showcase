import { useMemo } from 'react'
import * as T from 'three'
import local from './waterfront.json'
import { Ribbon, sectionsAlong, ribbon } from './Ribbon'

// The road width convention applies to road centrelines, never to measured
// polygons. Retain the OSM crosswalk directions through skew junctions.
export function streetscape() {
  const g = new Ribbon()
  for (const { path, lanes, kind } of Object.values(local.roads)) {
    const w = lanes ? lanes * 1.65 : kind === 'service' ? 2.3 : kind === 'residential' ? 3.75 : 5
    const row = sectionsAlong(path)
    for (let i = 1; i < row.length; i++) {
      const { at: a } = row[i - 1],
        { at: b } = row[i]
      ribbon(g, a, b, -w, w, -0.018, kind === 'service' ? '#686664' : '#515152')
      if (kind === 'service') continue
      for (const sign of [-1, 1]) {
        const u = sign * (w - 0.18)
        ribbon(g, a, b, u - 0.067, u + 0.067, -0.006, '#bdbba8')
        ribbon(g, a, b, sign * w, sign * (w + 0.36), -0.009, '#ada796')
      }
    }
  }
  for (const path of Object.values(local.paths)) {
    const row = sectionsAlong(path)
    for (let i = 1; i < row.length; i++) {
      const near = Math.hypot(row[i].x, row[i].z) < 270
      const a = row[i - 1].at,
        b = row[i].at
      const w = near ? 1.6 : 0.86
      ribbon(g, a, b, -w, w, -0.039, near ? '#afa69a' : '#a8a394')
      for (const sign of [-1, 1]) ribbon(g, a, b, sign * w, sign * (w + 0.22), -0.041, '#c1b8a7')
    }
  }
  for (const [id, path] of Object.entries(local.crossings)) {
    const row = sectionsAlong(path)
    const main = id.startsWith('146640313')
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1],
        b = row[i]
      const dx = b.x - a.x,
        dz = b.z - a.z,
        len = b.s - a.s
      if (len < 0.08) continue
      // A crossing way connects lane centrelines. Carry the stripes to
      // the outer kerbs on the three approaches visible in the photograph.
      const extension = main ? (id === '1466403134' ? 4.55 : 3.06) : 0
      const start = i === 1 ? -extension : 0
      const end = len + (i === row.length - 1 ? extension : 0)
      const width = main ? 3.62 : 2.61
      const period = main ? 1.21 : 1.14
      const stripe = (t: number, q: number): [number, number, number] => [
        a.x + (t * dx - q * dz) / len,
        main ? 0.086 : 0.015,
        a.z + (t * dz + q * dx) / len,
      ]
      for (let t = Math.ceil((a.s + start) / period) * period - a.s; t < end - 0.22; t += period) {
        const d = Math.min(t + 0.52, end)
        g.quad(
          stripe(t, -width / 2),
          stripe(t, width / 2),
          stripe(d, width / 2),
          stripe(d, -width / 2),
          '#dbd6c8',
        )
      }
    }
  }
  for (const { path, kind, height } of Object.values(local.edges)) {
    const w = kind === 'hedge' ? 0.43 : kind === 'kerb' ? 0.09 : 0.13
    const h = height || (kind === 'hedge' ? 0.75 : kind === 'kerb' ? 0.125 : 1.45)
    const row = sectionsAlong(path)
    const color = kind === 'hedge' ? '#486136' : kind === 'fence' ? '#717775' : '#a6a396'
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1].at,
        b = row[i].at
      ribbon(g, a, b, -w, w, h, color)
      for (const d of [-w, w]) g.quad(a(d, -0.09), a(d, h), b(d, h), b(d, -0.09), color)
    }
  }
  return g.finish()
}

export function quayGeometry() {
  const g = new Ribbon()
  // Vertices shared by the river mask and its exposed edge remove the
  // daylight seam between the ground at -0.095 m and water at -1.85 m.
  for (const [id, bank] of Object.entries(local.banks)) {
    for (let i = 1; i < bank.length; i++) {
      const [x, z] = bank[i - 1],
        [u, v] = bank[i]
      if (Math.max(Math.abs(x), Math.abs(z), Math.abs(u), Math.abs(v)) > 2249) continue
      const east = id === '289854266'
      const add = (top: number, bottom: number, colour: string) =>
        g.quad([x, top, z], [x, bottom, z], [u, bottom, v], [u, top, v], colour)
      add(-0.081, -0.25, east ? '#7b8253' : '#aca590')
      add(-0.25, -1.23, east ? '#64664d' : '#887f70')
      add(-1.23, -2.28, '#494739')
    }
  }
  for (const ring of Object.values(local.piers)) {
    g.face(ring, 0.12, '#938977')
    const row = sectionsAlong([...ring, ring[0]])
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1].at,
        b = row[i].at
      g.quad(a(0, -1.95), b(0, -1.95), b(0, 0.12), a(0, 0.12), '#494947')
      g.quad(a(0, -0.34), b(0, -0.34), b(0, -0.06), a(0, -0.06), '#666764')
      ribbon(g, a, b, -0.09, 0.09, 0.164, '#c5bdab')
    }
  }
  return g.finish()
}
export function Waterfront() {
  const streets = useMemo(streetscape, [])
  const landing = useMemo(quayGeometry, [])
  return (
    <>
      <mesh geometry={streets} receiveShadow>
        <meshLambertMaterial side={T.DoubleSide} vertexColors />
      </mesh>
      <mesh
        geometry={landing}
        receiveShadow
        ref={(m) => {
          m?.layers.enable(6)
        }}
      >
        <meshLambertMaterial side={T.DoubleSide} vertexColors />
      </mesh>
    </>
  )
}
