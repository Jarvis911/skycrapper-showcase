import { reflectedLens } from './Reflection'
import * as T from 'three'
import { launchFrame, wakeLength } from './Launch'
import { atmosphere } from './Atmosphere'

// Reflect the district, the bridge and the near residential façades. No recursive scene render,
// shadow-map pass, or postprocessing. Keep the result till the view changes.
export function riverMirror() {
  const mirror = new T.PerspectiveCamera()
  mirror.layers.set(6)
  const target = new T.WebGLRenderTarget(768, 432)
  const viewProjection = new T.Matrix4(),
    last = new T.Matrix4(),
    projection = new T.Matrix4()
  const clear = new T.Color()
  let stamp = -1,
    lastLaunch = false
  return {
    uniforms: {
      trailLength: { value: wakeLength },
      launch: { value: launchFrame },
      skylineMap: { value: target.texture },
      mirrorVP: { value: viewProjection },
    },
    dispose: () => target.dispose(),
    update(gl: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, time: number, active: boolean) {
      camera.updateMatrixWorld()
      if (
        stamp === time &&
        lastLaunch === active &&
        last.equals(camera.matrixWorld) &&
        projection.equals(camera.projectionMatrix)
      )
        return
      lastLaunch = active
      stamp = time
      last.copy(camera.matrixWorld)
      projection.copy(camera.projectionMatrix)
      reflectedLens(camera, mirror)
      viewProjection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      const prev = gl.getRenderTarget(),
        alpha = gl.getClearAlpha()
      const { autoUpdate, needsUpdate } = gl.shadowMap
      gl.getClearColor(clear)
      try {
        gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = false
        gl.setRenderTarget(target)
        gl.setClearColor(0, 0)
        gl.clear()
        gl.render(scene, mirror)
      } finally {
        gl.setRenderTarget(prev)
        gl.setClearColor(clear, alpha)
        gl.shadowMap.autoUpdate = autoUpdate
        gl.shadowMap.needsUpdate = needsUpdate
      }
    },
  }
}

export const riverFS = `
${atmosphere}
varying vec3 v;
uniform vec3 sun,horizon;
uniform float t,night,warmth;
uniform sampler2D noiseMap,skylineMap;
uniform mat4 mirrorVP;
uniform vec4 launch;
uniform float showWake,trailLength;

// The view along the surface is very oblique. Isotropic mip levels blur
// the ripple pattern to horizontal stripes. Select by across-wave coverage
// and attenuate the sharpest component with distance.
float n(vec2 p,float lod){return textureLod(noiseMap,p/256.,max(lod,0.)).r-.5;}
float wake(vec2 p,float a,float b,float lod){
 vec2 d=p-launch.xy;
 float trail=dot(d,launch.zw);
 float crossTrack=abs(dot(d,vec2(-launch.w,launch.z)));
 float width=1.2+.265*max(trail,0.);
 float propwash=1.-smoothstep(.1,width+1.35,crossTrack+a*.51);
 float foam=n(vec2(trail-t*1.37,crossTrack+t*.28)*vec2(1.67,2.83),lod);
 float edge=exp(-abs(crossTrack-width-.59*b)*1.1);
 float churning=max(.0,.82+foam*.74+b*.57);
 return showWake*max(propwash*.98,edge*.67)*churning*
    smoothstep(-1.4,.5,trail)*(1.-smoothstep(2.,trailLength,trail));
}
void main(){
 vec2 p=v.xz;
 vec3 eye=normalize(cameraPosition-v);
 float dist=length(cameraPosition-v);
 float footprint=min(length(dFdx(p)),length(dFdy(p)));
 float lod=log2(max(.007,footprint));
 vec2 flow=mat2(.976,-.217,.217,.976)*p;
 float c=n(flow*vec2(.061,.036)-t*.035,lod-3.);
 float a=n(flow*vec2(.29,.85)+t*vec2(.23,.48)+c,lod-1.);
 float b=n(flow*vec2(.96,2.53)+vec2(.09,-.93)*t+c*.5,lod+.87);
 float chop=n(mat2(.84,.54,-.54,.84)*p*vec2(2.4,5.9)-t*.56,lod+1.8);
 float ripple=n(p*vec2(4.9,8.4)+t*vec2(.48,1.41),lod+2.31);
 vec2 wave=vec2(.052*a+.031*c+.05*b,.119*b+.088*a+.03*c)+vec2(chop*.07,ripple*.063);
 vec3 norm=normalize(vec3(wave.x,1.,wave.y));
 vec3 ray=reflect(-eye,norm);
 float fres=pow(1.-clamp(eye.y,0.,1.),3.);
 vec3 reflection=skyLight(ray,warmth,night);
 vec4 q=mirrorVP*vec4(v,1.);
 vec2 uv=q.xy/q.w*.5+.5+wave*vec2(.113,.392);
 vec4 city=texture2D(skylineMap,clamp(uv,.001,.999));
 float valid=step(0.,q.w)*step(.001,uv.x)*step(.001,uv.y)*step(uv.x,.999)*step(uv.y,.999);
 reflection=mix(reflection,reflection*(1.-city.a)+city.rgb,valid);
 vec3 deep=mix(vec3(.049,.089,.077),vec3(.006,.013,.024),night);
 float daylight=1.-smoothstep(.04,.54,night);
 // Muddy water masks part of the reflected image, especially where the
 // sky is occluded. The longer grazing path collects more scattered light.
 vec3 col=mix(deep*(1.+c*.39),reflection*vec3(.58,.69,.74),(.20+fres*.48+.31*a+.21*b)*(1.-daylight*.37));
 float lee=mix(.54,1.38,smoothstep(-.18,.21,c+.39*a));
 float breakUp=chop+.43*a+.53*b+.53*ripple;
 col+=vec3(.218,.343,.373)*daylight*(.37+.63*fres)*(.92+.22*c+.18*a);
 col+=vec3(.052,.072,.089)*breakUp*(1.-.72*night)*(1.+daylight*(1.55+1.12*fres))*lee;
 col+=vec3(.22,.34,.41)*daylight*pow(abs(1.78*b),4.)*fres;
 float foam=wake(p,a,b,lod+1.4);
 col=mix(col,vec3(1.65,1.69,1.61)*(1.-night*.89),clamp(foam,0.,1.));
 col*=1.-.37*exp(-abs(v.z+43.9+.00575*v.x)*.073);
 col+=pow(max(0.,dot(ray,sun)),520.)*vec3(1.7,1.24,.72)*(1.-night);
 if(v.x>312.&&v.x<737.)col+=vec3(.057,.14,.24)*night*exp(-abs(v.z+43.9+.00575*v.x)*.086)*(.47+a);
 col=mix(col,horizon,smoothstep(530.,2050.,dist));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
