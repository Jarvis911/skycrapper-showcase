// Bake diffuse irradiance into the indexed vertices. Requires Embree 4 and libwebp.
// node scripts/office-mesh.mjs | ./office-light > src/window/lighting.webp
#include <embree4/rtcore.h>
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdio>
extern "C" size_t WebPEncodeLosslessRGB(const unsigned char*,int,int,int,unsigned char**);
struct V {
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1/sqrtf(dot(*this)));}
};
struct Light { V p;float power,radius; };
int main(){
 RTCDevice dev=rtcNewDevice(nullptr);
 RTCScene scene=rtcNewScene(dev);
 std::vector<V> pos,norm;
 unsigned n,m,dynamic;
 while(fread(&n,4,1,stdin)==1){
  if(!fread(&m,4,1,stdin)||!fread(&dynamic,4,1,stdin))return 2;
  auto start=pos.size();
  pos.resize(start+n);norm.resize(start+n);
  if(fread(&pos[start],12,n,stdin)!=n||fread(&norm[start],12,n,stdin)!=n)return 2;
  RTCGeometry mesh=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
  auto v=(V*)rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,n);
  auto ix=rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,m/3);
  std::copy_n(&pos[start],n,v);
  if(fread(ix,4,m,stdin)!=m)return 2;
  if(!dynamic){rtcCommitGeometry(mesh);rtcAttachGeometry(scene,mesh);}
  rtcReleaseGeometry(mesh);
 }
 rtcCommitScene(scene);
 std::vector<Light> lights;
 for(float x:{0.f,8.f}){
  lights.push_back({{x,2.98f,0},4.2f,1.65f});
  for(float dx:{-2.5f,2.5f})for(float z:{-2.34f,0.f,2.34f})lights.push_back({{x+dx,3.05f,z},1.45f,.31f});
  for(float dz:{-2.68f,2.68f})lights.push_back({{x,3.04f,dz},.74f,1.1f});
 }
 for(float x:{-2.f,2.f,6.f,10.f})lights.push_back({{x,3.065f,-5.25f},4.1f,.69f});
 for(float x:{-2.34f,1.16f})for(float dx:{-.4f,.4f})for(int j=1;j<=5;j++)
  lights.push_back({{x+dx,.52f+j*.449f,-2.982f},.116f,.164f});
 lights.push_back({{1.69f,1.266f,1.797f},.68f,.21f});
 lights.push_back({{10.767f,1.266f,2.354f},.68f,.21f});
 for(float x=.95f;x<7;x+=.72f)lights.push_back({{x,1.884f,-6.505f},.262f,.17f});
 int height=(pos.size()+1023)/1024;
 std::vector<unsigned char> pixels(height*1024*3);
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<(int)pos.size();i++){
  V normal=norm[i],origin=pos[i]+normal*.002f;
  auto visible=[&](V dir,float dist){
   RTCRay ray={origin.x,origin.y,origin.z,.001f,dir.x,dir.y,dir.z,0,dist,~0u,0,0};
   rtcOccluded1(scene,&ray);return ray.tfar>=0;
  };
  V axis=fabsf(normal.y)<.8f?V{0,1,0}:V{1,0,0};
  V a=axis.cross(normal).unit(),b=normal.cross(a);
  float ao=0, skylight=0;
  constexpr int samples=192;
  for(int j=0;j<samples;j++){
   float u=(.5f+j)/samples,t=j*2.39996323f;
   V dir=normal*sqrtf(1-u)+(a*cosf(t)+b*sinf(t))*sqrtf(u);
   ao+=visible(dir,.03f+1.35f*float((j*43)%samples)/samples);
   // Cosine-weighted solid angle of the glazing, with furniture occlusion.
   if(dir.z>.001f){
    float dist=(3.45f-origin.z)/dir.z;
    V q=origin+dir*dist;
    if(dist>0 && q.x>-4 && q.x<12 && q.y>0 && q.y<3 && visible(dir,dist)) skylight++;
   }
  }
  ao/=samples;
  float direct=0;
  for(auto &lamp:lights){
   auto delta=lamp.p-origin;
   float r2=delta.dot(delta);
   if(r2>lamp.power*40||delta.dot(normal)<-lamp.radius)continue;
   auto to=delta.unit(),side=V{.32f,0,.94f}.cross(to).unit(),up=side.cross(to);
   int num=r2<lamp.power*6?32:7;
   float sum=0;
   for(int j=0;j<num;j++){
    float t=j*2.39996323f;
    auto d=delta+(side*cosf(t)+up*sinf(t))*(lamp.radius*sqrtf((j+.5f)/num));
    float r=sqrtf(d.dot(d));
    if(d.dot(normal)>0&&visible(d*(1/r),r-.01f))sum+=d.dot(normal)/r;
   }
   direct+=lamp.power*sum/(num*(r2+lamp.radius*lamp.radius+.065f));
  }
  float bounced=(.21f+.039f*pos[i].y)*ao*ao;
  float intensity=.019f+bounced+direct*.73f*(.33f+.67f*ao);
  unsigned char lum=std::clamp(int(134*sqrtf(intensity)),0,255);
  pixels[3*i]=lum;
  pixels[3*i+1]=std::clamp(int(255*sqrtf(skylight/samples)),0,255);
  pixels[3*i+2]=std::clamp(int(255*ao),0,255);
 }
 unsigned char *data=nullptr;
 auto len=WebPEncodeLosslessRGB(pixels.data(),1024,height,3072,&data);
 fprintf(stderr,"%zu vertices, %zu bytes\n",pos.size(),len);
 fwrite(data,1,len,stdout);
 rtcReleaseScene(scene);rtcReleaseDevice(dev);
}
