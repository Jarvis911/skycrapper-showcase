import { streetForms } from './StreetGeometry'
import { body, cabin, fairing } from './VehicleProfiles'
import { grove, groveDepth, twilight, siteMaterial, stayMaterial } from './Landscape'
import { shopGlass, endGlass } from './CurtainGlass'
import { arcSeat, floorCushion } from './LoungeGeometry'
import { retailGraphics } from './RetailGraphics'
import { addIndoorLighting } from './LightField'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fabric, surface, wrapper } from './Finishes'
import { cityMaterial, leaves, shadowMaterial } from './Scenery'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { useMemo, useEffect, type DependencyList } from 'react'
export type V = [number, number, number]
export type Block = [number, number, number, number]
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const pi = Math.PI
// Bend and cup each palm blade once, then instance it like the other foliage.
const blade = new T.PlaneGeometry(1, 1, 4, 12)
const vertices = blade.attributes.position
for (let i = 0; i < vertices.count; i++) {
  const t = vertices.getY(i) + 0.5,
    u = vertices.getX(i)
  vertices.setZ(i, 0.95 * t * t - 0.67 * t + 0.39 * u * u)
}
blade.computeVertexNormals()
const top = new T.Shape()
top.moveTo(-0.65, -0.325)
top.lineTo(0.65, -0.325)
top.lineTo(0.65, 0.325)
top.lineTo(-0.65, 0.325)
top.closePath()
const cutout = new T.Path()
cutout.absellipse(0, -0.042, 0.289, 0.192, 0, 2 * pi, true, 0)
top.holes.push(cutout)
const vanityTop = new T.ExtrudeGeometry(top, { depth: 0.05, bevelEnabled: false, curveSegments: 24 })
vanityTop.rotateX(-pi / 2)
const basin = new T.LatheGeometry(
  [
    [0, -0.135],
    [0.15, -0.128],
    [0.23, -0.104],
    [0.273, -0.078],
    [0.296, -0.037],
    [0.3, 0],
  ]
    .reverse()
    .map(([x, y]) => new T.Vector2(x, y)),
  48,
)
const geo = {
  ...streetForms,
  body,
  cabin,
  fairing,
  arcSeat: arcSeat(false),
  arcBack: arcSeat(true),
  beanbag: floorCushion(),
  vanityTop,
  basin,
  blade,
  box: new T.BoxGeometry(),
  cushion: new RoundedBoxGeometry(1, 1, 1, 1, 0.16),
  bevel: new RoundedBoxGeometry(1, 1, 1, 1, 0.046),
  orb: new T.SphereGeometry(0.5, 12, 8),
  leaf: new T.IcosahedronGeometry(0.5, 0),
  polishedPost: new T.CylinderGeometry(0.5, 0.5, 1, 32),
  pin: new T.CylinderGeometry(0.5, 0.5, 1, 7),
  bead: new T.SphereGeometry(0.5, 7, 4),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new T.CylinderGeometry(0.26, 0.5, 1, 16),
  ring: new T.TorusGeometry(0.45, 0.05, 5, 24),
  plane: new T.PlaneGeometry(),
}
const mats = new Map<string, T.Material>()
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const m = new T.CanvasTexture(el)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  m.wrapS = m.wrapT = T.RepeatWrapping
  return m
}
const lightMats = new Set<T.MeshBasicMaterial>()
export function nightLights(t: number) {
  twilight.value = t
  for (const m of lightMats) m.color.copy(m.userData.base).multiplyScalar(1.32 + 2.5 * t)
}
function material(k: string) {
  if (mats.has(k)) return mats.get(k)!
  let m: T.Material
  if (k === 'grove') m = grove()
  else if (k === 'stay') {
    m = stayMaterial()
  } else if (['asphalt', 'pavers', 'field'].includes(k)) m = siteMaterial(k)
  else if (k === 'mesh' || k === 'fabric') m = fabric(k === 'mesh')
  else if (k === 'wake') {
    const r = random(211)
    const map = paint(128, 256, (c) => {
      for (let i = 0; i < 6100; i++) {
        const t = r(),
          side = r() > 0.5 ? 1 : -1
        const x = 64 + side * (14 + t * 43) + (r() - 0.5) * (t * 21 + 5)
        c.fillStyle = 'rgba(206,224,220,' + (1 - t) * r() * 0.6 + ')'
        c.fillRect(x, 256 * t, 1 + r() * 4, 2 + r() * 5)
        c.fillRect(64 + (r() - 0.5) * (16 + t * 15), 256 * t, 1, 3)
      }
    })
    m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0.75 })
  } else if (k === 'gilt') {
    const gilded = new T.MeshStandardMaterial({
      roughness: 0.33,
      metalness: 0.52,
      emissive: '#ffb146',
      emissiveIntensity: 1.32,
    })
    m = gilded
  } else if (k.startsWith('shopWindow')) {
    const r = random(893 + Number(k.at(-1)))
    const map = paint(128, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512)
      for (const [stop, tone] of [
        [0, '#5a4a41'],
        [0.29, '#e5bc83'],
        [0.47, '#756455'],
        [0.75, '#4b3931'],
        [0.9, '#997453'],
        [1, '#42382f'],
      ] as const)
        g.addColorStop(stop, tone)
      c.fillStyle = g
      c.fillRect(0, 0, 128, 512)
      for (let j = 0; j < 5; j++) {
        const y = 32 + j * 22
        c.fillStyle = '#fff9d0'
        c.fillRect(r() * 105, y, 17, 4)
      }
      for (let j = 0; j < 4; j++) {
        const y = 289 + j * 33
        for (let x = 0; x < 128; x += 7) {
          c.fillStyle = ['#382c23', '#cb9a66', '#efcfac', '#707e76'][Math.floor(r() * 4)]
          c.fillRect(x, y, 6, -r() * 29)
        }
        c.fillStyle = '#ffdba4'
        c.fillRect(0, y, 128, 4)
      }
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#16333870'
        c.fillRect(r() * 117, 0, r() * 36, 512)
      }
    })
    m = new T.MeshBasicMaterial({ map, color: new T.Color().setScalar(0.78 + r() * 1.8) })
  } else if (k === 'goldWash') {
    const map = paint(128, 512, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 512)
      for (const [t, v] of [
        [0, '#fff9cd'],
        [0.1, '#f2ca92'],
        [0.34, '#b69a77'],
        [0.55, '#73604c'],
        [0.86, '#ffcd81'],
        [1, '#fff3ce'],
      ] as const)
        g.addColorStop(t, v)
      c.fillStyle = g
      c.fillRect(0, 0, 128, 512)
      // Each strip light ends inside the surround. The bronze returns
      // occlude its spill, especially toward the ends of the screen.
      const shade = c.createLinearGradient(0, 0, 128, 0)
      for (const x of [0, 0.09, 0.31, 0.52, 0.72, 0.93, 1]) {
        shade.addColorStop(x, 'rgba(19,15,13,' + (0.05 + 0.78 * (Math.abs(x - 0.5) * 2) ** 2.47) + ')')
      }
      c.fillStyle = shade
      c.fillRect(0, 0, 128, 512)
    })
    m = new T.MeshBasicMaterial({ map, color: new T.Color().setScalar(1.48) })
  } else if (k === 'botanical') {
    const map = paint(64, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 64, 0)
      g.addColorStop(0, '#89867b')
      g.addColorStop(0.47, '#d6d8ca')
      g.addColorStop(0.51, '#fffde8')
      g.addColorStop(0.55, '#b8b8ae')
      g.addColorStop(1, '#868379')
      c.fillStyle = g
      c.beginPath()
      c.ellipse(32, 128, 31, 127, 0, 0, Math.PI * 2)
      c.fill()
    })
    m = new T.MeshStandardMaterial({ map, roughness: 0.49, alphaTest: 0.35, side: T.DoubleSide })
  } else if (k.startsWith('skyline')) m = cityMaterial(k)
  else if (k === 'canopy' || k === 'frond') m = leaves(k)
  else if (k.startsWith('retail:')) m = retailGraphics(k)
  else if (k.startsWith('snack')) m = wrapper(Number(k.slice(5)))
  else if (k === 'shade') m = shadowMaterial()
  else if (k === 'welcome') {
    const map = paint(1024, 576, (c) => {
      const gradient = c.createLinearGradient(0, 0, 1024, 0)
      gradient.addColorStop(0, '#09284d')
      gradient.addColorStop(1, '#057fba')
      c.fillStyle = gradient
      c.fillRect(0, 0, 1024, 576)
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = '#70eaff60'
        c.lineWidth = 2
        c.beginPath()
        c.ellipse(956, 545, 334 + i * 12, 110 + i * 8, -0.61, 0, pi * 2)
        c.stroke()
      }
      c.fillStyle = 'white'
      c.font = 'bold 29px Arial'
      c.fillText('T H E   H A L L M A R K', 63, 90)
      c.font = 'bold 82px Arial'
      c.fillText('Welcome to', 63, 256)
      c.fillText('Thủ Thiêm', 63, 350)
      c.font = '31px Arial'
      c.fillText('Ho Chi Minh City     /     Vietnam', 63, 493)
    })
    m = new T.MeshBasicMaterial({ map })
  } else if (k === 'standby') {
    m = new T.MeshStandardMaterial({ color: '#192631', metalness: 0.59, roughness: 0.235 })
  } else if (k === 'monitor') {
    const tex = paint(512, 288, (c) => {
      c.fillStyle = '#203b53'
      c.fillRect(0, 0, 512, 288)
      c.fillStyle = '#0f263c'
      c.fillRect(0, 0, 103, 288)
      c.fillStyle = '#e8cf95'
      c.font = 'bold 12px Arial'
      c.fillText('HALLMARK', 14, 23)
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i === 0 ? '#7ad5d6' : '#507485'
        c.fillRect(14, 50 + i * 25, 62, 4)
      }
      c.fillStyle = '#efedea'
      c.font = 'bold 15px Arial'
      c.fillText('Portfolio overview', 125, 28)
      for (let i = 0; i < 12; i++) {
        const h = 26 + Math.sin(i * 0.5) * 19 + 4 * i
        c.fillStyle = i === 11 ? '#ecc890' : '#75c4c5'
        c.fillRect(128 + 29 * i, 143 - h, 19, h)
      }
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#60819a'
        c.fillRect(128, 173 + i * 21, 312 - (i % 3) * 46, 5)
      }
    })
    m = new T.MeshBasicMaterial({ map: tex })
  } else if (k === 'document' || k === 'design' || k === 'code') {
    const tex = paint(512, 288, (c) => {
      const r = random(13),
        night = k === 'code'
      c.fillStyle = night ? '#1d2735' : '#cbd5dc'
      c.fillRect(0, 0, 512, 288)
      c.fillStyle = night ? '#161f2a' : '#446685'
      c.fillRect(0, 0, 512, 16)
      c.fillStyle = '#223143'
      c.fillRect(0, 0, 82, 288)
      for (let j = 0; j < 15; j++) {
        c.fillStyle = '#567191'
        c.fillRect(9, 22 + j * 11, 22 + 48 * r(), 4)
      }
      if (k === 'design') {
        c.fillStyle = '#eee7db'
        c.fillRect(110, 37, 360, 232)
        c.fillStyle = '#223132'
        c.font = 'bold 16px Arial'
        c.fillText('Space planning', 134, 68)
        for (let j = 0; j < 8; j++) {
          c.strokeStyle = '#79756f'
          c.strokeRect(135 + (j % 4) * 74, 92 + Math.floor(j / 4) * 72, 74, 72)
          for (let k = 0; k < 3; k++) {
            c.fillStyle = '#acb2a2'
            c.fillRect(140 + (j % 4) * 74 + k * 22, 98 + Math.floor(j / 4) * 72, 18, 34)
          }
        }
      } else {
        if (!night) {
          c.fillStyle = '#f4f5f5'
          c.fillRect(160, 30, 230, 258)
        }
        for (let j = 0; j < 27; j++) {
          c.fillStyle = night ? ['#b6bcc4', '#95cab8', '#e1b692'][j % 3] : '#818d95'
          c.fillRect(night ? 108 + (j % 5) * 13 : 182, 49 + j * 9, 67 + r() * 107, night ? 3 : 2)
        }
      }
    })
    m = new T.MeshBasicMaterial({ map: tex })
  } else if (k.startsWith('sign|')) {
    const [, title, bg, ink] = k.split('|')
    const tex = paint(512, 128, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = ink
      c.font = bg === 'transparent' ? 'bold 88px Arial, sans-serif' : 'bold 76px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(title, 256, 69, 478)
    })
    m = new T.MeshBasicMaterial({
      map: tex,
      side: T.DoubleSide,
      toneMapped: false,
      alphaTest: bg === 'transparent' ? 0.19 : 0,
    })
  } else if (k.startsWith('lit')) {
    const l = new T.MeshBasicMaterial({ color: k.slice(3) })
    l.userData.base = l.color.clone()
    lightMats.add(l)
    m = l
  } else if (k === 'chrome')
    m = new T.MeshStandardMaterial({ metalness: 0.965, roughness: 0.166, envMapIntensity: 1.51 })
  else if (k === 'metered') m = new T.MeshBasicMaterial()
  else if (k === 'endGlass') m = endGlass()
  else if (k === 'shopGlass') m = shopGlass()
  else if (k === 'glass' || k === 'frost')
    m = new T.MeshStandardMaterial({
      color: k === 'glass' ? 0xdbf0ee : 0xdff6ff,
      roughness: 0.12,
      metalness: 0.22,
      opacity: k === 'glass' ? 0.106 : 0.6,
      transparent: true,
      depthWrite: false,
    })
  else if (
    [
      'foil',
      'screed',
      'travertine',
      'breccia',
      'marble',
      'carpet',
      'tile',
      'wood',
      'stone',
      'steel',
    ].includes(k)
  ) {
    const tex = surface(k)
    const relief = tex.clone()
    relief.colorSpace = T.NoColorSpace
    relief.needsUpdate = true
    const normal = paint(512, 512, (c) => {
      const src = (tex.image as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 512, 512).data
      const target = c.createImageData(512, 512)
      for (let i = 0; i < src.length; i += 4) {
        target.data[i] = 128 + (src[i] - src[(i + 4) % src.length]) * 0.38
        target.data[i + 1] = 128 + (src[i] - src[(i + 2048) % src.length]) * 0.38
        target.data[i + 2] = 255
        target.data[i + 3] = 255
      }
      c.putImageData(target, 0, 0)
    })
    normal.colorSpace = T.NoColorSpace
    m = new T.MeshStandardMaterial({
      map: tex,
      roughnessMap: relief,
      normalMap: normal,
      normalScale: k === 'foil' ? new T.Vector2(4.1, 3.68) : new T.Vector2(0.82, 0.82),
      metalnessMap: relief,
      roughness:
        k === 'foil'
          ? 0.235
          : k === 'travertine'
            ? 0.185
            : k === 'breccia'
              ? 0.38
              : k === 'steel'
                ? 0.32
                : k === 'marble'
                  ? 0.17
                  : k === 'wood'
                    ? 0.4
                    : 0.92,
      metalness: k === 'foil' ? 0.93 : k === 'steel' ? 0.81 : k === 'marble' ? 0.24 : 0.03,
    })
  } else if (k === 'matte' || k === 'leaf') m = new T.MeshLambertMaterial({ flatShading: k === 'leaf' })
  else
    m = new T.MeshStandardMaterial({
      roughness: k === 'metal' ? 0.26 : k === 'shiny' ? 0.17 : 0.8,
      metalness: k === 'metal' ? 0.76 : k === 'shiny' ? 0.44 : 0,
      flatShading: k === 'leaf',
    })
  if (
    (m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial) &&
    !k.startsWith('skyline') &&
    !m.userData.groundShader &&
    k !== 'streets' &&
    k !== 'stay'
  ) {
    m.userData.room = true
    addIndoorLighting(m)
  }
  mats.set(k, m)
  return m
}
type Shape = keyof typeof geo
type Batch = { shape: Shape; key: string; matrices: T.Matrix4[]; colors: T.Color[] }
export class Draw {
  batches = new Map<string, Batch>()
  blocks: Block[] = []
  transform = new T.Matrix4()
  at(x: number, y: number, z: number, angle: number, draw: () => void) {
    const old = this.transform
    this.transform = old.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z))
    draw()
    this.transform = old
  }
  shape(shape: Shape, pos: V, size: V, col: string, kind = 'matte', rot: V = [0, 0, 0], solid = false) {
    const tiny = Math.max(...size) < 0.24
    if (shape === 'tube' && Math.max(size[0], size[2]) < 0.086) shape = 'pin'
    if (shape === 'orb' && tiny) shape = 'bead'
    const key =
      kind + shape + (tiny ? 'detail' : Math.abs(pos[0]) > 100 || Math.abs(pos[2]) > 100 ? 'far' : '')
    if (!this.batches.has(key)) this.batches.set(key, { shape, key: kind, matrices: [], colors: [] })
    const b = this.batches.get(key)!
    const m = new T.Matrix4()
      .compose(
        new T.Vector3(...pos),
        new T.Quaternion().setFromEuler(new T.Euler(...rot)),
        new T.Vector3(...size),
      )
      .premultiply(this.transform)
    b.matrices.push(m)
    b.colors.push(new T.Color(col))
    if (solid) {
      const box = new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5)).applyMatrix4(m)
      this.blocks.push([box.min.x, box.min.z, box.max.x, box.max.z])
    }
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    kind = 'matte',
    solid = false,
    angle = 0,
  ) {
    this.shape('box', [x, y, z], [w, h, d], col, kind, [0, angle, 0], solid)
  }
  wall(x: number, y: number, z: number, w: number, h: number, d: number, col = '#eadfd0', kind = 'matte') {
    this.box(x, y, z, w, h, d, col, kind, true)
  }
  cyl(x: number, y: number, z: number, r: number, h: number, col: string, k = 'matte', solid = false) {
    this.shape('tube', [x, y, z], [r * 2, h, r * 2], col, k, [0, 0, 0], solid)
  }
  orb(x: number, y: number, z: number, w: number, h: number, d: number, col: string, k = 'matte') {
    this.shape('orb', [x, y, z], [w, h, d], col, k)
  }
  beam(a: V, b: V, r: number, c: string, k = 'metal') {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      center = from.clone().lerp(to, 0.5),
      q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()),
      e = new T.Euler().setFromQuaternion(q)
    this.shape('tube', center.toArray(), [r * 2, to.distanceTo(from), r * 2], c, k, [e.x, e.y, e.z])
  }
  soft(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    k = 'fabric',
    tilt = 0,
  ) {
    this.shape('cushion', [x, y, z], [w, h, d], c, k, [tilt, 0, 0])
  }
  shade(x: number, y: number, z: number, w: number, d: number) {
    this.shape('plane', [x, y + 0.009, z], [w, d, 1], 'white', 'shade', [-pi / 2, 0, 0])
  }
  sign(
    t: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = '#162534',
    ink = '#fce7bd',
    angle = 0,
  ) {
    this.shape('plane', [x, y, z], [w, h, 1], 'white', 'sign|' + t + '|' + bg + '|' + ink, [0, angle, 0])
  }
  build() {
    const group = new T.Group()
    group.userData.blocks = this.blocks
    for (const [key, b] of this.batches) {
      const mesh = new T.InstancedMesh(geo[b.shape], material(b.key), b.colors.length)
      b.matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, b.colors[i])
      })
      mesh.castShadow =
        b.key !== 'grove' &&
        b.key !== 'glass' &&
        b.key !== 'frost' &&
        !key.endsWith('detail') &&
        !b.key.startsWith('skyline') &&
        !key.endsWith('far') &&
        !mesh.material.transparent &&
        !(mesh.material instanceof T.MeshBasicMaterial)
      if (b.key === 'grove') {
        mesh.castShadow = true
        mesh.customDepthMaterial = groveDepth()
      }
      mesh.receiveShadow = true
      if (b.key === 'shade') mesh.raycast = () => {}
      if (key.endsWith('detail')) {
        mesh.computeBoundingSphere()
        mesh.userData.detail = true
      }
      group.add(mesh)
    }
    return group
  }
}
export function Model({
  make,
  deps = [],
  y = 0,
  reflect = false,
  facingR12 = false,
}: {
  reflect?: boolean
  facingR12?: boolean
  make: (d: Draw) => void
  deps?: DependencyList
  y?: number
}) {
  const group = useMemo(() => {
    const d = new Draw()
    make(d)
    const built = d.build()
    for (const obj of built.children) {
      if (reflect) obj.layers.enable(6)
      if (facingR12) obj.layers.enable(7)
    }
    return built
  }, deps)
  const sphere = useMemo(() => new T.Sphere(), [])
  useFrame(({ camera }) => {
    for (const obj of group.children) {
      if (!obj.userData.detail) continue
      const mesh = obj as T.InstancedMesh
      sphere.copy(mesh.boundingSphere!).applyMatrix4(mesh.matrixWorld)
      mesh.visible = sphere.distanceToPoint(camera.position) < 65
    }
  })
  useEffect(
    () => () => {
      group.children.forEach((o) => (o as T.InstancedMesh).dispose())
    },
    [group],
  )
  return <primitive object={group} position-y={y} />
}
