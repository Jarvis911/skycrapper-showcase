import * as T from 'three'
import day from '../assets/day.webp'
import dusk from '../assets/dusk.webp'
import grove from '../assets/grove.webp'
import grass from '../assets/grass_ground.webp'
import earth from '../assets/dirt_aerial_02.webp'
import asphalt from '../assets/clean_asphalt.webp'
import paving from '../assets/concrete_pavers_02.webp'
import oak from '../assets/black_oak_veneer.webp'

const pending: Promise<void>[] = []
const loader = new T.TextureLoader()
function load(path: string, panorama = false) {
  let done: () => void
  pending.push(
    new Promise<void>((resolve) => {
      done = resolve
    }),
  )
  const image = loader.load(
    path,
    () => done(),
    undefined,
    () => done(),
  )
  image.colorSpace = T.SRGBColorSpace
  image.wrapS = T.RepeatWrapping
  if (!panorama) image.wrapT = T.RepeatWrapping
  image.anisotropy = 4
  return image
}
export const maps = {
  grove: load(grove),
  grass: load(grass),
  earth: load(earth),
  asphalt: load(asphalt),
  paving: load(paving),
  oak: load(oak),
}
export const skies = { daySky: { value: load(day, true) }, duskSky: { value: load(dusk, true) } }
export const ready = Promise.all(pending)

// Upper hemispheres only. Use the same azimuth for the skyline, glass and river.
export const atmosphere = `
uniform sampler2D daySky,duskSky;
vec3 skyLight(vec3 d,float gold,float night){
 float h=clamp(d.y,0.,1.);
 vec2 st=vec2(atan(d.z,d.x)/6.283185+.601,clamp(asin(h)*.63662,.003,.997));
 vec3 day=textureLod(daySky,st,0.).rgb*vec3(.90,1.04,1.17);
 vec3 clouds=textureLod(duskSky,st,0.).rgb;
 float rim=exp(-h*7.);
 float west=pow(max(0.,dot(d,vec3(.996,0.,-.089))),5.);
 float blueHour=smoothstep(.0,.45,night);
 vec3 sunset=clouds*mix(vec3(1.45,.97,.91),vec3(.53,.61,.95),blueHour);
 sunset+=rim*vec3(.48,.126,.048)*(.25+west);
 sunset+=vec3(.019,.05,.124)*(1.-rim);
 vec3 col=mix(day,sunset,smoothstep(.06,1.,gold+night));
 vec3 midnight=vec3(.003,.007,.022)+vec3(.047,.059,.10)*rim+clouds*.021;
 // Evening exposure referenced to the blue upper sky in 0323.jpg.
 vec3 blue=mix(vec3(.49,.285,.215),vec3(.055,.128,.284),smoothstep(-.025,.41,h));
 blue+=clouds*.093;
 col=mix(col,blue,.88*blueHour);
 return mix(col,midnight,smoothstep(.41,1.,night));
}`
