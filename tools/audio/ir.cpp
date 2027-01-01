// Akustik ışın izleme: enerji-zaman dağılımı, 7 oktav bandı x 3 yön (sol, sağ, çevre). g++ -O3 -march=native -fopenmp ir.cpp -lembree4
#include <embree4/rtcore.h>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <cstdint>
#include <omp.h>
struct V{float x,y,z;}; static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};} static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V norm(V a){return a*(1/sqrtf(dot(a,a)));} static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
struct R{uint64_t s;uint32_t u(){uint64_t o=s;s=o*6364136223846793005ULL+1442695040888963407ULL;uint32_t x=((o>>18u)^o)>>27u,r=o>>59u;return(x>>r)|(x<<((-r)&31));}float f(){return(u()>>8)*(1.f/16777216.f);}};
const int NB=7,BINS=5000; const float AB[7][7]={{.010f,.010f,.015f,.018f,.020f,.022f,.030f},{.030f,.028f,.030f,.036f,.042f,.050f,.065f},{.14f,.11f,.09f,.07f,.06f,.06f,.07f},{.10f,.06f,.04f,.03f,.025f,.025f,.03f},{.03f,.02f,.02f,.02f,.02f,.02f,.03f},{.10f,.20f,.38f,.52f,.62f,.66f,.66f},{.16f,.15f,.16f,.18f,.20f,.22f,.25f}}; const float AIR[7]={.0001f,.0003f,.0006f,.0010f,.0023f,.0068f,.0220f}; const float SC[7]={.14f,.20f,.25f,.35f,.7f,.6f,.7f};
int main(int c,char**v){ FILE*f=fopen(v[1],"rb"); int h[2]; if(!f||fread(h,4,2,f)!=2)return 1; std::vector<V>P(h[0]); std::vector<int>T(h[1]*4); if(!fread(P.data(),12,h[0],f)||!fread(T.data(),16,h[1],f))return 1; fclose(f);
 V S{(float)atof(v[3]),(float)atof(v[4]),(float)atof(v[5])},L{(float)atof(v[6]),(float)atof(v[7]),(float)atof(v[8])}; int N=atoi(v[9]); V right{1,0,0};
 RTCDevice d=rtcNewDevice(nullptr); RTCScene sc=rtcNewScene(d); RTCGeometry g=rtcNewGeometry(d,RTC_GEOMETRY_TYPE_TRIANGLE); float*vb=(float*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,h[0]); for(int i=0;i<h[0];i++){vb[i*3]=P[i].x;vb[i*3+1]=P[i].y;vb[i*3+2]=P[i].z;} unsigned*ib=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,h[1]); for(int i=0;i<h[1];i++)for(int k=0;k<3;k++)ib[i*3+k]=T[i*4+k]; rtcCommitGeometry(g); rtcAttachGeometry(sc,g); rtcCommitScene(sc);
 int nt=omp_get_max_threads(); std::vector<std::vector<double>>H(nt,std::vector<double>(BINS*NB*3,0.)); const float RR=.30f,Cs=343.f; long lost=0;
 #pragma omp parallel for schedule(dynamic,256) reduction(+:lost)
 for(int i=0;i<N;i++){ R r{(uint64_t)i*2654435761u+17}; r.u();r.u(); auto&Q=H[omp_get_thread_num()]; float z=1-2*r.f(),p=6.2831853f*r.f(),s=sqrtf(fmaxf(0,1-z*z)); V o=S,w{s*cosf(p),z,s*sinf(p)}; float E[NB]; for(auto&e:E)e=1; float t=0;
  auto add=[&](float dist,V from,const float*e,float k){ int b=(int)(dist/Cs*1000); if(b>=BINS||b<0)return; float lr=dot(from,right); float wl=fmaxf(0,-lr),wr=fmaxf(0,lr),wc=1-fabsf(lr); for(int q=0;q<NB;q++){ double a=e[q]*k*exp(-AIR[q]*dist); Q[(b*NB+q)*3]+=a*wl; Q[(b*NB+q)*3+1]+=a*wr; Q[(b*NB+q)*3+2]+=a*wc; } };
  for(int b=0;b<260;b++){ RTCRayHit rh; rh.ray.org_x=o.x;rh.ray.org_y=o.y;rh.ray.org_z=o.z;rh.ray.dir_x=w.x;rh.ray.dir_y=w.y;rh.ray.dir_z=w.z;rh.ray.tnear=1e-3f;rh.ray.tfar=100;rh.ray.mask=-1;rh.ray.flags=0;rh.ray.time=0;rh.hit.geomID=RTC_INVALID_GEOMETRY_ID;rh.hit.instID[0]=RTC_INVALID_GEOMETRY_ID; rtcIntersect1(sc,&rh); if(rh.hit.geomID==RTC_INVALID_GEOMETRY_ID){lost++;break;}
   float tf=rh.ray.tfar; V oc=L-o; float tp=dot(oc,w),d2=dot(oc,oc)-tp*tp; if(b>0&&tp>0&&tp<tf&&d2<RR*RR){ float ch=2*sqrtf(RR*RR-d2); add(t+tp,w*-1.f,E,ch/(4.18879f*RR*RR*RR)); } // doğrudan yol (b=0) yankıya girmez
   t+=tf; o=o+w*tf; if(t>Cs*BINS/1000.f)break; V n=norm(V{rh.hit.Ng_x,rh.hit.Ng_y,rh.hit.Ng_z}); if(dot(n,w)>0)n=n*-1.f; int m=T[rh.hit.primID*4+3]; float mx=0; for(int q=0;q<NB;q++){E[q]*=1-AB[m][q];mx=fmaxf(mx,E[q]);} if(mx<1e-6f)break; o=o+n*1e-3f;
   // dağınık yağmur: çarpan noktadan dinleyiciye
   { V dl=L-o; float dd=sqrtf(dot(dl,dl)); V wl=dl*(1/dd); float ct=dot(n,wl); if(ct>0){ RTCRay sh; sh.org_x=o.x;sh.org_y=o.y;sh.org_z=o.z;sh.dir_x=wl.x;sh.dir_y=wl.y;sh.dir_z=wl.z;sh.tnear=1e-3f;sh.tfar=dd-.01f;sh.mask=-1;sh.flags=0;sh.time=0; rtcOccluded1(sc,&sh); if(sh.tfar>0){ float ds=fmaxf(dd,.4f); add(t+dd,wl*-1.f,E,SC[m]*ct/(3.14159f*ds*ds)); } } }
   if(r.f()<SC[m]){ float a=6.2831853f*r.f(),u=r.f(),q=sqrtf(u); V tx=norm(fabsf(n.x)>.5f?cross(n,V{0,1,0}):cross(n,V{1,0,0})),ty=cross(n,tx); w=norm(tx*(q*cosf(a))+ty*(q*sinf(a))+n*sqrtf(1-u)); } else w=norm(w-n*(2*dot(w,n))); } }
 std::vector<float>O(BINS*NB*3); for(size_t i=0;i<O.size();i++){ double a=0; for(auto&q:H)a+=q[i]; O[i]=(float)(a/N); } f=fopen(v[2],"wb"); int hh[2]={BINS,NB}; fwrite(hh,4,2,f); fwrite(O.data(),4,O.size(),f); fclose(f); printf("%d ışın, kaçan %ld\n",N,lost); }
