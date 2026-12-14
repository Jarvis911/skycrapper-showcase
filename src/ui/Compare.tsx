import stays from '../scene/bridge-stays.json'
import { MapCredit } from './MapCredit'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Camera, X, ScanLine } from 'lucide-react'
import { frames, framing, photoPublisher, projectPoint, type Frame } from '../controls/framing'
import { viewpoints, viewTime, type Patch } from '../model'

export function Compare({ frame, patch, close }: { frame: Frame; patch: Patch; close: () => void }) {
  const photo = frames[frame]
  const [size, resize] = useState([innerWidth, innerHeight])
  const [split, slide] = useState(50)
  const [marks, show] = useState(false)
  const [state, load] = useState<'loading' | 'ready' | 'error'>('loading')
  const [width, height] = size
  const { scale, left, top } = framing(frame, width, height)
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
          alt={viewpoints[frame] + ' · ' + photoPublisher(frame)}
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
          {frame === 'profile' && (
            <g aria-label="56 cable traces" stroke="#ffcc65" opacity=".76">
              {stays.lines.map((group, j) =>
                group.map(([x, y, end, slope, ref], i) => {
                  const v = ref + slope * (end - stays.referenceX[j])
                  return (
                    <line
                      key={j + '-' + i}
                      x1={left + scale * x}
                      y1={top + scale * y}
                      x2={left + scale * end}
                      y2={top + scale * v}
                      strokeWidth=".88"
                    />
                  )
                }),
              )}
            </g>
          )}
          {photo.controls.map(([a, b, c, u, v], i) => {
            const [mx, my] = projectPoint(frame, [a, b, c])
            const px = left + scale * mx,
              py = top + scale * my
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
          <a href={'source' in photo ? photo.source : photo.image} target="_blank" rel="noreferrer">
            {'Photo · ' + photoPublisher(frame)} <ArrowUpRight size={14} />
          </a>
        </div>
        <button className="glass" onClick={close} ref={done} aria-label="Exit comparison">
          3D <X />
        </button>
      </header>
      {(frame === 'tower' || frame === 'corner') && (
        <button
          className="compareTrigger glass"
          onClick={() => patch({ compare: false, marina2024: true })}
        >
          Explore Marina · Jan 2024 <ArrowUpRight size={13} />
        </button>
      )}
      <div className="compareControls glass">
        <div className="frames">
          {(Object.keys(frames) as Frame[]).map((k) => (
            <button
              key={k}
              aria-pressed={frame === k}
              onClick={() => patch({ viewpoint: k, serial: Date.now(), time: viewTime(k) })}
            >
              {k === 'profile' ? 'Ba Son' : viewpoints[k]}
            </button>
          ))}
          {original && (
            <button title="Control points" aria-pressed={marks} onClick={() => show(!marks)}>
              <ScanLine />
            </button>
          )}
        </div>
        {original && !marks ? (
          <p>
            {frame === 'profile'
              ? 'Drag to compare · April 2022 · Launch position estimated'
              : frame === 'tower' || frame === 'corner'
                ? 'Drag to compare · Marina Central under construction, January 2024'
                : 'Drag to compare the photograph with the 3D view'}
          </p>
        ) : (
          <>
            <p>
              {state === 'loading'
                ? 'Loading original photo… '
                : state === 'error'
                  ? 'Original photo unavailable. '
                  : ''}
              <b>○ Photo</b> · <strong>● 3D</strong> · {photo.controls.length} points
              {frame === 'profile' && ' · 56 cable traces'}
            </p>
            <p>
              Median offset {photo.median} px · Maximum {photo.maximum} px at {photo.width} × {photo.height}
            </p>
          </>
        )}
      </div>
      <MapCredit />
    </section>
  )
}
