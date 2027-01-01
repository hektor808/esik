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
 float mort=smoothstep(.925,.955,e); float rd=h1(c+3.7),rd2=h1(c+11.1);
 vec2 g=(f-.5)*2.; float r1=smoothstep(.70,.80,e)*(1.-mort); float inner=1.-smoothstep(.66,.72,e);
 vec2 w=vec2(sin(f.y*23.+rd*6.+f.x*5.),sin(f.x*21.+rd2*6.-f.y*4.))*.16*inner; // dalgalı cam
 vec3 n=normalize(N+vec3(-sign(g.x)*r1*step(q.y,q.x)*.9*-N.z+w.x,(sign(g.y)*r1*step(q.x,q.y)*.9+w.y),0.));
 float snow=smoothstep(1.35+.5*vn(vec2(vUv.x*1.1,3.)),.9+.5*vn(vec2(vUv.x*1.1,3.)),vUv.y); // dışarıda biriken kar
 vec2 s=vUv*vec2(1.5,1.1)+vec2(.25*sin(uTime*.35+vUv.y),uTime*.85); float fl=vn(s*2.1)*.6+vn(s*4.3+7.)*.4; float fall=.80+.34*smoothstep(.35,.75,fl);
 float T=(.62+.38*rd)*mix(1.,.34,snow)*mix(fall,1.,snow)*(1.-.35*smoothstep(4.,9.,vUv.y)*.6);
 float pat=(.70+.30*inner)+r1*.55+.16*(w.x+w.y)/.16*inner*.5; float edgeDark=1.-.55*smoothstep(.60,.70,e)*(1.-smoothstep(.70,.78,e));
 vec3 E=pow(texture(tLM0,vLm).rgb,vec3(3.))*${EMAX.toFixed(1)}; vec3 E1=pow(texture(tLM1,vLm).rgb,vec3(3.))*${EMAX.toFixed(1)}; vec3 lit=uLamp*(dot(E,uI0)+dot(E1.xy,uI1.xy))+uMoon*uI1.z*E1.z;
 vec3 glass=uMoon*uI1.z*T*pat*edgeDark*1.15+lit*vec3(.10,.125,.12);
 for(int i=0;i<2;i++){ float I=i==0?uI0.y:uI1.x; if(I<.001) continue; vec3 lp=i==0?uLP[1]:uLP[3]; vec3 L=lp-vP; float d2=dot(L,L); L/=sqrt(d2); vec3 Hh=normalize(L+V); vec3 n2=normalize(N+vec3(w*.35,0.)+(n-N)*.25); glass+=uLamp*I*(pow(max(dot(n2,Hh),0.),260.)*5.+pow(max(dot(n2,Hh),0.),28.)*.10)/d2; }
 vec3 col=mix(glass,lit*vec3(.20,.19,.17)+uMoon*uI1.z*.02,mort); o=vec4(col,1.); }`);

// Sokak kapısının ve bodrum penceresinin buzlu camı: kar yığını, sokak lambası, dışarıda yağan kar
export const frostMat = (modU, drift = 0.95, lampP = [0.42, 1.95]) => mk(modU, `uniform float uDrift; uniform vec2 uSt;
void main(){ vec2 p=vUv; float peb=vn(p*95.)*.6+vn(p*210.+5.)*.4; vec2 q=p+(vec2(vn(p*48.),vn(p*48.+9.))-.5)*.055;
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

// Ampul camı: içinde tel, yanınca ışır. uOn 0..n
export const bulbGlass = (lamp) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, vertexShader: `out vec3 vP; out vec3 vN; out vec3 vL; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vL=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; in vec3 vP; in vec3 vN; in vec3 vL; layout(location=0) out vec4 o; uniform vec3 uLamp,uMoon; uniform float uOn,uDead,uAmb;
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); float nv=abs(dot(N,V)); float f=pow(1.-nv,3.); vec3 c=uLamp*uOn*(2.2*pow(nv,1.6)+.7); vec3 R=reflect(-V,N); float g=pow(max(R.y*.5+.5,0.),18.)*.7+pow(max(dot(R,normalize(vec3(.3,.5,.8))),0.),60.)*1.2; c+=(uMoon*.9+uLamp*uAmb*.35)*(f*.6+g*.8); c+=vec3(.02,.016,.012)*uDead; float a=clamp(.10+f*.55+g*.25+uOn*.9+uDead*.55*nv,0.,1.); o=vec4(c,a); }`,
  uniforms: { uLamp: lamp, uMoon: G.uMoon, uOn: { value: 0 }, uDead: { value: 0 }, uAmb: { value: 0 } } });
