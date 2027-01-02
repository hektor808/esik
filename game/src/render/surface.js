// Yüzey shader'ı: önceden pişirilmiş ışık (lamba başına ayrı kanal) + analitik parlama + el feneri yerine geçen ampul.
import * as THREE from 'three';

export const EMAX = 2.0;

// Bütün yüzeylerin paylaştığı değerler
export const G = {
  uTime: { value: 0 },
  uLamp: { value: new THREE.Color(1, 0.66, 0.34) },       // tungsten rengi × güç; merdiven otomatiği sönerken kızarır
  uLampS: { value: new THREE.Color(1, 0.66, 0.34) },      // otomatiğe bağlı olmayan ampuller: kapıcı odası, dokuz numara, eldeki
  uMoon: { value: new THREE.Color(0.10, 0.17, 0.30) },    // kar ışığı
  uNeonCol: { value: new THREE.Color(1.0, 0.33, 0.05) },
  uBulbPos: { value: new THREE.Vector3(0, -99, 0) },
  uBulbPosV: { value: new THREE.Vector3(0, -99, 0) },       // bakış modellerinin gördüğü ampul (küçültülmüş ölçek)
  uBulbCol: { value: new THREE.Color(0, 0, 0) },
  tBulbSh: { value: null }, uBulbFar: { value: 9 },
  tGrunge: { value: null },
  // hareketli gölgeler: [ışık kanalı, güç] ve matris
  uShMat: { value: [0, 1, 2].map(() => new THREE.Matrix4()) },
  uShInfo: { value: [0, 1, 2].map(() => new THREE.Vector4(-1, 0, 0, 0)) }, // lamba konumu(xyz), güç(w)
  uShK: { value: new THREE.Vector3() }, uBulbOn: { value: 0 }, uDawn: { value: 0 },
  tSh: { value: null },
  uFogCol: { value: new THREE.Color(0, 0, 0) },
};

const COMMON = /* glsl */`
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;
#define PI 3.14159265
vec3 dec(vec3 v){ return v*v*v*${EMAX.toFixed(1)}; }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;

const VERT = /* glsl */`
in vec2 uv1; in vec4 color;
#ifdef VLIT
in vec3 aV0; in vec3 aV1; in vec3 aV2;
centroid out vec3 vE0; centroid out vec3 vE1; centroid out vec3 vC2;
#endif
out vec3 vP; centroid out vec3 vN; out vec2 vUv; centroid out vec2 vLm; centroid out vec4 vCol; out vec3 vL;
uniform float uLmSize;
void main(){
  vec4 w = modelMatrix*vec4(position,1.); vP=w.xyz; vL=position; vN=normalize(mat3(modelMatrix)*normal);
  vUv=uv; vLm=uv1/uLmSize; vCol=color;
#ifdef VLIT
  vE0=aV0*aV0*aV0*${EMAX.toFixed(1)}; vE1=aV1*aV1*aV1*${EMAX.toFixed(1)}; vC2=aV2;
#endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const FRAG = COMMON + /* glsl */`
in vec3 vP; centroid in vec3 vN; in vec2 vUv; centroid in vec2 vLm; centroid in vec4 vCol; in vec3 vL; // centroid: kenar pikselinde değer üçgenin dışına taşmaz; taşınca ışık haritasının komşu parçasından okuyup parlak nokta bırakıyordu
#ifdef VLIT
centroid in vec3 vE0; centroid in vec3 vE1; centroid in vec3 vC2;
#endif
layout(location=0) out vec4 oCol;
uniform sampler2D tLM0,tLM1,tLM2,tMap,tNrm,tMap2,tNrm2,tGrunge;
uniform vec3 uI0; uniform vec3 uI1; // lamba şiddetleri: (A,B,A+) (B-,A-,kar)
uniform vec3 uLP[5]; uniform vec4 uWin[2]; uniform vec2 uWinZ; uniform float uWinK; uniform vec3 uT1,uT2; uniform float uEm,uBulbOn;
#ifdef PROBE
uniform vec3 uPr0[6],uPr1[6],uPr2[6];
#endif
uniform vec4 uNeon; uniform vec3 uNeonCol,uLamp,uMoon,uFogCol;
uniform vec3 uTint,uTint2; uniform float uScale,uScale2,uBump,uRough,uF0,uMetal,uTime,uAlpha;
uniform vec3 uBulbPos,uBulbCol; uniform float uBulbFar,uBK;
uniform sampler2DShadow tBulbSh;
uniform sampler2DShadow tSh; uniform mat4 uShMat[3]; uniform vec4 uShInfo[3]; uniform vec3 uShK;

mat3 frame(vec3 N, vec3 p, vec2 uv){
  vec3 dp1=dFdx(p),dp2=dFdy(p); vec2 du1=dFdx(uv),du2=dFdy(uv);
  vec3 a=cross(dp2,N),b=cross(N,dp1); vec3 T=a*du1.x+b*du2.x,B=a*du1.y+b*du2.y; float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); return mat3(T*m,B*m,N);
}
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float vsm(float nv,float nl,float a){ float k=a*.5; return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4); }

// 3x2 karoluk küp gölge haritası
float bulbShadow(vec3 d, float bias){
  vec3 a=abs(d); float m; vec2 q; float f;
  if(a.x>=a.y&&a.x>=a.z){ m=a.x; f=d.x>0.?0.:1.; q=vec2(d.x>0.?-d.z:d.z,d.y); }
  else if(a.y>=a.z){ m=a.y; f=d.y>0.?2.:3.; q=vec2(d.x,d.y>0.?-d.z:d.z); }
  else { m=a.z; f=d.z>0.?4.:5.; q=vec2(d.z>0.?d.x:-d.x,d.y); }
  q=q/m*.5+.5; float n=.02,fr=uBulbFar; float z=(fr+n)/(fr-n)-(2.*fr*n)/((fr-n)*max(m-bias,n)); z=z*.5+.5;
  vec2 tl=vec2(mod(f,3.),floor(f/3.)); float px=1./512.; float r=hash12(gl_FragCoord.xy)*6.2831; mat2 R=mat2(cos(r),-sin(r),sin(r),cos(r)); float s=0.;
  vec2 o[4]; o[0]=vec2(.9,.3); o[1]=vec2(-.35,.85); o[2]=vec2(-.8,-.45); o[3]=vec2(.3,-.95);
  for(int i=0;i<4;i++){ vec2 u=clamp(q+R*o[i]*px*2.2,px,1.-px); s+=texture(tBulbSh,vec3((tl+u)/vec2(3.,2.),z)); }
  return s*.25;
}

void main(){
  vec4 vc=max(vCol,0.); vec3 N0=normalize(vN); if(!gl_FrontFacing) N0=-N0;
  vec3 V=normalize(cameraPosition-vP); float ao,rough=uRough,f0=uF0,metal=uMetal; vec3 alb=uTint;
  vec3 e0,e1,c2;
#if defined(PROBE)
  { vec3 q=N0*N0; ivec3 k=ivec3(N0.x>0.?0:1,N0.y>0.?2:3,N0.z>0.?4:5); e0=uPr0[k.x]*q.x+uPr0[k.y]*q.y+uPr0[k.z]*q.z; e1=uPr1[k.x]*q.x+uPr1[k.y]*q.y+uPr1[k.z]*q.z; c2=uPr2[k.x]*q.x+uPr2[k.y]*q.y+uPr2[k.z]*q.z; c2.z=1.; }
#elif defined(VLIT)
  e0=clamp(vE0,0.,${EMAX.toFixed(1)}); e1=clamp(vE1,0.,${EMAX.toFixed(1)}); c2=clamp(vC2,0.,1.); // kenar yumuşatma değeri üçgenin dışına taşırabilir: ince kenarda kara ya da parlak nokta olmasın
#else
  e0=dec(texture(tLM0,vLm).rgb); e1=dec(texture(tLM1,vLm).rgb); c2=texture(tLM2,vLm).rgb;
#endif
  ao=c2.z; vec3 nt=vec3(0.,0.,1.); float alpha=1.;
  vec2 uv=vUv*uScale; vec2 guv=vec2(vP.x+vP.z*.83,vP.y+vP.z*.37)*.17;
  vec3 gr=texture(tGrunge,guv).rgb; float cloud=(gr.r-.5)*2.;
#if defined(WALL)
  float h=vc.a, edge=1.46+.004*sin(vP.x*9.+vP.z*11.)+.003*cloud; float aw=max(.0015,fwidth(h)*.65); float isP=1.-smoothstep(edge-aw,edge+aw,h); float band=smoothstep(edge-aw,edge+aw,h)*(1.-smoothstep(edge+.02325-aw,edge+.02325+aw,h)); // çizginin kenarı pikselden ince kalmasın
  vec4 pt=texture(tMap,uv); vec3 p=pt.rgb*2.38*uTint, q=texture(tMap2,vUv*uScale2).rgb*uTint2; vec3 pn=texture(tNrm,uv).rgb, qn=texture(tNrm2,vUv*uScale2).rgb;
  float kap=(1.-pt.a)*(1.-smoothstep(-.02,.34,(texture(tGrunge,guv*2.3+.37).r-.5)*2.+.55*exp(-h*5.)+.16*exp(-pow((h-1.05)/.22,2.))-.06)); p=mix(p,uTint,kap); pn=mix(pn,vec3(.5,.5,.37),kap); // boya kalkıkları karoyla değil, kirle dağılır
  float scuff=exp(-h*7.)*.55+.22*exp(-pow((h-1.02)/.16,2.))*smoothstep(-.6,.9,cloud);
  p*=1.-scuff*.55; p=mix(p,p*vec3(.93,.90,.80),.5+.5*cloud);
  float leak=gr.g*smoothstep(1.5,2.5,h); q*=mix(vec3(1.),vec3(.66,.52,.33),leak*.55); q*=1.-.22*smoothstep(.1,.9,-cloud)*.7;
  q=mix(q,vec3(.11,.055,.035),band); alb=mix(q,p,isP); vec3 nn=mix(qn,pn,isP);
  rough=mix(mix(qn.b,.45,band),clamp(pn.b+.10*cloud-.10*scuff,.14,1.),isP); nt.xy=(nn.xy*2.-1.)*vec2(1.,-1.)*mix(1.,.8,isP);
#elif defined(MAPPED)
  
  #ifdef NUV
  vec3 t=texture(tMap,uv).rgb; vec3 n1=texture(tNrm,vUv*uScale2).rgb;
  #elif defined(WUV)
  vec2 wu=(abs(N0.y)>.6?vL.xz:abs(N0.x)>.6?vL.zy:vL.xy)*uScale2; vec3 t=texture(tMap,uv).rgb; vec3 n1=texture(tNrm,wu).rgb;
  #else
  vec3 t=texture(tMap,uv).rgb; vec3 n1=texture(tNrm,uv).rgb;
  #endif
  alb=t*uTint*vc.rgb; nt.xy=(n1.xy*2.-1.)*vec2(1.,-1.)*uBump;
#ifdef SOFT
  rough=clamp(n1.b*uRough/max(vc.a,.05),.55,1.); // kumaş: köşe değeri dokusuz malzemedeki gibi böler
#else
  rough=clamp(n1.b*uRough*vc.a,.09,1.);
#endif
  #ifdef FLOORY
  { // yürüme izi: ortası cilalı ve soluk, kenarı kirli
    float g1=smoothstep(.25,1.,1.-ao); alb*=mix(vec3(1.),vec3(.36,.33,.30),clamp(g1*.85+.22*cloud*g1,0.,1.)); alb*=1.+.05*cloud; rough=clamp(rough+.25*g1+.07*cloud,.12,1.);
  }
  #else
    alb*=mix(vec3(1.),vec3(.50,.44,.38),clamp((1.-ao)*.8,0.,1.)*.7); alb*=1.+.06*cloud;
  #endif
#elif defined(DECAL)
  vec4 t=texture(tMap,vUv); alb=t.rgb*uTint*vc.rgb; rough=uRough;
  #ifdef SOLID
   alb=mix(vec3(.35,.31,.24),alb,t.a);
  #else
   alpha=t.a*uAlpha; alpha*=clamp(1.1-.30*max(cloud,0.),0.,1.);
  #endif
#else
  alb=uTint*vc.rgb; rough=clamp(uRough/max(vc.a,.05),.08,1.); alb*=1.+.05*cloud;
#endif
  nt.xy*=uBump; vec3 N=normalize(frame(N0,vP,vUv)*normalize(vec3(nt.xy,1.)));
  // hareketli cisimlerin gölgesi: ışığın yalnızca ilgili kanalından doğrudan payı düş
  float dark=0.;
#ifndef VIEWM
  for(int s=0;s<3;s++){ vec4 inf=uShInfo[s]; if(inf.w<=0.) continue; vec4 c=uShMat[s]*vec4(vP+N0*.015,1.); if(c.w<=0.) continue; vec3 u=c.xyz/c.w*.5+.5; if(u.x<.004||u.x>.996||u.y<.004||u.y>.996||u.z>=1.) continue;
    float r=hash12(gl_FragCoord.xy+float(s)*17.)*6.2831; mat2 R=mat2(cos(r),-sin(r),sin(r),cos(r)); float sh=0.; vec2 o[5]; o[0]=vec2(0.); o[1]=vec2(.9,.3); o[2]=vec2(-.35,.85); o[3]=vec2(-.8,-.45); o[4]=vec2(.3,-.95);
    for(int i=0;i<5;i++){ vec2 w=u.xy+R*o[i]*uShInfo[s].w*.0045; sh+=texture(tSh,vec3((w.x+float(s))/3.,w.y,u.z-.0006)); } sh=(1.-sh*.2)*(s==0?uShK.x:s==1?uShK.y:uShK.z);
    for(int k=0;k<5;k++){ if(distance(uLP[k],inf.xyz)>.05) continue; vec3 L=uLP[k]-vP; float d2=dot(L,L); float Ea=max(dot(N0,L)/sqrt(d2),0.)/d2; 
      float e=k<3?e0[k]:e1[k-3]; dark=max(dark,sh*smoothstep(.25,.7,e/max(Ea,1e-4))*smoothstep(0.,.02,Ea)*(s<2?.66:.34)); e-=min(Ea,e*.92)*sh; if(k<3) e0[k]=e; else e1[k-3]=e; } }
#endif
  float w[5]; w[0]=e0.x*uI0.x; w[1]=e0.y*uI0.y; w[2]=e0.z*uI0.z; w[3]=e1.x*uI1.x; w[4]=e1.y*uI1.y;
  float Y=w[0]+w[1]+w[2]+w[3]+w[4]; vec3 ch=vec3(c2.x*2.,0.,c2.y*2.); ch.y=(1.-.2126*ch.x-.0722*ch.z)/.7152; ch=max(ch,0.);
  float w1=w[1],w2=w[4];
  float mY=e1.z*uI1.z; float nv=max(dot(N,V),.02); vec3 F0=mix(vec3(f0),alb,metal); float a=max(rough*rough,.006);
  { vec3 nx=dFdx(N),ny=dFdy(N); float kr=min(.5*(dot(nx,nx)+dot(ny,ny)),.20); a=sqrt(a*a+kr); rough=sqrt(a); } // ince pahlarda ve kabartıda parlama tırtıklanmasın
  vec3 spec=vec3(0.); vec3 dom=vec3(0.); float ds=0.;
  for(int i=0;i<5;i++){ if(w[i]<1e-5) continue; vec3 L=uLP[i]-vP; float d2=dot(L,L),d=sqrt(d2); L/=d; dom+=L*w[i]; ds+=w[i];
    float nl=dot(N,L); if(nl<=0.) continue; float Ea=max(dot(N0,L),.02)/d2; float ei=i==0?e0.x:i==1?e0.y:i==2?e0.z:i==3?e1.x:e1.y; float In=i==0?uI0.x:i==1?uI0.y:i==2?uI0.z:i==3?uI1.x:uI1.y;
    float vis=smoothstep(.34,.78,ei/Ea); if(vis<=0.||uLP[i].y>90.) continue; vec3 H=normalize(L+V); float aa=clamp(a+.05/d,0.,1.); float fr=pow(1.-max(dot(V,H),0.),5.);
    spec+=(F0+(1.-F0)*fr)*ggx(max(dot(N,H),0.),aa)*vsm(nv,nl,a)*nl*In*vis/d2*uLamp*(i==1?uT1:i==4?uT2:vec3(1.)); }
  // kar ışığının camdaki dikdörtgen yansıması
  vec3 R=reflect(-V,N); vec3 mspec=vec3(0.); float frn=pow(1.-nv,5.); vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*frn;
  if(mY>1e-5){ vec3 mdir=vec3(0.); for(int i=0;i<2;i++){ vec4 wn=uWin[i]; if(wn.w<=0.) continue; float wz=i==0?uWinZ.x:uWinZ.y; vec3 c=vec3(wn.x,wn.z,wz); mdir+=normalize(c-vP); if(R.z*sign(wz-vP.z)<.02||(uWinK<0.&&vP.z<wz+.37)) continue; float t=(wz-vP.z)/R.z; vec3 Q=vP+R*t; float bl=t*a*1.6+.03; float sx=1.-smoothstep(-bl*.4,bl,abs(Q.x-wn.x)-wn.y),sy=1.-smoothstep(-bl*.4,bl,abs(Q.y-wn.z)-wn.w); float nrmz=min(1.,(wn.y*wn.w)/(bl*bl*.9+wn.y*wn.w*.6)); mspec+=sx*sy*nrmz; }
    mspec*=Fe*smoothstep(.0,.03,e1.z); dom+=normalize(mdir+1e-4)*mY*.25; ds+=mY*.25; }
  // kabartı: baskın ışık yönüne göre yayınık ışığı eğ
  float rel=1.; if(ds>1e-6){ vec3 D=dom/ds; rel=clamp(1.+(dot(N,D)-dot(N0,D))*1.15,.35,1.6); }
  vec3 E=((Y-w1-w2)*ch*uLamp+w1*ch*uLamp*uT1+w2*ch*uLamp*uT2+mY*uMoon)*rel*(1.-dark); float amb=dot(E,vec3(.3333));
#ifdef SOFT
  spec*=.12; mspec*=.12;
#endif
  spec+=mspec*uMoon*uI1.z*abs(uWinK); spec+=E/PI*Fe*(1.-rough)*.55*ao;
  // neon
  vec3 nd=uNeon.xyz-vP; float n2=dot(nd,nd); float nl=max(dot(N,nd)/sqrt(n2),0.)*.8+.2; E+=uNeonCol*uNeon.w*nl/(n2+.0035)*.0030;
  if(uBulbOn>.001){ vec3 L=uBulbPos-vP; float d2=dot(L,L),d=sqrt(d2); L/=d; float g0=dot(N0,L); 
#ifdef VIEWM
    float sh=1.; float nlb=max((dot(N,L)+.30)/1.30,0.);
#else
    float sh=g0>0.?bulbShadow(-L*d,.012+.03*(1.-g0)):0.; float nlb=max(dot(N,L),0.);
#endif
    vec3 b=uBulbCol*uBulbOn*uBK/(d2+.01);
    E+=b*(nlb*sh+.055*ao/(1.+.15*d2)*d2*.5+.02*ao); vec3 H=normalize(L+V); float fr=pow(1.-max(dot(V,H),0.),5.); spec+=(F0+(1.-F0)*fr)*ggx(max(dot(N,H),0.),clamp(a+.02/d,0.,1.))*vsm(nv,max(nlb,.02),a)*nlb*sh*b; }
  vec3 col=alb*(1.-metal)*E/PI+spec;
#ifdef SOFT
  col+=(.045+.10*alb)*E/PI*pow(1.-nv,3.); // kumaş tüyü: eğik bakınca kenarda yumuşak aydınlık
#endif
#ifdef SKIN
  col+=uBulbCol*uBulbOn*vUv.x*vec3(1.,.27,.085)*1.5; // ampulün ete sızan kızıllığı (yol uzunluğu uv.x'e işli)
#endif
#ifdef TULLE
  { float fv=abs(dot(N0,V)); alpha=mix(alpha,1.,.55*pow(1.-fv,1.5)); col+=alb*(uMoon*uI1.z+uLamp*uT1*uI0.y*.5)*uEm*(.45+.75*fv*fv); }
#else
  col+=alb*uEm;
#endif
  oCol=vec4(clamp(col,0.,300.),alpha);
}`;

const ONE = { value: new THREE.Color(1, 1, 1) };
export const white = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })();

export function surface(modU, o = {}) {
  const d = {};
  if (o.probe) d.PROBE = 1; else if (o.vlit) d.VLIT = 1; if (o.wall) d.WALL = 1; else if (o.decal) d.DECAL = 1; else if (o.map) d.MAPPED = 1;
  if (o.floor) d.FLOORY = 1; if (o.nuv) d.NUV = 1; if (o.wuv) d.WUV = 1; if (o.solid) d.SOLID = 1; if (o.tulle) d.TULLE = 1; if (o.soft) d.SOFT = 1; if (o.viewm) d.VIEWM = 1; if (o.skin) d.SKIN = 1;
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, defines: d,
    uniforms: {
      ...modU,
      uTime: G.uTime, uLamp: modU.uLamp || G.uLamp, uMoon: modU.uMoon || G.uMoon, uNeonCol: G.uNeonCol, uBulbPos: o.viewm ? G.uBulbPosV : G.uBulbPos, uBulbCol: G.uBulbCol, tBulbSh: G.tBulbSh, uBulbFar: G.uBulbFar,
      tGrunge: G.tGrunge, uShMat: G.uShMat, uShInfo: G.uShInfo, uShK: G.uShK, tSh: G.tSh, uFogCol: G.uFogCol, uBulbOn: G.uBulbOn, uEm: { value: o.em ?? 0 }, uT1: modU.uT1 || ONE, uT2: modU.uT2 || ONE,
      tMap: { value: o.map || white }, tNrm: { value: o.nrm || white }, tMap2: { value: o.map2 || white }, tNrm2: { value: o.nrm2 || white },
      uTint: { value: new THREE.Color().fromArray(o.tint || [1, 1, 1]) }, uTint2: { value: new THREE.Color().fromArray(o.tint2 || [1, 1, 1]) },
      uScale: { value: o.scale ?? 1 }, uScale2: { value: o.scale2 ?? 1 }, uBump: { value: o.bump ?? 1 }, uRough: { value: o.rough ?? 1 },
      uF0: { value: o.f0 ?? 0.04 }, uBK: { value: o.bulb ?? 1 }, uMetal: { value: o.metal ?? 0 }, uAlpha: { value: o.alpha ?? 1 },
    },
    transparent: !!o.decal && !o.solid, depthWrite: !o.decal || !!o.solid, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (o.decal && !o.solid && !o.tulle) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  return m;
}
