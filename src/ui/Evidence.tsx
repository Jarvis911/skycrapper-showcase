import { frames } from '../controls/framing'
import heights from '../scene/tower-heights.json'
import observations from '../scene/frontage.json'
import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import data from '../scene/mapped.json'
import local from '../scene/mapped.json?url'
import district from '../scene/saigon.json?url'
import { base, hall, mett, shopPoint, type Way } from '../scene/Footprints'

const brochure = 'https://thehallmark.vn/wp-content/uploads/2025/08/The-Hallmark-E-Brochure-Full_VN1.pdf'
function Site({ initial }: { initial: Way | 'shop' }) {
  const [selected, select] = useState<Way | 'shop'>(initial)
  const shop = selected === 'shop'
  const shape = shop ? null : data.shapes[selected]
  const link = 'https://www.openstreetmap.org/' + (shop ? 'node/' + shopPoint[0] : 'way/' + selected)
  const names: Partial<Record<Way | 'shop', string>> = {
    [hall]: 'The Hallmark',
    [base]: 'Hallmark podium',
    [mett]: 'The METT',
    shop: 'GS25',
    '1518796656': 'The Crest',
    '1518796655': 'Crest podium',
    '1518796657': 'The METT podium',
  }
  const name =
    names[selected] ??
    (selected.startsWith('11592')
      ? 'Galleria'
      : selected.startsWith('15187')
        ? 'The Metropole'
        : selected === '732223036'
          ? 'Exhibition site'
          : 'Opera')
  const path = (p: number[][]) => p.map(([x, z]) => x + ',' + z).join(' ')
  return (
    <>
      <svg
        className="siteMap"
        viewBox="-138 -204 380 382"
        aria-label="Mapped building outlines, road centrelines, trees and GS25"
      >
        <path d="M-138 -208h380v404h-380Z" fill="#172c38" />
        {data.areas.map((a) => (
          <polygon
            key={a.id}
            pointerEvents="none"
            fill={
              (
                {
                  reedbed: '#244f49',
                  pond: '#305b73',
                  construction: '#453d38',
                  brownfield: '#334435',
                  park: '#355843',
                } as Record<string, string>
              )[a.kind] ?? '#294046'
            }
            points={path(a.ring)}
          />
        ))}
        {data.lines.map((l) => (
          <polyline
            key={l.id}
            points={path(l.path)}
            fill="none"
            stroke={l.kind === 'tree_row' ? '#62816a' : '#425663'}
            strokeWidth={l.kind === 'tree_row' ? 2 : Math.max(3, l.lanes * 2.9)}
          />
        ))}
        {data.tree
          .filter(([, x, z]) => x > -138 && x < 242 && Math.abs(z) < 208)
          .map(([id, x, z]) => (
            <circle key={id} cx={x} cy={z} r={1.7} fill="#96ba86" />
          ))}
        {(Object.keys(data.shapes) as Way[])
          .sort((a, b) => data.shapes[a].levels - data.shapes[b].levels)
          .map((id) => (
            <polygon
              key={id}
              points={path(data.shapes[id].ring)}
              onClick={() => select(id)}
              aria-label={'OSM ' + id}
              fill={id === selected ? '#f2c180' : data.shapes[id].levels > 5 ? '#81a4ae' : '#4a7079'}
              stroke="#162833"
              strokeWidth="1.2"
            />
          ))}
        <g
          fill="white"
          fontSize="13"
          fontWeight={600}
          stroke="#132b37"
          strokeWidth="3"
          paintOrder="stroke"
          textAnchor="middle"
          pointerEvents="none"
        >
          <text x="105" y="-128">
            Opera
          </text>
          <text x="0" y="3">
            Hallmark
          </text>
          <text x="0" y="60">
            The METT
          </text>
          <text x="-10" y="122">
            Crest
          </text>
          <text x="103" y="78">
            Galleria
          </text>
          <text x="116" y="-42">
            Ba Son Bridge →
          </text>
        </g>
        <g aria-label="GS25 point" onClick={() => select('shop')} fill="#f2c180">
          <circle cx={shopPoint[1]} cy={shopPoint[2]} r="5" stroke="white" strokeWidth="1.4" />
          <text x="79" y="9" fontSize="14" stroke="#172c38" strokeWidth="3" paintOrder="stroke">
            GS25
          </text>
        </g>
        <path
          d="M-120 165v5h50v-5 M-106 -175l12 21 -10 -7 10 7 -1 -12"
          stroke="white"
          strokeWidth="1.5"
          fill="none"
        />
        <g fill="white" fontSize="14">
          <text x="-103" y="-140">
            N
          </text>
          <text x="-110" y="161">
            50 m
          </text>
        </g>
      </svg>
      <div className="facts">
        <strong>{name}</strong>
        <a target="_blank" rel="noreferrer" href={link}>
          OSM {shop ? shopPoint[0] : selected} <ArrowUpRight size={14} />
        </a>
      </div>
      <p>
        {shop
          ? 'The GS25 point lies inside Galleria’s mapped podium. Its entrance, size and shelving are unverified.'
          : selected === mett
            ? 'The leasing listing reports 23 levels. The conflicting OSM count of 30 is excluded from the 3D view.'
            : selected === hall
              ? 'The leasing selector covers levels 1–29. The brochure counts 30 above ground.'
              : shape?.levels
                ? shape.levels + ' levels recorded on this map outline.'
                : 'Only the footprint is recorded.'}
      </p>
      <small>Select an outline or GS25 to inspect its source. © OpenStreetMap contributors</small>
    </>
  )
}
function Plate() {
  return (
    <>
      <svg
        viewBox="-16 -16 932 524"
        aria-label="Typical office plate traced from the published diagram"
        className="plate"
      >
        <path
          d="M2 2H599V6H620V2H898V323H856V489H183V473H18V323H2Z"
          fill="#90bbc1"
          stroke="#e6f2ef"
          strokeWidth={4}
        />
        <rect x="216" y="112" width="501" height="239" fill="#efe6d6" />
        <rect x="245" y="142" width="442" height="180" fill="#627784" />
        <rect x="374" y="143" width="46" height="178" fill="#324856" />
        <path d="M467 142H512V322H467Z" fill="#efe6d6" />
        {[422, 512].flatMap((x) =>
          [142, 187, 232, 277].map((y) => (
            <rect
              key={x + '-' + y}
              x={x}
              y={y}
              width="45"
              height="45"
              fill="#c69050"
              stroke="#efe6d6"
              strokeWidth="3"
            />
          )),
        )}
        <rect x="560" y="245" width="42" height="42" fill="#c69050" />
        {[
          [247, 189],
          [559, 143],
        ].map(([x, y]) => (
          <g key={x} fill="#304452">
            {Array.from({ length: 10 }, (_, i) => (
              <rect key={i} x={x} y={y + i * 6.8} width="42" height="5" />
            ))}
          </g>
        ))}
        {[11, 163, 314, 467].flatMap((y) =>
          (y === 467 ? [27, 141, 291, 441, 591, 742, 850] : [11, 141, 291, 441, 591, 742, 890])
            .filter((x) => y === 11 || y === 467 || x < 215 || x > 717)
            .map((x) => <circle key={x + '-' + y} cx={x} cy={y} r={8} fill="#304452" />),
        )}
        <text x="450" y="72" textAnchor="middle" fontSize="25" fill="#163740">
          Office
        </text>
      </svg>
      <div className="facts">
        <strong>Typical office floor</strong>
        <a target="_blank" rel="noreferrer" href="https://thehallmark.vn/floor-plate/">
          Original plan <ArrowUpRight size={14} />
        </a>
      </div>
      <p>
        Blue indicates office space, cream marks circulation and gold marks lifts. This simplified tracing
        shows the published arrangement. Confirm dimensions and partitions for a specific unit with leasing.
      </p>
      <p>68,000 m² gross · 54,500 m² net leasable · 1,800 m² average floor</p>
      <a href={brochure + '#page=25'} target="_blank" rel="noreferrer">
        Building specifications <ArrowUpRight size={14} />
      </a>
    </>
  )
}
function Towers() {
  const [current, choose] = useState(0)
  const record = heights[current]
  return (
    <>
      <p>
        Published architectural heights matched to {heights.length} individual footprints. Choose a tower to
        see its coordinates and record.
      </p>
      <select aria-label="Tower" value={current} onChange={(e) => choose(Number(e.target.value))}>
        {heights.map((r, i) => (
          <option value={i} key={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      <div className="facts">
        <strong>{record.height} m</strong>
        <a
          target="_blank"
          rel="noreferrer"
          href={
            'https://www.openstreetmap.org/?mlat=' +
            record.lat +
            '&mlon=' +
            record.lon +
            '#map=18/' +
            record.lat +
            '/' +
            record.lon
          }
        >
          Open map <ArrowUpRight size={14} />
        </a>
      </div>
      <p>
        {record.lat}° N &nbsp; {record.lon}° E
      </p>
      <a target="_blank" rel="noreferrer" href="https://www.skyscrapercenter.com/city/ho-chi-minh-city">
        Skyscraper Center · ID {record.id} <ArrowUpRight size={14} />
      </a>
      <p>
        {record.direct
          ? 'The map supplied a footprint with a default height. One published point lies inside it, within 20 m of the centre. The footprint is under 2,500 m².'
          : 'The point lies in one mapped envelope over 50 m, within 24 m of its centre. The original map height differs from the published height by less than 25%.'}
      </p>
    </>
  )
}
const sources = [
  [
    'Dusk photo · The Hallmark',
    frames.tower.image,
    '16 control points align the dusk camera. This image also supplies 22 streetside planting positions.',
  ],
  [
    'R12 panorama · January 2024',
    frames.elevation.image,
    'Nine control points align the street view. Seven visible tree bases supersede five earlier estimates in the overlapping section.',
  ],

  [
    'Approach photograph · January 2024',
    observations.image,
    'Four podium corners anchor 35 visible tree locations and planters to the street edges. These photo estimates are kept separate from the 610 mapped trees.',
  ],
  [
    'The Hallmark · Overview',
    'https://thehallmark.vn/overview/',
    'Gross and leasable areas, average floor and 29 listed floors.',
  ],
  [
    'Building brochure',
    brochure + '#page=23',
    '20 lifts. Eight low-zone lifts serve 2–16, eight high-zone lifts serve 17–28, three connect the basements and one is for service. Passenger access to 29 is unspecified.',
  ],
  [
    'Facilities',
    'https://thehallmark.vn/facilities/',
    'Level 5 terrace and EV charging. Interior layouts and retail fixtures are separate design studies.',
  ],
  [
    'Street elevation · The Hallmark',
    'https://thehallmark.vn/wp-content/uploads/2025/08/banner-10-scaled.jpg',
    'The Hallmark and The METT face the same boulevard. The Opera towers flank the bridge approach on the opposite side.',
  ],
  [
    'The METT · Maison Office',
    'https://maisonoffice.vn/en/ho-chi-minh/district-2/the-mett/',
    '23 above-ground levels. The METT height is estimated from the street elevation photo. Other buildings without metre heights use 3.66 m per recorded level for display.',
  ],
  [
    'Hallmark height · Secondary source',
    'https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Ho_Chi_Minh_City',
    '120 m reported. Storey spacing, façade details and landscaping are illustrative.',
  ],
  [
    'Ba Son Bridge',
    'https://vi.wikipedia.org/wiki/Cầu_Ba_Son',
    '885.7 m overall, 200 m main span, 113 m pylon and six lanes. Vertical profile and cable anchor locations are approximate.',
  ],
  [
    'The Skyscraper Center',
    'https://www.skyscrapercenter.com/city/ho-chi-minh-city',
    'Landmark 81, Bitexco Financial Tower and Marina Central Tower heights.',
  ],
  [
    'OpenStreetMap · ODbL 1.0',
    'https://www.openstreetmap.org/copyright',
    'Local outlines and points via the OSM API and a partial Geofabrik extract. District geometry via OpenFreeMap. Map heights may be inferred. Point coverage is incomplete.',
  ],
]
export function Evidence({ plan, initial = hall }: { plan: boolean; initial?: Way | 'shop' }) {
  const [tab, set] = useState(plan ? 1 : 0)
  return (
    <section className="evidence">
      <div className="tabs">
        {['Site map', 'Floor plan', 'Towers', 'Sources'].map((label, i) => (
          <button key={label} aria-pressed={tab === i} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <Site initial={initial} />
      ) : tab === 1 ? (
        <Plate />
      ) : tab === 2 ? (
        <Towers />
      ) : (
        <>
          <div className="refs">
            {sources.map(([label, url, note]) => (
              <div key={url}>
                <a href={url} target="_blank" rel="noreferrer">
                  {label} <ArrowUpRight size={14} />
                </a>
                <p>{note}</p>
              </div>
            ))}
          </div>
          <div className="facts">
            <a href={local} download="mapped.json">
              Local data ↓
            </a>
            <a href={district} download="saigon.json">
              District data ↓
            </a>
          </div>
        </>
      )}
    </section>
  )
}

export function RecordsPage({ plan }: { plan: boolean }) {
  return (
    <div className="recordsPage">
      <article>
        <header className="flex items-center justify-between">
          <h1>The Hallmark</h1>
          <a href={location.pathname}>
            3D view <ArrowUpRight size={16} />
          </a>
        </header>
        <Evidence plan={plan} />
      </article>
    </div>
  )
}
