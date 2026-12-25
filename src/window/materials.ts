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
uniform sampler2D city;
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
 vec3 refl=viewCity(normalize(r+vec3(0.,.012*rand(floor(g.x)),0.)),.51,0.);
 float power=mix(.23,.88,step(.62,light))+podium*.29;
 c=c*power+refl*(.36+front*.09+.35*pow(1.-abs(dot(n,d)),3.))*vec3(.68,.86,1.1);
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
  vec3 inside=mix(texture2D(room,coords).rgb,texture2D(portal,gl_FragCoord.xy/pixels).rgb,smoothstep(.34,.87,arrival));
  float pane=smoothstep(.02,.07,trim)*smoothstep(.025,.06,min(f.y,1.-f.y));
  c=mix(c,inside,pane*(.81+.19*arrival));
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
 gl_FragColor=vec4(viewCity(d,heading,.013-.044*level)*1.06,1.);
}`

export const furnitureVertex = `
attribute vec4 finish;
attribute float irradiance;
varying vec4 surface;
varying vec3 p,n,local;
varying vec2 st;
varying float illumination;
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
uniform sampler2D walnut,parquet,wool,reflection;
uniform float lights,screen,opening,second,clock;
varying float illumination;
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
 float light=illumination;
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
   spec=.066;rough=3.45;
 }else if(m==2){
   vec3 tex=texture2D(wool,q*1.72).rgb;
   c*=.33+tex*1.65;c+=fresnel*.084;
 }else if(m==3){
   float t=rock(q*1.25+rock(q*2.1)*.46);
   float veins=1.-smoothstep(.005,.021,abs(t-.59));
   c=c*(.64+t*.64)+vec3(.34,.281,.196)*veins*smoothstep(.26,.8,noise(q*3.2));
   spec=.112;rough=2.4;
 }else if(m==4){
   c=c*(.35+.32*light+environment(R,1.68)*1.14);spec=.27;rough=1.24;
 }else if(m==5){
   emission=c*1.59;c=vec3(.0);
 }else if(m==6){
   vec3 tex=texture2D(parquet,q*.284).rgb;
   c=tex*vec3(.87,.85,.86);rough=3.5;spec=.087;
 }else if(m==7){
   c=vec3(.025,.028,.038);
   spec=.14;rough=.95;
   emission=screen*texture2D(city,vec2(.29+.202*st.x+.014*sin(clock*.49),.399+.213*st.y)).rgb;
 }else if(m==8){
   emission=vec3(1.,.69,.37)*(.82+.13*sin(atan(n.x,n.z)*104.));
   c*=.38;
 }else if(m==9){
   c*=.73+texture2D(wool,q).r*.57;
   light=.55+.25*pow(abs(N.z),2.)+.072*N.x;spec=.0;
 }else if(m==10){
   float cut=rock(st*3.)*.18;
   c=mix(vec3(.73,.39,.22),vec3(.92,.82,.67),smoothstep(.45,.47,st.y+cut));
   if(length((st-vec2(.58,.67))*vec2(1.,1.04))<.16)c=vec3(.72,.338,.165);
   if(st.y<.27+cut*1.4-.2*st.x)c=vec3(.188,.25,.236);
   if(st.y<.08+cut+.15*st.x)c=vec3(.086,.115,.128);
   c*=.8+.42*noise(q*154.);
 }else if(m==11){
   light=.5+.46*max(0.,N.y);c*=.85+abs(N.y)*.28;
 }
 if(p.z< -2.85&&p.x<2.&&! (m==5)&&p.y<2.88&&p.y>.57){
  float spot=exp(-max(0.,mod(.6-p.y,.449))*10.);
  if(abs(p.x+2.34)<.83||abs(p.x-1.16)<.83)
    emission+=vec3(.66,.333,.14)*spot*max(0.,N.z)*.64;
 }
 vec3 warm=vec3(1.052,.934,.82);
 vec3 ambient=mix(vec3(.38,.425,.54),warm,lights);
 vec3 h=c*min(light,1.53)*ambient;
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
 h+=c*vec3(.082,.14,.224)*windowLight*(.42+.57*max(0.,N.z));
 if(m==9)h+=vec3(.043,.065,.113)*max(0.,1.-openingHere);
 if(m==4&&abs(p.x-3.5)<.017&&p.z< -6.61)
   h+=vec3(.46,.59,.74)*(.61+.3*sin(p.y*119.+clock*39.));
 // soft photographic shoulder
 h=max(h,vec3(0.));
 h=min(h,vec3(.79))+.21*(1.-exp(-max(h-.79,0.)*4.76));
 gl_FragColor=vec4(h,1.);
}`
