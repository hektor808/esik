// Özel yüzeyler: opal küre, neon halkası, cam tuğla.
import * as THREE from 'three';
import { G, EMAX } from './surface.js';

const VS = `in vec2 uv1; in vec4 color; out vec3 vP; out vec3 vN; out vec2 vUv; out vec2 vLm; uniform float uLmSize;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; vLm=uv1/uLmSize; gl_Position=projectionMatrix*viewMatrix*w; }`;
const H = `precision highp float; precision highp sampler2D; in vec3 vP; in vec3 vN; in vec2 vUv; in vec2 vLm; layout(location=0) out vec4 o;
uniform vec3 uLamp,uMoon,uNeonCol,uI0,uI1; uniform float uTime;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`;

const mk = (modU, fs, extra = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: H + fs, uniforms: { ...modU, uTime: G.uTime, uLamp: modU.uLamp || G.uLamp, uMoon: G.uMoon, uNeonCol: G.uNeonCol, ...extra } });

// which: 0 -> A lambası, 1 -> B lambası (küre yüksekliğinden anlaşılır)
export const globeMat = (modU) => mk(modU, `uniform vec3 uLP[5]; void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); float nv=max(dot(N,V),0.);
 float on=distance(vP,uLP[0])<distance(vP,uLP[1])?uI0.x:uI0.y; float rim=pow(1.-nv,2.5);
 vec3 c=uLamp*on*(3.4*pow(nv,.7)+1.1)*mix(vec3(1.),vec3(1.,.86,.66),rim);
 float amb=.05*uI1.z; c+=vec3(.62,.60,.55)*(uMoon*amb*(.6+.4*N.z)); c+=pow(max(dot(reflect(-V,N),normalize(vec3(0.,.3,1.))),0.),60.)*uMoon*uI1.z*.5; o=vec4(c,1.); }`);

export const neonMat = (modU) => mk(modU, `uniform vec4 uNeon; void main(){ float f=.92+.08*sin(uTime*47.)*sin(uTime*31.); o=vec4(uNeonCol*uNeon.w*2.6*f+vec3(.10,.05,.02)*(uI0.x*uLamp*.12),1.); }`);

export const brickMat = (modU) => mk(modU, `uniform sampler2D tLM0,tLM1; uniform vec3 uLP[5];
void main(){ vec2 c=floor(vUv),f=fract(vUv); vec2 q=abs(f-.5)*2.; float e=max(q.x,q.y); vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
 // uzaktan bakınca desen kaynaşmasın: harç, pikselin kapladığı aralığa bölünür; pah ve dalga piksele sığmayınca ortalamasına iner
 vec2 d=max(fwidth(vUv)*2.,vec2(1e-4)); float pd=max(d.x,d.y),k1=1.-smoothstep(.10,.42,pd),k2=1.-smoothstep(.10,.34,pd),hw=pd*.3; vec2 h=max(d*.55,vec2(.015)),mm=clamp((min(q+h,vec2(1.06))-max(q-h,vec2(.94)))/(2.*h),0.,1.);
 float mort=1.-(1.-mm.x)*(1.-mm.y); float rd=h1(c+3.7),rd2=h1(c+11.1);
 vec2 g=(f-.5)*2.; float r1=smoothstep(.70-hw,.80+hw,e)*(1.-mort)*k1; float inner=1.-smoothstep(.66-hw,.72+hw,e);
 vec2 w=vec2(sin(f.y*23.+rd*6.+f.x*5.),sin(f.x*21.+rd2*6.-f.y*4.))*.16*inner*k2; // dalgalı cam
 vec3 n=normalize(N+vec3(-sign(g.x)*r1*step(q.y,q.x)*.9*-N.z+w.x,(sign(g.y)*r1*step(q.x,q.y)*.9+w.y),0.)); inner=mix(.48,inner,k1);
 float snow=smoothstep(1.35+.5*vn(vec2(vUv.x*1.1,3.)),.9+.5*vn(vec2(vUv.x*1.1,3.)),vUv.y); // dışarıda biriken kar
 vec2 s=vUv*vec2(1.5,1.1)+vec2(.25*sin(uTime*.35+vUv.y),uTime*.85); float fl=vn(s*2.1)*.6+vn(s*4.3+7.)*.4; float fall=.80+.34*smoothstep(.35,.75,fl);
 float T=(.62+.38*rd)*mix(1.,.34,snow)*mix(fall,1.,snow)*(1.-.35*smoothstep(4.,9.,vUv.y)*.6);
 float pat=(.70+.30*inner)+(r1+.33*(1.-k1))*.55+(w.x+w.y)*inner*.5; float edgeDark=1.-mix(.06,.55*smoothstep(.60,.70,e)*(1.-smoothstep(.70,.78,e)),k1);
 vec3 E=pow(texture(tLM0,vLm).rgb,vec3(3.))*${EMAX.toFixed(1)}; vec3 E1=pow(texture(tLM1,vLm).rgb,vec3(3.))*${EMAX.toFixed(1)}; vec3 lit=uLamp*(dot(E,uI0)+dot(E1.xy,uI1.xy))+uMoon*uI1.z*E1.z;
 vec3 glass=uMoon*uI1.z*T*pat*edgeDark*1.15+lit*vec3(.10,.125,.12);
 for(int i=0;i<2;i++){ float I=i==0?uI0.y:uI1.x; if(I<.001) continue; vec3 lp=i==0?uLP[1]:uLP[3]; vec3 L=lp-vP; float d2=dot(L,L); L/=sqrt(d2); vec3 Hh=normalize(L+V); vec3 n2=normalize(N+vec3(w*.35,0.)+(n-N)*.25); float ks=mix(.36,1.,k2); glass+=uLamp*I*(pow(max(dot(n2,Hh),0.),260.*ks)*5.*ks+pow(max(dot(n2,Hh),0.),28.)*.10)/d2; }
 vec3 col=mix(glass,lit*vec3(.20,.19,.17)+uMoon*uI1.z*.02,mort); o=vec4(col,1.); }`);

// Sokak kapısının ve bodrum penceresinin buzlu camı: kar yığını, sokak lambası, dışarıda yağan kar
export const frostMat = (modU, drift = 0.95, lampP = [0.42, 1.95]) => mk(modU, `uniform float uDrift; uniform vec2 uSt;
void main(){ vec2 p=vUv; float pw=max(fwidth(p.x),fwidth(p.y)); float peb=mix(.5,vn(p*95.),1.-smoothstep(.30,.95,pw*95.))*.6+mix(.5,vn(p*210.+5.),1.-smoothstep(.30,.95,pw*210.))*.4; vec2 q=p+(vec2(vn(p*48.),vn(p*48.+9.))-.5)*.055;
 float dr=uDrift+.16*vn(vec2(q.x*1.7+3.,1.))+.05*sin(q.x*5.1); float sn=smoothstep(dr+.045,dr-.06,q.y);
 float fl=vn(vec2(q.x*9.+.6*sin(uTime*.5+q.y),q.y*6.+uTime*1.9))*.6+vn(vec2(q.x*17.-uTime*.3,q.y*13.+uTime*3.1))*.4; float sky=.50+.22*q.y;
 float st=exp(-dot(q-uSt,q-uSt)*4.2); vec3 V=normalize(cameraPosition-vP); float ang=.55+.45*pow(abs(dot(V,normalize(vN))),.6);
 vec3 c=uMoon*uI1.z*(mix(sky*(.78+.42*smoothstep(.35,.8,fl)),.20+.16*smoothstep(dr-.5,dr,q.y),sn)*(.66+.62*peb))*ang; c+=vec3(1.,.80,.50)*st*(1.-sn*.8)*(.5+.7*peb)*.16*min(uI1.z,1.2)*(.8+.3*fl);
 float fr=smoothstep(.55,.95,vn(p*7.)+.45*(1.-smoothstep(0.,.5,abs(p.y-dr)))); c*=1.+.35*fr; c+=uLamp*(uI0.x*.010+uI1.y*.018)*(.5+peb); o=vec4(c,1.); }`, { uDrift: { value: drift }, uSt: { value: new THREE.Vector2(...lampP) } });

// Dokuz numaranın penceresinden şehir
export const skyMat = (modU, tex) => mk(modU, `uniform sampler2D tMap; uniform float uDawn;
float fk(vec2 p,float s){ vec2 i=floor(p),f=fract(p)-.5; float r=h1(i+s); vec2 o=vec2(h1(i+s+3.1),h1(i+s+7.7))-.5; return step(.55,r)*smoothstep(.10,.02,length(f-o*.6)); }
void main(){ vec2 u=vec2(vUv.x,vUv.y); vec3 t=texture(tMap,u).rgb; float h=u.y; // 0 üst
 vec3 n=mix(vec3(.006,.010,.020),vec3(.060,.100,.175),t.r); n=mix(n,vec3(.085,.135,.22),t.g*.55); n+=vec3(1.,.55,.20)*t.b*.42; n*=uI1.z;
 vec3 sk=mix(vec3(.20,.26,.42),vec3(1.05,.56,.34),smoothstep(.10,.60,h)); vec3 d=mix(sk*t.r*.14,sk*1.15,smoothstep(.24,.34,t.r)*(1.-t.g)); d=mix(d,vec3(.95,.66,.56)*.75,t.g*.8); d+=vec3(1.3,.72,.35)*exp(-pow(distance(u*vec2(2.,1.),vec2(.42,.55))*3.2,2.))*(1.-t.g);
 vec3 c=mix(n,d*1.5,uDawn); float s=0.; for(int i=0;i<3;i++){ float k=float(i); vec2 q=u*vec2(2.,1.)*(16.+k*11.); q+=vec2(sin(uTime*.4+k*2.+u.y*6.)*.8,-uTime*(2.2+k*1.1)); s+=fk(q,k*13.)*(.55-.13*k); } c+=s*mix(vec3(.10,.15,.24)*uI1.z,vec3(.5,.42,.38),uDawn)*(1.-.75*uDawn); o=vec4(c,1.); }`, { tMap: { value: tex }, uDawn: G.uDawn });

export const glowMat = (modU) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS.replace('out vec3 vP;', 'out vec4 vC; out vec3 vP;').replace('vUv=uv;', 'vC=color; vUv=uv;'), fragmentShader: `precision highp float; in vec4 vC; layout(location=0) out vec4 o; uniform vec3 uI0; void main(){ o=vec4(vC.rgb*uI0.y*5.,1.); }`, uniforms: { ...modU } });
export const voidMat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: `precision highp float; layout(location=0) out vec4 o; void main(){ o=vec4(0.,0.,0.,1.); }`, uniforms: { uLmSize: { value: 1 } } });

// Çevreden gelen ışıma: nesnenin sondalarından (altı yön, beş lamba kanalı + kar ışığı)
const CEV = `uniform vec3 uPr0[6],uPr1[6]; uniform vec3 uI0,uI1,uT1,uT2,uLamp,uMoon;
void kup(vec3 d,out vec3 a,out vec3 b){ vec3 q=d*d; ivec3 k=ivec3(d.x>0.?0:1,d.y>0.?2:3,d.z>0.?4:5); a=uPr0[k.x]*q.x+uPr0[k.y]*q.y+uPr0[k.z]*q.z; b=uPr1[k.x]*q.x+uPr1[k.y]*q.y+uPr1[k.z]*q.z; }
vec3 cev(vec3 d){ vec3 a,b; kup(d,a,b); return ((a.x*uI0.x+a.z*uI0.z+b.x*uI1.x)*uLamp+a.y*uI0.y*uLamp*uT1+b.y*uI1.y*uLamp*uT2+b.z*uI1.z*uMoon)*.3183; }`;
// Ampul camı. Sönükken yalnızca çevresini yansıtır: lambalar nokta, pencere dikdörtgen; biri camın önünden, biri arka içinden iki görüntü. uOn: ışıma
export const bulbGlass = (u, lamp) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, vertexShader: `out vec3 vP; out vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; in vec3 vP; in vec3 vN; layout(location=0) out vec4 o; uniform vec3 uGlow; uniform vec3 uLP[5]; uniform vec4 uWin[2]; uniform vec2 uWinZ; uniform float uOn,uDead;
${CEV}
vec3 gor(vec3 R,float s2){ vec3 c=cev(R); // geniş çevre + keskin kaynaklar; s2: pikselin kapladığı açının karesi
  for(int i=0;i<5;i++){ float I=i==0?uI0.x:i==1?uI0.y:i==2?uI0.z:i==3?uI1.x:uI1.y; if(I<1e-4||uLP[i].y>90.) continue; vec3 L=uLP[i]-vP; float d2=dot(L,L); L/=sqrt(d2); vec3 a,b; kup(L,a,b); float e=i==0?a.x:i==1?a.y:i==2?a.z:i==3?b.x:b.y; float v=s2+.0016/d2,t=2.-2.*dot(R,L); c+=smoothstep(.30,.75,e*d2)*I/d2*exp(-.5*t/v)/(6.2832*v)*uLamp*(i==1?uT1:i==4?uT2:vec3(1.)); }
  if(uI1.z>1e-4) for(int i=0;i<2;i++){ vec4 w=uWin[i]; if(w.w<=0.) continue; float z=(i==0?uWinZ.x:uWinZ.y)-vP.z; if(R.z*sign(z)<.02) continue; float t=z/R.z,b=t*sqrt(s2)*1.5+.01; vec3 Q=vP+R*t; c+=uMoon*uI1.z*(1.-smoothstep(-b,b,abs(Q.x-w.x)-w.y))*(1.-smoothstep(-b,b,abs(Q.y-w.z)-w.w)); }
  return c; }
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); float nv=clamp(dot(N,V),0.,1.),F=.045+.955*pow(1.-nv,5.); vec3 nx=dFdx(N),ny=dFdy(N); float s2=clamp(1.3*max(dot(nx,nx),dot(ny,ny)),.00006,.05);
  vec3 r=gor(reflect(-V,N),s2)*F+gor(-V-2.*nv*(N-2.*nv*V),s2)*F*(1.-F); float ae=1.-(1.-F)*(1.-F); // ön yüz + arka iç yüz
  float k=min(uOn,1.); vec3 c=r+uGlow*uOn*(2.2*pow(nv,1.6)+.7)*k+vec3(.02,.016,.012)*uDead*nv*.55; float a=1.-(1.-ae)*(1.-k)*(1.-.55*nv*uDead)*(1.-.22*pow(1.-nv,2.)); o=vec4(c/a,a); }`,
  uniforms: { ...u, uGlow: lamp || u.uLamp, uMoon: G.uMoon, uOn: { value: 0 }, uDead: { value: 0 } } });
// Ampulün teli: sönükken çevresi kadar aydınlık, yanınca akkor
export const bulbWire = (u, lamp) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; uniform vec3 uGlow; uniform float uOn; layout(location=0) out vec4 o;
${CEV}
void main(){ float k=clamp(uOn,0.,4.); o=vec4((cev(vec3(0.,1.,0.))+cev(vec3(.58,0.,.82))+cev(vec3(-.58,0.,-.82)))*.33+uGlow*vec3(1.,min(1.,.35+k),min(1.,.1+k))*k*34.,1.); }`, uniforms: { ...u, uGlow: lamp || u.uLamp, uMoon: G.uMoon, uOn: { value: 0 } } });
