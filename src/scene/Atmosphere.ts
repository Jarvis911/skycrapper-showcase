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
 // Bright diffuse haze over the Saigon River, constrained by the daylight
 // sky and horizon in the bridge and street references.
 vec3 scatter=mix(vec3(.99,1.04,1.08),vec3(.161,.465,1.013),smoothstep(.019,.215,h));
 day=mix(scatter,day*vec3(1.,1.41,1.9),.225+.51*smoothstep(.14,.42,h));
 // Blue haze in the long view upstream. A brighter diffuse veil is
 // visible looking across the sunlit boulevard to the west.
 float upstream=smoothstep(.84,.997,d.z)*(1.-smoothstep(.17,.32,h));
 float haze=exp(-h*6.);
 day*=mix(vec3(1.),vec3(.73-.22*haze,.985-.29*haze,1.-.18*haze),upstream);
 day+=vec3(.38,.21,.13)*haze*smoothstep(.19,.67,d.x);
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
 vec3 blue=mix(vec3(.126,.127,.168),vec3(.07,.121,.259),smoothstep(.02,.66,h));
 vec3 glow=mix(vec3(.305,.300,.352),vec3(.101,.201,.417),smoothstep(.18,.61,h));
 glow.b+=.079*exp(-62.*(h-.38)*(h-.38));
 blue=mix(blue,glow,smoothstep(.39,.979,d.x))+clouds*.036;
 col=mix(col,blue,.984*blueHour);
 return mix(col,midnight,smoothstep(.55,1.,night));
}`
