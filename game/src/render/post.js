// Son işlem: HDR sahne -> ışıma (bloom) ve kırmızı hale -> film eğrisi, kir, grain.
import * as THREE from 'three';

const VS = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const P = `precision highp float; in vec2 vUv; layout(location=0) out vec4 o;`;
const DOWN = P + `uniform sampler2D t; uniform vec2 px; uniform float first;
vec3 s(vec2 d){ vec3 c=min(texture(t,vUv+d*px).rgb,vec3(60.)); return c; }
float kw(vec3 c){ return 1./(1.+max(c.r,max(c.g,c.b))); }
void main(){ vec3 a=s(vec2(-2,2)),b=s(vec2(0,2)),c=s(vec2(2,2)),d=s(vec2(-2,0)),e=s(vec2(0)),f=s(vec2(2,0)),g=s(vec2(-2,-2)),h=s(vec2(0,-2)),i=s(vec2(2,-2)),j=s(vec2(-1,1)),k=s(vec2(1,1)),l=s(vec2(-1,-1)),m=s(vec2(1,-1));
 if(first>.5){ vec3 q0=(j+k+l+m)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25; float w0=kw(q0)*.5,w1=kw(q1)*.125,w2=kw(q2)*.125,w3=kw(q3)*.125,w4=kw(q4)*.125; o=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.); }
 else o=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.); }`;
const UP = P + `uniform sampler2D t,t2; uniform vec2 px; uniform float k;
void main(){ vec3 c=texture(t,vUv).rgb*4.; c+=(texture(t,vUv+px*vec2(1,0)).rgb+texture(t,vUv+px*vec2(-1,0)).rgb+texture(t,vUv+px*vec2(0,1)).rgb+texture(t,vUv+px*vec2(0,-1)).rgb)*2.;
 c+=texture(t,vUv+px).rgb+texture(t,vUv-px).rgb+texture(t,vUv+px*vec2(1,-1)).rgb+texture(t,vUv+px*vec2(-1,1)).rgb; o=vec4(texture(t2,vUv).rgb+c/16.*k,1.); }`;
const FINAL = P + `uniform sampler2D tS,tB,tH; uniform vec2 res; uniform float uExp,uTime,uBloom,uHal,uGrain,uVig,uCA,uSat,uLift,uGamma,uFade,uCold,uBlink,uPeep,uCover,uWhite; uniform vec3 uFadeCol;
const mat3 I=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), Oo=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
vec3 curve(vec3 x){ vec3 x2=x*x,x4=x2*x2; return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232; }
vec3 agx(vec3 c){ c=A*(I*c); c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); c=curve(c);
  float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.28)); l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+(c-l)*uSat,0.);
  c=pow(max(B*c,0.),vec3(2.2)); return clamp(Oo*c,0.,1.); }
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float tri(vec2 p){ return h1(p)+h1(p+71.3)-1.; }
void main(){
  vec2 uv=vUv,c=uv-.5; float asp=res.x/res.y; vec2 q=c*vec2(min(asp,1.8)/1.8,1.); float r2=dot(q,q); uv=.5+c*(1.-.028*(1.-r2*2.2)); float pr=length(c*vec2(asp,1.))/.46; if(uPeep>.001) uv=mix(uv,.5+c*(.62+.62*pr*pr),uPeep);
  vec2 ca=c*r2*uCA; vec3 s=vec3(texture(tS,uv+ca).r,texture(tS,uv).g,texture(tS,uv-ca).b);
  vec3 b=texture(tB,uv).rgb,h=texture(tH,uv).rgb;
  s=mix(s,b,uBloom); s+=vec3(1.,.20,.045)*h*uHal; s*=uExp; 
  float v=1.-uVig*smoothstep(.08,.78,r2*1.55); s*=v;
  float L=dot(s,vec3(.2126,.7152,.0722)); s=mix(s,vec3(L)*vec3(.72,.92,1.18),uCold);
  s=agx(s); s=pow(s,vec3(1./2.2)); s=pow(s,vec3(uGamma)); s=s*(1.-uLift)+uLift*vec3(.9,1.,1.15);
  float l=dot(s,vec3(.3,.59,.11)); vec2 gp=floor(gl_FragCoord.xy*(900./max(res.y,900.)))+floor(uTime*24.)*vec2(37.,17.);
  float gn=tri(gp)*.62+tri(gp*.5+9.)*.38; vec3 gc=vec3(gn)+.25*vec3(tri(gp+3.),tri(gp+5.),tri(gp+8.)); s+=gc*uGrain*(.018+.085*sqrt(clamp(l,0.,1.))*(1.-l*.75));
  if(uPeep>.001){ float e=.012*sin(atan(c.y,c.x)*3.+1.)+.01*sin(atan(c.y,c.x)*7.); float mk=1.-smoothstep(.80+e,1.02+e,pr); float cv=smoothstep(uCover*2.6-1.35,uCover*2.6-1.05,(c.x*asp*.8+c.y*.5)/.46+.06*sin(c.y*16.)); s*=mix(1.,mk*mix(1.,cv,step(.001,uCover)),uPeep); s+=uPeep*vec3(.030,.022,.012)*smoothstep(.16,.0,abs(pr-1.06-e))*(1.-uCover*.8); }
  float y=abs(vUv.y-.5)*2.; s*=1.-smoothstep(1.-uBlink-.12,1.-uBlink+.02,y)*step(.001,uBlink);
  s=mix(s,vec3(1.,.985,.95),clamp(uWhite*(1.25-.55*r2*(1.-uWhite)),0.,1.)); s=mix(s,uFadeCol,uFade); s+=(h1(gl_FragCoord.xy+uTime)-.5)/255.; o=vec4(s,1.);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.Camera();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.scene.add(this.q);
    const mk = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    const v = (x) => ({ value: x });
    this.down = mk(DOWN, { t: v(null), px: v(new THREE.Vector2()), first: v(0) });
    this.up = mk(UP, { t: v(null), t2: v(null), px: v(new THREE.Vector2()), k: v(1) });
    this.fin = mk(FINAL, { tS: v(null), tB: v(null), tH: v(null), res: v(new THREE.Vector2()), uExp: v(1), uTime: v(0), uBloom: v(0.10), uHal: v(0.05), uGrain: v(1), uVig: v(0.62), uCA: v(0.010), uSat: v(1.22), uLift: v(0.006), uGamma: v(1), uFade: v(0), uFadeCol: v(new THREE.Color(0, 0, 0)), uCold: v(0), uBlink: v(0), uPeep: v(0), uCover: v(0), uWhite: v(0) });
    this.samples = 4; this.N = 6; this.max = this.probe();
  }
  // Ekran kartı yarım duyarlıklı hedefe çizebiliyor mu, kenar yumuşatma için kaç örnek veriyor? Sormak yetmez, küçük bir hedef kurup bakılır. -1: çizemiyor
  probe() {
    const gl = this.r.getContext(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
    const ok = (n) => {
      for (let i = 0; i < 8 && gl.getError(); i++); const f = gl.createFramebuffer(), b = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      if (n) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, 16, 16); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA16F, 16, 16);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b); const r = !gl.getError() && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(b); return r;
    };
    return ok(0) ? [4, 2, 0].find((n) => !n || ok(n)) : -1;
  }
  size(w, h) {
    if (this.w === w && this.h === h && this.s0 === this.samples) return; this.w = w; this.h = h; this.s0 = this.samples;
    this.main?.dispose(); this.d?.forEach((t) => t.dispose()); this.u?.forEach((t) => t.dispose());
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: Math.min(this.samples, Math.max(0, this.max)) });
    this.d = []; this.u = []; let a = w, b = h;
    for (let i = 0; i < this.N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.d.push(new THREE.WebGLRenderTarget(a, b, o)); this.u.push(new THREE.WebGLRenderTarget(a, b, o)); }
  }
  pass(m, target) { this.q.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, cam, out = null) {
    const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    let src = this.main.texture, sw = this.w, sh = this.h;
    for (let i = 0; i < this.N; i++) { const u = this.down.uniforms; u.t.value = src; u.px.value.set(1 / sw, 1 / sh); u.first.value = i === 0 ? 1 : 0; this.pass(this.down, this.d[i]); src = this.d[i].texture; sw = this.d[i].width; sh = this.d[i].height; }
    let prev = this.d[this.N - 1].texture, pw = this.d[this.N - 1];
    for (let i = this.N - 2; i >= 0; i--) { const u = this.up.uniforms; u.t.value = prev; u.t2.value = this.d[i].texture; u.px.value.set(1 / pw.width, 1 / pw.height); u.k.value = 1.0; this.pass(this.up, this.u[i]); prev = this.u[i].texture; pw = this.u[i]; }
    const f = this.fin.uniforms; f.tS.value = this.main.texture; f.tB.value = this.u[0].texture; f.tH.value = this.u[2].texture; f.res.value.set(this.w, this.h);
    this.pass(this.fin, out); r.setRenderTarget(null);
  }
}
