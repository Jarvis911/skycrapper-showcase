import marinaStages from '../scene/marina-stages.json'
import riverFacades from '../scene/river-facades.json'
import riverObservations from '../scene/river-observations.json'
import arcade from '../scene/apron.json'
import neighbourhoodFile from '../scene/district-plan.json?url'
import roofFile from '../scene/roof-plan.json?url'
import roofPlan from '../scene/roof-plan.json'
import windowBands from '../scene/window-bands.json'
import bankElevations from '../scene/bank-elevations.json'
import bridgeStays from '../scene/bridge-stays.json'
import bridgeLamps from '../scene/bridge-lamps.json'
import launchProfile from '../scene/launch-profile.json'
import { RiverMap, PhotoRecords } from './ReferenceMaps'
import shoreData from '../scene/waterfront.json?url'
import roofObservations from '../scene/roof-observations.json'
import { frames } from '../controls/framing'
import skyline from '../scene/skyline.json'
import coverData from '../scene/cover.json?url'
import skylineData from '../scene/skyline.json?url'
import heights from '../scene/tower-heights.json'
import observations from '../scene/frontage.json'
import approaches from '../scene/photography.json'
import facadeSamples from '../scene/facade-samples.json'
import skylineRoofs from '../scene/skyline-roofs.json'
import metropoleProfiles from '../scene/metropole-profiles.json'
import streetObservations from '../scene/street-observations.json'
import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import data from '../scene/mapped.json'
import local from '../scene/mapped.json?url'
import district from '../scene/saigon.json?url'
import { base, hall, mett, shopPoint, type Way } from '../scene/Footprints'

import { contact, listing } from '../leasing'
const brochure = contact.brochure
function Site({ initial }: { initial: Way | 'shop' }) {
  const [selected, select] = useState<Way | 'shop'>(initial)
  const [showPlan, toggle] = useState(true)
  const pool = selected === '1082491359' || selected === '1159237478' ? roofPlan.pools[selected] : null
  const shop = selected === 'shop'
  const shape = shop ? null : data.shapes[selected]
  const link = 'https://www.openstreetmap.org/' + (shop ? 'node/' + shopPoint[0] : 'way/' + selected)
  const names: Partial<Record<Way | 'shop', string>> = {
    [hall]: 'The Hallmark',
    [base]: 'Hallmark podium',
    [mett]: 'The METT',
    shop: 'GS25',
    '1518796656': 'The Crest',
    '1082491359': 'Opera podium',
    '1347034687': 'The Opera · south',
    '1347034688': 'The Opera · north',
    '1159237478': 'Galleria podium',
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
        {showPlan && (
          <>
            <g pointerEvents="none">
              {Object.entries(roofPlan.features).map(([id, q]) => (
                <g key={id}>
                  {q.light.map((p, i) => (
                    <polygon key={i} points={path(p)} fill="#f6f4d8" opacity=".56" />
                  ))}
                  {q.blue.map((p, i) => (
                    <polygon key={i} points={path(p)} fill="#587c79" opacity=".8" />
                  ))}
                </g>
              ))}
              {Object.entries(roofPlan.gardens).map(([id, zones]) => (
                <g key={id}>
                  {zones.map((p, i) => (
                    <polygon key={i} points={path(p)} fill="#b1d59b" />
                  ))}
                </g>
              ))}
            </g>
            {Object.entries(roofPlan.pools).map(([id, [x, z, w, d, a]]) => (
              <g
                key={id}
                transform={`translate(${x} ${z}) rotate(${(-a * 180) / Math.PI})`}
                className="rooftopPool"
                aria-label={'Pool ' + id}
                onClick={() => select(id as Way)}
              >
                <rect
                  x={-w / 2}
                  y={-d / 2}
                  width={w}
                  height={d}
                  stroke="#dbede8"
                  strokeWidth="1.35"
                  fill="#43c7e3"
                />
              </g>
            ))}
          </>
        )}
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
        {selected === roofPlan.poolRecord.way ? (
          <>
            The Galleria listing specifies a{' '}
            <a target="_blank" href={roofPlan.poolRecord.url} rel="noreferrer">
              {roofPlan.poolRecord.length} m infinity pool
            </a>
            . Its position and approximate 9 m width follow the aerial image. The blue area spans{' '}
            {roofPlan.poolRecord.observed} m in total.
          </>
        ) : pool ? (
          'The turquoise return measures about ' +
          Math.round(pool[3]) +
          ' × ' +
          Math.round(pool[2]) +
          ' m in the overhead view. It is an estimate of visible water, not a certified lap length.'
        ) : shop ? (
          'The GS25 point lies inside Galleria’s mapped podium. Its entrance, size and shelving are unverified.'
        ) : selected === mett ? (
          'The leasing listing reports 23 levels. The conflicting OSM count of 30 is excluded from the 3D view.'
        ) : selected === hall ? (
          'The leasing selector covers levels 1–29. The brochure counts 30 above ground.'
        ) : Object.hasOwn(roofObservations, selected) ? (
          shape?.levels +
          ' recorded levels. Roof estimate from the photos is ' +
          roofObservations[selected as keyof typeof roofObservations].height +
          ' m.'
        ) : shape?.levels ? (
          shape.levels + ' levels recorded on this map outline.'
        ) : (
          'Only the footprint is recorded.'
        )}
      </p>
      <label className="roofSwitch">
        <input type="checkbox" checked={showPlan} onChange={() => toggle(!showPlan)} /> Roof observations
      </label>
      {showPlan && (
        <small>
          Blue marks pool water, green marks planted areas, and cream marks bright roof surfaces. The source
          frame is undated.
        </small>
      )}
      <small>Select an outline, pool or GS25 for details. © OpenStreetMap contributors</small>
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
const towerList = [...heights, ...skyline.records].sort((a, b) => a.name.localeCompare(b.name, 'en'))
const withHeight = towerList.filter((v) => v.height).length
function recordNote(id: number) {
  const data = skyline.records.find((r) => r.id === id)
  if (data?.way)
    return 'These are design-stage floor counts for The River. The model uses about 3.66 m per floor. A surveyed height is unavailable.'
  if (data?.roof)
    return (
      'Roof at ' +
      data.roof +
      ' m and tip at ' +
      data.tip +
      ' m. The architectural height excludes non-architectural attachments. The stepped profile is estimated from photographs and separate map outlines.'
    )
  if (data?.index !== undefined)
    return (
      'Matched to a single mapped outline over 90 m within 33 m of its centre. Distance from the published point to the outline area is ' +
      data.offset +
      ' m.'
    )
  if (data?.outer !== undefined)
    return 'A published point inside the mapped footprint anchors this building beyond the original 2.17 km extent.'
  if (data?.id === 45226)
    return 'The mapped building parts step up from the podium to 236 and 240 m. The 2024 image shows construction.'
  if (id === heights.find((t) => t.name === 'Vietcombank Tower')?.id)
    return 'The published height and floor count take precedence over the conflicting 186 m and 35 levels on the map. Six mapped outlines define the stepped crown.'
  return heights.find((t) => t.id === id)?.direct
    ? 'The map supplied a footprint with a default height. One published point lies inside it, within 20 m of the centre. The footprint is under 2,500 m².'
    : 'The point lies in one mapped envelope over 50 m, within 24 m of its centre. The original map height differs from the published height by less than 25%.'
}
function Towers() {
  const [current, choose] = useState(0)
  const record = towerList[current]
  return (
    <>
      <p>
        {towerList.length} building records include {withHeight} published architectural heights. Choose a
        tower to see its source and how it was matched.
      </p>
      <select aria-label="Tower" value={current} onChange={(e) => choose(Number(e.target.value))}>
        {towerList.map((r, i) => (
          <option value={i} key={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      <div className="facts">
        <strong>{record.height ? record.height + ' m' : 'Height unconfirmed'}</strong>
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
        {record.floors
          ? record.floors +
            ('estimatedFloors' in record && record.estimatedFloors ? ' floors (estimated)' : ' floors')
          : 'Floor count unconfirmed'}{' '}
        · {record.use}
        <br />
        {record.lat}° N &nbsp; {record.lon}° E
      </p>
      <a target="_blank" rel="noreferrer" href="https://www.skyscrapercenter.com/city/ho-chi-minh-city">
        Skyscraper Center · ID {record.id} <ArrowUpRight size={14} />
      </a>
      <p>{recordNote(record.id)}</p>
      {'way' in record && record.way && (
        <a href={'https://www.openstreetmap.org/way/' + record.way} target="_blank" rel="noreferrer">
          OSM {record.way} <ArrowUpRight size={14} />
        </a>
      )}
    </>
  )
}
const sources = [
  [
    'Dusk photo · The Hallmark',
    frames.tower.image,
    '22 points align the camera, including five lamp forks and the podium on The Opera. The image also supplies 22 planting positions, 33 vehicle light traces and observations of 911 groups of glass panels. The readings describe light and reflections at 18:15, with no information on occupancy.',
  ],
  [
    'Ba Son Bridge from the river · April 2022',
    frames.profile.source,
    'Ten landmarks and 56 traced cables align the pylon and deck. The yellow launch, channel markers, workboats and the edge of a mooring were recorded here. The bank, piers and towers incorporate later map records.',
  ],
  [
    'Trần Bạch Đằng · January 2024',
    frames.corner.image,
    '15 reference points on the frontage, The METT, the bridge and the median lamps. Of the vehicles visible in the approach lanes, 22 could be placed within 22 pixels.',
  ],
  [
    'R12 panorama · January 2024',
    frames.elevation.image,
    'Nine control points align the street view. Three poles give a median height of 12.29 m. The tip spacing is estimated at 4.6 m.',
  ],
  [
    'Boulevard elevation · Maison Office',
    frames.front.image,
    'The exposed ends of the two Opera towers show the painted bands and projecting fins. The sign visible on The METT records the undated photograph only.',
  ],
  [
    'Diagonal frontage · Maison Office',
    frames.diagonal.image,
    'This second angle helps check the two Opera rooflines and shows how The Hallmark façade steps back from the edge of its podium. The date is unknown.',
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
    'Asking rent · Maison Office',
    listing.page,
    'Building-wide office listing viewed on ' +
      listing.observed +
      '. Monthly rent of USD 47–51 per m² excludes the USD 7.50 service charge and VAT. The broker asks readers to contact them for available space.',
  ],
  [
    'General enquiries · The Hallmark',
    brochure + '#page=27',
    'The final page of the building brochure lists ' +
      contact.address +
      ' and ' +
      contact.display +
      '. The viewing form opens a draft for review in the visitor’s email app.',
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
    '59 architectural heights and three additional records with floor counts for The River. The CTBUH record for Vietcombank takes priority over the conflicting map height.',
  ],
  [
    'Landmark 81 · 2019 panorama',
    'https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_City_panorama_2019_(cropped).jpg',
    'The camera GPS position and six visible strips constrain the tiered silhouette. Module depths remain approximate.',
  ],
  [
    'Bitexco · 2019 panorama',
    'https://commons.wikimedia.org/wiki/File:DJI_0550-HDR-Pano_Bitexco_Financial_Tower.jpg',
    'The upper profile, offset crown and projection of the helipad use the visible edges and the map outlines.',
  ],
  [
    'Marina Central Tower · 55 storeys',
    'https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/5166.json',
    'The project listing confirms the developer, site area and storey count. The position is based on the tower register and three mapped building parts.',
  ],
  [
    'Marina Central Tower · upper terraces',
    'https://github.com/Khactoan240/VNNewsCrawler_LLM/blob/97062deb104f87961cc8200ac6754210d4148139/result/bat-dong-san/url_033.txt',
    'The archived project profile describes outdoor balconies and greenery from levels 36 to 44. The model uses the two January views for the earlier construction stage.',
  ],
  [
    'Vegetation · map frames',
    'https://github.com/aiswavietnam-lab/hcmc-3d-digital-twin/tree/main/assets/gis',
    'The three undated satellite frames E01_S00, E00_S00 and E01_N01 identify vegetation patches. These observations do not identify individual trees or plant heights. Visible water edges also use the Hallmark dusk photograph.',
  ],
  [
    'Roof observations · E01_S00',
    'https://github.com/aiswavietnam-lab/hcmc-3d-digital-twin/blob/main/assets/gis/T_E01_S00_satellite.jpg',
    'Eight roof outlines are aligned independently. Colour changes locate two visible pools and patches on the decks. The image cannot identify equipment or give vertical dimensions.',
  ],
  [
    'The Manor · 91 Nguyễn Hữu Cảnh',
    'https://www.openstreetmap.org/way/193288959',
    'The main outline comes from the mapped building. The roof behind it is traced in the northern aerial image. The link between the roof shapes and the April 2022 skyline is tentative.',
  ],
  [
    'Bình Thạnh · northern aerial image',
    'https://github.com/aiswavietnam-lab/hcmc-3d-digital-twin/blob/main/assets/gis/T_E01_N01_satellite.jpg',
    'The second roof trace is clipped to way 193288939. The residential boundary at 89 Nguyễn Hữu Cảnh stays at grade because the image alone cannot separate it from structures in front.',
  ],
  [
    'Ba Son · median lighting',
    'https://commons.wikimedia.org/wiki/File:ThapCauThuThiem2.jpg',
    'The upper and lower arms of the branching streetlight are traced in the April 2022 deck photograph. The January 2024 R12 panorama supplies the scale.',
  ],
  [
    'The Crest · podium and residences',
    'https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/3918.json',
    'The listing identifies four retail floors, amenities on level 5, apartments on levels 6 to 23 and lofts and penthouses on level 24.',
  ],
  [
    'The Galleria · pool length',
    roofPlan.poolRecord.archive,
    'The archived Batdongsan listing identifies three 12-storey buildings and a 50 m infinity pool facing District 1. Only the pool centre, width and orientation rely on the overhead view.',
  ],
  [
    'The Opera · Scala and Massimo',
    'https://github.com/cindicampa6281/landinvest2/blob/32fd0e14bf256801efb6d1deaa0d78b4814be882/detail_du_an/3633.json',
    'The archived CafeLand description identifies two towers, four podium storeys and 20 upper storeys. Nineteen visible slab lines divide the upper façades into 20 bands.',
  ],
  [
    'Galleria · office view',
    'https://maisonoffice.vn/en/wp-content/uploads/2023/01/dien-tich-cho-thue-the-hallmark-6.jpg',
    'Green roof finish, white parapets and central screens are visible from the Hallmark offices. Details on the hidden side are approximate.',
  ],
  [
    'Sài Gòn · OpenStreetMap',
    'https://www.openstreetmap.org/relation/3850169',
    'Both banks, pier footprints and terminal positions. Ferry lines are mapped routes. Timetables and live vessel positions are unavailable.',
  ],
  [
    'Street network · Geofabrik',
    'https://download.geofabrik.de/asia/vietnam.html',
    'The regional and District 1 extracts together add 37 buildings. Eleven have mapped heights. The rest use 3.66 m per recorded level. The tower register takes priority when heights conflict.',
  ],
  [
    'District 1 · Overpass, October 2026',
    'https://github.com/0xabys/saigon-rush-hour/tree/main/data/osm',
    'Overpass snapshots from 6 and 7 October supply 122 matched building outlines or attributes and additional surface observations. Heights and levels are stored separately in the street network download.',
  ],
  [
    'Google Open Buildings · v3',
    'https://sites.research.google/gr/open-buildings/',
    'Google LLC, tile 317, via the District 1 extract. Blue-grey roof outlines at ground level indicate 462 detections with confidence at least 0.80 outside mapped structures. Capture dates and elevations are unknown. Adapted under ODbL 1.0.',
  ],
  [
    'OpenStreetMap · ODbL 1.0',
    'https://www.openstreetmap.org/copyright',
    'Local outlines and points via the OSM API and a partial Geofabrik extract. District geometry via OpenFreeMap. Map heights may be inferred. Point coverage is incomplete.',
  ],
]
export const sheets = ['site', 'plan', 'towers', 'river', 'photos', 'sources']
function DownloadObservations() {
  const [file] = useState(
    () =>
      'data:application/json;charset=utf-8,' +
      encodeURIComponent(
        JSON.stringify({
          frames,
          frontage: observations,
          verge: approaches.verge,
          frontageRevision: approaches.frontage,
          roofObservations,
          skylineRoofs,
          metropoleProfiles,
          bridgeStays,
          bankElevations,
          windowBands,
          arcade,
          bridgeLamps,
          launchProfile,
          streetObservations,
          riverObservations,
          riverFacades,
          marinaStages,
          facadeSamples,
          towerHeights: heights,
        }),
      ),
  )
  return (
    <a href={file} download="observations.json">
      Measurements ↓
    </a>
  )
}
export function Evidence({ sheet = 'site', initial = hall }: { sheet?: string; initial?: Way | 'shop' }) {
  const [tab, set] = useState(sheets.indexOf(sheet))
  return (
    <section className="evidence">
      <div className="tabs">
        {['Site map', 'Floor plan', 'Towers', 'River', 'Photos', 'Sources'].map((label, i) => (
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
      ) : tab === 3 ? (
        <RiverMap />
      ) : tab === 4 ? (
        <PhotoRecords />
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
            <a href={skylineData} download="skyline.json">
              Skyline data ↓
            </a>
            <a href={coverData} download="cover.json">
              Land cover ↓
            </a>
            <a href={neighbourhoodFile} download="district-plan.json">
              Street network ↓
            </a>
            <a href={roofFile} download="roof-plan.json">
              Roofs ↓
            </a>
            <a href={shoreData} download="waterfront.json">
              River data ↓
            </a>
            <DownloadObservations />
          </div>
        </>
      )}
    </section>
  )
}

export function RecordsPage({ sheet }: { sheet: string }) {
  return (
    <div className="recordsPage">
      <article>
        <header className="flex items-center justify-between">
          <h1>The Hallmark</h1>
          <a href={location.pathname}>
            3D view <ArrowUpRight size={16} />
          </a>
        </header>
        <Evidence sheet={sheet} />
      </article>
    </div>
  )
}
