import * as T from 'three'
import { height, type View } from '../model'

// Evaluate the footprint of the perimeter glazing on interior surfaces.
// One shared uniform lets the floor, furniture and trims move through the
// same light field as the sun changes without adding hundreds of lights.
const room = new T.Vector4()
export function updateField(v: View) {
  room.set(
    height(v.floor),
    v.mode === 'Walkthrough' && v.floor !== 5 ? v.floor : 0,
    v.time,
    T.MathUtils.smoothstep(v.time, 17.25, 19.5),
  )
}

export function addIndoorLighting(mat: T.Material) {
  const prior = mat.onBeforeCompile
  mat.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    shader.uniforms.room = new T.Uniform(room)
    shader.vertexShader =
      'varying vec3 sitePos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
 #include <project_vertex>
 sitePos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`,
      )
    shader.fragmentShader =
      'uniform vec4 room; varying vec3 sitePos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 if(room.y!=0.){
   vec3 p=sitePos-vec3(0.,room.x,0.);
   bool office=room.y>=6.;
   vec2 lim=office?vec2(25.,20.):vec2(32.,26.);
   float ceiling=office?2.75:(room.y==1.?6.8:3.95);
   if(all(lessThanEqual(abs(p.xz),lim+.01)) && p.y>-.05 && p.y<ceiling+.15){
     vec2 dist=lim-abs(p.xz);
     float wall=min(dist.x,dist.y);
     float nearWindow=exp(-wall*.27)*(1.-room.w)*step(0.,room.y);
     float edge=smoothstep(.0,.52,wall);
     float isGround=1.-smoothstep(.01,.06,p.y);
     float isCeiling=smoothstep(ceiling-.12,ceiling-.045,p.y);
     float border=mix(.63,1.,smoothstep(.0,.34,min(p.y,ceiling-p.y)));
     float span=office?4.:6.;
     vec2 grid=mod(p.xz+vec2(span*.5,span*.5-1.),span)-span*.5;
     float pool=exp(-dot(grid,grid)*.29);
     float attenuation=.74+.32*pool;
     vec3 bounce=vec3(1.,.934,.81)*attenuation;
     bounce+=vec3(.72,.85,1.)*nearWindow;
     float occlusion=mix(border,.72+.28*edge,max(isGround,isCeiling));
     float tilt=(room.z-12.)*.11;
     float t=dist.y;
     float rayHeight=p.y+t*(.94-abs(tilt));
     float frameDistance=abs(fract((p.x+t*tilt)*.5)-.5);
     float sunlit=(1.-smoothstep(ceiling-.4,ceiling-.18,rayHeight))*step(.19,rayHeight)*smoothstep(.018,.068,.5-frameDistance);
     sunlit*=(1.-room.w)*step(0.,room.y)*(1.-isCeiling);
     vec3 glare=mix(vec3(.85,.9,1.),vec3(1.45,.84,.44),smoothstep(13.,17.,room.z));
     bounce+=sunlit*glare*1.33;
     outgoingLight*=bounce*occlusion;
     outgoingLight+=diffuseColor.rgb*(pool*.14+.064)*vec3(1.,.87,.7);
     // Diffuse fill from the carpet and ceiling on shadowed furniture.
     if(office)outgoingLight+=sqrt(diffuseColor.rgb)*(.069+.045*pool)*vec3(.94,.99,1.0);
     if(room.y==1.&&isGround>.99){
       vec3 r=reflect(normalize(sitePos-cameraPosition),vec3(0.,1.,0.));
       vec2 ceilPoint=p.xz+r.xz*(6.64/max(.01,r.y));
       float inside=1.-smoothstep(24.,27.,abs(ceilPoint.y));
       float strip=abs(fract(ceilPoint.x/3.+.5)-.5);
       float glossy=(1.-smoothstep(.008,.047,strip))*inside;
       outgoingLight+=vec3(1.,.73,.43)*glossy*.31;
     }
   }
 }
 #include <opaque_fragment>`,
      )
  }
  mat.needsUpdate = true
}
