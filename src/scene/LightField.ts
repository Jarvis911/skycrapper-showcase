import * as T from 'three'
import { solarUniform, nightAmount } from './SunPosition'
import { height, type View } from '../model'

// Evaluate the footprint of the perimeter glazing on interior surfaces.
// One shared uniform lets the floor, furniture and trims move through the
// same light field as the sun changes without adding hundreds of lights.
const room = new T.Vector4()
export function updateField(v: View) {
  room.set(
    height(v.floor),
    v.mode === 'Walkthrough' && v.floor !== 5
      ? v.layout === 'Bare Shell' && v.floor >= 6
        ? 100
        : v.floor
      : 0,
    v.time,
    nightAmount(v.time),
  )
}

export function addIndoorLighting(mat: T.Material) {
  const prior = mat.onBeforeCompile
  mat.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    shader.uniforms.room = new T.Uniform(room)
    shader.uniforms.roomSun = solarUniform
    shader.vertexShader =
      'varying vec3 sitePos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
 #include <project_vertex>
 #ifdef USE_INSTANCING
   sitePos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #else
   sitePos=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif`,
      )
    shader.fragmentShader =
      'uniform vec4 room; uniform vec3 roomSun; varying vec3 sitePos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 if(room.y!=0.){
   vec3 p=sitePos-vec3(0.,room.x,0.);
   if(room.y==1. && abs(p.z+2.22)<14.03 && p.x>64.93 && p.x<82.08 && p.y<4.05){
      vec2 retail=vec2(-p.z-2.22,p.x-74.65);
      float aisle=abs(fract(retail.x/3.+.5)-.5)*3.;
      float shelf=(1.-smoothstep(.52,1.03,aisle))*smoothstep(1.,2.32,abs(retail.x))*(1.-smoothstep(2.58,3.1,abs(retail.y-1.33)));
      float cooler=exp(-abs(retail.y-5.58)*2.);
      float checkout=exp(-abs(retail.y+4.62)*1.56)*(1.-smoothstep(2.97,3.52,abs(retail.x-5.52)));
      float ceiling=exp(-abs(p.y-3.67)*3.);
      float floorMask=1.-smoothstep(.035,.25,p.y);
      float lamp=pow(.5+.5*cos((retail.y+1.)*3.14159),7.);
      vec3 fill=vec3(.89,.972,1.03)*(.55+.17*lamp+.16*ceiling+.34*cooler);
      fill+=vec3(.43,.226,.064)*checkout;
      // Warm strips within the heated case, darker shelf recesses below.
      vec3 rack=vec3(retail.x-5.52,p.y,retail.y+4.62);
      if(rack.x<.28 && rack.x> -2.97 && abs(rack.z)<.41 && rack.y>1.07 && rack.y<1.84){
         float emitter=fract((rack.y-1.064)/.255);
         fill+=vec3(1.32,.69,.25)*(.41+emitter);
      }
      if(abs(rack.x)<3.11&&abs(rack.z)<.66&&p.y<1.) {
         outgoingLight*=.56+.39*fract((p.y-.105)/.219);
      }
      outgoingLight=outgoingLight*.59+fill*(.34*diffuseColor.rgb+.059*sqrt(diffuseColor.rgb));
      outgoingLight*=1.-floorMask*(.57*shelf+.33*checkout+.32*cooler);
      if(floorMask>.9){
        vec3 dir=reflect(normalize(sitePos-cameraPosition),vec3(0.,1.,0.));
        vec2 q=retail+dir.xz*3.66/max(.01,dir.y);
        float glow=pow(.5+.5*cos((q.y-1.)*3.14159),32.);
        outgoingLight+=vec3(.104,.121,.143)*glow*(1.-smoothstep(5.,8.,abs(q.y+1.8)));
      }
   }
   bool office=room.y>=6.;
   vec2 lim=office?vec2(25.,20.):vec2(32.,26.);
   float ceiling=room.y==100.?3.95:office&&p.x>15.&&p.z>10.?3.66:office?2.75:(room.y==1.?4.97:3.95);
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
     vec2 rayToGlass=(lim-sign(roomSun.xz)*p.xz)/max(vec2(.00001),abs(roomSun.xz));
     float t=min(rayToGlass.x,rayToGlass.y);
     float rayHeight=p.y+t*roomSun.y;
     vec2 pane=p.xz+t*roomSun.xz;
     float glassAxis=rayToGlass.x<rayToGlass.y?pane.y:pane.x;
     float frameDistance=abs(fract(office?(glassAxis+(rayToGlass.x<rayToGlass.y?20.:25.))/2.:glassAxis/1.51)-.5);
     float sunlit=(1.-smoothstep(ceiling-.4,ceiling-.18,rayHeight))*step(.19,rayHeight)*smoothstep(.018,.068,.5-frameDistance);
     sunlit*=smoothstep(.0,.12,roomSun.y)*(1.-room.w)*step(0.,room.y)*(1.-isCeiling);
     vec3 glare=mix(vec3(.85,.9,1.),vec3(1.45,.84,.44),smoothstep(13.,17.,room.z));
     if(office&&room.y<100.){
       float reveal=exp(-abs(ceiling-p.y)*3.9);
       float bank=1.-smoothstep(.48,1.74,abs(abs(p.x)-7.37)-5.845);
       float row=exp(-abs(abs(p.z-12.45)-2.65)*1.85)*bank;
       float screen=exp(-abs(p.z-18.98)*2.18)*bank;
       float carpetShadow=1.-isGround*(.32*row+.43*screen);
       bounce*=vec3(.799,.867,.944)*carpetShadow;
       bounce+=row*vec3(.51,.45,.34)*smoothstep(.49,.9,p.y)*(1.-reveal);
       sunlit*=.92;
       if(p.x>15.&&p.z>10.){
        bounce*=.72-.29*reveal;
        sunlit*=.85;
        bounce+=vec3(.13,.159,.195)*nearWindow;
        float carpet=step(.01,p.y)*(1.-smoothstep(.03,.36,p.y));
        bounce*=1.-.31*carpet;
       }
     }
     if(room.y==100.){
       // The open slab receives a cool diffuse wash and grazing window glare.
       float opening=max(0.,min(1.,(abs(p.z)-8.)*.88));
       float core=exp(-abs(abs(p.z)-8.25)*4.)*(1.-smoothstep(11.,14.,abs(p.x)));
       bounce=vec3(.72,.91,.886)*(.803+1.28*nearWindow+.14*pool);
       bounce*=1.-.36*core*isGround;
       glare=vec3(1.72,1.97,1.68);
       sunlit*=step(0.,p.z)*smoothstep(2.54,3.59,wall+2.54);
       float grazing=pow(1.-abs(normalize(cameraPosition-sitePos).y),3.);
       outgoingLight+=vec3(.074,.106,.101)*grazing*(.45+nearWindow)*isGround*opening;
       outgoingLight*=1.-.11*isCeiling;
       if(p.y>2.77){
         vec3 wn=inverseTransformDirection(normal,viewMatrix);
         vec3 reflected=reflect(normalize(sitePos-cameraPosition),wn);
         float panel=pow(abs(reflected.z),7.);
         float spec=pow(.5+.5*sin(reflected.x*21.+reflected.z*6.),6.);
         outgoingLight+=diffuseColor.rgb*(.07+.47*panel+.16*spec)*vec3(.76,.964,.96);
       }
     }
     if(room.y==1.){
      sunlit*=.08;
      bounce*=vec3(.86,.89,.961);
      float rib=exp(-abs(p.z-12.7)*1.12);
      bounce+=vec3(1.0,.71,.44)*rib*(.31+3.12*exp(-abs(p.y-4.9)*3.6)+1.63*exp(-abs(p.y-.11)*1.47));
      bounce+=vec3(1.,.76,.48)*exp(-length(vec2(p.z-15.9,max(abs(p.x)-1.71,0.)))*4.)*(1.-smoothstep(.03,.31,p.y));
     }
     bounce+=sunlit*glare*1.33;
     if(abs(p.x)<13.38&&abs(p.z)>4.89&&abs(p.z)<8.19&&(office||room.y==1.)){
       float strip=exp(-abs(sin((p.x+1.33)*.1*11.81))*4.);
       float sideLight=exp(-abs(abs(p.z)-5.29)*2.);
       bounce=vec3(1.,.864,.704)*(.94+.33*strip+sideLight*.76);
     }
     outgoingLight*=bounce*occlusion;
     outgoingLight+=diffuseColor.rgb*(pool*.14+.064)*vec3(1.,.87,.7);
     // Diffuse fill from the carpet and ceiling on shadowed furniture.
     if(office&&p.z>8.25&&p.z<17.2&&abs(p.x)<13.7){
        vec2 table=vec2(mod(abs(p.x)-1.24,1.74)-.87,min(abs(p.z-9.8),abs(p.z-15.1)));
        float ambient=exp(-table.y*1.43);
        if(isGround>.8)outgoingLight*=1.-.35*ambient;
        if(p.y>.759&&p.y<.774) {
          float reading=exp(-dot((table-vec2(-.46,.60))*vec2(7.,6.),(table-vec2(-.46,.60))*vec2(7.,6.)));
          outgoingLight=outgoingLight*(1.-ambient*.53)+vec3(.29,.17,.075)*reading;
        }
      }
      if(office)outgoingLight+=sqrt(diffuseColor.rgb)*(.041+.032*pool)*vec3(.94,.99,1.0);
     if(room.y==1.){
       // Warm diffuse bounce from the limestone and the backlit bronze screen.
       float wash=exp(-abs(p.z-13.45)*.6)*(.57+.43*cos(p.x*2.39));
       float wallFill=.057+.119*wash;
       #ifdef USE_CSM
         wallFill+=.124+.118*wash+.073*isGround;
         outgoingLight*=vec3(1.02,1.066,1.12);
       #endif
       outgoingLight+=sqrt(diffuseColor.rgb)*wallFill*(1.-isCeiling)*vec3(1.,.932,.82);
     }
     if(office && abs(p.x)<13.315 && abs(abs(p.z)-6.65)<1.54){
       float poolX=pow(abs(cos((p.x+1.33)*1.181)),12.);
       float cove=exp(-abs(abs(abs(p.z)-6.65)-1.417)*7.);
       outgoingLight*=vec3(.86,.755,.711)*(.69+.285*poolX+.24*cove);
       outgoingLight+=vec3(1.,.71,.48)*(poolX*.22*isGround+cove*.82*smoothstep(1.73,2.59,p.y));
     }
     if(office && p.x>=15. && p.z<3.51 && p.z> -19.7){
       float vanityZ=mod(p.z+19.7,7.73);
       float faceLight=exp(-abs(vanityZ-.52)*2.5);
       float poolX=pow(abs(cos((p.x-18.47)*2.137)),9.);
       float uplight=exp(-abs(vanityZ-.83)*3.)*(1.-smoothstep(.04,.43,p.y));
       outgoingLight*=vec3(.88,.90,.934)*(.46+.23*poolX+.38*faceLight);
       outgoingLight+=vec3(.98,.77,.48)*uplight*.283;
       outgoingLight+=vec3(1.,.89,.72)*.28*faceLight*smoothstep(2.14,2.56,p.y);
     }
     // Broad sources along each pendant and the copper light that grazes
     // the floor through the west glazing as the sun approaches the river.
     if(office&&room.y<100.){
       float west=smoothstep(14.,16.6,room.z)*(1.-smoothstep(17.4,18.25,room.z));
       vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
       float glassLight=exp(-max(0.,wall)*.255);
       float ceilingWash=exp(-abs(ceiling-p.y)*4.);
       float fromGlass=max(0.,dot(nWorld,roomSun));
       float bay=smoothstep(13.,18.,p.x)*smoothstep(8.,11.,p.z);
       float deskRow=abs(abs(p.z-12.45)-2.65);
       float desks=1.-smoothstep(12.7,13.85,abs(p.x));
       float pendant=exp(-deskRow*1.31)*desks;
       float slats=(1.-smoothstep(.72,1.,abs(p.z-12.51)))*desks;
       float worktop=exp(-abs(p.y-.785)*3.95);
       float lamp=exp(-7.*abs(mod(abs(p.x)-.825,1.74)-.87))*worktop*pendant;
       float gridShadow=1.-.52*isGround*desks*exp(-deskRow*1.07);
       float feet=1.-.55*isGround*bay*exp(-abs(p.x-23.58)*2.7);
       float fill=(.49+.26*glassLight+.12*pool+.065*pendant);
       outgoingLight*=vec3(.92,1.,1.1)*fill*feet*gridShadow;
       outgoingLight+=diffuseColor.rgb*(vec3(1.0,.69,.37)*(.29*pendant+.98*lamp+.19*slats*ceilingWash)
          +vec3(.63,.79,1.)*.24*glassLight*(1.-room.w));
       float strip=exp(-pow(abs(deskRow)*1.5,2.))*desks;
       outgoingLight+=vec3(.21,.125,.058)*strip*ceilingWash;
       outgoingLight+=diffuseColor.rgb*vec3(1.,.49,.17)*west*(sunlit*(.8+1.2*fromGlass)+glassLight*(.18+.51*fromGlass));
       outgoingLight+=vec3(.052,.029,.012)*west*glassLight;
     }
     if(room.y==1.&&isGround>.99){
       outgoingLight+=diffuseColor.rgb*vec3(.44,.39,.34);
       vec3 r=reflect(normalize(sitePos-cameraPosition),vec3(0.,1.,0.));
       vec2 ceilPoint=p.xz+r.xz*(4.94/max(.01,r.y));
       float inside=1.-smoothstep(24.,27.,abs(ceilPoint.y));
       float strip=abs(fract(ceilPoint.x/3.+.5)-.5);
       float glossy=(1.-smoothstep(.008,.047,strip))*inside;
       outgoingLight+=vec3(1.,.73,.43)*glossy*.038;
     }
   }
 }
 #include <opaque_fragment>`,
      )
  }
  mat.needsUpdate = true
}
