import { Costs, Draft } from './LeasingCosts'
import { listing, viewingText } from '../leasing'
import { MapCredit } from './MapCredit'
import { Compare } from './Compare'
import { frameFor } from '../controls/framing'
import { Camera } from 'lucide-react'
import { Evidence } from './Evidence'
import { BookOpen } from 'lucide-react'
import mapFile from '../scene/saigon.json?url'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Drone,
  Eye,
  EyeOff,
  Footprints,
  Layers,
  MapPin,
  Maximize,
  Minimize,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Ruler,
  Sun,
  Sunset,
  X,
} from 'lucide-react'
import {
  act,
  actions,
  destinations,
  viewpoints,
  photoHours,
  viewTime,
  floors,
  layouts,
  level,
  serves,
  spec,
  zone,
  type Mode,
  type Patch,
  type View,
} from '../model'
import { goTo } from '../controls/CameraRig'
const modes = ['City Orbit', 'Cutaway', 'Walkthrough'] as Mode[]
const modesIcon = [Drone, Layers, Footprints]
function Brand() {
  return (
    <a href="?interior=studio" title="Floor 18 interiors" className="brand flex items-center">
      <svg width="45" height="50" viewBox="0 0 45 50" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M4 44V13L23 3v41M10 41V16l7-4v30M29 8l11 6v30M29 42V17l5 3v22M2 46h40" />
      </svg>
      <div>
        <div className="wordmark">The Hallmark</div>
      </div>
    </a>
  )
}
function Plan({ type }: { type: number }) {
  return (
    <svg viewBox="0 0 42 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M18 29H3V3H39V29H25 M12 3V7M30 3V7M3 16H7 M35 16H39" />
      {type === 1 ? (
        <path d="M16 3V16H25V3 M9 11H13V15H9ZM28 11H32V15H28ZM9 20H15V24H9ZM26 20H32V24H26Z" />
      ) : type === 2 ? (
        <>
          <circle cx="21" cy="16" r="4" />
          <path d="M9 8h5v4H9zM28 8h5v4h-5zM9 21h5v4H9zM28 21h5v4h-5zM20 8h2M20 24h2" />
        </>
      ) : (
        <path d="M12 21V10H30V21Z" strokeDasharray="3 3" />
      )}
    </svg>
  )
}
function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      className="glass"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <article>
        <header className="flex items-center justify-between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </article>
    </dialog>
  )
}
function Booking({
  floor,
  area,
  setArea,
}: {
  floor: number
  area: string
  setArea: (value: string) => void
}) {
  const [ready, setReady] = useState('')
  const location = (floor < 0 ? '' : 'Floor ') + level(floor) + ' · ' + spec(floor).title
  return (
    <>
      {ready && (
        <Draft
          draft={ready}
          subject={location}
          download={'hallmark-' + level(floor) + '-viewing.txt'}
          edit={() => setReady('')}
        />
      )}
      <form
        className="grid gap-3"
        style={ready ? { display: 'none' } : undefined}
        onSubmit={(e) => {
          e.preventDefault()
          setReady(viewingText(new FormData(e.currentTarget)))
        }}
      >
        <label>
          Selected space
          <input name="Location" readOnly value={'The Hallmark · ' + location} />
        </label>
        <label>
          Full name
          <input
            name="Name"
            maxLength={100}
            required
            autoComplete="name"
            placeholder="Your name"
            pattern=".*\S.*"
          />
        </label>
        <label>
          Email
          <input type="email" required name="Email" autoComplete="email" placeholder="you@company.com" />
        </label>
        {spec(floor).office && (
          <label>
            Requested area in m² (optional)
            <input
              type="number"
              name="Area"
              min=".01"
              max="54500"
              step=".01"
              inputMode="decimal"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
          </label>
        )}
        <label>
          Preferred date
          <input
            type="date"
            required
            name="Date"
            min={new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)}
          />
        </label>
        <small>Prepare a draft on this device. The leasing team will need to confirm your visit.</small>
        <button className="cta">
          Prepare request <ArrowRight />
        </button>
      </form>
    </>
  )
}
export function LeasingHUD({ view: v, patch }: { view: View; patch: Patch }) {
  const [object, setObject] = useState<import('../scene/Footprints').Way>('1518796651')
  const [popup, pop] = useState(''),
    [area, setArea] = useState(''),
    [modal, open] = useState(''),
    [lift, setLift] = useState(0),
    [notice, setNotice] = useState(''),
    [prompt, setPrompt] = useState(''),
    [distance, setDistance] = useState(''),
    [fullscreen, full] = useState(false)
  const [ride, setRide] = useState(0),
    floor = v.floor,
    unit = spec(floor),
    walk = v.mode === 'Walkthrough',
    city = v.mode === 'City Orbit'
  const selected = floors.indexOf(floor),
    close = () => open('')
  useEffect(() => {
    let timer: number
    function event(e: Event) {
      const val = (e as CustomEvent).detail
      if (e.type === 'prompt') setPrompt(val)
      if (e.type === 'distance') setDistance(val)
      if (e.type === 'notice') {
        setNotice(val)
        window.clearTimeout(timer)
        timer = window.setTimeout(() => setNotice(''), 3000)
      }
      if (e.type === 'lift') {
        setLift(val)
        open('lift')
      }
      if (e.type === 'building') {
        setObject(val)
        open('building')
      }
      if (e.type === 'cafe') open('cafe')
      if (e.type === 'arrive') {
        setRide(0)
        act('notice', 'Arrived · ' + level(val.f))
      }
    }
    const names = ['prompt', 'distance', 'notice', 'lift', 'cafe', 'arrive', 'building']
    names.forEach((n) => actions.addEventListener(n, event))
    const toggle = () => full(!!document.fullscreenElement),
      escape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') pop('')
      }
    document.addEventListener('fullscreenchange', toggle)
    window.addEventListener('keydown', escape)
    return () => {
      names.forEach((n) => actions.removeEventListener(n, event))
      document.removeEventListener('fullscreenchange', toggle)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  const selectFloor = (f: number) => {
    patch({ floor: f, mode: f < 0 && city ? 'Cutaway' : v.mode, measure: false })
    pop('')
  }
  const mode = (m: Mode) => {
    patch({
      mode: m,
      floor: m === 'City Orbit' && floor < 0 ? 18 : floor,
      measure: false,
      panel: false,
      serial: Date.now(),
    })
    pop('')
  }
  const light =
    v.time < 14
      ? 'Morning Sun'
      : v.time < 18
        ? 'Saigon Golden Hour'
        : v.time < 18.95
          ? 'Blue Hour'
          : 'Night Mode'
  const Light = v.time < 14 ? Sun : v.time < 18.75 ? Sunset : Moon
  const time = Math.floor(v.time * 60 + 1e-6)
  const frame = city ? frameFor(v.viewpoint) : null
  if (v.compare && frame)
    return <Compare key={frame} frame={frame} patch={patch} close={() => patch({ compare: false })} />
  return (
    <div className={v.panel ? 'hud panel-open' : 'hud'} data-frame={frame ?? undefined}>
      {v.mode !== 'Cutaway' && <MapCredit />}
      {city && !v.panel && !v.measure && !popup && (
        <button
          className="compareTrigger glass"
          onClick={() => {
            const view = frame ?? 'tower'
            patch({
              viewpoint: view,
              compare: true,
              labels: false,
              panel: false,
              serial: Date.now(),
              time: viewTime(view),
            })
          }}
        >
          <Camera /> Compare photos
        </button>
      )}
      {city && !v.panel && !v.measure && !popup && !v.marina2024 && !v.labels && (
        <a className="compareTrigger stageTrigger glass floorTour" href="?tour=18">
          <Layers size={16} /> Tour floor 18
        </a>
      )}
      {(frame === 'tower' || frame === 'corner') && v.marina2024 && !v.panel && !v.measure && !popup && (
        <button
          className="compareTrigger glass stageTrigger"
          title="Show completed Marina Central Tower"
          onClick={() => patch({ marina2024: false })}
        >
          Marina · Jan 2024 <X size={14} />
        </button>
      )}
      {!city && (
        <button className="study glass" onClick={() => open(walk && floor === 1 ? 'site' : 'plan')}>
          Interior concept · Site data
        </button>
      )}
      {city && v.labels && !v.measure && (
        <>
          <div className="anchor" id="mett-tag">
            <button className="tag pin" onClick={() => open('mett')}>
              The METT
            </button>
          </div>
          <div className="anchor" id="shop-tag">
            <button className="tag pin" onClick={() => open('shop')}>
              GS25
            </button>
          </div>
          <div className="anchor" id="bridge-tag">
            <button className="tag pin" onClick={() => goTo('Ba Son Bridge', 1, patch)}>
              Ba Son Bridge
            </button>
          </div>
          <div className="anchor" id="floor-tag">
            <button className="tag floorTag gold" onClick={() => patch({ mode: 'Cutaway' })}>
              Floor {level(v.floor)}
            </button>
          </div>
        </>
      )}
      {distance.endsWith(' m') && (
        <div id="length-tag" className="anchor">
          <span className="tag gold">{distance}</span>
        </div>
      )}
      {popup && <div className="dismiss" onClick={() => pop('')} />}
      <div className="top flex items-center justify-between">
        <Brand />
        <div className="utilities glass flex">
          <section className="daylight">
            <button
              className="icon"
              title={light}
              aria-label={light}
              onClick={() => {
                patch({ panel: false })
                pop(popup === 'light' ? '' : 'light')
              }}
            >
              <Light />
            </button>
            {popup === 'light' && (
              <div className="popover">
                {['Morning Sun', 'Saigon Golden Hour', 'Blue Hour', 'Night Mode'].map((l, i) => (
                  <button
                    key={l}
                    onClick={() => {
                      patch({ time: [9, 17.5, photoHours.tower, 21][i] })
                      pop('')
                    }}
                  >
                    {l}
                    {l === light && <Check />}
                  </button>
                ))}
                <time>
                  {String(Math.floor(time / 60)).padStart(2, '0')}:{String(time % 60).padStart(2, '0')}
                </time>
                <div className="slider flex items-center gap-3">
                  <Sun size={15} />
                  <input
                    aria-label="Time of day"
                    type="range"
                    value={v.time}
                    min={6}
                    max={22}
                    step={0.25}
                    onChange={(e) => patch({ time: +e.target.value })}
                    style={{
                      background:
                        'linear-gradient(90deg,var(--gold) ' + (v.time - 6) * 6.25 + '%,#ffffff38 0)',
                    }}
                  />
                  <Moon size={14} />
                </div>
                {walk && floor >= 6 && v.layout !== 'Bare Shell' && (
                  <button aria-pressed={v.occupants} onClick={() => patch({ occupants: !v.occupants })}>
                    Show people
                    {v.occupants && <Check />}
                  </button>
                )}
              </div>
            )}
          </section>
          <button className="records" title="Site data" aria-label="Site data" onClick={() => open('site')}>
            <BookOpen size={17} />
            <span>Site data</span>
          </button>
          <button className="icon" title="Help" onClick={() => open('help')}>
            <CircleHelp />
          </button>
          <button
            className="icon"
            title="Fullscreen"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen()
                else await document.documentElement.requestFullscreen()
              } catch {
                act('notice', 'Fullscreen unavailable in this browser')
              }
            }}
          >
            {fullscreen ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
      {v.panel ? (
        <aside className="glass leasing">
          <header className="flex justify-between items-center">
            <span className="eyebrow flex items-center gap-2">
              <Building2 size={17} /> Leasing
            </span>
            <button className="icon small" title="Collapse panel" onClick={() => patch({ panel: false })}>
              <Minus />
            </button>
          </header>
          <div className="content">
            <div className="relative">
              <div className="flex items-center justify-between">
                <button
                  className="floor flex items-center gap-2"
                  onClick={() => pop(popup === 'floors' ? '' : 'floors')}
                >
                  {floor < 0 ? 'Level' : 'Floor'} {level(floor)} <ChevronDown />
                </button>
                <div className="step flex">
                  <button
                    aria-label="Previous floor"
                    disabled={selected === 32}
                    onClick={() => selectFloor(floors[selected + 1])}
                  >
                    <ChevronDown />
                  </button>
                  <button
                    aria-label="Next floor"
                    disabled={!selected}
                    onClick={() => selectFloor(floors[selected - 1])}
                  >
                    <ChevronUp />
                  </button>
                </div>
              </div>
              <div className="subline flex items-center gap-2.5">
                {unit.office ? (floor < 17 ? 'Low zone office' : 'High zone office') : unit.title}
              </div>
              {popup === 'floors' && (
                <div className="popover floors">
                  <span className="eyebrow">Select a floor</span>
                  <div className="floorGrid">
                    {floors.map((f) => (
                      <button className={floor === f ? 'active' : ''} key={f} onClick={() => selectFloor(f)}>
                        {level(f)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {unit.office ? (
              <>
                <div className="stats grid grid-cols-2">
                  <div>
                    Typical floor range
                    <strong>
                      1,600–2,300 <em>m²</em>
                    </strong>
                  </div>
                  <div>
                    Average floor
                    <strong>
                      1,800 <em>m²</em>
                    </strong>
                  </div>
                </div>
                <button className="costLink" onClick={() => open('costs')}>
                  <span>
                    <small>Asking rent · per m² / month</small>
                    <strong>
                      ${listing.minimum}–${listing.maximum} USD
                    </strong>
                  </span>
                  <span>
                    Estimate <ArrowUpRight size={14} />
                  </span>
                </button>
                <button className="sourcePlan" onClick={() => open('plan')}>
                  Typical floor plan <ArrowUpRight size={16} />
                </button>
                <div className="conceptTitle">Interior concepts</div>
                <div className="layouts">
                  <div className="grid grid-cols-3 gap-2">
                    {layouts.map((l, i) => (
                      <button
                        key={l}
                        className={v.layout === l ? 'chosen' : ''}
                        onClick={() =>
                          patch({
                            layout: l,
                            panel: false,
                            mode: city ? 'Cutaway' : v.mode,
                            measure: false,
                          })
                        }
                      >
                        <Plan type={i} />
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <button className="visit" onClick={() => mode(walk ? 'Cutaway' : 'Walkthrough')}>
                {walk ? 'See design study' : 'Explore this level'}
                <ArrowRight />
              </button>
            )}
            <button className="cta" onClick={() => open('booking')}>
              <CalendarDays />
              Book a private viewing
              <ArrowUpRight className="ml-auto" />
            </button>
            <div className="sample">
              {unit.office
                ? 'Maison Office listing · Confirm availability'
                : 'Contact leasing to confirm availability'}
            </div>
          </div>
        </aside>
      ) : (
        <button
          className="glass reopen"
          onClick={() => {
            pop('')
            patch({ panel: true })
          }}
        >
          <Layers />
          {floor < 0 ? 'Level' : 'Floor'} {level(floor)}
          <ChevronUp />
        </button>
      )}
      <nav className="glass flex">
        {modes.map((m, i) => {
          const Icon = modesIcon[i]
          return (
            <button
              key={m}
              title={m}
              aria-label={m}
              aria-pressed={m === v.mode}
              className={m === v.mode ? 'active' : ''}
              onClick={() => mode(m)}
            >
              <Icon />
              {m === v.mode && ['Orbit', 'Design', 'Walk'][i]}
            </button>
          )
        })}

        <i />
        <button
          title="Quick travel"
          aria-label="Quick travel"
          className={popup === 'jump' ? 'accent' : ''}
          onClick={() => {
            patch({ panel: false })
            pop(popup === 'jump' ? '' : 'jump')
          }}
        >
          <MapPin />
        </button>
        <button
          title="Measure"
          className={v.measure ? 'accent' : ''}
          onClick={() => patch({ measure: !v.measure })}
        >
          <Ruler />
        </button>
        {city && (
          <button
            title={v.labels ? 'Hide labels' : 'Show labels'}
            onClick={() => patch({ labels: !v.labels })}
          >
            {v.labels ? <Eye /> : <EyeOff />}
          </button>
        )}
      </nav>
      {popup === 'jump' && (
        <div className="popover destinations">
          <span className="jumpTitle">Floor 18 interiors</span>
          <button onClick={() => (location.search = '?interior=studio')}>Studio comparison</button>
          <button onClick={() => (location.search = '?interior=window')}>Window seat</button>
          <button onClick={() => (location.search = '?interior=boardroom')}>Evening boardroom</button>
          <span className="jumpTitle">City views</span>
          {(Object.keys(viewpoints) as (keyof typeof viewpoints)[]).map((key) => (
            <button
              key={key}
              aria-pressed={city && v.viewpoint === key}
              onClick={() => {
                patch({
                  mode: 'City Orbit',
                  floor: floor < 0 ? 18 : floor,
                  viewpoint: key,
                  measure: false,
                  panel: false,
                  serial: Date.now(),
                })
                pop('')
              }}
            >
              {viewpoints[key]}
            </button>
          ))}
          <span className="jumpTitle">Walkthrough</span>
          {destinations.map((n) => (
            <button
              key={n}
              onClick={() => {
                goTo(n, floor, patch, v.layout)
                pop('')
              }}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <div className="glass tools flex">
        <button title="Reset camera" onClick={() => act('camera', 'reset')}>
          <RotateCcw />
        </button>
        {!walk && (
          <>
            <i />
            <button title="Zoom out" onClick={() => act('camera', 1.22)}>
              <Minus />
            </button>
            <button title="Zoom in" onClick={() => act('camera', 0.82)}>
              <Plus />
            </button>
          </>
        )}
      </div>
      <div className="hint">
        {notice ||
          (v.measure ? (
            <button className="glass chip" onClick={() => patch({ measure: false })}>
              <Ruler />
              {distance || 'Select two points'}
              <X />
            </button>
          ) : walk && prompt ? (
            <button className="cta" onClick={() => act('camera', 'interact')}>
              <kbd>E</kbd>
              {prompt}
            </button>
          ) : null)}
      </div>
      {walk && (
        <div className="pad glass">
          {[ArrowUp, ArrowLeft, ArrowDown, ArrowRight].map((Icon, i) => (
            <button
              key={i}
              aria-label={['Forward', 'Left', 'Back', 'Right'][i]}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                act(
                  'camera',
                  [
                    [0, 1],
                    [-1, 0],
                    [0, -1],
                    [1, 0],
                  ][i],
                )
              }}
              onLostPointerCapture={() => act('camera', [0, 0])}
            >
              <Icon />
            </button>
          ))}
        </div>
      )}
      {modal === 'costs' && (
        <Dialog title="Estimate office costs" close={close}>
          <Costs floor={floor} area={area} setArea={setArea} book={() => open('booking')} />
        </Dialog>
      )}
      {modal === 'booking' && (
        <Dialog title="Book a private viewing" close={close}>
          <Booking floor={floor} area={area} setArea={setArea} />
        </Dialog>
      )}
      {['site', 'plan', 'mett', 'shop', 'building'].includes(modal) && (
        <Dialog title="The Hallmark · Site data" close={close}>
          <Evidence
            sheet={modal === 'plan' ? 'plan' : 'site'}
            initial={
              modal === 'building'
                ? object
                : modal === 'mett'
                  ? '1518796654'
                  : modal === 'shop'
                    ? 'shop'
                    : undefined
            }
          />
        </Dialog>
      )}
      {modal === 'help' && (
        <Dialog title="Explore The Hallmark" close={close}>
          <p>
            Drag to orbit, pinch or scroll to zoom, and right-drag to pan. Select a level on the tower or use
            the floor menu. Tap the eye for landmarks. Choose a layout to see the cutaway.
          </p>
          <p>
            In Walkthrough, drag to look around. Move with WASD or the arrow keys and hold Shift to sprint.
            Approach a gate, lift or café and press E or tap the prompt. Use the map pin to jump to a room.
          </p>
          <p>Select the ruler and tap two surfaces for a distance in metres. Esc exits measuring.</p>
          <p>
            Map geometry from{' '}
            <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
              OpenFreeMap
            </a>{' '}
            and OpenStreetMap contributors, adapted under{' '}
            <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">
              ODbL 1.0
            </a>
            .{' '}
            <a href={mapFile} download="saigon.json">
              Download map data
            </a>
          </p>
          <small>
            Distances are measured in the model. Interiors, lighting and landscaping are illustrative. It is
            not a survey or an offer to lease.
          </small>
        </Dialog>
      )}
      {modal === 'lift' && (
        <Dialog title={zone(lift) + ' · Lift ' + (lift + 1)} close={close}>
          <p>Choose a destination. Lift routing in this design study is indicative.</p>
          <div className="floorGrid">
            {floors.map((f) => (
              <button
                key={f}
                disabled={!serves(lift, f) || f === floor}
                className={floor === f ? 'active' : ''}
                onClick={() => {
                  close()
                  setRide(f)
                  act('ride', f)
                }}
              >
                {level(f)}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {modal === 'cafe' && (
        <Dialog title="Sky Terrace Café" close={close}>
          {['Cà phê sữa đá', 'Coconut coffee', 'Peach iced tea'].map((t) => (
            <button
              className="visit"
              key={t}
              onClick={() => {
                close()
                act('notice', t + ' · Ready at the counter')
              }}
            >
              {t}
              <Plus />
            </button>
          ))}
        </Dialog>
      )}
      {!!ride && (
        <div className="ride glass">
          Schindler <ArrowRight /> {level(ride)}
        </div>
      )}
    </div>
  )
}
