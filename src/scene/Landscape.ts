import stays from './bridge-stays.json'
import * as T from 'three'
import { maps } from './Atmosphere'

export const twilight = { value: 0 }

// Four orthographic Cycles renders share a texture. Anchor each trunk at
// its own root pixel. At high viewing angles tip the crown towards the eye.
const crownVertices = `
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
`
let shadow: T.MeshDepthMaterial | undefined
export function groveDepth() {
  if (shadow) return shadow
  // Use the same canopy alpha and per-tree anchor in the light pass.
  // A rectangular card would cast a solid shadow across the pavement.
  shadow = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  shadow.onBeforeCompile = (shader) => {
    // WebGLShadowMap copies map and alphaTest from the colour material
    // at draw time. That shader supplies its atlas as a custom uniform.
    shader.uniforms.crownAtlas = { value: maps.grove }
    const varying = 'varying vec2 crownUV;\n'
    shader.fragmentShader =
      varying +
      'uniform sampler2D crownAtlas;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'if(texture2D(crownAtlas,crownUV).a<.36)discard;',
      )
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
       vec2 coord;
       ${crownVertices}
       vec4 mvPosition=mv;
       crownUV=coord;
       gl_Position=projectionMatrix*mvPosition;
    `,
      )
  }
  return shadow
}
export function grove() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { atlas: { value: maps.grove }, night: twilight },
    vertexShader: `
  varying vec2 coord; varying vec3 tint; varying float depth;
  void main(){
${crownVertices}    depth=-mv.z;
    tint=instanceColor*(.71+1.08*uv.y);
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

// Share the same world-space surface all the way from Trần Bạch Đằng
// across the span. The gradient changes at the start of the bridge.
const asphalt = `
     vec2 p=sitePos.xz;
     float variation=texture2D(soil,p*.025).r;
     vec3 balance=mix(vec3(3.36,2.98,2.79),vec3(2.15,1.45,1.25),ambientNight);
     diffuseColor.rgb*=texture2D(streetGrain,p*.11).rgb*(1.13+variation*1.27)*balance;`

// The April cross sections contain a lit rim and a darker underside.
// Preserve that separation when a cable narrows to about one display
// pixel. The world-space radius for close inspection remains unchanged.
export function stayMaterial() {
  const m = new T.MeshLambertMaterial({ color: new T.Color(1.27, 1.34, 1.41), emissive: '#282b32' })
  const extent = new T.Vector4()
  const screenHeight = { value: 1 }
  const separation = stays.profiles.reduce((t, p) => t + p.separation, 0) / stays.profiles.length
  const shade = stays.profiles.reduce((t, p) => t + (p.dip / p.sky) ** 2.2, 0) / stays.profiles.length
  m.onBeforeRender = (renderer) => {
    screenHeight.value = Math.max(1, renderer.getCurrentViewport(extent).w)
  }
  m.onBeforeCompile = (s) => {
    s.uniforms.viewHeight = screenHeight
    s.uniforms.apparent = { value: 2 * separation }
    s.uniforms.covered = { value: Math.max(0.06, 1 - 2.16 * (1 - shade)) }
    s.uniforms.ambientNight = twilight
    const fields = 'varying float upperEdge; varying float thinning;\n'
    s.vertexShader =
      fields +
      'uniform float viewHeight,apparent;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      mat4 cable=modelMatrix*instanceMatrix;
      float d=-(viewMatrix*cable*vec4(0.,position.y,0.,1.)).z;
      float size=length(cable[0].xyz)*projectionMatrix[1][1]*.5*viewHeight/max(1.,d);
      float correction=clamp(apparent/max(size,.01),1.,1.71);
      transformed.xz*=correction;
      vec3 along=normalize(cable[1].xyz);
      vec3 radial=normalize(mat3(cable)*normal);
      upperEdge=radial.y/max(.15,sqrt(max(0.,1.-along.y*along.y)));
      thinning=1.-smoothstep(.95,4.1,size);`,
      )
    s.fragmentShader =
      fields +
      'uniform float covered,ambientNight;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float shadowEdge=1.-smoothstep(-.37,.08,upperEdge);
      vec3 shadow=outgoingLight*covered*vec3(.75,.96,1.11);
      vec3 glint=outgoingLight*1.34+vec3(.094);
      outgoingLight=mix(outgoingLight,mix(glint,shadow,shadowEdge),(.36+.64*thinning)*(1.-ambientNight*.64));
      #include <opaque_fragment>`,
      )
  }
  m.customProgramCacheKey = () => 'ba-son-wire'
  return m
}

export function bridgeMaterial() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    const header = 'varying float region; varying vec3 sitePos;\n'
    shader.uniforms.ambientNight = twilight
    shader.uniforms.streetGrain = { value: maps.asphalt }
    shader.uniforms.soil = { value: maps.earth }
    shader.vertexShader =
      header +
      'attribute float surfaceId;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    region=surfaceId;
    sitePos=(modelMatrix*vec4(position,1.)).xyz;`,
      )
    shader.fragmentShader =
      header +
      'uniform sampler2D soil,streetGrain; uniform float ambientNight;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    if(region>.5 && region<1.5){
      ${asphalt}
    } else if (region>1.5) {
      // Mottling and transverse lift lines in the light-coloured concrete
      // are visible on the outer edge of the pylon.
      vec2 st=vec2(sitePos.x+sitePos.z*.38,sitePos.y);
      float grain=texture2D(soil,st*vec2(.21,.31)).r;
      float pale=texture2D(soil,st*vec2(.041,.068)).g;
      float strip=fract(sitePos.y/2.96);
      float joint=1.-smoothstep(0.,.021+fwidth(strip)*.42,min(strip,1.-strip));
      diffuseColor.rgb*=vec3(1.25,1.28,1.28)*(1.+.48*grain+.37*pale-.073*joint);
      diffuseColor.rgb*=.8+.2*smoothstep(3.,23.,sitePos.y);
      totalEmissiveRadiance+=vec3(.078,.083,.080)*(1.-ambientNight);
    } else {
      diffuseColor.rgb*=1.19;
    }`,
      )
  }
  m.userData.groundShader = m.onBeforeCompile
  m.customProgramCacheKey = () => 'bridge-deck'
  return m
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
    shader.uniforms.streetGrain = { value: maps.asphalt }
    shader.fragmentShader =
      'varying vec3 sitePos; uniform sampler2D soil,streetGrain; uniform float ambientNight;\n' +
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
            ? asphalt
            : `
     vec3 tile=texture2D(map,sitePos.xz*.29).rgb;
     float grey=dot(tile,vec3(.299,.587,.114));
     diffuseColor.rgb*=mix(tile,vec3(grey),.79)*mix(5.68,4.38,ambientNight);
     // Open-sky occlusion under the low cantilever. The three planes
     // follow the mapped front, west return and clipped corner.
     vec2 q=sitePos.xz;
     float wall=min(q.y+24.55,min(q.x+39.27+.023*q.y,(q.x*.692+q.y*.722+40.52)));
     float extent=min(16.59-q.y,34.08-q.x);
     float canopy=smoothstep(-.9,3.06,min(extent,wall))*(1.-smoothstep(1.,1.66,sitePos.y));
     float bounce=smoothstep(-4.,.66,min(wall,extent))*(1.-smoothstep(1.,2.,sitePos.y));
     diffuseColor.rgb*=1.-.66*canopy*(1.-ambientNight);
     diffuseColor.rgb*=1.-.26*bounce*(1.-ambientNight);
     totalEmissiveRadiance+=vec3(.488,.333,.191)*ambientNight*(.72*bounce+.45*canopy);`,
      )
  }
  m.userData.groundShader = m.onBeforeCompile
  m.customProgramCacheKey = () => k
  return m
}
