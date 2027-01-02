// Işık huzmesi ve içinde süzülen toz. Huzme, ışığın geliş yönünde yatırılmış bir kutudur: bakış ışınının kutu içinde
// kalan yolu doğrudan hesaplanır, pencere kayıtlarının gölgesi kısa bir yürüyüşle eklenir. Oda duvarı ve döşemesi ışını keser.
import * as THREE from 'three';
import { G } from './surface.js';

const COMMON = `uniform vec4 uRect; uniform vec3 uDir; uniform float uZ0,uLen,uTime,uBars;
float h1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
// kutu uzayı: (pencere düzlemindeki x, y, derinlik)
vec3 toB(vec3 p){ float s=p.z-uZ0; return vec3(p.x-uDir.x*s,p.y-uDir.y*s,s); }
float mask(vec3 b){ float e=.018+.030*b.z; vec2 q=abs(b.xy-uRect.xy); float m=(1.-smoothstep(uRect.z-e,uRect.z+e,q.x))*(1.-smoothstep(uRect.w-e,uRect.w+e,q.y));
 if(uBars>.5){ float w=.040,u=b.x-uRect.x,v=b.y-(uRect.y-uRect.w+uRect.w*2.*.70); m*=mix(1.,smoothstep(w-e,w+e,abs(u)),.9)*mix(1.,smoothstep(.022-e,.022+e,abs(v)),.8); m*=.80+.20*sin(u*58.+1.5*sin(u*9.)); }
 return m; }`;

// win: [merkez x, merkez y, yarı en, yarı boy], dir: z'de bir metrede x ve y kayması, room: [x0, y0, x1, y1] iç boşluk
export function beam({ win, z0, dir, len, room, col, k, fall = 0.25, bars = 1 }) {
  const u = { uRect: { value: new THREE.Vector4(...win) }, uDir: { value: new THREE.Vector3(...dir, 1) }, uZ0: { value: z0 }, uLen: { value: len }, uRoom: { value: new THREE.Vector4(...room) }, uCol: { value: new THREE.Color(...col) }, uK: { value: k }, uFall: { value: fall }, uBars: { value: bars }, uI: { value: 0 }, uTime: G.uTime };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `${COMMON} out vec3 vP; void main(){ vec3 p=position; float s=(p.z+.5)*uLen; vec3 w=vec3(uRect.x+p.x*2.*(uRect.z+.08)+uDir.x*s,uRect.y+p.y*2.*(uRect.w+.08)+uDir.y*s,uZ0+s); vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `precision highp float; ${COMMON} uniform vec4 uRoom; uniform vec3 uCol; uniform float uK,uI,uFall; in vec3 vP; layout(location=0) out vec4 o;
void main(){ vec3 ro=cameraPosition,rd=normalize(vP-ro); vec3 a=toB(ro),d=vec3(rd.x-uDir.x*rd.z,rd.y-uDir.y*rd.z,rd.z); d=mix(d,vec3(1e-5),lessThan(abs(d),vec3(1e-5)));
 vec3 lo=vec3(uRect.xy-uRect.zw-.08,0.),hi=vec3(uRect.xy+uRect.zw+.08,uLen); vec3 t1=(lo-a)/d,t2=(hi-a)/d; vec3 n=min(t1,t2),f=max(t1,t2); float t0=max(max(n.x,n.y),max(n.z,0.)),te=min(f.x,min(f.y,f.z));
 if(rd.y<0.) te=min(te,(uRoom.y-ro.y)/rd.y); if(rd.y>0.) te=min(te,(uRoom.w-ro.y)/rd.y); if(rd.x>0.) te=min(te,(uRoom.z-ro.x)/rd.x); if(rd.x<0.) te=min(te,(uRoom.x-ro.x)/rd.x);
 if(te<=t0) discard; float L=te-t0,j=h1(vec3(gl_FragCoord.xy,fract(uTime)*60.)),s=0.; for(int i=0;i<9;i++){ float t=t0+L*(float(i)+j)/9.; vec3 p=ro+rd*t,b=toB(p); s+=mask(b)*exp(-b.z*uFall)*(.62+.76*vn(p*3.1+vec3(0.,-uTime*.05,uTime*.035))); }
 float c=dot(rd,-normalize(uDir)),g=.55,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); o=vec4(uCol*uI*uK*s/9.*L*(.45+.55*ph),1.); }` });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); b.frustumCulled = false; b.renderOrder = 8; b.visible = false; b.power = (v) => { u.uI.value = v; b.visible = v > 0.002; }; b.u = u; return b;
}
// huzmenin içinde parlayan toz: yalnız ışığın geçtiği yerde görünür
export function motes(B, n, lo, hi) {
  const p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) p[i * 3 + c] = Math.random(); s[i] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...B.u, uLo: { value: new THREE.Vector3(...lo) }, uHi: { value: new THREE.Vector3(...hi) }, uPx: { value: 900 } },
    vertexShader: `${COMMON} uniform vec3 uLo,uHi; uniform float uPx,uI; in float aS; out float vA; void main(){ vec3 q=position; float t=uTime; q=fract(q+vec3(.010*sin(t*.21+aS*40.),-.0045*t*(.4+aS),.008*sin(t*.17+aS*23.))+vec3(t*.0021,0.,0.)); vec3 p=mix(uLo,uHi,q)+vec3(sin(t*.7+aS*60.),sin(t*.5+aS*31.),cos(t*.6+aS*17.))*.018; vec3 b=toB(p); vec4 v=viewMatrix*vec4(p,1.); float in_=b.z>0.&&b.z<uLen?mask(b):0.; vA=in_*uI*(.35+.65*fract(aS*7.3))*(.6+.4*sin(t*(1.+aS*2.)+aS*50.))*smoothstep(.12,.45,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=clamp(uPx*(.0016+.0022*aS*aS)/max(.1,-v.z),1.2,7.); if(vA<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'precision highp float; uniform vec3 uCol; in float vA; layout(location=0) out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; o=vec4(uCol*vA*(1.-smoothstep(.2,1.,r))*1.9,1.); }' });
  const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 9; q.visible = false; return q;
}
