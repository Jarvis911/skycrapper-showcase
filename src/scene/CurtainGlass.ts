import neighbour from './metropole-profiles.json'
import { observedLight } from './ObservedLight'
import { twilight } from './Landscape'
import { atmosphere, skies } from './Atmosphere'
import * as T from 'three'
import { paint } from './kit'
import photos from './photography.json'
import front from './frontage.json'
import district from './saigon.json'
import local from './mapped.json'
import { base, hall, mett, mettTop, mapHeight, ring, type Way } from './Footprints'

// Cylindrical projection of the actual district data at a fixed 45 m
// reference eye. Sort wall strips back to front and wrap the western seam.
// Alpha identifies rays that hit a façade instead of the sky.
let panorama: T.Texture | undefined
export function cityReflection() {
  if (panorama) return panorama
  panorama = paint(4096, 1024, (c) => {
    const segments: {
      x: number
      w: number
      y: number
      floor: number
      distance: number
      aspect: number
      pitch: number
    }[] = []
    function add(ring: number[][], height: number) {
      ring.forEach(([x, z], i) => {
        const [u, v] = ring[(i + 1) % ring.length]
        const a = Math.atan2(z, x)
        const turn = Math.atan2(v, u) - a
        const span = (Math.atan2(Math.sin(turn), Math.cos(turn)) * 4096) / (2 * Math.PI)
        if (Math.abs(span) < 0.25) return
        const d = Math.hypot((x + u) / 2, (z + v) / 2)
        const project = (h: number) => 512 - (963 * (h - 45)) / Math.hypot(h - 45, d)
        segments.push({
          x: 2048 + (a * 4096) / (2 * Math.PI) + Math.min(0, span),
          w: Math.abs(span),
          y: project(height),
          floor: project(0),
          distance: d,
          aspect: Math.abs(v - z) / Math.hypot(v - z, u - x),
          pitch: Math.max(
            2.4,
            Math.abs(project(height) - project(0)) / Math.max(1, Math.round(height / 3.6)),
          ),
        })
      })
    }
    for (const [h, ...xy] of district.buildings)
      add(
        Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(i * 2, i * 2 + 2)),
        h,
      )
    for (const id of Object.keys(local.shapes) as Way[]) {
      if (id !== hall && id !== base && local.shapes[id].levels)
        add(ring(id), id === mett ? mettTop : mapHeight(id))
    }
    c.fillStyle = '#354538'
    c.fillRect(0, 519, 4096, 505)
    for (const { x, w, y, floor, distance, aspect, pitch } of segments.sort(
      (a, b) => b.distance - a.distance,
    )) {
      const haze = Math.min(1, distance / 2000)
      for (const offset of x < 0 ? [0, 4096] : x + w > 4096 ? [0, -4096] : [0]) {
        const u = x + offset
        c.fillStyle = 'hsl(206,18%,' + (25 + 18 * aspect + 25 * haze) + '%)'
        c.fillRect(u, y, w + 0.35, floor - y)
        c.fillStyle = '#142337a1'
        for (let i = y; i < floor; i += pitch) c.fillRect(u, i, w, Math.max(1, pitch * 0.23))
        c.fillStyle = '#ccd2cb6b'
        for (let i = u; i < u + w; i += Math.max(2, pitch * 0.52))
          c.fillRect(i, y, Math.max(0.55, pitch * 0.035), floor - y)
      }
    }
  })
  panorama.wrapT = T.ClampToEdgeWrapping
  return panorama
}
// Project downward reflection rays onto a local plan. Ground markings
// are derived from the same centrelines and verges used in the main view.
let ground: T.Texture | undefined
export function reflectedSite() {
  if (ground) return ground
  ground = paint(1536, 1536, (c) => {
    c.fillStyle = '#6c7855'
    c.fillRect(0, 0, 1536, 1536)
    c.translate(768, 768)
    c.scale(3, 3)
    function path(points: number[][]) {
      c.beginPath()
      points.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
    }
    for (const area of local.areas) {
      path(area.ring)
      c.fillStyle =
        area.kind === 'reedbed' ? '#365349' : area.kind === 'construction' ? '#848254' : '#506341'
      c.fill()
    }
    for (const { ring } of Object.values(local.shapes)) {
      path(ring)
      c.closePath()
      c.lineWidth = 11
      c.strokeStyle = '#c8beb1'
      c.stroke()
      c.fillStyle = '#425360'
      c.fill()
    }
    for (const line of local.lines) {
      if (line.kind === 'tree_row') continue
      path(line.path)
      const width = line.kind === 'service' ? 4.6 : line.lanes ? line.lanes * 3.3 : 9
      c.lineWidth = width
      c.strokeStyle = '#676964'
      c.stroke()
      if (line.lanes > 1) {
        c.lineWidth = 0.23
        c.strokeStyle = '#ebe5d3'
        c.setLineDash([3, 5])
        c.stroke()
        c.setLineDash([])
      }
    }
    for (const [x, z] of [...photos.frontage, ...photos.verge, ...front.rows.slice(1).flat()]) {
      c.fillStyle = '#4d672e'
      c.beginPath()
      c.arc(x, z, 2.3, 0, Math.PI * 2)
      c.fill()
    }
  })
  return ground
}
export const glassVertex = `
 varying vec3 world;
 varying vec3 face;
 varying vec2 pane;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 world=p.xyz;face=normalize(mat3(modelMatrix)*normal);pane=uv;
 gl_Position=projectionMatrix*viewMatrix*p;
 }`
export const glassFragment = `
${atmosphere}
uniform sampler2D panorama,sitePlan,opposite,observations;
uniform vec4 bandRange;
uniform float bandWidth;
uniform vec2 planeInfo;
uniform vec2 grid;
uniform float night,gold,secondary,finned;
uniform vec3 sun;
varying vec3 world,face;
varying vec2 pane;
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec3 eye=normalize(cameraPosition-world);
 vec3 tangent=vec3(face.z,0.,-face.x);
 vec2 coord=pane*grid;
 vec2 id=floor(coord);
 vec2 f=fract(coord);
 float room=hash(vec2(floor(id.x/4.),id.y));
 float seed=hash(id+vec2(secondary*72.,face.z*18.));
 vec2 bow=(f-.5)*.008+vec2(seed-.5,hash(id+3.)-.5)*.007;
 bow+=.0025*sin(f*6.283+seed*2.);
 vec3 n=normalize(face+tangent*bow.x+vec3(0.,bow.y,0.));
 vec3 ray=reflect(-eye,n);
 vec2 uv=vec2(atan(ray.z,ray.x)/6.283185+.5,clamp(.5+ray.y*.94,.02,.995));
 vec4 city=texture2D(panorama,uv);
 vec3 skyline=mix(skyLight(ray,gold,night),city.rgb,city.a);
 vec2 planeUV=(world.xz+ray.xz*world.y/max(.001,-ray.y))/512.;
 float within=1.-smoothstep(.44,.5,max(abs(planeUV.x),abs(planeUV.y)));
 vec3 pavement=texture2D(sitePlan,planeUV*vec2(1.,-1.)+.5).rgb;
 skyline=mix(skyline,pavement*1.42,within*smoothstep(.04,.27,-ray.y));
 float glow=pow(max(0.,dot(ray,sun)),12.);
 // Dark low-iron glass with an open sky above the reflected roof line.
 float facing=dot(face,vec3(0.,0.,-1.));
 float low=step(1.5,secondary);
 float second=step(.5,secondary)*(1.-low);
 vec3 tint=mix(vec3(.18,.36,.44),vec3(.54,.71,.83),finned);
 vec3 reflected=skyline*tint;
 float vertical=clamp((world.y-23.)/110.,0.,1.);
 vec3 cool=vec3(.15,.32,.52)*(.25+.78*vertical);
 float horizon=smoothstep(-.06,.13,ray.y);
 reflected=mix(reflected,cool,.19*horizon);
 reflected*=mix(.53,1.05,vertical);
 reflected+=vec3(.038,.06,.079)*horizon;
 reflected=mix(reflected,skyline*vec3(.93,.58,.35),gold*(.19+glow*.72));
 reflected+=vec3(1.,.68,.42)*pow(max(0.,dot(ray,sun)),380.)*3.;
 reflected*=1.-night*.94;
 // The R12 reflection is rendered from the actual Opera balconies,
 // bridge, lights and street trees. A small offset follows glass bow.
 vec4 oppositeSide=vec4(0.);
 if(planeInfo.x>.5&&face.z<-.993&&ray.z<-.02&&second<.5){
    vec3 hit=world+ray*((planeInfo.y-world.z)/ray.z);
    vec2 st=(hit.xy+vec2(42.,1.)+vec2(.23,.32)*(2.*bow/.01))/vec2(84.,126.);
    if(all(greaterThan(st,vec2(.001)))&&all(lessThan(st,vec2(.999)))){
      oppositeSide=texture2D(opposite,st);
      vec3 returnLight=oppositeSide.rgb*vec3(.83,.958,1.06)+vec3(.018,.023,.033);
      // Compress the white concrete on the represented road. The
      // second sheet softens high-frequency detail in the reflection.
      returnLight=returnLight/(1.+returnLight*1.07);
      reflected=mix(reflected,returnLight,.84*oppositeSide.a);
    }
 }
 // Intersect the view ray with a recessed floor, ceiling and return walls.
 vec2 local=vec2(fract(coord.x*.25),f.y);
 vec2 slope=-vec2(dot(eye,tangent)/6.1,eye.y/4.2)/max(.04,dot(eye,face));
 vec2 hit=(step(vec2(0.),slope)-local)/(slope+vec2(.00001));
 float depth=min(8.,min(hit.x,hit.y));
 vec2 wall=local+slope*depth;
 float isFloor=step(hit.y,hit.x)*step(hit.y,7.99);
 float ceiling=isFloor*step(.5,wall.y);
 float light=step(room,.045+.55*night);
 float shadow=smoothstep(0.,.18,min(wall.x,1.-wall.x));
 vec3 interior=mix(vec3(.032,.059,.078),vec3(.12,.15,.16),ceiling);
 interior*=.52+.48*shadow;
 interior+=vec3(.73,.47,.23)*light*(.07+night)*(.3+.7*shadow);
 float lamp=step(.79,fract(depth*.48))*step(.31,fract(wall.x*3.))*step(fract(wall.x*3.),.72)*ceiling;
 interior+=lamp*vec3(.92,.8,.6)*(.3+light);
 float blinds=step(.895,room)*step(.3+.65*hash(id+5.),f.y);
 interior=mix(interior,vec3(.16,.16,.13)*(.57+.25*sin(f.y*134.)),blinds);
 float spandrel=1.-smoothstep(.225,.23,f.y);
 interior=mix(interior,vec3(.013,.029,.041),spandrel);
 float fres=.3+.68*pow(1.-abs(dot(eye,n)),2.);
 vec3 col=mix(interior,reflected,.535+fres*.34+.17*finned-.22*night-.07*low);
 col=mix(col,col*vec3(.69,1.04,1.09),second);
 col+=vec3(.042,.046,.043)*step(.934,fract(coord.x*.25))*(1.-finned)*(1.-spandrel);
 col*=1.-mix(.19,.033,finned)*spandrel;
 col*=.948+.092*seed;
 float seam=step(.991,f.y)+step(f.y,.006)+step(abs(f.y-.23),.004);
 col*=1.-.44*seam;
 col+=vec3(.036,.048,.055)*step(.986,f.x)*(1.-night);
 col+=vec3(.8,.61,.31)*night*.14*pow(1.-f.y,4.)*step(.4,room);
 // Diffuse skylight scattered in the deeper panes below the skyline.
 col+=vec3(.013,.029,.042)*(1.-night)*(.76+.24*seed)*(1.-vertical*.85);
 // The silver end wall reflects diffuse sky at grazing incidence. The
 // reference facing Tran Bach Dang has darker fins and a clearer short face.
 float incidence=abs(dot(eye,n));
 float edgeSky=1.-smoothstep(.64,.985,incidence);
 float clearSky=smoothstep(-.18,.12,ray.y);
 float silver=(.24+.76*clearSky)*(.18+.82*edgeSky);
 vec3 lift=mix(vec3(.184,.194,.204),vec3(.113,.12,.136),finned);
 col+=lift*silver*(1.-low)*(1.-.74*oppositeSide.a)*(.89+.19*seed)*(1.-second);
 col+=finned*vec3(.073,.086,.105)*(.94+.11*seed)*(1.-.66*oppositeSide.a)*(.45+.55*clearSky);
 float sunlit=exp(-.0026*pow(abs(world.y-94.),2.));
 col+=mix(vec3(.044,.056,.067),vec3(.039,.034,.045),second)*sunlit*(.31+.69*edgeSky);
 col=mix(col,col*vec3(.77,.65,.57)+vec3(.033,.029,.024)*clearSky,second);
 // The lower floors are brightly lit in the January dusk view.
 // Where observations exist they override the fallback shading.
 float afterHours=smoothstep(.025,.39,night);
 float twilight=afterHours*(1.-smoothstep(.51,.99,night));
 float floorHash=hash(vec2(id.y+34.+17.*second,secondary*29.+abs(face.x)*3.));
 float tenant=hash(vec2(floor((id.x+floorHash*8.)/8.),id.y+17.+11.*second));
 float lower=1.-smoothstep(51.,88.,world.y);
 float occupied=step(floorHash*.53+tenant*.47,.115+.534*lower+.19*low-.254*second+.06*night);
 // Classify light in groups of panes. The R12 sky has a different
 // category from internal glow. Neither category measures occupancy.
 vec2 field=min(bandRange.xy-1.,floor(clamp(pane,0.,1.)*bandRange.xy));
 vec2 reading=(field+vec2(.5,bandRange.z+.5))/vec2(bandWidth,bandRange.w);
 float category=floor(texture2D(observations,reading).r*255.+.5);
 float known=step(.5,category);
 float skyPane=step(9.5,category);
 float intensity=mod(max(0.,category-2.),4.)+1.;
 float observedLight=(.1+intensity*.28)*step(1.5,category)*(1.-skyPane);
 occupied=mix(occupied,observedLight,known);
 float bay=hash(id+vec2(14.,2.));
 float openness=1.-step(.86,bay)*.68;
 float ceilingBand=smoothstep(.58,.93,f.y);

 float pillar=step(.93,fract(coord.x*.125));
 float edge=smoothstep(0.,.1,min(f.x,1.-f.x));
 float worktop=(1.-smoothstep(.46,.55,f.y)) * step(.45,hash(vec2(floor(coord.x*2.6),id.y)));
 float fixture=smoothstep(.81,.937,f.y)*step(.43,fract(coord.x*1.62+depth*.13));
 vec3 temp=mix(vec3(1.,.52,.19),vec3(.7,.95,1.),smoothstep(.26,.89,tenant));
 temp=mix(temp,mix(vec3(.67,.972,1.),vec3(1.11,.68,.281),step(5.5,category)),known*.92);
 float lighting=.045+.38*ceilingBand+.12*edge+.15*shadow;
 lighting*=1.-.65*worktop;
 lighting*=.52+.77*bay;
 // Suspended lights, roller shade edges and gaps between desk silhouettes.
 lighting*=1.-.63*step(.746,hash(id+23.))*step(f.y,.6+.29*bay);
 lighting+=step(.82,fract(coord.x*3.2))*step(.47,f.y)*step(f.y,.54)*.44;
 lighting+=.37*pow(1.-abs(f.y-.758),25.)*step(.31,hash(id+11.));
 lighting+=fixture*1.44+.29*lamp;
 lighting*=.94-.56*pillar;
 vec3 offices=temp*lighting*occupied*openness*(1.-spandrel)*(1.21+.38*low-.22*second);
 vec3 evening=mix(vec3(.007,.016,.032),vec3(.045,.088,.143),vertical);
 float sunset=smoothstep(-.006,.3,ray.y);
 vec3 west=mix(vec3(.89,.302,.22),vec3(.22,.21,.52),sunset);
 west=mix(west,vec3(.058,.109,.301),smoothstep(.23,.54,ray.y));
 float azimuth=smoothstep(.04,.75,ray.x);
 west+=vec3(.21,.086,.039)*pow(max(0.,cos((ray.x-.714)*17.)),4.)*exp(-14.*abs(ray.y-.155));
 float band=smoothstep(-.04,.045,ray.y+.008*sin(47.*ray.x+seed));
 evening+=twilight*band*mix(vec3(.002,.022,.061),west,azimuth)*(.79+.46*seed);
 evening+=skyline*mix(vec3(.12,.15,.22),vec3(.46,.28,.31),azimuth)*(.17+.47*twilight);
 evening*=.7+.27*finned+.09*seed;
 evening+=vec3(.026,.027,.022)*pillar;
 evening*=1.-.37*spandrel*(1.-finned*.85);
 // Blend after the sky. The offscreen pass is linear and carries
 // only the surfaces in front of the reflecting wall.
 // Faint coloured grazing reflections on the projecting vertical blades.
 float blade=exp(-27.*abs(f.x-.12))+.28*exp(-10.*abs(f.x-.83));
 evening+=twilight*finned*blade*mix(vec3(.68,.31,.29),vec3(.11,.34,.22),smoothstep(.27,.41,ray.y))*band;
 evening+=twilight*finned*smoothstep(.319,.415,ray.y)*vec3(.026,.179,.027);
 evening*=1.-.33*step(.72,seed)*step(.74,tenant);
 evening=mix(evening,evening*vec3(.84,1.04,.96),second);
 evening=mix(evening,skyline*vec3(.41,.56,.76)*(.48+.41*seed),.54*band*(1.-spandrel*.52));
 evening*=mix(vec3(.679,.973,.998),vec3(1.),max(finned,low));
 evening+=finned*band*twilight*mix(vec3(.33,.125,.155),vec3(.118,.149,.36),sunset)*(.73+.42*seed)*(1.-second);
 evening+=twilight*finned*(1.-second)*(1.-low)*band*(.46+.32*vertical)*mix(vec3(.284,.138,.077),vec3(.154,.076,.277),sunset);
 evening+=second*vec3(.016,.009,.006)*(.35+seed)*(.32+.68*band);
 evening=mix(evening,oppositeSide.rgb*vec3(.56,.47,.39)+vec3(.016,.012,.012),oppositeSide.a*.87);
 evening+=twilight*skyPane*max(0.,category-10.)*vec3(.044,.021,.058)*(.45+.65*seed);
 evening+=offices*mix(vec3(1.,.86,.69),vec3(.87,.975,1.06),tenant);
 evening*=1.-.28*seam;
 evening+=vec3(.14,.083,.038)*low*pow(f.y,5.)*(.13+occupied);
 evening+=vec3(.41,.22,.12)*night*step(.986,f.x)*(.1+.24*seed);
 // The R12 glazing reads as a broad, uninterrupted reflection. The
 // recessed ground floor gets softer, warmer light under the canopy.
 if(low>.5){
   col=mix(col,reflected*1.19,.62);
   col+=vec3(.033,.036,.032)*(.31+.69*ceilingBand);
   col=mix(col,vec3(.011,.019,.022)+interior*.14,.78*(1.-smoothstep(3.4,4.1,world.y)));
   evening=mix(evening,skyline*vec3(.27,.29,.26),.32);
   evening+=vec3(1.,.69,.4)*1.36*(1.-smoothstep(2.8,5.6,world.y))*(.33+.67*step(.45,f.x));
 }
 float metalRib=finned*step(.91,f.x);
 evening+=metalRib*vec3(.08,.076,.073);
 evening+=second*smoothstep(85.,96.,world.y)*vec3(.035,.12,.18);
 col=mix(col,evening,afterHours);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
// The sheltered shopfront reflects the opposite skyline at grazing angles.
// Reduce its strength on the inside, where the street is the brighter side.
export function shopGlass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { panorama: { value: cityReflection() } },
    vertexShader: `
 varying vec3 w;
 void main(){
 vec4 ws=modelMatrix*instanceMatrix*vec4(position,1.);
 w=ws.xyz;
 gl_Position=projectionMatrix*viewMatrix*ws;
 }`,
    fragmentShader: `
 varying vec3 w;
 uniform sampler2D panorama;
 void main(){
 vec3 ray=reflect(normalize(w-cameraPosition),vec3(-1.,0.,0.));
 vec2 uv=vec2(atan(ray.z,ray.x)/6.283185+.5,clamp(.48+ray.y*.48,.09,.91));
 vec4 city=texture2D(panorama,uv);vec3 col=mix(vec3(.52,.64,.74),city.rgb,city.a);
 float alpha=cameraPosition.x<65.05 ? .32+.29*pow(1.-abs(ray.x),2.) : .08;
 gl_FragColor=vec4(col*vec3(.24,.36,.43),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
}

// End-wall measurements from the Opera return. The colour transition
// follows the reflected ray when orbiting. Warm strips are separate
// instances based on the measured light grades.
export function endGlass() {
  const samples = neighbour.north.glass
  return new T.ShaderMaterial({
    uniforms: {
      panorama: { value: cityReflection() },
      sitePlan: { value: reflectedSite() },
      ...skies,
      dusk: twilight,
      upperBand: { value: observedLight(samples.sky) },
      centreBand: { value: observedLight(samples.horizon) },
      lowerBand: { value: observedLight(samples.low) },
    },
    vertexShader: `
    varying vec3 point,face,emission;
    varying vec2 st;
    void main(){
     mat4 m=modelMatrix*instanceMatrix;
     vec4 p=m*vec4(position,1.);
     st=uv;
     point=p.xyz;
     face=normalize(mat3(m)*normal);
     emission=instanceColor;
     gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
   ${atmosphere}
   uniform sampler2D panorama,sitePlan;
   uniform vec3 upperBand,centreBand,lowerBand;
   uniform float dusk;
   varying vec3 point,face,emission;
   varying vec2 st;
   void main(){
    vec3 eye=normalize(point-cameraPosition);
    vec3 n=normalize(face+vec3(0.,.0025*sin(point.y*1.83),.003*sin(point.z*5.55)));
    vec3 ray=reflect(eye,n);
    vec2 uv=vec2(atan(ray.z,ray.x)/6.283185+.5,clamp(.5+ray.y*.94,.02,.995));
    vec4 city=texture2D(panorama,uv);
    vec3 sky=skyLight(ray,0.,.45*dusk);
    vec3 ground=texture2D(sitePlan,(point.xz+ray.xz*point.y/max(.01,-ray.y))/512.*vec2(1.,-1.)+.5).rgb;
    vec3 backdrop=mix(mix(sky,city.rgb,city.a),ground,smoothstep(.025,.19,-ray.y));
    float fres=pow(1.-abs(dot(eye,n)),3.);
    vec3 noon=vec3(.035,.086,.136)+backdrop*vec3(.135,.26,.39);
    vec3 band=mix(lowerBand,centreBand,smoothstep(-.074,.052,ray.y));
    band=mix(band,upperBand,smoothstep(.053,.23,ray.y));
    band*=.56+.44*smoothstep(-.17,-.064,ray.y);
    float bevel=smoothstep(0.,.108,min(st.x,1.-st.x));
    vec3 warm=emission*(.87+.33*bevel)*(1.-.46*smoothstep(.9,1.,st.y));
    vec3 evening=band*(.945+.148*backdrop)+warm;
    vec3 color=mix(noon,evening,dusk)+backdrop*(.019+.18*fres);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
}
