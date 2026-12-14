import * as T from 'three'
import { atmosphere } from './Atmosphere'

// Reflect only the single merged district mesh. No recursive scene render,
// shadow-map pass, or postprocessing. Keep the result till the view changes.
export function riverMirror() {
  const mirror = new T.PerspectiveCamera()
  mirror.layers.set(6)
  const target = new T.WebGLRenderTarget(768, 432)
  const viewProjection = new T.Matrix4(),
    last = new T.Matrix4(),
    projection = new T.Matrix4()
  const clear = new T.Color(),
    forward = new T.Vector3()
  let stamp = -1
  return {
    uniforms: { skylineMap: { value: target.texture }, mirrorVP: { value: viewProjection } },
    dispose: () => target.dispose(),
    update(gl: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, time: number) {
      camera.updateMatrixWorld()
      if (stamp === time && last.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix))
        return
      stamp = time
      last.copy(camera.matrixWorld)
      projection.copy(camera.projectionMatrix)
      mirror.projectionMatrix.copy(projection)
      mirror.position.copy(camera.position)
      mirror.position.y = -3.7 - camera.position.y
      camera.getWorldDirection(forward)
      forward.y *= -1
      mirror.up.set(0, -1, 0)
      mirror.lookAt(forward.add(mirror.position))
      mirror.updateMatrixWorld()
      viewProjection.multiplyMatrices(projection, mirror.matrixWorldInverse)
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
float n(vec2 p){return texture2D(noiseMap,p/256.).r-.5;}
void main(){
 vec2 p=v.xz;
 vec3 eye=normalize(cameraPosition-v);
 float dist=length(cameraPosition-v);
 float a=n(p*vec2(.13,.45)+t*vec2(.23,.48));
 float b=n(p*vec2(.31,1.16)+vec2(.09,-.76)*t);
 float c=n(p*vec2(.065,.032)-t*.035);
 vec2 wave=vec2(.058*a+.021*c+.036*b,.108*b+.066*a+.03*c);
 vec3 norm=normalize(vec3(wave.x,1.,wave.y));
 vec3 ray=reflect(-eye,norm);
 float fres=pow(1.-clamp(eye.y,0.,1.),3.);
 vec3 reflection=skyLight(ray,warmth,night);
 vec4 q=mirrorVP*vec4(v,1.);
 vec2 uv=q.xy/q.w*.5+.5+wave*vec2(.087,.32);
 vec4 city=texture2D(skylineMap,clamp(uv,.001,.999));
 reflection=reflection*(1.-city.a)+city.rgb;
 vec3 deep=mix(vec3(.049,.089,.077),vec3(.006,.013,.024),night);
 vec3 col=mix(deep*(1.+c*.39),reflection*vec3(.58,.69,.74),.20+fres*.48+.32*a+.24*b);
 float chop=n(p*vec2(.54,1.19)-t*.31);
 col+=vec3(.047,.069,.087)*(chop+.46*a)*(1.-.7*night);
 float bridge=(-43.9-.00575*v.x-v.z)/(ray.z+.00575*ray.x);
 float py=bridge*ray.y-1.85;
 float px=v.x+ray.x*bridge;
 if(bridge>0.&&px>200.&&px<780.){
   if(abs(py-11.)<2.)col=col*.69+night*vec3(.05,.29,.46);
   if(py>12.&&py<113.&&abs(px-(351.-29.*pow((py-12.35)/95.15,2.)))<4.) col+=vec3(.14,.17,.19);
 }
 col*=1.-.37*exp(-abs(v.z+43.9+.00575*v.x)*.073);
 col+=pow(max(0.,dot(ray,sun)),520.)*vec3(1.7,1.24,.72)*(1.-night);
 if(v.x>312.&&v.x<737.)col+=vec3(.057,.14,.24)*night*exp(-abs(v.z+43.9+.00575*v.x)*.086)*(.47+a);
 col=mix(col,horizon,smoothstep(530.,2050.,dist));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
