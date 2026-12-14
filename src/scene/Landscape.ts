import * as T from 'three'
import { maps } from './Atmosphere'

export const twilight = { value: 0 }

// Four orthographic Cycles renders share a texture. Anchor each trunk at
// its own root pixel. At high viewing angles tip the crown towards the eye.
export function grove() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { atlas: { value: maps.grove }, night: twilight },
    vertexShader: `
  varying vec2 coord; varying vec3 tint; varying float depth;
  void main(){
    mat4 m=modelMatrix*instanceMatrix;
    vec3 root=m[3].xyz;
    float seed=fract(sin(dot(root.xz,vec2(12.989,78.233)))*43758.54);
    float id=floor(seed*4.);
    vec2 tile=vec2(mod(id,2.),1.-floor(id*.5));
    vec2 anchor=id<1.?vec2(.51,.023):id<2.?vec2(.46,.026):id<3.?vec2(.41,.127):vec2(.72,.112);
    coord=(tile+mix(vec2(.012),vec2(.988),uv))*.5;
    vec2 offset=(uv-anchor)*vec2(length(m[0].xyz),length(m[1].xyz));
    if(fract(seed*31.)>.5)offset.x*=-1.;
    vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
    vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
    vec3 vertical=normalize(mix(vec3(0.,1.,0.),up,smoothstep(.20,.99,1.-up.y)*.74+.18));
    vec3 world=root+right*offset.x+vertical*offset.y;
    vec4 mv=viewMatrix*vec4(world,1.);
    depth=-mv.z;
    tint=instanceColor*(.65+.63*uv.y);
    gl_Position=projectionMatrix*mv;
  }`,
    fragmentShader: `
   uniform sampler2D atlas;
   uniform float night;
   varying vec2 coord; varying vec3 tint; varying float depth;
   void main(){
    vec4 leaf=texture2D(atlas,coord);
    if(leaf.a<.105)discard;
    vec3 color=max(leaf.rgb,vec3(.037,.059,.021))*tint*vec3(.92,1.17,.75)*(1.25-night*.55);
    color*=1.-.34*smoothstep(.09,.67,night);
    color=mix(color,mix(vec3(.26,.37,.48),vec3(.069,.066,.1),night),1.-exp(-depth*depth*.000000088));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
}

export function siteMaterial(k: string) {
  const field = k === 'field'
  const road = k === 'asphalt'
  const m = new T.MeshLambertMaterial({ map: field ? maps.grass : road ? maps.asphalt : maps.paving })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 sitePos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    sitePos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`,
      )
    shader.uniforms.ambientNight = twilight
    shader.uniforms.soil = { value: maps.earth }
    shader.fragmentShader =
      'varying vec3 sitePos; uniform sampler2D soil; uniform float ambientNight;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        field
          ? `
     vec2 p=sitePos.xz;
     vec3 ground=texture2D(map,p*.052).rgb;
     vec3 dirt=texture2D(soil,p*.013).rgb;
     vec3 flecks=texture2D(map,vec2(p.y,-p.x)*.011).rgb;
     float path=1.-smoothstep(1.7,4.8,abs(p.x+19.+sin(p.y*.047)*7.));
     diffuseColor.rgb*=mix((ground+flecks)*vec3(.37,.79,.51),dirt,clamp(.16+path*.59+dirt.r*1.5-flecks.g*1.51,0.,1.));`
          : road
            ? `
     vec2 p=sitePos.xz;
     float variation=texture2D(soil,p*.025).r;
     vec3 balance=mix(vec3(3.36,2.98,2.79),vec3(2.15,1.45,1.25),ambientNight);
     diffuseColor.rgb*=texture2D(map,p*.11).rgb*(1.13+variation*1.27)*balance;`
            : `
     vec3 tile=texture2D(map,sitePos.xz*.29).rgb;
     float grey=dot(tile,vec3(.299,.587,.114));
     diffuseColor.rgb*=mix(tile,vec3(grey),.91)*mix(6.4,4.1,ambientNight);`,
      )
  }
  m.userData.groundShader = m.onBeforeCompile
  m.customProgramCacheKey = () => k
  return m
}
