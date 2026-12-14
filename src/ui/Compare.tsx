import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Camera, X, ScanLine } from 'lucide-react'
import { frames, framing, type Frame } from '../controls/framing'
import { viewpoints, type Patch } from '../model'

export function Compare({ frame, patch, close }: { frame: Frame; patch: Patch; close: () => void }) {
  const photo = frames[frame]
  const [size, resize] = useState([innerWidth, innerHeight])
  const [split, slide] = useState(50)
  const [marks, show] = useState(false)
  const [state, load] = useState<'loading' | 'ready' | 'error'>('loading')
  const [width, height] = size
  const { scale, left, top } = framing(frame, width, height)
  const [x, y, z, t, f, h] = photo.camera
  const done = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    done.current?.focus({ preventScroll: true })
    const handler = () => resize([innerWidth, innerHeight])
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    addEventListener('resize', handler)
    addEventListener('keydown', escape)
    return () => {
      removeEventListener('resize', handler)
      removeEventListener('keydown', escape)
    }
  }, [])
  const original = state === 'ready'
  return (
    <section className="compare" aria-label="Photo comparison">
      <div className="photoWindow" style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}>
        <img
          style={{
            left,
            top,
            width: photo.width * scale,
            height: photo.height * scale,
            visibility: original ? 'visible' : 'hidden',
          }}
          src={photo.image}
          alt="Original photograph from The Hallmark gallery"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => load('ready')}
          onError={() => load('error')}
        />
      </div>
      {(marks || !original) && (
        <svg
          className="marks"
          width={width}
          height={height}
          aria-label="Photo points and projected positions"
        >
          {photo.controls.map(([a, b, c, u, v], i) => {
            const depth = (a - x) * Math.cos(t) + (c - z) * Math.sin(t)
            const px = left + scale * (750 + (f * ((c - z) * Math.cos(t) - (a - x) * Math.sin(t))) / depth)
            const py = top + scale * (h + (f * (y - b)) / depth)
            const ax = left + scale * u,
              ay = top + scale * v
            return (
              <g key={i}>
                <line x1={ax} y1={ay} x2={px} y2={py} stroke="white" strokeWidth="1.6" />
                <circle cx={ax} cy={ay} r="5.5" stroke="#ffd276" strokeWidth="2.5" fill="#11182090" />
                <circle cx={px} cy={py} r="3.5" fill="#7ff6ff" stroke="#11373e" />
              </g>
            )
          })}
        </svg>
      )}
      {original && (
        <>
          <div className="compareLine" style={{ left: split + '%' }}>
            <span>↔</span>
          </div>
          <input
            className="swipe"
            aria-label="Photo coverage"
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(e) => slide(+e.target.value)}
          />
        </>
      )}
      <header>
        <div className="glass">
          <Camera size={18} />
          <a href={photo.image} target="_blank" rel="noreferrer">
            The Hallmark · Photo <ArrowUpRight size={14} />
          </a>
        </div>
        <button className="glass" onClick={close} ref={done} aria-label="Exit comparison">
          3D <X />
        </button>
      </header>
      <div className="compareControls glass">
        <div className="frames">
          {(Object.keys(frames) as Frame[]).map((k) => (
            <button
              key={k}
              aria-pressed={frame === k}
              onClick={() =>
                patch({ viewpoint: k, serial: Date.now(), time: k === 'tower' ? 18.58 : 11.25 })
              }
            >
              {viewpoints[k]}
            </button>
          ))}
          {original && (
            <button title="Control points" aria-pressed={marks} onClick={() => show(!marks)}>
              <ScanLine />
            </button>
          )}
        </div>
        {original && !marks ? (
          <p>Drag to compare the photograph with the 3D view</p>
        ) : (
          <>
            <p>
              {state === 'loading'
                ? 'Loading original photo… '
                : state === 'error'
                  ? 'Original photo unavailable. '
                  : ''}
              <b>○ Photo</b> · <strong>● 3D</strong> · {photo.controls.length} points
            </p>
            <p>
              Median offset {photo.median} px · Maximum {photo.maximum} px at {photo.width} × {photo.height}
            </p>
          </>
        )}
      </div>
      <a
        className="mapCredit"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap contributors
      </a>
    </section>
  )
}
