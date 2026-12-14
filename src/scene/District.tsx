import { useMemo } from 'react'
import * as T from 'three'
import { maps } from './Atmosphere'
import site from './saigon.json'
import local from './mapped.json'
import { paint, random, pi } from './kit'

// Derived from OpenStreetMap via OpenFreeMap. Coordinates are metres relative to
// The Hallmark. +X points along the bridge to District 1, +Z towards The METT.
const extent = 4500
function ground() {
  const r = random(401)
  return paint(4096, 4096, (c) => {
    c.translate(2048, 2048)
    c.scale(4096 / extent, 4096 / extent)
    const path = (row: number[], start = 0) => {
      c.moveTo(row[start], row[start + 1])
      for (let i = start + 2; i < row.length; i += 2) c.lineTo(row[i], row[i + 1])
    }
    const parcel = (rows: number[][]) => {
      c.beginPath()
      for (const row of rows) {
        path(row)
        c.closePath()
      }
    }
    // Cut the river, canals and lake out of the ground. All water is shaded by
    // one animated surface below it, including the two bends of the Sài Gòn.
    c.beginPath()
    for (const area of site.land)
      for (const ring of area) {
        path(ring)
        c.closePath()
      }
    c.strokeStyle = '#a9a287'
    c.lineWidth = 4
    c.stroke()
    c.clip('evenodd')
    c.fillStyle = '#656d40'
    c.fillRect(-2250, -2250, 4500, 4500)
    c.fillStyle = '#78756e'
    c.beginPath()
    path([480, -1700, 2100, -2000, 2200, 1600, 740, 1200, 415, 280])
    c.fill()
    for (const zone of site.green) {
      parcel(zone)
      c.fillStyle = r() < 0.37 ? '#677d42' : '#648052'
      c.fill('evenodd')
    }
    const surface: Record<string, string> = {
      grass: '#506939',
      garden: '#62733f',
      park: '#4b6438',
      pitch: '#758651',
      brownfield: '#414e32',
      recreation_ground: '#566737',
      fairground: '#a3937d',
      construction: '#79725e',
      reedbed: '#294935',
      pond: '#142535',
    }
    for (const wet of [false, true])
      for (const area of local.areas) {
        if (wet !== ['pond', 'reedbed'].includes(area.kind)) continue
        c.beginPath()
        path(area.ring.flat())
        c.closePath()
        c.fillStyle = surface[area.kind]
        c.fill()
        if (wet) {
          c.strokeStyle = '#394a29'
          c.lineWidth = 2.45
          c.stroke()
        }
      }
    for (let i = 0; i < 34500; i++) {
      c.fillStyle = ['#31492316', '#d0c48917', '#41473d15', '#b3a4761a'][i % 4]
      c.beginPath()
      c.arc(r() * 3300 - 1650, r() * 3300 - 1650, r() * 15, 0, 2 * pi)
      c.fill()
    }
    // Unqualified footprints have no vertical extrusion.
    for (const outline of site.footprints) {
      c.beginPath()
      path(outline)
      c.closePath()
      c.fillStyle = '#a09b91'
      c.fill()
      c.lineWidth = 1.2
      c.strokeStyle = '#69685e'
      c.stroke()
    }
    c.lineJoin = 'round'
    c.lineCap = 'round'
    // Keep unfinished approaches visibly unpaved.
    for (const row of site.earthworks) {
      c.beginPath()
      path(row, 1)
      c.lineWidth = row[0] + 3
      c.strokeStyle = '#aa9173'
      c.stroke()
    }
    for (const curb of [true, false])
      for (const row of site.roads) {
        c.beginPath()
        path(row, 1)
        c.lineWidth = row[0] + (curb ? 4 : 0)
        c.strokeStyle = curb ? '#bbb7ab' : row[0] < 4 ? '#c8bdab' : '#505457'
        c.stroke()
      }
    for (const row of site.buildings) {
      c.beginPath()
      path(row, 1)
      c.closePath()
      c.fillStyle = '#20252970'
      c.fill()
      c.strokeStyle = '#3a3c365c'
      c.lineWidth = 6
      c.stroke()
    }
  })
}

type Point = [number, number]
const circle = (x: number, z: number, w: number, d: number, angle: number, count = 32): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const u = Math.cos((i * pi * 2) / count) * w,
      v = Math.sin((i * pi * 2) / count) * d
    return [x + u * Math.cos(angle) - v * Math.sin(angle), z + v * Math.cos(angle) + u * Math.sin(angle)]
  })
const block = (x: number, z: number, w: number, d: number, angle = 0, bevel = 0): Point[] => {
  const a = w / 2,
    b = d / 2,
    l = bevel
  const corners = l
    ? [
        [a - l, b],
        [-a + l, b],
        [-a, b - l],
        [-a, -b + l],
        [-a + l, -b],
        [a - l, -b],
        [a, -b + l],
        [a, b - l],
      ]
    : [
        [a, b],
        [-a, b],
        [-a, -b],
        [a, -b],
      ]
  return corners.map(([u, v]) => [
    x + u * Math.cos(angle) - v * Math.sin(angle),
    z + v * Math.cos(angle) + u * Math.sin(angle),
  ])
}
// One mesh for the whole distant district. The UV axis measures actual
// facade length, so no window is stretched to fill the bounding rectangle.
function district() {
  const pos: number[] = [],
    uv: number[] = [],
    style: number[] = [],
    index: number[] = []
  function rise(base: Point[], y: number, top: number, kind: number, seed: number, end = base) {
    let run = 0
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length
      const [x, z] = base[i],
        [a, b] = base[j],
        [u, v] = end[i],
        [s, t] = end[j]
      const len = Math.hypot(x - a, z - b)
      if (len < 0.01) continue
      const start = pos.length / 3
      pos.push(x, y, z, a, y, b, s, top, t, u, top, v)
      uv.push(run, y, run + len, y, run + len, top, run, top)
      run += len
      for (let k = 0; k < 4; k++) style.push(kind, seed, top)
      index.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    const start = pos.length / 3
    for (const [x, z] of end) {
      pos.push(x, top, z)
      uv.push(x, z)
      style.push(-1, seed, top)
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      end.map(([x, z]) => new T.Vector2(x, z)),
      [],
    ))
      index.push(start + a, start + b, start + c)
  }
  const r = random(78)
  for (const [h, ...xy] of site.buildings) {
    const footprint: Point[] = []
    for (let i = 0; i < xy.length; i += 2) footprint.push([xy[i], xy[i + 1]])
    const seed = r()
    const kind = h < 26 ? 0 : h > 100 && seed > 0.4 ? 2 : 1
    rise(footprint, -0.22, h, kind, seed)
  }
  // Bitexco. A narrow lotus bud with an offset, projecting circular helipad.
  const bud = (t: number) =>
    circle(
      580 + 9 * t,
      -1106,
      13 + 10 * Math.sin(pi * t) - 6 * t ** 6,
      19 + 11 * Math.sin(pi * t) - 10 * t ** 6,
      0.59,
    )
  for (let i = 0; i < 20; i++) rise(bud(i / 20), i * 13.125, (i + 1) * 13.125, 3, 0.72, bud((i + 1) / 20))
  rise(circle(566, -1096, 11, 11, 0), 182, 190.38, 4, 0.7, circle(561, -1094, 19, 19, 0))
  rise(circle(561, -1094, 20, 20, 0), 190.38, 191.38, 4, 0.7)
  // The Marina IFC tower has two tall glazed planes continuing past the roof.
  rise(block(797, 85, 39, 53, 0.25, 5), 0, 226, 2, 0.35)
  for (const side of [-1, 1]) rise(block(797 + side * 15, 85 + side * 4, 8, 55, 0.25, 1), 0, 240, 5, 0.37)
  rise(block(797, 85, 25, 40, 0.25, 4), 226, 235, 3, 0.22)
  // Landmark 81. Sky terraces step down from the central spire.
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const h = [
        [214, 315, 251],
        [357, 396.8, 330],
        [174, 270, 202],
      ][i + 1][j + 1]
      rise(block(168 + i * 19, 2050 + j * 19, 19.2, 19.2, 0, 1), 0, h, 5, 0.81 + 0.02 * i + 0.03 * j)
    }
  rise(block(168, 2050, 12, 12), 396.8, 430, 5, 0.82)
  rise(block(168, 2050, 6, 6), 430, 461.2, 5, 0.9)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('style', new T.Float32BufferAttribute(style, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
const vertex = `
attribute vec3 style; varying vec3 spec; varying vec2 p; varying vec3 n; varying vec3 world;
void main(){spec=style;p=uv;n=normal;world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const fragment = `
varying vec3 spec; varying vec2 p; varying vec3 n; varying vec3 world;
uniform float night; uniform vec3 airColor;
float hash(vec2 x){vec3 q=fract(vec3(x.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 float seed=spec.y;
 float kind=spec.x;
 vec3 normal=normalize(n);
 vec3 dir=normalize(cameraPosition-world);
 normal*=dot(dir,normal)<0.?-1.:1.;
 vec2 tile=p/vec2(kind>1.5?2.33:3.8,kind>1.5?4.1:3.35);
 vec2 f=fract(tile);vec2 aa=smoothstep(vec2(.18),vec2(.86),fwidth(tile));
 float pick=hash(floor(tile)+seed*124.);
 float row=hash(vec2(floor(tile.y),seed*97.));
 float sun=.32+.68*max(0.,dot(normal,normalize(vec3(-.71,.54,.31))));
 vec3 stone=mix(vec3(.34,.315,.261),vec3(.68,.68,.65),seed)*sun;
 vec3 glass=mix(vec3(.012,.049,.083),vec3(.24,.35,.45),.11+.64*abs(normal.z)+.16*row+.09*pick);
 glass*=mix(vec3(.85,1.,1.),vec3(1.34,1.12,.88),seed);
 float glazing=step(.13,f.x)*step(.27,f.y)*step(f.y,.89);
 if(kind>1.5)glazing=step(.038,f.x)*step(.06,f.y);
 glazing=mix(glazing,kind>1.5?.91:.54,max(aa.x,aa.y));
 vec3 ray=reflect(-dir,normal);
 float glow=smoothstep(-.1,.33,ray.y+seed*.14);
 glass*=.38+.49*glow;
 glass+=vec3(.142,.072,.02)*glow*pow(abs(ray.x),8.);
 float slit=smoothstep(.39,.46,abs(f.x-.5));
 float slab=smoothstep(.295,.46,abs(f.y-.5));
 slit=mix(slit,.15,aa.x);slab=mix(slab,.25,aa.y);
 vec3 col=mix(stone,glass,glazing);
 if(kind>1.5)col=glass*(1.-slit*.43-slab*.28)+.036*step(.93,f.x);
 if(kind==5.)col*=.70+.29*smoothstep(.42,.58,fract(p.x*.127));
 if(kind==2.||kind==5.){
   float rib=abs(fract(tile.x*.5)-.5);
   col*=.74+.33*smoothstep(.02,.09,rib);
   col+=vec3(.048,.059,.074)*smoothstep(.46,.5,rib);
   col*=.87+.34*world.y/max(1.,spec.z);
 }
 if(kind==0.||kind==1.)col*=.58+.49*row+.25*pick;
 if(kind==1.)col+=vec3(.16,.125,.086)*step(.85,f.y);
 if(kind==3.)col+=vec3(.12,.16,.19)*step(.89,f.y);
 if(kind==4.||kind<0.)col=stone;
 float group=hash(vec2(floor(tile.x*.125),floor(tile.y)+seed*187.));
 float on=step(.78,group*.51+row*.19+pick*.30)*glazing;
 if(kind<1.5)on=step(.86,pick)*glazing;
 vec3 light=mix(vec3(.99,.41,.094),vec3(.42,.65,.83),row)*on*(.23+.88*smoothstep(.41,.88,f.y));
 if(kind>1.5)light+=vec3(.015,.026,.038)*(.4+glow)*(1.-slab*.55);
 if(kind<0.||kind==4.)light=vec3(0.);
 if(kind==5.)light+=vec3(1.,.54,.25)*step(.943,fract(p.x/9.5))*.49;
 if(kind>1.5&&abs(spec.z-world.y)<.78)light+=vec3(.88,.74,.53);
 light*=1.-max(aa.x,aa.y)*.42;col*=.54+.46*smoothstep(0.,55.,world.y);
 col=mix(col,col*.164+light*.74,night);
 float dist=length(cameraPosition-world);
 // Gently retain contrast in the distant Landmark 81 cluster.
 if(world.z>1850.)dist*=.71;
 col=mix(col,airColor,1.-exp(-dist*dist*mix(.000000158,.00000012,night)));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
let terrainMap: T.CanvasTexture | undefined
export function District({ night, fog }: { night: number; fog: T.Color }) {
  const map = useMemo(() => (terrainMap ??= ground()), [])
  const detail = useMemo(
    () =>
      paint(256, 256, (c) => {
        const r = random(1294)
        const image = c.createImageData(256, 256)
        for (let i = 0; i < image.data.length; i += 4) {
          image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.round(255 * r())
          image.data[i + 3] = 255
        }
        c.putImageData(image, 0, 0)
      }),
    [],
  )
  const surface = useMemo(() => {
    detail.colorSpace = T.NoColorSpace
    const m = new T.MeshLambertMaterial({ map, alphaTest: 0.51 })
    m.onBeforeCompile = (s) => {
      s.uniforms.turf = { value: maps.grass }
      s.uniforms.dirt = { value: maps.earth }
      s.uniforms.grain = { value: detail }
      s.fragmentShader =
        'uniform sampler2D grain,turf,dirt;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
     #include <map_fragment>
     vec2 meters=vMapUv*4500.;
     float broad=texture2D(grain,meters/2360.).r;
     float mid=texture2D(grain,meters/520.).r;
     float grass=smoothstep(.008,.034,diffuseColor.g-diffuseColor.b);
     float fine=texture2D(grain,meters/80.).r;
     float modulation=mid*.42+broad*.42+.16*fine;
     diffuseColor.rgb*=1.+(.16+grass*.88)*(modulation-.5);
     vec3 meadow=texture2D(turf,meters*.022).rgb;
     vec3 soil=texture2D(dirt,meters*.0058).rgb;
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.81,.72)+(meadow*vec3(.32,.35,.47)+soil*.29)*(.27+modulation*.49),grass);
     float cleared=smoothstep(.46,.72,modulation+.08*soil.r);
     diffuseColor.rgb=mix(diffuseColor.rgb,soil*.74+vec3(.041,.04,.022),grass*cleared*.32);
    `,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #include <fog_fragment>
        #ifdef USE_FOG
        float fadeEdge = max(abs(vMapUv.x-.5),abs(vMapUv.y-.5));
        gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,smoothstep(.368,.487,fadeEdge));
        #endif
      `,
      )
    }
    m.userData.groundShader = m.onBeforeCompile
    return m
  }, [map, detail])
  const mesh = useMemo(district, [])
  const uniforms = useMemo(() => ({ night: { value: 0 }, airColor: { value: new T.Color() } }), [])
  uniforms.night.value = night
  uniforms.airColor.value.copy(fog)
  return (
    <>
      <mesh rotation-x={-pi / 2} position-y={-0.095} receiveShadow>
        <planeGeometry args={[extent, extent]} />
        <primitive object={surface} attach="material" />
      </mesh>
      <mesh
        geometry={mesh}
        ref={(m) => {
          m?.layers.enable(6)
        }}
      >
        <shaderMaterial
          side={T.DoubleSide}
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
        />
      </mesh>
    </>
  )
}
