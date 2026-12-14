import { ArrowUpRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { frames, photoPublisher, projectPoint, type Frame } from '../controls/framing'
import { viewpoints } from '../model'
import site from '../scene/mapped.json'
import shore from '../scene/waterfront.json'
import data from '../scene/saigon.json'
import roofs from '../scene/roof-observations.json'

const source = (href: string, children: ReactNode) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
    <ArrowUpRight size={14} />
  </a>
)
const osm = (type: string, id: string) =>
  source('https://www.openstreetmap.org/' + type + '/' + id, 'OSM ' + id)
const east = ([x, z]: number[]) => [-0.873 * x + 0.488 * z, -0.488 * x - 0.873 * z]
const line = (p: number[][]) => p.map(([x, z]) => x + ',' + z).join(' ')
const path = (xy: number[], start = 0) => 'M' + xy.slice(start).join(' ')
const cluster = (group: number[][][]) =>
  group.map((rings) => rings.map((r) => path(r) + 'Z').join('')).join('')
const plan = cluster(data.land)
const streets = data.roads.map((r) => path(r, 1)).join('')
const roofsOnMap = [...data.buildings.map((r) => r.slice(1)), ...data.footprints]
  .map((r) => path(r) + 'Z')
  .join('')
const parks = cluster(data.green)
const water = line([...shore.banks[289854266], ...shore.banks[1028834653].slice().reverse()])
const paths = Object.values(shore.paths)
  .map((p) => path(p.flat()))
  .join('')
const terminals = Object.entries(shore.points).filter(([, v]) => v.kind === 'ferry_terminal')
const routes = Object.entries(shore.routes)
const ramps = Object.entries(shore.ramps)
const piers = Object.entries(shore.piers)
const options = [
  ...terminals.map(([id, t]) => ({ id, name: t.name, type: 'node', group: 'Landing' })),
  ...routes.map(([id]) => ({
    id,
    name: id === '1021945200' ? 'Bình An – Bạch Đằng' : 'Thủ Thiêm – Bình An',
    type: 'way',
    group: 'Route',
  })),
  ...ramps.map(([id], i) => ({ id, name: 'Ba Son · N' + (i + 1), type: 'way', group: 'Ramp' })),
  ...piers.map(([id]) => ({ id, name: 'Pier · ' + id, type: 'way', group: 'Pier' })),
  { id: '3850169', name: 'Sông Sài Gòn', type: 'relation', group: 'River' },
]
const range = (p: number[][]) =>
  p.slice(1).reduce((s, [x, z], i) => s + Math.hypot(p[i][0] - x, p[i][1] - z), 0)
const networks = ['5333120735', '1021945200', '1517503282', '3850169']
const breaks = [
  ['-1040 -860 1550 1500', 1, -951, 552, 200],
  ['-1380 -2600 3450 3450', 2.25, -1200, 698, 500],
] as const
export function RiverMap() {
  const [selected, choose] = useState('11710593984')
  const [overview, toggle] = useState(false)
  const entry = options.find((o) => o.id === selected)!
  const geometry = [...ramps, ...piers].find(([id]) => id === selected)?.[1]
  const route = routes.find(([id]) => id === selected)?.[1]
  const [box, scale, sx, sy, bar] = breaks[overview ? 1 : 0]
  const highlight = (id: string) => (id === selected ? '#ffca78' : '#c3d6dd')
  const pick = (id: string) => {
    choose(id)
    toggle(networks.includes(id))
  }
  return (
    <>
      <div className="geoSelect">
        <select aria-label="River feature" value={selected} onChange={(e) => pick(e.target.value)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <button onClick={() => toggle(!overview)}>{overview ? 'Close-up' : 'Full route'}</button>
      </div>
      <svg
        viewBox={box}
        className="coastMap"
        aria-label="Saigon River landings, mapped ferry routes and Ba Son bridge"
        role="img"
      >
        <g transform="matrix(-.873 -.488 .488 -.873 0 0)">
          {!overview && <path d={plan} fillRule="evenodd" fill="#203b47" />}
          {!overview && (
            <>
              <path d={parks} fill="#28504b" fillRule="evenodd" />
              <path d={streets} stroke="#3f5962" strokeWidth={8} fill="none" strokeLinejoin="round" />
              <path d={paths} stroke="#759186" strokeWidth={3} fill="none" />
              <path d={roofsOnMap} fill="#54707b" />
              {Object.values(site.shapes).map((s, i) => (
                <polygon key={i} points={line(s.ring)} fill="#6b8d99" stroke="#243e4b" strokeWidth={1.2} />
              ))}
            </>
          )}
          <polygon
            points={water}
            fill="#13516b"
            stroke={selected === '3850169' ? '#ffca78' : '#47869b'}
            strokeWidth={4 * scale}
          />
          {routes.map(([id, { path }]) => (
            <g key={id} onClick={() => pick(id)}>
              <polyline
                points={line(path)}
                fill="none"
                stroke={selected === id ? '#ffd386' : id === '1021945200' ? '#66d8d7' : '#a8caff'}
                strokeWidth={(selected === id ? 7 : 4) * scale}
                strokeDasharray={id === '1021945200' ? undefined : 18 * scale + ' ' + 12 * scale}
              />
              <polyline points={line(path)} fill="none" stroke="transparent" strokeWidth={32 * scale} />
            </g>
          ))}
          {site.lines
            .filter((l) => [732231389, 321564423, 886167519, 1531738346, 321564421].includes(l.id))
            .map((l) => (
              <polyline
                key={l.id}
                points={line(l.path)}
                stroke="#e1d9c3"
                strokeWidth={11 * scale}
                fill="none"
              />
            ))}
          {ramps.map(([id, p]) => (
            <polyline
              key={id}
              points={line(p)}
              fill="none"
              stroke={highlight(id)}
              strokeWidth={(id === selected ? 18 : 8) * scale}
              onClick={() => pick(id)}
            />
          ))}
          {piers.map(([id, p]) => (
            <polygon
              key={id}
              points={line(p)}
              fill={highlight(id)}
              stroke={highlight(id)}
              strokeWidth={id === selected ? 14 : 3.8}
              onClick={() => pick(id)}
            />
          ))}
        </g>
        <g
          fontSize={48 * scale}
          fill="#eff4ef"
          fontWeight={550}
          stroke="#102737"
          strokeWidth={9 * scale}
          paintOrder="stroke"
          pointerEvents="none"
        >
          {!overview && (
            <>
              <text x="-974" y="-70" fill="#85a9b2" letterSpacing={3}>
                DISTRICT 1
              </text>
              <text x="67" y="400" fill="#85a9b2" letterSpacing={5}>
                THỦ THIÊM
              </text>
              <text transform="translate(-474 -263) rotate(29.2)">Cầu Ba Son</text>
            </>
          )}
          <circle r={17 * scale} fill="#f4d59c" />
          <text x={34 * scale} y={17 * scale} fill="#ffd89d">
            Hallmark
          </text>
          <g transform={'translate(' + sx + ',' + sy + ')'}>
            <path d={'M0 0h' + bar} stroke="#eee7d9" strokeWidth={5 * scale} />
            <text y={-26 * scale} fontSize={36 * scale}>
              {bar} m
            </text>
          </g>
          <g
            transform={
              'translate(' + (sx + 34 * scale) + ',' + (sy - 1250 * scale) + ') scale(' + scale + ')'
            }
          >
            <path d="M0 -15L-21 52L0 37L21 52Z" fill="#eceade" />
            <text textAnchor="middle" y="-33" fontSize={37}>
              N
            </text>
          </g>
        </g>
        {terminals.map(([id, t]) => {
          const [x, y] = east(t.point)
          const left = id === '5333120735' || (overview && id === '13705016765')
          return (
            <g
              key={id}
              aria-label={t.name}
              onClick={() => pick(id)}
              transform={'translate(' + x + ',' + y + ') scale(' + scale + ')'}
            >
              <circle r={36} fill="transparent" />
              {id === selected && <circle r={30} stroke="#ffdc91" fill="none" strokeWidth={3} />}
              <circle r={16} fill={highlight(id)} stroke="#122937" strokeWidth={6} />
              <text
                x={left ? -43 : 43}
                y={overview && id === '11710593984' ? 52 : 16}
                textAnchor={left ? 'end' : 'start'}
                stroke="#142e3c"
                strokeWidth={10}
                fill={highlight(id)}
                fontWeight={600}
                paintOrder="stroke"
                fontSize={overview ? 44 : 48}
              >
                {t.name}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="facts">
        <strong>{entry.name}</strong>
        {osm(entry.type, entry.id)}
      </div>
      {route ? (
        <p>
          {(range(route.path) / 1000).toFixed(2)} km along the mapped line. The map shows recorded ferry
          routes. Service and vessel positions are unconfirmed.
        </p>
      ) : entry.group === 'Ramp' ? (
        <p>
          Two lanes. Published ramp length {selected === '945317489' ? '195.5' : '192.7'} m. The full mapped
          road includes the approach.
        </p>
      ) : entry.group === 'Pier' && geometry ? (
        <p>Recorded pier outline with {geometry.length} vertices. Deck elevation is illustrative.</p>
      ) : (
        <p>
          Both banks follow the Sài Gòn river boundary. The map includes seven pier outlines, four ferry
          stops and two recorded ferry routes. It shows no live traffic.
        </p>
      )}
      <small>
        North up · © OpenStreetMap contributors · {source('?view=profile', 'View bridge in 3D')}
      </small>
    </>
  )
}
const metadata: Record<Frame, { time: string; gps?: number[] }> = {
  tower: { time: '23 Jan 2024 · 18:15', gps: [10.7768305556, 106.7143502777] },
  corner: { time: '20 Jan 2024 · 07:42', gps: [10.77738625, 106.7141199722] },
  elevation: { time: '20 Jan 2024 · 07:46', gps: [10.7774286111, 106.7135111112] },
  front: { time: 'Undated · Maison Office' },
  diagonal: { time: 'Undated · Maison Office' },
  profile: { time: 'April 2022' },
}
function cameraCheck(frame: Frame) {
  const gps = metadata[frame].gps
  if (frame === 'front' || frame === 'diagonal')
    return (
      'The published image has no GPS or capture date. Horizontal scale correction is ' +
      ((frames[frame].stretch - 1) * 100).toFixed(1) +
      '%.'
    )
  if (!gps)
    return 'The source provides no camera coordinates. The fit also uses the line of the bank behind the yellow launch.'
  const e = (gps[1] - 106.713826) * 109380,
    n = (gps[0] - 10.777996) * 110615
  const [x, , z] = frames[frame].camera
  const delta = Math.hypot(x + 0.873 * e - 0.488 * n, z - 0.488 * e - 0.873 * n)
  return (
    'The fitted camera is ' + delta.toFixed(1) + ' m horizontally from the GPS position in the photograph.'
  )
}
function pointName(frame: Frame, i: number) {
  if (frame === 'profile')
    return [
      'Pylon base',
      'Deck',
      'Pylon crown',
      'Landmark 81 tip',
      'Landmark 81 roof',
      'Aqua 4',
      'Aqua 3',
      'Aqua 2',
      'Aqua 1',
      'Sunwah Pearl',
    ][i]
  if (frame === 'front' || frame === 'diagonal') {
    const c = frame === 'front' ? 6 : 7
    if (i < c) return i < c - 2 ? 'Hallmark roof' : 'Hallmark terrace'
    const j = i - c
    return j < 3
      ? 'Hallmark podium'
      : j < 6
        ? 'Hallmark base'
        : j < 11
          ? 'The METT'
          : j < 15
            ? 'The METT podium'
            : 'Pylon crown'
  }
  if (frame === 'elevation')
    return i < 2 ? 'Podium roof' : i < 4 ? 'Podium base' : i < 7 ? 'Road median' : 'Kerb'
  if (frame === 'tower' && i < 3) return 'Hallmark roof'
  if (frame === 'tower' && i === 16) return 'Opera podium'
  if (frame === 'tower' && i === 15) return 'Landmark 81'
  const n = i - (frame === 'tower' ? 3 : 0)
  return n < 4
    ? 'Podium base'
    : n < 8
      ? 'Podium roof'
      : i < (frame === 'tower' ? 13 : 9)
        ? 'The METT'
        : i === (frame === 'tower' ? 13 : 9)
          ? 'Pylon crown'
          : 'Deck'
}

export function PhotoRecords() {
  const [current, choose] = useState<Frame>('tower')
  const shot = frames[current]
  const points = shot.controls.map((p, i) => {
    const [u, v] = projectPoint(current, p)
    return {
      index: i + 1,
      label: pointName(current, i),
      x: p[3],
      y: p[4],
      u,
      v,
      delta: Math.hypot(p[3] - u, p[4] - v),
    }
  })
  return (
    <>
      <select
        value={current}
        aria-label="Photo viewpoint"
        onChange={(e) => choose(e.target.value as Frame)}
      >
        {(Object.keys(frames) as Frame[]).map((k) => (
          <option key={k} value={k}>
            {viewpoints[k]} · {metadata[k].time}
          </option>
        ))}
      </select>
      <div className="fitStats">
        <div>
          <strong>{points.length}</strong>
          <small>Photo points</small>
        </div>
        <div>
          <strong>{shot.median} px</strong>
          <small>Median offset</small>
        </div>
        <div>
          <strong>{shot.maximum} px</strong>
          <small>Largest offset</small>
        </div>
      </div>
      <div className="facts">
        {source('?view=' + current + '&compare=1', 'Compare with 3D')}
        {source('source' in shot ? shot.source : shot.image, photoPublisher(current))}
      </div>
      <p>
        {cameraCheck(current)} Offsets show how closely the model aligns with the selected points at{' '}
        {shot.width} × {shot.height} pixels. They do not measure construction accuracy.
      </p>
      <details className="pointTable" key={current}>
        <summary>Check individual points</summary>
        <table>
          <thead>
            <tr>
              <th>Feature</th>
              <th>Photo</th>
              <th>3D</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.index}>
                <td>{p.label}</td>
                <td>
                  {p.x}, {p.y}
                </td>
                <td>
                  {Math.round(p.u)}, {Math.round(p.v)}
                </td>
                <td>{p.delta.toFixed(1)} px</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {current !== 'profile' && (
        <div className="refs">
          {Object.entries(roofs)
            .filter(([, r]) => r.observations.some((o) => o.camera === current))
            .map(([id, row]) => (
              <div key={id}>
                <div className="facts">
                  <strong>
                    {id === '1518796656'
                      ? 'The Crest'
                      : id === '1347034687'
                        ? 'Opera · south'
                        : id === '1347034688'
                          ? 'Opera · north'
                          : 'Galleria wing'}{' '}
                    · ≈ {row.height} m
                  </strong>
                  {osm('way', id)}
                </div>
                <p>
                  {row.observations.map((o) => o.height + ' m').join(' · ')} from {row.observations.length}{' '}
                  views of one roof corner. Largest horizontal offset{' '}
                  {Math.max(...row.observations.map((o) => Math.abs(o.du)))} px.
                </p>
              </div>
            ))}
        </div>
      )}
    </>
  )
}
