import type { MarinaDate } from './Marina'
import secondary from './district-plan.json'
import { district } from './Skyline'
import skyline from './skyline.json'
import coverData from './cover.json'
import samples from './facade-samples.json'
import { skies, atmosphere } from './Atmosphere'
import shore from './waterfront.json'
import { useEffect, useMemo } from 'react'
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
    c.fillStyle = '#636646'
    c.fillRect(-2250, -2250, 4500, 4500)
    const cover = (rings: number[][], color: string) => {
      for (const poly of rings) {
        parcel([poly])
        c.fillStyle = color
        c.fill()
      }
    }
    cover(skyline.cover.urban, '#77746b')
    for (const zone of site.green) {
      parcel(zone)
      c.fillStyle = r() < 0.37 ? '#677d42' : '#648052'
      c.fill('evenodd')
    }
    cover(skyline.cover.forest, '#304a2c')
    cover(skyline.cover.scrub, '#405734')
    cover(skyline.cover.shrubbery, '#405734')
    cover(skyline.cover.wetland, '#344c33')
    cover(skyline.cover.flowerbed, '#6e8041')
    cover(skyline.cover.pond, '#304751')
    cover(skyline.cover.lake, '#274751')
    cover(skyline.cover.swimming_pool, '#448b8c')
    const surface: Record<string, string> = {
      grass: '#506939',
      garden: '#62733f',
      park: '#4b6438',
      pitch: '#758651',
      brownfield: '#414e32',
      recreation_ground: '#566737',
      fairground: '#a3937d',
      construction: '#79725e',
      greenfield: '#596a43',
      heath: '#455139',
      forest: '#283d26',
      reedbed: '#294935',
      pond: '#142535',
    }
    const plots: Record<string, string> = {
      residential: '#8e877e',
      commercial: '#84817c',
      industrial: '#7a7972',
      school: '#a09279',
      sports_centre: '#847a64',
      garden: '#476339',
      park: '#385432',
      grass: '#597446',
      pitch: '#518050',
      playground: '#ab8666',
      swimming_pool: '#59b1b5',
      parking: '#62605b',
      flowerbed: '#527042',
      scrub: '#364f34',
      fountain: '#567f9d',
      construction: '#918271',
      square: '#b6b1a1',
      brownfield: '#716855',
    }
    const areas = Object.values(secondary.surfaces)
    for (const large of [true, false])
      for (const { kind, ring } of areas) {
        if (
          large !==
          ['residential', 'commercial', 'industrial', 'school', 'sports_centre', 'park'].includes(kind)
        )
          continue
        parcel([ring])
        c.fillStyle = plots[kind]
        c.fill()
        if (kind === 'pitch' || kind === 'swimming_pool') {
          c.strokeStyle = '#dfdfcd'
          c.lineWidth = kind === 'pitch' ? 0.52 : 1.4
          c.stroke()
        }
      }
    for (const area of Object.values(shore.vegetation)) {
      c.beginPath()
      path(area.ring.flat())
      c.closePath()
      c.fillStyle = surface[area.kind]
      c.fill()
    }
    for (const wet of [false, true])
      for (const area of local.areas) {
        if (wet !== ['pond', 'reedbed'].includes(area.kind)) continue
        c.beginPath()
        path(area.ring.flat())
        c.closePath()
        c.fillStyle = surface[area.kind]
        c.fill()
      }
    // Tile-scale tonal variation. Batch each pigment into short paths so
    // software canvas implementations don't rasterise a city mask 34,500 times.
    for (const pigment of ['#31492316', '#d0c48917', '#41473d15', '#b3a4761a']) {
      c.fillStyle = pigment
      for (let n = 0; n < 8625; n += 192) {
        c.beginPath()
        for (let i = n; i < Math.min(n + 192, 8625); i++) {
          const x = r() * 3300 - 1650,
            z = r() * 3300 - 1650,
            radius = r() * 15
          c.moveTo(x + radius, z)
          c.arc(x, z, radius, 0, 2 * pi)
        }
        c.fill()
      }
    }
    // One reusable soft contact patch for all canopy observations.
    const stamp = document.createElement('canvas')
    stamp.width = stamp.height = 48
    const ctx = stamp.getContext('2d')!
    const shade = ctx.createRadialGradient(24, 24, 0, 24, 24, 24)
    shade.addColorStop(0, '#101d0cec')
    shade.addColorStop(0.56, '#182b13a3')
    shade.addColorStop(1, '#182b1300')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 48, 48)
    for (const [x, z, d, cap] of coverData.patches) {
      const w = Math.abs(d) * 0.86 * (cap ?? 1)
      c.drawImage(stamp, x - w, z - w, 2 * w, 2 * w)
    }
    for (const basin of coverData.basins) {
      parcel([basin.flat()])
      c.lineWidth = 2.94
      c.strokeStyle = '#193526'
      c.stroke()
      c.fillStyle = '#19353f'
      c.fill()
    }
    // Google Open Buildings v3. Keep the detections at grade, visually
    // distinct from OSM, with confidence retained in the first field.
    for (const row of Object.values(secondary.detected)) {
      c.beginPath()
      path(row, 1)
      c.closePath()
      c.fillStyle = '#858e8d'
      c.fill()
      c.lineWidth = 0.94
      c.strokeStyle = '#535e62'
      c.stroke()
    }
    // Unqualified footprints have no vertical extrusion.
    for (const outline of [...site.footprints, ...Object.values(secondary.flat)]) {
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
      for (const row of [...site.roads, ...Object.values(secondary.paths)]) {
        c.beginPath()
        path(row, 1)
        c.lineWidth = row[0] + (curb ? (row[0] < 4 ? 0.6 : 2.05) : 0)
        c.strokeStyle = curb ? '#918e80' : row[0] < 4 ? '#aba699' : '#4c5051'
        c.stroke()
      }
    for (const row of [
      ...site.buildings,
      ...Object.values(secondary.extra).map((w) => [0, ...w.outline]),
    ]) {
      c.beginPath()
      path(row, 1)
      c.closePath()
      c.fillStyle = '#20252970'
      c.fill()
      c.strokeStyle = '#3a3c365c'
      c.lineWidth = 6
      c.stroke()
    }
    // Punch out all river/canal/lake voids once, after rasterising the
    // streets. Inner rings in the land polygons are islands or water.
    c.beginPath()
    for (const area of site.land)
      for (const ring of area) {
        path(ring)
        c.closePath()
      }
    c.strokeStyle = '#786e58'
    c.lineWidth = 1.4
    c.stroke()
    c.globalCompositeOperation = 'destination-in'
    c.fillStyle = '#fff'
    c.fill('evenodd')
    c.globalCompositeOperation = 'source-over'
  })
}

const vertex = `
attribute vec2 edgeDistance; varying vec2 ends; attribute vec4 facade; varying vec4 finish; attribute vec3 style; varying vec3 spec; varying vec2 p; varying vec3 n; varying vec3 world;
void main(){ends=edgeDistance;finish=facade;spec=style;p=uv;n=normal;world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const fragment = `
${atmosphere}
varying vec4 finish; varying vec2 ends;
varying vec3 spec; varying vec2 p; varying vec3 n; varying vec3 world;
uniform float night,blue; uniform vec3 airColor;
uniform vec3 twilightPearl,twilightMarina,twilightLandmark;
float hash(vec2 x){vec3 q=fract(vec3(x.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float band(float u,float a,float b,float w){
 float t=max(.0001,w);
 float v=clamp((u-a)/t+.5,0.,1.)-clamp((u-b)/t+.5,0.,1.);
 return mix(v,b-a,smoothstep(.35,1.,w));
}
void main(){
 float end=min(ends.x,ends.y);
 float span=ends.x+ends.y;
 float seed=spec.y;
 float kind=floor(spec.x+.5);
 vec3 normal=normalize(n);
 vec3 dir=normalize(cameraPosition-world);
 normal*=dot(dir,normal)<0.?-1.:1.;
 bool aqua=kind==9.,river=kind==10.,sunwah=kind==11.;
 bool homes=kind==6.||aqua||sunwah||river;
 bool landmark=kind==5.||kind==8.||kind==14.;
 vec2 tile=p/vec2(kind==13.?2.7:homes?(aqua?3.02:3.48):(kind>1.5?1.68:3.67),finish.w);
 vec2 f=fract(tile), footprint=abs(fwidth(tile));
 float fade=smoothstep(.40,1.13,max(footprint.x,footprint.y));
 float pick=hash(floor(tile)+seed*124.);
 float row=hash(vec2(floor(tile.y),seed*97.));
 float suite=hash(vec2(floor(tile.x*.33),floor(tile.y)+seed*187.));
 float sun=.34+.66*max(0.,dot(normal,normalize(vec3(-.71,.54,.31))));
 vec3 stone=mix(vec3(.24,.22,.199),vec3(.65,.64,.59),seed)*sun;
 vec3 ray=reflect(-dir,normal);
 vec3 reflected=skyLight(ray,night*.63,night*.82);
 float glow=smoothstep(-.21,.34,ray.y+seed*.16);
 float mullion=1.-band(f.x,.041,.96,footprint.x);
 float spandrel=1.-band(f.y,.18,.94,footprint.y);
 float opening=band(f.y,.238,.936,footprint.y)*band(f.x,.075,.947,footprint.x);
 float louvre=band(f.y,.872,.965,footprint.y);
 float crown=smoothstep(spec.z-1.25,spec.z-.26,world.y);
 float height=smoothstep(0.,max(1.,abs(spec.z)),world.y);
 float facing=abs(dot(normal,dir));
 float side=.29+.51*abs(normal.z)+.20*sun;
 float edgeSize=clamp(fwidth(ends.x)*.52,.07,1.27);
 float wallEdge=1.-smoothstep(.68-edgeSize,.87+edgeSize,end);
 float returnWall=1.-smoothstep(1.38,2.63,span);
 float wing=smoothstep(1.41,4.9,span);
 float axis=mod(ends.x,13.7);
 float pier=1.-smoothstep(.65-edgeSize,.93+edgeSize,abs(axis-6.85));
 float modulation=mix(.65+.21*pick+.26*row,.886,fade);
 vec3 glass=(finish.rgb*(.134+.48*side)+.12*reflected*finish.rgb)*modulation;
 glass*=.67+.29*glow+.24*(1.-facing);
 glass+=vec3(.035,.014,.005)*glow*pow(abs(ray.x),9.);
 vec3 col=mix(stone,glass,opening);
 vec3 dark=vec3(.010,.018,.029);
 vec3 light=vec3(0.);
 float skylineLight=smoothstep(0.,45.,world.y);
 if(kind<=1.){
   col=mix(stone*.63,glass,opening)*(.8+.2*row);
   if(kind==1.)col+=vec3(.16,.125,.086)*louvre;
   dark=col*.134+vec3(.006,.005,.008);
   light=vec3(.32,.21,.092)*step(.916,pick)*opening;
 } else {
   col=glass*(1.-mullion*.48-spandrel*.42);
   col+=vec3(.056,.060,.074)*mullion;
   col*=.81+.23*height;
   light=mix(vec3(.85,.44,.18),vec3(.6,.75,.89),row)*step(.831,suite*.61+row*.28+pick*.11)*opening;
   dark=vec3(.003,.009,.011)+col*.138+.016*reflected;
 }
 if(kind==3.){
   col=glass*1.36*(1.-mullion*.23-spandrel*.36);
   col+=vec3(.10,.11,.12)*louvre;
   dark=mix(vec3(.004,.015,.015),col*.22,.65)+vec3(.017,.015,.011)*louvre;
   light+=vec3(.84,.48,.19)*opening*step(.915,row)*(.19+.54*suite);
 }
 if(kind==7.){
   col=glass*(1.-.26*spandrel-.39*mullion)*.84+.048*mullion;
   float storey=band(fract(tile.y/3.),.089,.857,footprint.y/3.);
   col*=.64+.36*storey;
   dark=twilightMarina*(.68+.20*side+.32*storey+.28*mullion);
   light*=.62;
   light+=vec3(.22,.48,.66)*band(fract(p.x/12.),.91,.95,footprint.x/7.);
 }
 if(homes){
   float pair=fract(tile.x*.5);
   float column=1.-band(pair,.068,.939,footprint.x*.5);
   float post=1.-band(f.x,.064,.927,footprint.x);
   float rail=band(f.y,.105,.388,footprint.y);
   float strip=band(f.y,.33,.386,footprint.y);
   float unit=hash(vec2(floor(tile.x*.18),seed*91.7));
   float recess=band(fract(tile.x*.25),.08,.65,footprint.x*.25);
   float sill=band(f.y,.015,.124,footprint.y);
   float lightEdge=min(1.,louvre+.48*sill+.8*strip);
   vec3 finishColor=finish.rgb;
   vec3 wall=vec3(.7,.69,.636);
   if(aqua)wall=vec3(.152,.22,.244);
   if(sunwah)wall=vec3(.504,.56,.58);
   if(river)wall=vec3(.37,.27,.208);
   wall*=sun*.63+.32;
   float frame=clamp(column*.71+post*.21+sill*.75,0.,1.);
   float variation=mix(.57+.35*pick+.34*unit+.13*row,.95,fade);
   vec3 view=finishColor*(.4+.47*side+.33*(1.-facing))*variation;
   view*=.75+.39*height;
   view*=.77+.45*abs(normal.z)+.13*sun;
   float shade=.46*returnWall+.18*(1.-wing)+.13*(1.-height);
   float jamb=clamp(wing*(wallEdge*.66+pier*.63),0.,1.);
   frame=mix(frame,max(jamb,frame),.91);
   view*=1.-shade;
   view*=mix(.39+1.15*pick,.85,fade);
   view+=vec3(.116,.136,.147)*step(.78,unit)*smoothstep(.55,.93,side)*(.34+.66*opening);
   view+=finishColor*reflected*.08;
   if(!aqua&&!sunwah&&!river)view*=.72;
   col=mix(view,view*.45+vec3(.021,.035,.042),rail);
   col*=1.-recess*.34;
   col=mix(col,wall,frame*(aqua?.41:.84));
   col+=wall*lightEdge*(aqua?.22:.57);
   if(sunwah)col=col*vec3(.24,.58,.88)+vec3(.27)*column;
   col+=wall*wallEdge*wing*(aqua?.074:.32);
   col*=1.-.63*returnWall;
   col*=1.-.26*step(.72,mod(floor(tile.x),2.))*(1.-frame);
   if(aqua)col+=wall*(post*.22+.47*jamb*step(.53,unit));
   if(!aqua&&!sunwah&&!river)col*=vec3(.55,.82,.87);
   if(river)col+=vec3(.056,.087,.12)*opening;
   dark=twilightPearl*(.4+.2*unit+.22*side+.19*row+.19*pick+.35*frame+.088*rail);
   dark*=1.21+.31*unit+.26*side;
   dark*=.66+.24*jamb+.48*side+.25*row;
   dark*=1.-.67*returnWall;
   dark+=twilightPearl*(.41+.27*row)*wing*wallEdge;
   if(aqua)dark*=vec3(.49,.64,.72);
   if(river)dark=finishColor*(.42+.6*frame+.36*row+.11*unit+.21*pick);
   // Relative luminance and occupied pixel fractions from the dusk view.
   // The observation does not identify individual apartments.
   float on=step(.79,pick*.77+suite*.23);
   float warmth=hash(vec2(seed*987.,floor(tile.y/4.)));
   light=mix(vec3(.78,.47,.221),vec3(.513,.595,.679),warmth)*opening*on*(.42+.61*row);
   light+=vec3(.073,.055,.034)*jamb*wing*step(.83,unit);
   light*=1.-.84*returnWall;
   light+=vec3(.063,.033,.014)*band(f.y,.47,.89,footprint.y)*step(.844,suite);
   if(river)light+=vec3(.264,.118,.047)*mullion*step(.958,unit);
 }
 if(landmark){
   float spine=band(f.x,.012,.126,footprint.x);
   float spire=step(7.5,kind);
   col=finish.rgb*modulation*(.47+.27*side+.21*glow);
   col*=.59+.54*abs(normal.z)+.23*height;
   col*=1.-.48*wallEdge-.155*pier;
   col*=1.-.32*mullion-.28*spandrel;
   col+=vec3(.03,.049,.057)*spine;
   vec3 hue=mix(vec3(.82,.41,.128),twilightLandmark*vec3(1.35,.49,1.1),smoothstep(100.,413.,world.y));
   float foot=1.-smoothstep(140.,284.,world.y);
   float led=mix(band(f.x,.414,.63,footprint.x)*band(f.y,.36,.57,footprint.y),spine,foot);
   float trim=band(f.y,.018,.135,footprint.y);
   dark=col*.14+vec3(.022,.01,.019);
   light=hue*(.132+.26*spire+led*1.13+spire*trim*.98);
   light+=vec3(1.,.53,.18)*wallEdge*foot*.64;
   light+=vec3(.7,.58,.55)*step(.79,pick)*opening*.19;
   col*=vec3(.56,.725,.79);
   col*=1.-.22*step(.71,seed)*opening;
   col+=vec3(.108,.185,.203)*glow*opening*.48;
   if(kind==8.)col*=.88+.61*trim;
   if(kind==14.){
     col=finish.rgb*(.54+.38*side);
     light=vec3(.047,.033,.072);
     dark=col*.11;
   }
 }
 if(kind==13.){
   float bay=band(f.x,.243,.71,footprint.x)*band(f.y,.19,.826,footprint.y);
   float fin=band(fract(tile.x/4.),.86,.99,footprint.x/4.);
   vec3 chalk=finish.rgb*(.61+.42*side+.17*sun);
   col=mix(chalk,vec3(.036,.109,.124)*(.7+.61*pick),bay);
   col+=chalk*(.22*fin+.19*spandrel);
   col*=.68+.33*wing;
   dark=chalk*.039;
   light=bay*vec3(.9,.57,.22)*step(.862,suite*.65+pick*.35);
 }
 if(kind==15.||kind==16.){
   // At three kilometres the white arcade has a measurable 2.73 by
   // 3.70 px period. Preserve coverage when it drops below one pixel.
   float columns=max(1.,floor(span/seed+.5));
   float x=ends.x*columns/max(.001,span);
   float w=fwidth(ends.x)*columns/max(.001,span);
   float lightBand=band(fract(x),.202,.803,w);
   float cut=band(f.y,.163,.819,footprint.y)*lightBand;
   float blade=band(fract(x*.25),.913,.988,w*.25);
   vec3 rib=finish.rgb*(1.12+.26*sun+.18*side);
   vec3 shade=vec3(.017,.063,.095)*(.73+.49*pick);
   if(kind==15.){
     col=mix(rib,shade,cut)+.095*blade;
     col*=1.-.082*step(.92,f.y);
   }else{
     col=mix(finish.rgb*.92,shade,.23+.57*opening);
     col+=.08*blade;
   }
   dark=col*.076;
   light=vec3(.81,.53,.215)*cut*step(.773,suite);
 }
 if(kind==18.){
   col=finish.rgb*(.57+.33*sun);
   dark=finish.rgb*.22;
   light=finish.rgb*(2.47+seed);
 }
 if(kind==19.){
   float scrim=band(fract(p.x/4.8),.088,.896,fwidth(p.x)/4.8);
   col=finish.rgb*(.88+.17*sun)*(1.-.28*spandrel);
   if(seed>.71) col*=mix(vec3(.82,.97,.78),vec3(.39,.8,.68),scrim);
   dark=col*.39+vec3(.025,.036,.032);
   light=vec3(.025,.12,.011)*step(.72,seed)*louvre;
 }
 if(kind==20.){
   col=finish.rgb*(.93+.6*sun);
   dark=finish.rgb*.11;
   light=vec3(.003,.01,.002);
 }
 if(kind==21.){
   float cover=band(f.y,.048,.904,footprint.y);
   col=finish.rgb*(.52+.47*side)*(.84+.17*cover+.062*pick-.042*mullion);
   col+=.11*spandrel;
   dark=twilightMarina*(.69+.3*side+.12*row+.34*spandrel)+vec3(.004,.007,.014);
   light=vec3(0.);
 }
 if(kind==17.){
   col=finish.rgb*1.42;
   dark=col*.28;
   light=col*.91;
 }
 if(kind==4.||kind<0.||kind==12.){
   col=kind==-1.?stone*.6:finish.rgb*(.59+.54*sun);
   if(kind==-3.)col=finish.rgb;
   dark=col*.126;
   light=vec3(0.);
 }
 if(kind>1.5&&kind<12.&&kind!=4.)light+=vec3(.17,.101,.054)*crown;
 light=mix(light,landmark?light:light*.56+vec3(.009,.007,.006),fade);
 col*=.47+.53*skylineLight;
 col=mix(col,dark*(.61+.39*blue)+light,night);
 float dist=length(cameraPosition-world);
 float haze=smoothstep(1100.,4750.,dist);
 vec3 hazeColor=airColor*mix(.69,.5,night);
 float fog=mix(.078,.029,night)*pow(min(1.,dist/2550.),2.);
 if(aqua){fog*=.14;col*=mix(vec3(.67,.884,.948),vec3(1.),night);}
 if(kind==13.)haze*=.39;
 if(kind>=15.)haze*=.21;
 if(sunwah){haze*=.32;col*=mix(vec3(.71,.83,.82),vec3(1.),night);}
 if(homes)haze*=.69;
 if(landmark)haze*=.206;
 fog+=haze*mix(.62,.31,night);
 col=mix(col,hazeColor,fog);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
let terrainMap: T.CanvasTexture | undefined
export function District({
  night,
  fog,
  historical,
  stage,
}: {
  night: number
  fog: T.Color
  historical: boolean
  stage: MarinaDate
}) {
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
     diffuseColor.rgb=mix(diffuseColor.rgb,soil*.74+vec3(.041,.04,.022),grass*cleared*.25);
     diffuseColor.rgb*=1.-grass*.17;
    `,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #include <fog_fragment>
        #ifdef USE_FOG
        float fadeEdge = max(abs(vMapUv.x-.5),abs(vMapUv.y-.5));
        gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,smoothstep(.4,.5,fadeEdge)*.19);
        #endif
      `,
      )
    }
    m.userData.groundShader = m.onBeforeCompile
    return m
  }, [map, detail])
  const mesh = useMemo(() => district(historical, stage), [historical, stage])
  useEffect(() => () => mesh.dispose(), [mesh])
  const uniforms = useMemo(
    () => ({
      ...skies,
      night: { value: 0 },
      airColor: { value: new T.Color() },
      twilightPearl: { value: new T.Color(samples.dusk.pearl.mid) },
      twilightMarina: { value: new T.Color(samples.dusk.marina.mid) },
      twilightLandmark: { value: new T.Color(samples.dusk.landmark.mid) },
      blue: { value: 1 },
    }),
    [],
  )
  uniforms.night.value = night
  uniforms.airColor.value.copy(fog)
  uniforms.blue.value = Math.min(1, fog.r * 4.7)
  return (
    <>
      <mesh
        ref={(m) => {
          m?.layers.enable(7)
        }}
        rotation-x={-pi / 2}
        position-y={-0.095}
        receiveShadow
      >
        <planeGeometry args={[extent, extent]} />
        <primitive object={surface} attach="material" />
      </mesh>
      <mesh
        geometry={mesh}
        ref={(m) => {
          m?.layers.enable(6)
          m?.layers.enable(7)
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
