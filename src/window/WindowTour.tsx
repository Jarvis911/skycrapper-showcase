import { useEffect, useRef, useState } from 'react'
import { startTour } from './tour'
import './tour.css'
export function WindowTour() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [room, setRoom] = useState({ name: '', floor: 18 })
  const [menu, show] = useState(false)
  const [error, fail] = useState(false)
  useEffect(() => {
    let cleanup: (() => void) | undefined
    startTour(canvas.current!, (name, floor) => setRoom({ name, floor }))
      .then((stop) => (cleanup = stop))
      .catch((e) => {
        console.error(e)
        document.getElementById('arrival')?.remove()
        fail(true)
      })
    return () => cleanup?.()
  }, [])
  return (
    <main className="windowTour">
      <canvas ref={canvas} aria-label="The Hallmark interactive window tour" tabIndex={0} />
      <div id="tourUI" data-mode="tower">
        <div className="wtBrand">
          <i />
          The Hallmark
        </div>
        <button className="wtMenu wtPill" aria-expanded={menu} onClick={() => show(!menu)}>
          {menu ? 'Close ×' : 'Explore  ☰'}
        </button>
        {menu && (
          <nav aria-label="Explore The Hallmark">
            <a href={'?mode=cutaway&floor=' + room.floor}>Floor {room.floor} plan</a>
            <a href="?interior=studio">Design studio</a>
            <a href="?mode=orbit">3D city map</a>
            <a href="?data=sources">Sources</a>
            <p>
              Drag to look around. Use WASD to walk, Shift to hurry and E to interact. Press Q to return.
              Furnishings and views are concepts.
            </p>
          </nav>
        )}
        <div className="wtIntro">
          {error ? (
            <a href="?interior=studio">Open the photo tour →</a>
          ) : (
            <>
              <button id="enterTour">
                Pick a window.
                <br />
                Step inside.
              </button>
              <button id="playGuide" className="wtPill" onClick={() => show(false)}>
                ▷ &nbsp; Play 30s tour
              </button>
              <p>Drag to orbit · Scroll or pinch to zoom</p>
            </>
          )}
        </div>
        <button id="stopGuide" className="wtPill" aria-label="End guided tour">
          ×
        </button>
        <span id="guideCursor" hidden />
        <span hidden id="windowHint" className="wtPill" />
        <div className="wtRoom">
          <button id="outside" className="wtPill">
            ← Tower
          </button>
          <div className="wtHelp wtPill">Drag to look · WASD to walk · Click to interact</div>
          <span className="wtFloor">
            Floor {room.floor} · {room.name} concept
          </span>
          <button id="cityView" className="wtPill">
            Window view
          </button>
          <span id="objectHint" hidden className="wtSpot wtPill" />
          <button id="useObject" hidden className="wtPill" />
          <button id="stand" hidden className="wtPill">
            Stand up
          </button>
          <div id="pad" aria-label="Drag to walk">
            <div id="knob" />
          </div>
        </div>
      </div>
    </main>
  )
}
