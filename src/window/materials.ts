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
// A displaced spherical mesh supplies small viewpoint changes, with the
// backdrop beyond the glazing evaluated independently in world space.
export const roomVertex = `
uniform sampler2D depthMap;
varying vec2 st;
varying vec3 p;
void main(){
 st=uv;
 float seam=smoothstep(0.,.05,min(uv.x,1.-uv.x));
 float d=mix(texture2D(depthMap,vec2(0.,uv.y)).r,texture2D(depthMap,uv).r,seam);
 float radius=1./(.135+.64*d);
 float a=(uv.x-.5)*6.283185;
 float arc=a-.30*sin(a);
 float b=(uv.y-.5)*3.141593; b-=.13*sin(2.*b);
 p=vec3(sin(arc)*cos(b),sin(b),-cos(arc)*cos(b))*radius;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const suite =
  sky +
  `
uniform sampler2D room;
uniform float opening,lights,screen,heading,level,board;
void main(){
 vec2 uv=st;
 float x=min(uv.x,1.-uv.x);
 float a=opening*.089;
 float top=.761-.065*pow(x/.1,2.);
 float bottom=.262+.043*pow(x/.1,2.);
 vec3 d=normalize(p-cameraPosition);
 vec3 outside=viewCity(d,heading,.013-.044*level);
 if(x<.093 && uv.y>bottom && uv.y<top){
   float fold=.092*max(0.,x-a)/(.093-a);
   uv.x=uv.x>.5?1.-fold:fold;
 }
 vec3 c=texture2D(room,uv).rgb;
 vec2 lamp=vec2(mix(.724,.785,board),.54);
 float glow=exp(-length((uv-lamp)*vec2(22.,8.)));
 c*=mix(vec3(.46,.54,.72),vec3(1.),lights);
 c+=vec3(.28,.16,.08)*glow*(lights-.55);
 if(x<a && uv.y>bottom && uv.y<top){
   float post=abs(fract((st.x-.5)*16.+.5)-.5);
   c=outside*.97+c*.06;
   c=mix(c,vec3(.035,.046,.061)+.06*lights,smoothstep(.464,.48,post));
   c+=vec3(.12,.11,.09)*smoothstep(.482,.498,post);
 }
 float u=(uv.x-mix(.166,.215,board))/.084;
 float v=(uv.y-mix(.447+.011*u,.446+.015*u,board))/mix(.145-.04*u,.15-.042*u,board);
 if(u>0. && u<1. && v>0. && v<1.){
  c=mix(c,texture2D(city,vec2(.32+u*.19,.415+v*.17)).rgb,screen);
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
