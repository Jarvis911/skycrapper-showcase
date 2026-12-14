import cover from '../scene/cover.json'
import marina from '../scene/marina-stages.json'
import riverFacades from '../scene/river-facades.json'
import contours from '../scene/skyline.json'
import riverObjects from '../scene/river-observations.json'
import apron from '../scene/apron.json'
import photos from '../scene/photography.json'
import { ArrowUpRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { frameFor, frames, photoPublisher, projectPoint, type Frame } from '../controls/framing'
import { viewpoints } from '../model'
import site from '../scene/mapped.json'
import shore from '../scene/waterfront.json'
import data from '../scene/saigon.json'
import bank from '../scene/bank-elevations.json'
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
    return (
      'The photograph has no GPS position. The fit uses the bank behind the launch, the cable junctions, a horizontal shift of ' +
      frames.profile.shift.toFixed(1) +
      ' px and a horizontal scale of ' +
      frames.profile.stretch.toFixed(3) +
      '.'
    )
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
  if ((frame === 'tower' && i >= 17) || (frame === 'corner' && i >= 11)) return 'Lamp fork'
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

const archivedProjects = ['Park View · CII', 'Pearl Plaza', 'Cantavil Hoàn Cầu']
function MarinaStudy({ frame }: { frame: 'tower' | 'corner' }) {
  const views = { corner: '20 Jan · morning', tower: '23 Jan · dusk' }
  const rows = {
    glazing: 'Glass edge',
    gantry: 'Platform',
    net: 'Screen',
    slab: 'Slab',
    core: 'Core',
    crane: 'Crane',
  }
  return (
    <details className="pointTable" data-marina>
      <summary>Marina Central · January 2024</summary>
      <p>
        The two photographs show the tower under construction. Select a date to inspect its exposed upper
        floors, crane and work lights.
      </p>
      <div className="facts">
        {source('?view=corner&marina=2024', views.corner)}
        {source('?view=tower&marina=2024', views.tower)}
      </div>
      <table>
        <thead>
          <tr>
            <th>Edge</th>
            <th>20 Jan</th>
            <th>23 Jan</th>
            <th>Range</th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(rows) as (keyof typeof rows)[]).map((k) => {
            const { pair, limits } = marina.rows[k]
            return (
              <tr key={k}>
                <td>{rows[k]}</td>
                <td>{pair[1].toFixed(1)}</td>
                <td>{pair[0].toFixed(1)}</td>
                <td>{limits.map((x) => Math.round(x)).join('–')}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p>
        Heights in metres above the model ground. The last column includes the range from placing each edge
        at the front or back of the footprint. It excludes camera error.
      </p>
      <p>
        The crane pivots within the mapped roof. Its apparent span in the morning image is{' '}
        {marina.crane.arm.reduce((a, b) => a + b, 0).toFixed(1)} m. At dusk it is seen almost end-on. The{' '}
        {marina.lights.length} clusters of light are taken from the visible face only.
      </p>
      <div className="facts">
        {source('?view=' + frame, 'View completed tower')}
        {osm('way', String(marina.sources[0]))}
      </div>
      <p>
        The completed tower rises to 240 m. The published{' '}
        {source(
          'https://github.com/JuneNghia/irs-search-be/blob/5057555397a7b1fb4aab51cc54c1fd0806ca4b90/app/web-crawler-output/%28239%29-nhung-diem-nhan-cua-thap-thuong-mai-marina-central-tower-4784434.txt',
          'design description',
        )}{' '}
        places outdoor balconies and planted areas on levels 36–44. The grouping and depth of those recesses
        are estimates.
      </p>
    </details>
  )
}

function EastStudy() {
  const { grid, wing, gap, arms } = riverFacades
  const coverage = [...gap.west, ...gap.east].map((id) => {
    const [height, ...xy] = contours.outer[id]
    const points = Array.from({ length: xy.length / 2 }, (_, i) =>
      projectPoint('profile', [xy[i * 2], height, xy[i * 2 + 1]]),
    )
    const u = points.map((p) => p[0]),
      v = points.map((p) => p[1])
    return { id, x: Math.min(...u), w: Math.max(...u) - Math.min(...u), y: Math.min(...v), height }
  })
  return (
    <details className="pointTable" data-bank>
      <summary>Điện Biên Phủ · two rooflines</summary>
      <p>
        Both outlines share the same camera. The gold line follows the April 2022 photograph. The blue
        blocks show heights recorded on the map.
      </p>
      <svg
        viewBox="388 549 245 168"
        aria-label="April roof edges overlaid on four mapped building projections"
        role="img"
      >
        <rect x="388" y="549" width="245" height="168" rx="6" fill="#172c38" />
        {coverage.map(({ id, x, w, y, height }) => (
          <g key={id}>
            <rect x={x} width={w} y={y} height={697 - y} fill="#406477" stroke="#96bfd1" strokeWidth=".7" />
            <text x={x + w / 2} y={y - 5} fontSize="8.5" fill="#abd7e6" textAnchor="middle">
              {height} m
            </text>
          </g>
        ))}
        {[grid, wing].map(({ limits: [x, x2], top, height }) => (
          <g key={top}>
            <path
              d={'M' + x + ' 697 V' + top + ' H' + x2 + ' V697'}
              fill="#edc682"
              fillOpacity=".12"
              stroke="#ffda9b"
              strokeWidth="1.25"
            />
            <text x={(x + x2) / 2} y={top + 11} textAnchor="middle" fontSize="8.5" fill="#ffda9b">
              {Math.round(height)} m
            </text>
          </g>
        ))}
        <path d="M394 697 H625" stroke="#bac5c7" strokeWidth=".5" />
        {[400, 450, 500, 550, 600].map((x) => (
          <text key={x} x={x} y="709" fontSize="8" fill="#c2d7dc" textAnchor="middle">
            {x}
          </text>
        ))}
      </svg>
      <p>
        Horizontal axis in photo pixels. The pale grid repeats every {grid.cells[0].toFixed(2)} ×{' '}
        {grid.cells[1].toFixed(2)} px. The roof estimates depend on the depth of the mapped block, about{' '}
        {(grid.depth / 1000).toFixed(2)} km from the camera.
      </p>
      <p>
        The taller mapped pair falls in a patch of sky and cables. Only {(gap.shade * 100).toFixed(1)}% of
        that patch is below the 145/255 brightness threshold, compared with {(100 * grid.shade).toFixed(1)}%
        at the grid. The river view keeps the mapped base here. Other viewpoints retain both complete
        towers.
      </p>
      <table>
        <thead>
          <tr>
            <th>Project record</th>
            <th>Photo x</th>
          </tr>
        </thead>
        <tbody>
          {riverFacades.entries.map((p, i) => (
            <tr key={p.record}>
              <td>
                {source(
                  'https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/' +
                    p.record +
                    '.json',
                  archivedProjects[i],
                )}
              </td>
              <td>{p.column} px</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        The listed points locate projects. The two photographed faces remain unnamed. The blue opening and
        orange line are colour samples.
      </p>
      <p>
        Visible red roof arms on the Aqua blocks span {arms.map((a) => a.span.toFixed(1)).join(', ')} m in
        projection. The Sunwah Pearl lettering follows the parapet near the right edge. Its exact mounting
        position is uncertain.
      </p>
    </details>
  )
}

function WetlandStudy() {
  const [aerial, show] = useState(true)
  const { bank: record, basins, shoots } = cover
  const field = site.areas.find((p) => p.id === record.parcel)!
  const [x, z] = record.bright.centroid
  const pondRings = basins.map((q) => line(q))
  return (
    <details className="pointTable" data-wetland>
      <summary>Thủ Thiêm · Water’s edge</summary>
      <p>
        The dusk photograph shows two stretches of open water. The lighter ground marks the part of the
        parcel visible from this camera.
      </p>
      <svg
        viewBox="-126 -212 159 129"
        role="img"
        aria-label="Water and vegetation in the January dusk view"
        style={{ display: 'block', background: '#132631', borderRadius: 8 }}
      >
        <g transform="rotate(90)">
          <polygon points={line(field.ring)} fill="#253e38" stroke="#a0b599" strokeWidth=".58" />
          <polygon
            points={line(record.visible)}
            fill="#415443"
            stroke="#cddec5"
            strokeWidth=".45"
            strokeDasharray="2 1"
          />
          <path
            d={shoots.map(([a, b, n]) => 'M' + a + ' ' + b + 'h' + (0.2 + n * 0.091).toFixed(2)).join('')}
            stroke="#b7d394"
            strokeWidth=".61"
            strokeLinecap="round"
          />
          {pondRings.map((ring, i) => (
            <polygon key={i} points={ring} fill="#205979" stroke="#93e7f3" strokeWidth=".77" />
          ))}
          {aerial &&
            record.overhead.map((ring, i) => (
              <polygon
                key={i}
                data-aerial
                points={line(ring)}
                fill="none"
                stroke="#f7c77e"
                strokeDasharray="1.8 .92"
                strokeWidth=".81"
              />
            ))}
          <circle cx={x} cy={z} r="1.32" fill="#fffbe8" />
        </g>
        <path d="M-120 -96v4h20v-4" fill="none" stroke="#e0e7ea" strokeWidth=".75" />
        <text x="-110" y="-86" fontSize="5" fill="#e0e7ea" textAnchor="middle">
          20 m
        </text>
      </svg>
      <label className="roofSwitch">
        <input type="checkbox" checked={aerial} onChange={(e) => show(e.target.checked)} /> Aerial outline
        in gold
      </label>
      <p>
        Blue traces the water in 3D. Green marks {shoots.length.toLocaleString('en-US')} vegetation samples.
        The white dot marks a warm reflection. No individual light fixture was identified.
      </p>
      <p>
        The overlap with the blue areas in this image increases from {(record.before.iou * 100).toFixed(2)}%
        to {(record.after.iou * 100).toFixed(2)}% after tracing. This is a check against the same image. The
        water level can change and shrubs hide parts of the bank.
      </p>
      <div className="facts">
        {osm('way', String(record.parcel))}
        {source('?view=tower&compare=1', '23 Jan 2024')}
      </div>
    </details>
  )
}

export function PhotoRecords() {
  const [current, choose] = useState<Frame>(
    () => frameFor(new URLSearchParams(location.search).get('view') || '') ?? 'tower',
  )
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
      <details className="pointTable" key={'controls-' + current}>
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
      {(current === 'tower' || current === 'elevation' || current === 'corner') && (
        <StreetStudy key={'arcade-' + current} />
      )}
      {(current === 'tower' || current === 'corner') && (
        <MarinaStudy key={'marina-' + current} frame={current} />
      )}
      {current === 'tower' && <WetlandStudy />}
      {current === 'profile' && (
        <>
          <p>
            With one landmark left out at a time, the largest offset at that landmark is{' '}
            {Math.max(...frames.profile.heldOut)} px. The bank and cable constraints stay in every fit.
          </p>
          <div className="refs">
            <div>
              <div className="facts">
                <strong>Nguyễn Hữu Cảnh · tentative roof match</strong>
              </div>
              <p>
                The roof groups have larger offsets than the ten camera landmarks. Their outlines stay at
                their mapped positions. Their elevations and roof shapes are estimates.
              </p>
              {bank.manor.map((row) => (
                <p key={row.way}>
                  {osm('way', String(row.way))} · Photo columns {row.observed.join('–')}, projected columns{' '}
                  {row.projection.join('–')}. Largest horizontal difference{' '}
                  {Math.max(...row.observed.map((q, i) => Math.abs(q - row.projection[i]))).toFixed(1)} px.
                </p>
              ))}
            </div>
          </div>
          <EastStudy />
          <details className="pointTable" data-waterline>
            <summary>River traffic · April 2022</summary>
            <p>
              These objects appear only in this historical view. Each visible waterline is intersected with
              the model river. Shoreline and pier geometry follow a later map.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Across</th>
                  <th>Depth</th>
                  <th>Shift</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries({
                  'Mooring edge': riverObjects.landing,
                  'White boat': riverObjects.tender,
                  'Barge side': riverObjects.barge,
                  'Green hull': riverObjects.cargo,
                }).map(([label, q]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>{q.width.toFixed(1)} m</td>
                    <td>{q.depth.toFixed()} m</td>
                    <td>{q.sensitivity.toFixed(1)} m</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Across measures the span visible in the image plane. Depth is the distance along the camera
              axis. Shift shows how far that estimate moves if the marked waterline is off by two pixels.
              Vessel beam and hidden edges are inferred. These are photo estimates only.
            </p>
            <p>
              {riverObjects.landing.panels.length} sections trace the red marker. The three other floats and{' '}
              {riverObjects.leaves.length} patches on the water are separate observations.
            </p>
          </details>
          <details className="pointTable" data-cables>
            <summary>56 stay cables · 14 attachment levels</summary>
            <p>
              Each row groups four cables. Heights are estimated above local street level. The other two
              columns measure distance along the deck from the main pier.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Level</th>
                  <th>Height</th>
                  <th>West</th>
                  <th>East</th>
                </tr>
              </thead>
              <tbody>
                {frames.profile.stations.map(([t, w, e], i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{(12.52 + 94.98 * t).toFixed(1)} m</td>
                    <td>{(w - 351).toFixed(1)} m</td>
                    <td>{(351 - e).toFixed(1)} m</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              The two visible sides disagree by up to {frames.profile.maxDisagreement} m before averaging.
              The main span is scaled to 200 m. Use Compare with 3D to see each line.
            </p>
          </details>
        </>
      )}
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

function StreetStudy() {
  const edge = site.shapes['1518796652'].ring
  const averageZ = (edge[2][1] + edge[3][1]) / 2
  const sequence = (rows: number[][]) => rows.map(([x, z]) => x + ',' + z).join(' ')
  const yard = (x: number) => -30.46 + x * 0.015
  return (
    <details className="pointTable" data-street>
      <summary>R12 · Arcade and corner planters</summary>
      <svg
        viewBox="-50 -37 94 40"
        width="100%"
        role="img"
        aria-label="Podium overhang, recessed shop windows and two planters facing R12"
        style={{ display: 'block', marginTop: 12, background: '#172a33', borderRadius: 8 }}
      >
        <path d="M-47 -3 L-46.64 -16 L-46 -26 L-41 -31 L41 -31 L41 -3Z" fill="#43515b" />
        <polyline
          stroke="#b6c3c7"
          strokeWidth=".34"
          fill="none"
          points={sequence([...apron.curb].reverse().concat([[40, -31.07]]))}
        />
        <polygon
          points={sequence(edge)}
          strokeWidth=".28"
          fill="#848170"
          stroke="#f6d593"
          strokeDasharray="1 .42"
        />
        <polygon points={sequence(apron.store)} strokeWidth=".31" fill="#223942" stroke="#b5eff3" />
        {apron.beds.map(([a, d]) => (
          <line key={a} x1={a} x2={d} y1={yard(a)} y2={yard(d)} stroke="#92af7a" strokeWidth="1.3" />
        ))}
        {apron.walls.map(([a, d]) => (
          <rect key={a} x={a} width={d - a} y="-25.63" height="1.28" fill="#a4c182" />
        ))}
        {apron.corners.map((poly, i) => (
          <polygon key={i} points={sequence(poly)} stroke="#ced5bb" strokeWidth=".17" fill="#9bbb7d" />
        ))}
        {photos.frontage.map(([x, z]) => (
          <circle key={x} cx={x} cy={z} r=".98" fill="#8bb670" stroke="#dae7b8" strokeWidth=".18" />
        ))}
        <path d="M0 -20.42V-24.56 M-.6 -20.42H.6 M-.6 -24.56H.6" stroke="#fdf5e8" strokeWidth=".24" />
        <g fontSize="2.42" fontFamily="inherit" textAnchor="middle">
          <text x="0" y="-33.15" fill="#fcfcf5">
            R12
          </text>
          <text x="0" y="-15.2" fill="#c5f5fc">
            Recessed glazing
          </text>
          <text x="0" y="-10.97" fill="#ffdd9e">
            Podium edge · dashed
          </text>
          <text x="-40" y="-.09" fill="#c7dbbd">
            Planters
          </text>
        </g>
      </svg>
      <p>
        The shop windows sit about {(apron.recess - averageZ).toFixed(1)} m behind the upper wall. Five sill
        points in the panorama give the depth. Seven tree bases locate two runs of planting beside the
        street.
      </p>
      <p>
        Seven readings of the underside of the podium give a median of {apron.soffit} m above street level.
        The three cameras look at different points along the edge. An obscured sill or a change in ground
        level can move the result.
      </p>
      <table>
        <thead>
          <tr>
            <th>Camera</th>
            <th>Image row</th>
            <th>Height</th>
          </tr>
        </thead>
        <tbody>
          {apron.lintel.map(([name, id, v, h]) => (
            <tr key={String(name) + id}>
              <td>{viewpoints[name as Frame]}</td>
              <td>{v} px</td>
              <td>{h} m</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Plan aligned with the street. The paving, step heights and hidden returns are approximate.</p>
    </details>
  )
}
