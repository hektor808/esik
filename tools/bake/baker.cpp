// Işık haritası pişirici (Embree 4). Her lamba ayrı kanala, tek yol izlemede hepsi birlikte.
// g++ -O3 -march=native -fopenmp baker.cpp -lembree4 -o baker ; ./baker scene.bin out.bin spp
#include <embree4/rtcore.h>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cmath>
#include <vector>
#include <algorithm>
#include <limits>
#include <chrono>
#include <omp.h>
using namespace std;
struct V { float x,y,z; };
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};} static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static inline V nrm(V a){float l=sqrtf(dot(a,a)); return l>1e-12f? a*(1/l):V{0,1,0};}
struct Rng{uint64_t s; uint32_t u(){uint64_t o=s; s=o*6364136223846793005ULL+1442695040888963407ULL; uint32_t x=((o>>18u)^o)>>27u,r=o>>59u; return (x>>r)|(x<<((-r)&31));} float f(){return (u()>>8)*(1.0f/16777216.0f);} };
struct Tri{int v[3],mat,bake;}; struct Mat{float r,g,b,type,occ,r2,g2,b2;};
struct Light{float type,ch; V p; float rad; V u,v; float I,pad,pad2,pad3;};
static const int VLX=5;
static const int NC=6, NF=NC*3+2; // kanallar*rgb + ao + geçerlilik
vector<V> P,N; vector<float> C; vector<float> UV; vector<Tri> T; vector<Mat> M; vector<Light> L; vector<int> occT; RTCScene scene;

static void basis(V n,V&t,V&b){ float s=copysignf(1.f,n.z),a=-1.f/(s+n.z),c=n.x*n.y*a; t={1+s*n.x*n.x*a,s*c,-s*n.x}; b={c,s+n.y*n.y*a,-n.y}; }
static inline bool occluded(V o,V d,float t){ RTCRay r; r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tnear=0;r.tfar=t;r.mask=-1;r.flags=0;r.time=0; rtcOccluded1(scene,&r); return r.tfar<0; }

// p noktasında, n normaliyle tüm ışıklardan doğrudan aydınlanma; out[kanal] += w*E
static void direct(V p,V n,V w,Rng&g,float*out,bool prim){
  for(const Light&l:L){
    V d; float E,t;
    if(l.type<0.5f){
      V c=l.p-p; float d2=dot(c,c),dist=sqrtf(d2); if(dist<=l.rad*1.001f) continue;
      float s2=l.rad*l.rad/d2,cm=sqrtf(max(0.f,1-s2)); V cd=c*(1/dist);
      if(dot(cd,n)<-sqrtf(s2)) continue;
      float ct=1-g.f()*(1-cm),st=sqrtf(max(0.f,1-ct*ct)),ph=6.2831853f*g.f(); V a,b; basis(cd,a,b);
      d=a*(st*cosf(ph))+b*(st*sinf(ph))+cd*ct; float cs=dot(d,n); if(cs<=0) continue;
      float rad=l.I/(3.14159265f*l.rad*l.rad), om=6.2831853f*(1-cm); E=rad*cs*om;
      float q=dist*ct; t=q-sqrtf(max(0.f,l.rad*l.rad-d2*(1-ct*ct)));
    } else {
      V q=l.p+l.u*g.f()+l.v*g.f(); d=q-p; float d2=dot(d,d); t=sqrtf(d2); d=d*(1/t); V ln=cross(l.u,l.v); float A=sqrtf(dot(ln,ln)); ln=ln*(1/A);
      float cs=dot(d,n),cl=-dot(d,ln); if(cs<=0||cl<=0) continue; E=l.I*cs*cl*A/max(d2,1e-4f);
    }
    float m=E*max(w.x,max(w.y,w.z)); float pr=1; if(!prim&&m<0.004f){ pr=max(0.12f,m/0.004f); if(g.f()>pr) continue; }
    if(occluded(p,d,t-0.002f)) continue;
    int c=(int)l.ch; out[c*3]+=w.x*E/pr; out[c*3+1]+=w.y*E/pr; out[c*3+2]+=w.z*E/pr;
  }
}
static void sampleAt(V p,V ns,V ng,Rng&g,float*acc){
  V o=p+ng*0.0015f; V w{1,1,1}; direct(o,ns,w,g,acc,true);
  V n=ns;
  for(int b=0;b<6;b++){
    V t,bt; basis(n,t,bt); float r=sqrtf(g.f()),ph=6.2831853f*g.f(); V d=t*(r*cosf(ph))+bt*(r*sinf(ph))+n*sqrtf(max(0.f,1-r*r));
    if(b==0&&dot(d,ng)<=0) break;
    RTCRayHit h; h.ray.org_x=o.x;h.ray.org_y=o.y;h.ray.org_z=o.z;h.ray.dir_x=d.x;h.ray.dir_y=d.y;h.ray.dir_z=d.z;h.ray.tnear=0;h.ray.tfar=1e9f;h.ray.mask=-1;h.ray.flags=0;h.ray.time=0;h.hit.geomID=RTC_INVALID_GEOMETRY_ID;h.hit.instID[0]=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&h);
    bool hit=h.hit.geomID!=RTC_INVALID_GEOMETRY_ID;
    if(b==0){ float a=hit?min(1.f,h.ray.tfar/0.55f):1.f; acc[NC*3]+=sqrtf(a); }
    if(!hit) break;
    const Tri&tr=T[occT[h.hit.primID]]; V gn=nrm(cross(P[tr.v[1]]-P[tr.v[0]],P[tr.v[2]]-P[tr.v[0]]));
    if(dot(gn,d)>0){ if(b==0&&h.ray.tfar<0.35f) acc[NC*3+1]+=1; break; }
    float u=h.hit.u,v=h.hit.v,q=1-u-v; const Mat&m=M[tr.mat]; const float*c0=&C[tr.v[0]*4],*c1=&C[tr.v[1]*4],*c2=&C[tr.v[2]*4];
    V al{m.r,m.g,m.b};
    if(m.type>0.5f){ float hh=c0[3]*q+c1[3]*u+c2[3]*v; if(hh<1.46f) al={m.r2,m.g2,m.b2}; }
    else al=al*V{c0[0]*q+c1[0]*u+c2[0]*v,c0[1]*q+c1[1]*u+c2[1]*v,c0[2]*q+c1[2]*u+c2[2]*v};
    w=w*al; float mx=max(w.x,max(w.y,w.z)); if(b>=2){ float pr=min(0.95f,mx*1.5f); if(g.f()>pr) break; w=w*(1/pr); }
    o=o+d*h.ray.tfar+gn*0.0015f; n=gn; direct(o,n,w,g,acc,false);
  }
}
int main(int ac,char**av){
  FILE*f=fopen(av[1],"rb"); int hd[8]; if(!f||fread(hd,4,8,f)!=8) return 1; int nv=hd[1],nt=hd[2],nm=hd[3],nl=hd[4],S=hd[5],nvl=hd[6]; int spp=atoi(av[3]);
  P.resize(nv);N.resize(nv);C.resize(nv*4);UV.resize(nv*2);T.resize(nt);M.resize(nm);L.resize(nl); vector<int> vl(nvl);
  size_t rd=0; rd+=fread(P.data(),12,nv,f);rd+=fread(N.data(),12,nv,f);rd+=fread(C.data(),16,nv,f);rd+=fread(UV.data(),8,nv,f);rd+=fread(T.data(),20,nt,f);rd+=fread(M.data(),32,nm,f);rd+=fread(L.data(),sizeof(Light),nl,f);rd+=fread(vl.data(),4,nvl,f);fclose(f);
  RTCDevice dev=rtcNewDevice(nullptr); scene=rtcNewScene(dev); rtcSetSceneFlags(scene,RTC_SCENE_FLAG_ROBUST); rtcSetSceneBuildQuality(scene,RTC_BUILD_QUALITY_HIGH);
  for(int i=0;i<nt;i++) if(M[T[i].mat].occ>0.5f) occT.push_back(i);
  RTCGeometry ge=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE); float*vb=(float*)rtcSetNewGeometryBuffer(ge,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,nv); for(int i=0;i<nv;i++){vb[i*3]=P[i].x;vb[i*3+1]=P[i].y;vb[i*3+2]=P[i].z;}
  unsigned*ib=(unsigned*)rtcSetNewGeometryBuffer(ge,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,occT.size()); for(size_t i=0;i<occT.size();i++) for(int k=0;k<3;k++) ib[i*3+k]=T[occT[i]].v[k];
  rtcCommitGeometry(ge); rtcAttachGeometry(scene,ge); rtcCommitScene(scene);
  // texel -> üçgen listesi
  vector<vector<int>> cov(S*S);
  for(int i=0;i<nt;i++) if(T[i].bake==1){ float x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(int k=0;k<3;k++){float x=UV[T[i].v[k]*2],y=UV[T[i].v[k]*2+1]; x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);} 
    if((x1-x0)<1e-4f&&(y1-y0)<1e-4f) continue;
    for(int y=max(0,(int)floorf(y0-0.51f));y<=min(S-1,(int)floorf(y1+0.51f));y++) for(int x=max(0,(int)floorf(x0-0.51f));x<=min(S-1,(int)floorf(x1+0.51f));x++) cov[y*S+x].push_back(i); }
  vector<float> out((size_t)S*S*NF,0.f), ov((size_t)max(1,nvl)*NF,0.f); auto t0=chrono::steady_clock::now(); long done=0;
  auto bary=[&](const Tri&t,float x,float y,float&a,float&b,float&c)->bool{ float x0=UV[t.v[0]*2],y0=UV[t.v[0]*2+1],x1=UV[t.v[1]*2],y1=UV[t.v[1]*2+1],x2=UV[t.v[2]*2],y2=UV[t.v[2]*2+1]; float d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2); if(fabsf(d)<1e-9f) return false; a=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/d; b=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/d; c=1-a-b; return true; };
  #pragma omp parallel for schedule(dynamic,64)
  for(int i=0;i<S*S;i++){ auto&cv=cov[i]; if(cv.empty()) continue; int px=i%S,py=i/S; Rng g{(uint64_t)i*9781ULL+77}; g.u(); g.u();
    struct SP{int t;float a,b,c;}; SP sp[16]; int ns=0; 
    for(int k=0;k<16;k++){ float x=px+((k&3)+g.f())*0.25f,y=py+((k>>2)+g.f())*0.25f; for(int t:cv){float a,b,c; if(bary(T[t],x,y,a,b,c)&&a>=0&&b>=0&&c>=0){ sp[ns++]={t,a,b,c}; break; }} }
    if(!ns){ float best=1e9; SP bs{}; bool any=false; float x=px+0.5f,y=py+0.5f; for(int t:cv){float a,b,c; if(!bary(T[t],x,y,a,b,c)) continue; a=max(a,0.f);b=max(b,0.f);c=max(c,0.f); float s=a+b+c; a/=s;b/=s;c/=s; float qx=a*UV[T[t].v[0]*2]+b*UV[T[t].v[1]*2]+c*UV[T[t].v[2]*2],qy=a*UV[T[t].v[0]*2+1]+b*UV[T[t].v[1]*2+1]+c*UV[T[t].v[2]*2+1]; float d=(qx-x)*(qx-x)+(qy-y)*(qy-y); if(d<best){best=d;bs={t,a,b,c};any=true;} } if(!any||best>1.2f) continue; sp[ns++]=bs; }
    float acc[NF]={0}; for(int s=0;s<spp;s++){ const SP&q=sp[s%ns]; const Tri&t=T[q.t]; const float k=0.0025f; float a=q.a*(1-k)+k/3,b=q.b*(1-k)+k/3,c=q.c*(1-k)+k/3; V p=P[t.v[0]]*a+P[t.v[1]]*b+P[t.v[2]]*c,n=nrm(N[t.v[0]]*a+N[t.v[1]]*b+N[t.v[2]]*c),ng=nrm(cross(P[t.v[1]]-P[t.v[0]],P[t.v[2]]-P[t.v[0]])); sampleAt(p,n,ng,g,acc); }
    float*o=&out[(size_t)i*NF]; for(int k=0;k<NC*3+1;k++) o[k]=acc[k]/spp; o[NC*3+1]=(acc[NC*3+1]/spp>0.30f)?0.f:1.f;
    #pragma omp atomic
    done++;
  }
  #pragma omp parallel for schedule(dynamic,16)
  for(int i=0;i<nvl;i++){ Rng g{(uint64_t)i*7919ULL+13}; g.u(); float acc[NF]={0}; int v=vl[i],ss=spp*VLX; V n=nrm(N[v]); V p=P[v]+n*0.002f; for(int s=0;s<ss;s++) sampleAt(p,n,n,g,acc); float*o=&ov[(size_t)i*NF]; for(int k=0;k<NC*3+1;k++) o[k]=acc[k]/ss; o[NC*3+1]=(acc[NC*3+1]/ss>0.5f)?0.f:1.f; }
  f=fopen(av[2],"wb"); int oh[4]={S,nvl,NF,0}; fwrite(oh,4,4,f); fwrite(out.data(),4,out.size(),f); fwrite(ov.data(),4,(size_t)nvl*NF,f); fclose(f);
  printf("texel %ld vl %d tri %zu spp %d  %.1fs\n",done,nvl,occT.size(),spp,chrono::duration<double>(chrono::steady_clock::now()-t0).count());
}
