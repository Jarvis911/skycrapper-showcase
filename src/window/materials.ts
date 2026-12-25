// These textures are graded display-space panoramas. All shader outputs are sRGB.
export const exteriorVertex = `
varying vec3 p;
varying vec2 st;
void main(){
 st=uv;
 p=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const sky = `
uniform sampler2D city,skyline;
varying vec3 p;
varying vec2 st;
const float PI=3.14159265;
vec3 viewCity(vec3 d,float offset,float elevation){
 vec2 q=vec2(atan(d.x,-d.z)/(2.*PI)+offset,.5+asin(clamp(d.y,-1.,1.))/PI+elevation);
 // Longitude jumps by one turn at the rear meridian. Use a fixed
 // panorama level so implicit derivatives never blur a vertical stripe.
 vec3 c=textureLod(city,q,0.).rgb;
 float mist=smoothstep(.39,.53,q.y);
 c=mix(c,vec3(dot(c,vec3(.29,.58,.13))),.26);
 return c*mix(vec3(.69,.65,.68),vec3(.8,.83,.86),mist)+vec3(.023,.041,.067)*mist;
}
`
export const skyline =
  sky +
  `
uniform float bearing;
void main(){
 vec3 d=normalize(p-cameraPosition);
 float a=atan(d.x,-d.z)+bearing;
 a=atan(sin(a),cos(a))*1.58-bearing;
 float b=clamp(asin(d.y)*1.74+.115,-1.49,1.49);
 vec3 c=viewCity(vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b)),.375,0.);
 gl_FragColor=vec4(c*.94,1.);
}`
export const glass =
  sky +
  `
uniform vec3 wall;
uniform sampler2D portal;
uniform vec2 pixels;
uniform vec2 focus;
uniform float arrival;
uniform sampler2D windows,room;
float rand(float f){return fract(sin(f*13.17)*143.9);}
void main(){
 vec2 g=st*wall.xy;
 float row=floor(g.y);
 vec2 f=fract(g);
 vec3 d=normalize(p-cameraPosition);
 vec3 n=vec3(sin(wall.z),0.,cos(wall.z));
 vec3 r=reflect(d,n);
 float seed=row+floor(wall.z*19.);
 float shift=floor(rand(seed)*32.);
 vec2 uv=vec2((g.x+shift)/32.,(mod(row+floor(wall.z*5.),8.)+f.y)/8.);
 vec3 c=texture2D(windows,uv).rgb;
 float light=rand(seed*7.+floor(g.x/5.));
 float podium=1.-step(6.,wall.y);
 float front=abs(n.z);
 float flex=.007*(rand(floor(g.x)+row*87.)-.5)+.003*sin(f.x*6.28)*sin(f.y*3.14);
 vec3 refl=viewCity(normalize(r+vec3(flex,flex+.012*rand(floor(g.x)),0.)),.51,0.);
 vec3 evening=texture2D(skyline,clamp(vec2(.49-r.x*.58,.46+r.y*.99+flex),.001,.999)).rgb;
 refl=mix(refl,evening,.48*smoothstep(-.3,.15,r.z));
 float power=mix(.17,1.04,step(.62,light))+podium*.29;
 c=c*power+refl*(.32+front*.12+.39*pow(1.-abs(dot(n,d)),3.))*vec3(.68,.86,1.1);
 float trim=min(f.x,1.-f.x);
 float metal=1.-smoothstep(.025,.061,trim);
 c=mix(c,vec3(.035,.064,.084),metal*.87);
 c+=vec3(.21,.22,.24)*(1.-smoothstep(.0,.019,abs(f.x-.056)))*front;
 c*=.61+.39*smoothstep(.02,.10,min(f.y,1.-f.y));
 float edge=min(g.x,wall.x-g.x);
 c+=vec3(.92,.68,.43)*(.48*exp(-edge*6.)+.56*exp(-(wall.y-g.y)*7.));
 vec2 gap=abs(g-focus);
 if(max(gap.x,gap.y)<.5){
  vec2 coords=vec2(.5+(.5-f.x)*(-.16),.5+(f.y-.5)*.64);
  vec3 inside=mix(texture2D(room,coords).rgb,texture2D(portal,gl_FragCoord.xy/pixels).rgb,smoothstep(.39,.54,arrival));
  float pane=smoothstep(.02,.07,trim)*smoothstep(.025,.06,min(f.y,1.-f.y));
  c=mix(c,inside,pane*(.85+.15*smoothstep(.18,.66,arrival)));
  c+=vec3(1.,.79,.47)*(1.-arrival)*(.25+1.-pane);
 }
 gl_FragColor=vec4(c,1.);
}`
export const plaza =
  sky +
  `
void main(){
 vec2 w=abs(p.xz)-vec2(34.,23.);
 float d=length(max(w,vec2(0.)));
 vec2 tile=fract(p.xz/1.4);
 float pad=smoothstep(0.,.04,min(tile.x,tile.y));
 float edge=exp(-abs(d-5.5)*4.);
 float street=exp(-abs(d-13.)*2.);
 vec3 c=vec3(.15,.17,.2)*(.67+.33*pad)*(1.-.67*smoothstep(5.5,6.,d));
 c+=vec3(1.,.64,.29)*(.7*edge+.32*street+.45*exp(-d*.61));
 c+=vec3(.31,.17,.07)*exp(-abs(d-9.)*.47)*pow(abs(sin((p.x+p.z)*.42)),12.);
 gl_FragColor=vec4(c,1.-smoothstep(4.,26.,d));
}`
export const cityView =
  sky +
  `
uniform float heading,level;
void main(){
 vec3 d=normalize(p-cameraPosition);
 // A rectilinear skyline plate, projected from the eye. Continue the
 // hemisphere at oblique angles and above the photographic horizon.
 vec3 c=viewCity(d,heading,.013-.044*level);
 float angle=(heading-.988)*2.*PI;
 vec2 dir=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d.xz;
 vec2 uv=vec2(.47,.542-.104*level)+vec2(-.322,.525)*vec2(dir.x,d.y)/max(.01,dir.y);
 vec2 border=min(uv,1.-uv);
 float weight=smoothstep(.0,.115,border.x)*smoothstep(.0,.04,border.y)*smoothstep(.22,.38,dir.y);
 vec3 plate=texture2D(skyline,uv).rgb;
 gl_FragColor=vec4(mix(c,plate*vec3(.93,.943,1.024),weight),1.);
}`

export const furnitureVertex = `
attribute vec4 finish;
attribute vec3 irradiance;
varying vec4 surface;
varying vec3 p,n,local;
varying vec2 st;
varying vec3 illumination;
void main(){
 st=uv;
 local=position;
 surface=finish;
 illumination=irradiance;
 p=(modelMatrix*vec4(position,1.)).xyz;
 n=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const furniture =
  sky +
  `
uniform sampler2D walnut,parquet,wool,reflection,lilies,marble,river;
uniform samplerCube loungeProbe,boardProbe;
uniform bool probed;
uniform float lights,screen,opening,second,clock;
varying vec3 illumination;
varying vec4 surface;
varying vec3 n,local;
float sq(float a){return a*a;}
float hash(vec2 a){
 vec3 p=fract(a.xyx*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec2 q){
 vec2 a=floor(q),b=fract(q);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float rock(vec2 p){
 return noise(p)*.52+noise(p*2.17)*.264+noise(p*4.04)*.138+noise(p*8.54)*.073+noise(p*18.7)*.032;
}
vec3 environment(vec3 d,float blur){
 if(probed && p.z> -3.42){
   bool board=p.x>4.;
   vec3 localPos=p-vec3(board?8.:0.,1.54,0.);
   vec3 limit=(sign(d)*vec3(4.,1.62,3.44)-localPos)/(d+vec3(.00001));
   vec3 sampleDir=localPos+d*max(0.,min(limit.x,min(limit.y,limit.z)));
   return board?textureLod(boardProbe,sampleDir,blur).rgb:textureLod(loungeProbe,sampleDir,blur).rgb;
 }
 return textureLod(reflection,vec2(atan(d.x,-d.z)/(2.*PI)+.5,.5+asin(clamp(d.y,-1.,1.))/PI),blur).rgb;
}
void main(){
 int m=int(surface.w+.5);
 vec3 N=normalize(n),v=normalize(cameraPosition-p);
 if(dot(N,v)<0.)N=-N;
 vec3 R=reflect(-v,N);
 vec3 c=surface.rgb;
 vec2 q=abs(N.y)>.65?local.xz:abs(N.z)>abs(N.x)?local.xy:local.zy;
 float facing=clamp(dot(N,v),0.,1.);
 float fresnel=pow(1.-facing,4.);
 float light=illumination.x*(255./134.);
 float spec=.024,rough=5.;
 float center=p.x>4.?8.:0.;
 float openingHere=p.x>4.?second:opening;
 float edge=max(abs(p.x-center)*.826,abs(p.z));
 float bounce=max(0.,p.y-2.43)*exp(-abs(edge-2.84)*4.)*step(-3.38,p.z);
 vec3 emission=vec3(0.);
 if(m==1){
   vec2 grain=abs(N.y)>.65?q:q.yx;
   vec3 tex=texture2D(walnut,grain*vec2(.58,.78)).rgb;
   c*=clamp((tex-.49)*2.2+.92,.48,1.34);
   spec=.085;rough=3.15;
 }else if(m==2){
   vec3 tex=texture2D(wool,q*1.72).rgb;
   c*=.22+tex*1.96;c+=fresnel*.11;spec=.014;
 }else if(m==3){
   vec3 stone=texture2D(marble,q*.194).rgb;
   c*=.14+stone*vec3(1.21,1.43,1.72);
   spec=.19;rough=2.;
 }else if(m==4){
   c=c*(.35+.32*light+environment(R,1.68)*1.14);spec=.34;rough=1.03;
 }else if(m==5){
   emission=c*1.59;c=vec3(.0);
 }else if(m==6){
   vec3 tex=texture2D(parquet,q*.284).rgb;
   c=tex*vec3(.87,.85,.86);rough=2.9;spec=.14;
 }else if(m==7){
   c=vec3(.025,.028,.038);
   spec=.205;rough=1.36;
   emission=screen*texture2D(river,.5+(st-.5)*.82+vec2(.08*sin(clock*.33),.0)).rgb;
 }else if(m==8){
   emission=vec3(1.,.69,.37)*(.82+.13*sin(atan(n.x,n.z)*104.));
   c*=.38;
 }else if(m==9){
   c*=.73+texture2D(wool,q).r*.57;
   light=.55+.25*pow(abs(N.z),2.)+.072*N.x;spec=.0;
 }else if(m==10){
   if(p.x<3.){c=texture2D(lilies,(st-.5)*vec2(.765,.97)+.5).rgb*1.23;}else{
   float cut=rock(st*3.)*.18;
   c=mix(vec3(.73,.39,.22),vec3(.92,.82,.67),smoothstep(.45,.47,st.y+cut));
   if(length((st-vec2(.58,.67))*vec2(1.,1.04))<.16)c=vec3(.72,.338,.165);
   if(st.y<.27+cut*1.4-.2*st.x)c=vec3(.188,.25,.236);
   if(st.y<.08+cut+.15*st.x)c=vec3(.086,.115,.128);
   c*=.8+.42*noise(q*154.);}
 }else if(m==11){
   float leaf=abs(st.x-.5);
   float veins=smoothstep(.92,1.,cos(88.*st.y-16.*leaf));
   light=.37+.48*max(0.,N.y)+.21*light;
   c*=.82+abs(N.y)*.28+.16*veins+.45*exp(-leaf*91.);
   spec=.116;rough=2.4;
 }
 if(p.z< -2.85&&p.x<2.&&! (m==5)&&p.y<2.88&&p.y>.57){
  float spot=exp(-max(0.,mod(.6-p.y,.449))*10.);
  if(abs(p.x+2.34)<.83||abs(p.x-1.16)<.83)
    emission+=vec3(.66,.333,.14)*spot*max(0.,N.z)*.64;
 }
 vec3 warm=vec3(1.032,.962,.894);
 vec3 ambient=mix(vec3(.28,.362,.526),warm,lights);
 vec3 h=c*min(light,1.53)*ambient;
 // Reflected spill from the playing screen onto fabric and the TV surround.
 h+=screen*vec3(.06,.091,.24)*exp(-.66*length((p-vec3(-3.77,1.52,0.))*vec3(.46,1.,1.)))*max(.17,-N.x);
 if(m==3&&N.y>.9&&p.x>7.&&p.y>.78&&p.y<.82&&R.y>.001){
   vec2 ray=p.xz+R.xz*((2.22-p.y)/R.y);
   ray.y-=clamp(round(ray.y/1.18),-1.,1.)*1.18;
   float ring=abs(length(ray-vec2(8.,0.))-.465);
   h+=vec3(1.,.79,.51)*(.27*exp(-ring*14.)+.14*exp(-ring*4.))*lights;
 }
 if(p.x< -3.36 && abs(p.z)<1.96 && p.y<.24)
   h+=vec3(.65,.33,.125)*exp(-sq((p.x+3.615)*5.));
 if(p.y<.06&&p.x<2.6&&p.x> -2.6&&abs(p.z)<2.){
   vec2 a=(p.xz+vec2(.136,.05));
   h*=.58+.42*smoothstep(.47,.81,length(a));
   h*=.68+.32*smoothstep(.4,.71,length(vec2((p.x-1.39),max(0.,abs(p.z+.14)-1.35))));
 }
 h+=c*bounce*vec3(.61,.34,.145)*lights;
 h+=(spec+fresnel*spec*1.85)*environment(R,rough)*ambient*min(1.,light);
 h+=emission*mix(vec3(.18,.21,.29),vec3(1.),m==7?1.:lights);
 float windowLight=smoothstep(-1.6,3.47,p.z)*openingHere;
 h+=c*vec3(.31,.46,.76)*illumination.g*(.16+.84*openingHere);
 h+=vec3(.14,.21,.32)*windowLight*spec*illumination.b;
 if(m==9)h*=.67+.3*smoothstep(.0,.98,p.y)+.10*sin(p.x*3.14);
 if(m==9)h+=vec3(.043,.065,.113)*max(0.,1.-openingHere);
 if(m==4&&abs(p.x-3.5)<.017&&p.z< -6.61)
   h+=vec3(.46,.59,.74)*(.61+.3*sin(p.y*119.+clock*39.));
 // soft photographic shoulder
 h=max((h-.18)*1.06+.18,vec3(.006,.011,.019));
 h=min(h,vec3(.79))+.21*(1.-exp(-max(h-.79,0.)*4.76));
 gl_FragColor=vec4(h,1.);
}`
