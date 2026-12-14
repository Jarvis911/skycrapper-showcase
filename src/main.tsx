import { RecordsPage, sheets } from './ui/Evidence'
import { ready } from './scene/Atmosphere'
import { FramePacing } from './controls/FramePacing'
import { Interior } from './scene/Interior'
import { createRoot } from 'react-dom/client'
import { useState, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import * as T from 'three'
import { Environment } from './scene/Environment'
import { TheMettAndGS25 } from './scene/TheMettAndGS25'
import { MappedMett, HallmarkExterior } from './scene/HallmarkExterior'
import { CameraRig, startRoom } from './controls/CameraRig'
import { LeasingHUD } from './ui/LeasingHUD'
import { viewpoints, defaultView, type Patch } from './model'
import './style.css'
const params = new URLSearchParams(location.search)
const start = params.get('mode')
const initial = { ...defaultView, panel: false }
if (start === 'cutaway' || start === 'walk') {
  initial.mode = start === 'walk' ? 'Walkthrough' : 'Cutaway'
  if (start === 'walk') initial.panel = false
}
const viewpoint = params.get('view')
if (viewpoint && Object.hasOwn(viewpoints, viewpoint))
  initial.viewpoint = viewpoint as keyof typeof viewpoints
const level = Number(params.get('floor'))
if (Number.isInteger(level) && level >= -3 && level <= 29 && level !== 0) initial.floor = level
if (initial.floor < 0 && initial.mode === 'City Orbit') initial.mode = 'Cutaway'
if (params.get('layout') === 'bare') initial.layout = 'Bare Shell'
if (params.get('layout') === 'cowork') initial.layout = 'Co-working'
startRoom(params.get('room'), initial)
if (
  initial.mode !== 'City Orbit' ||
  ['corner', 'elevation', 'profile', 'front', 'diagonal'].includes(initial.viewpoint)
)
  initial.time = 11.25
const queryHour = Number(params.get('hour'))
if (queryHour >= 6 && queryHour <= 22) initial.time = queryHour
function App() {
  const [view, set] = useState(initial)
  const userHour = useRef(queryHour >= 6 && queryHour <= 22)
  const patch: Patch = (changes) =>
    set((v) => {
      if (changes.time !== undefined) userHour.current = true
      const mode = changes.mode ?? v.mode
      return {
        ...v,
        ...changes,
        time: userHour.current
          ? (changes.time ?? v.time)
          : mode === 'City Orbit'
            ? ['corner', 'elevation', 'profile', 'front', 'diagonal'].includes(
                changes.viewpoint ?? v.viewpoint,
              )
              ? 11.25
              : defaultView.time
            : 11.25,
      }
    })
  const [quality, setQuality] = useState(false)
  const [soft, software] = useState(false)
  return (
    <main className={view.measure ? 'measure' : ''}>
      <Canvas
        frameloop={soft || view.mode === 'Cutaway' ? 'demand' : 'always'}
        shadows
        dpr={soft ? Math.min(1, 1250 / innerWidth) : [1, 1.5]}
        camera={{ near: 0.55, far: 3200, fov: 39, position: [147, 87, 205] }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: T.ACESFilmicToneMapping }}
        onCreated={({ gl }) => {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => document.getElementById('arrival')?.remove()),
          )
          const ctx = gl.getContext(),
            ext = ctx.getExtension('WEBGL_debug_renderer_info')
          const gpu = ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
          software(/swiftshader|llvmpipe/i.test(gpu))
          setQuality(
            location.search.includes('quality=high') ||
              (!/swiftshader|llvmpipe/i.test(gpu) &&
                innerWidth > 800 &&
                !location.search.includes('quality=low')),
          )
        }}
      >
        {soft && view.mode !== 'Cutaway' && <FramePacing />}
        <Environment view={view} quality={quality} />
        <HallmarkExterior view={view} />
        {view.mode !== 'Cutaway' && view.floor > 0 && <MappedMett time={view.time} />}
        {view.mode === 'Walkthrough' && view.floor === 1 && <TheMettAndGS25 walk />}
        {view.mode !== 'City Orbit' && <Interior view={view} />}
        <CameraRig view={view} patch={patch} />
      </Canvas>
      <LeasingHUD view={view} patch={patch} />
    </main>
  )
}
const root = createRoot(document.getElementById('root')!)
const sheet = params.get('data')
if (sheet && sheets.includes(sheet)) {
  document.getElementById('arrival')?.remove()
  root.render(<RecordsPage sheet={sheet} />)
} else ready.then(() => root.render(<App />))
