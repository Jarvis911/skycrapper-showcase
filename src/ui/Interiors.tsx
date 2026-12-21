import { useState, useRef, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronsLeftRight,
  Pause,
  Play,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { InteriorLens } from './InteriorLens'
import desk from '../assets/interiors/desk.webp'
import empty from '../assets/interiors/empty.webp'
import team from '../assets/interiors/team.webp'
import lounge from '../assets/interiors/lounge.webp'
import bay from '../assets/interiors/bay.webp'
import evening from '../assets/interiors/evening.webp'
import studioDepth from '../assets/interiors/desk-depth.webp'
import teamDepth from '../assets/interiors/team-depth.webp'
import loungeDepth from '../assets/interiors/lounge-depth.webp'
import bayDepth from '../assets/interiors/bay-depth.webp'
import eveningDepth from '../assets/interiors/evening-depth.webp'
import './interiors.css'

const rooms = [
  {
    id: 'studio',
    title: 'The studio',
    image: desk,
    depth: studioDepth,
    pivot: 0.55,
    location: 'Workstations',
    alt: 'Sunlight across an open studio with timber ceiling fins, planted desks and two designers working.',
  },
  {
    id: 'project',
    title: 'The project table',
    image: team,
    depth: teamDepth,
    pivot: 0.407,
    location: 'Workstations',
    alt: 'Two architects leaning over a scale model by the river windows.',
  },
  {
    id: 'lounge',
    title: 'The lounge',
    image: lounge,
    depth: loungeDepth,
    pivot: 0.55,
    location: 'Window lounge',
    alt: 'Curved terracotta seating around two stone tables overlooking the river.',
  },
  {
    id: 'window',
    title: 'The window seat',
    image: bay,
    depth: bayDepth,
    pivot: 0.362,
    location: 'Window lounge',
    alt: 'A woman at the window counter looking out over the river at sunset.',
  },
  {
    id: 'boardroom',
    title: 'The boardroom',
    image: evening,
    depth: eveningDepth,
    pivot: 0.52,
    location: 'Boardroom',
    alt: 'A walnut conference table and pendant light against the skyline at blue hour.',
  },
]
const count = rooms.length
export function Interiors({ start }: { start: string | null }) {
  const [index, select] = useState(
    Math.max(
      0,
      rooms.findIndex((r) => r.id === start),
    ),
  )
  const [split, divide] = useState(!start && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 64)
  const [intro, reveal] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches && !start)
  const [playing, play] = useState(false)
  const [clean, hide] = useState(false)
  const origin = useRef<number | null>(null)
  const scene = rooms[index]
  const compare = index === 0 && !clean
  function go(n: number, manual = true) {
    const next = (n + count) % count
    select(next)
    if (manual) play(false)
    reveal(false)
    if (location.protocol !== 'file:') history.replaceState(null, '', '?interior=' + rooms[next].id)
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        hide(false)
        play(false)
      }
      if (e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowRight') go(index + 1)
      if (e.key === 'ArrowLeft') go(index - 1)
    }
    window.addEventListener('keydown', keys)
    const timer = playing ? window.setTimeout(() => go(index + 1, false), 4800) : undefined
    return () => {
      window.removeEventListener('keydown', keys)
      clearTimeout(timer)
    }
  }, [index, playing])
  useEffect(() => {
    if (!intro) return
    let frame = 0,
      disposed = false
    const begin = async () => {
      await Promise.all(
        [desk, empty].map((src) => {
          const im = new Image()
          im.src = src
          return im.decode().catch(() => {})
        }),
      )
      if (disposed) return
      const start = performance.now()
      function tick(now: number) {
        const t = Math.min(1, Math.max(0, (now - start) / 2150))
        divide(
          Math.round(
            t < 0.68
              ? 50 - 50 * Math.cos((Math.PI * t) / 0.68)
              : 82 + 18 * Math.cos((Math.PI * (t - 0.68)) / 0.32),
          ),
        )
        if (t < 1) frame = requestAnimationFrame(tick)
        else reveal(false)
      }
      frame = requestAnimationFrame(tick)
    }
    begin()
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
    }
  }, [intro])
  function show(v: number) {
    reveal(false)
    play(false)
    divide(v)
  }
  const portion = compare ? split : 100
  return (
    <main className={'interiors' + (clean ? ' quiet' : '')}>
      <div
        className="roomPhoto"
        key={scene.id}
        style={{ objectPosition: '50% ' + scene.pivot * 100 + '%' }}
        onPointerDown={(e) => {
          origin.current = e.clientX
        }}
        onPointerUp={(e) => {
          if (origin.current === null) return
          const dx = e.clientX - origin.current
          if (Math.abs(dx) > 48) go(index + (dx < 0 ? 1 : -1))
          origin.current = null
        }}
      >
        <img src={scene.image} alt={scene.alt} draggable={false} />
        {index === 0 && (
          <img
            src={empty}
            alt="The same unfurnished studio"
            style={{ clipPath: 'inset(0 0 0 ' + portion + '%)' }}
            draggable={false}
          />
        )}
        <InteriorLens
          photo={scene.image}
          depth={scene.depth}
          pivot={scene.pivot}
          empty={index === 0 ? empty : scene.image}
          split={portion}
        />
      </div>
      {compare && (
        <div
          className="divider"
          hidden={!intro && (split === 0 || split === 100)}
          style={{ left: split + '%' }}
        >
          <span>
            <ChevronsLeftRight />
          </span>
          <input
            type="range"
            aria-label="Furnished portion of the studio"
            aria-valuetext={split + '% furnished'}
            value={split}
            onPointerDown={() => {
              reveal(false)
              play(false)
            }}
            onChange={(e) => show(+e.target.value)}
            style={{ width: '100vw', left: -split + 'vw' }}
          />
        </div>
      )}
      {!clean && (
        <>
          <header>
            <a href="?interior=studio" className="brand flex items-center">
              <svg viewBox="0 0 45 50" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M4 44V13L23 3v41M10 41V16l7-4v30M29 8l11 6v30M29 42V17l5 3v22M2 46h40" />
              </svg>
              <div className="wordmark">The Hallmark</div>
            </a>
            <div className="roomLinks">
              <a href="?mode=cutaway&floor=18">Floor plan</a>
              <a href="?mode=orbit">City model</a>
              <a
                href={
                  '?mode=walk&floor=18&room=' +
                  encodeURIComponent(scene.location) +
                  (index === 0 && split === 0 ? '&layout=bare' : '')
                }
              >
                Walk in 3D <ArrowUpRight size={17} />
              </a>
            </div>
          </header>
          <section className="roomInfo" aria-live="polite">
            <div>
              Floor 18 <i /> AI interior concept
            </div>
            <h1>{scene.title}</h1>
            {compare && (
              <div className="roomChoice">
                <button aria-pressed={split === 100} onClick={() => show(100)}>
                  Furnished
                </button>
                <button aria-pressed={split > 0 && split < 100} onClick={() => show(50)}>
                  Compare
                </button>
                <button aria-pressed={split === 0} onClick={() => show(0)}>
                  Empty
                </button>
              </div>
            )}
          </section>
          <div className="roomDock">
            <div className="roomIndex">
              <button onClick={() => go(index - 1)} aria-label="Previous view">
                <ArrowLeft />
              </button>
              <span>
                0{index + 1} <i /> 05
              </span>
              <button onClick={() => go(index + 1)} aria-label="Next view">
                <ArrowRight />
              </button>
              <button
                onClick={() => {
                  reveal(false)
                  play(!playing)
                }}
                aria-label={playing ? 'Pause tour' : 'Play tour'}
              >
                {playing ? <Pause /> : <Play />}
              </button>
            </div>
            <div className="roomThumbs">
              {rooms.map((r, i) => (
                <button
                  key={r.id}
                  title={r.title}
                  aria-label={r.title}
                  aria-current={index === i}
                  onClick={() => go(i)}
                >
                  <img alt="" src={r.image} draggable={false} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <button
        className="roomExpand"
        onClick={() => {
          hide(!clean)
          play(false)
          reveal(false)
        }}
        aria-label={clean ? 'Show controls' : 'Hide controls'}
      >
        {clean ? <Minimize2 /> : <Maximize2 />}
      </button>
    </main>
  )
}
