import * as T from 'three'
import { paint, random } from './kit'

// The skyline is wrapped around the site. Each window samples it in its
// reflected direction, perturbed by the slight bow of individual panes.
let panorama: T.Texture | undefined
export function cityReflection() {
  if (panorama) return panorama
  const rand = random(9182)
  panorama = paint(4096, 1024, (c) => {
    const bg = c.createLinearGradient(0, 0, 0, 1024)
    bg.addColorStop(0, '#286895')
    bg.addColorStop(0.34, '#82b5d4')
    bg.addColorStop(0.5, '#f4e6d7')
    bg.addColorStop(0.61, '#5e7c86')
    bg.addColorStop(1, '#14252e')
    c.fillStyle = bg
    c.fillRect(0, 0, 4096, 1024)
    for (let i = 0; i < 1750; i++) {
      const x = rand() * 4096,
        y = rand() * 490
      c.fillStyle = 'rgba(255,255,250,' + rand() * 0.058 + ')'
      c.beginPath()
      c.ellipse(x, y, rand() * 166, rand() * 7, -0.07, 0, Math.PI * 2)
      c.fill()
    }
    for (let row = 0; row < 5; row++) {
      let x = -24
      c.globalAlpha = 0.34 + row * 0.15
      while (x < 4096) {
        const w = 8 + Math.floor(rand() * (row + 1) * 17),
          y = 510 + row * 39 - rand() ** 2 * (48 + row * 29)
        const t = rand()
        c.fillStyle = t < 0.5 ? '#416173' : '#969d9d'
        c.fillRect(x, y, w, 610)
        c.fillStyle = '#25404e'
        c.fillRect(x, y, w * 0.26, 560)
        c.fillStyle = '#536976'
        c.fillRect(x + w * 0.18, y - 6, w * 0.56, 6)
        for (let j = y + 2; j < Math.min(1024, y + 340); j += 3 + row) {
          c.fillStyle = rand() > 0.5 ? '#163340a8' : '#213b4d7d'
          c.fillRect(x, j, w, 1.5 + row * 0.45)
          if (rand() > 0.6) {
            c.fillStyle = '#fff8e090'
            c.fillRect(x + w * 0.44, j, w * rand() * 0.5, 1.5)
          }
        }
        for (let i = 0; i < w; i += 5) {
          c.fillStyle = '#172e403f'
          c.fillRect(x + i, y, 1, 400)
        }
        x += w + rand() * 8
      }
    }
  })
  panorama.wrapT = T.ClampToEdgeWrapping
  return panorama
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
uniform sampler2D panorama;
uniform vec2 grid;
uniform float night,gold,secondary;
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
 float seed=hash(id);
 vec2 bow=(f-.5)*.012+vec2(seed-.5,hash(id+3.)-.5)*.012;
 vec3 n=normalize(face+tangent*bow.x+vec3(0.,bow.y,0.));
 vec3 ray=reflect(-eye,n);
 vec2 uv=vec2(atan(ray.z,ray.x)/6.283185+.5,clamp(.5+ray.y*.94,.02,.995));
 vec3 skyline=texture2D(panorama,uv).rgb;
 float glow=pow(max(0.,dot(ray,sun)),12.);
 float facing=dot(face,vec3(0.,0.,1.));
 vec3 tint=mix(vec3(.19,.46,.64),vec3(.58,.81,.94),max(0.,facing));
 tint=mix(tint,vec3(.39,.55,.6),secondary*.6);
 vec3 reflected=skyline*tint;
 reflected=mix(reflected,skyline*vec3(1.08,.71,.48),gold*(.21+glow*.78));
 reflected+=vec3(1.,.67,.35)*pow(max(0.,dot(ray,sun)),340.)*5.;
 reflected*=1.-night*.93;
 // Intersect the view ray with a recessed floor, ceiling and return walls.
 vec2 local=vec2(fract(coord.x*.25),f.y);
 vec2 slope=-vec2(dot(eye,tangent)/6.1,eye.y/4.2)/max(.04,dot(eye,face));
 vec2 hit=(step(vec2(0.),slope)-local)/(slope+vec2(.00001));
 float depth=min(8.,min(hit.x,hit.y));
 vec2 wall=local+slope*depth;
 float isFloor=step(hit.y,hit.x)*step(hit.y,7.99);
 float ceiling=isFloor*step(.5,wall.y);
 float light=step(room,.09+.57*night);
 float shadow=smoothstep(0.,.18,min(wall.x,1.-wall.x));
 vec3 interior=mix(vec3(.032,.059,.078),vec3(.12,.15,.16),ceiling);
 interior*=.52+.48*shadow;
 interior+=vec3(.73,.47,.23)*light*(.07+night)*(.3+.7*shadow);
 float lamp=step(.79,fract(depth*.48))*step(.31,fract(wall.x*3.))*step(fract(wall.x*3.),.72)*ceiling;
 interior+=lamp*vec3(.92,.8,.6)*(.3+light);
 float blinds=step(.73,room)*step(.3+.65*hash(id+5.),f.y);
 interior=mix(interior,vec3(.37,.34,.28)*(.57+.25*sin(f.y*134.)),blinds);
 float spandrel=1.-smoothstep(.225,.23,f.y);
 interior=mix(interior,vec3(.013,.029,.041),spandrel);
 float fres=.3+.68*pow(1.-abs(dot(eye,n)),2.);
 vec3 col=mix(interior,reflected,.48+fres*.38);
 col*=1.-.44*spandrel;
 col*=.91+.16*seed;
 float seam=step(.967,f.y)+step(f.y,.024)+step(abs(f.y-.23),.012);
 col*=1.-.44*seam;
 col+=vec3(.19,.24,.25)*step(.98,f.x)*(1.-night);
 col+=vec3(.8,.61,.31)*night*.14*pow(1.-f.y,4.)*step(.4,room);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function sunVector(hour: number) {
  const theta = ((hour - 6) / 12) * Math.PI
  const y = Math.max(0.05, Math.sin(theta) * 0.78 - 0.196)
  return new T.Vector3(Math.cos(theta), y, -0.57).normalize()
}
