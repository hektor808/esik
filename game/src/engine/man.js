// Oyuncunun lamba altındaki gölgesi: gövde + yürüyen bacaklar. Yalnızca gölge haritasına çizilir.
import * as THREE from 'three';
import { PROPS } from '../world/props.js';

const geo = (d) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); b.setIndex(new THREE.BufferAttribute(d.idx, 1)); return b; };
export class ManShadow {
  constructor() { this.group = new THREE.Group(); const g = geo(PROPS.man_leg), mk = (x) => { const m = new THREE.Mesh(g); m.position.set(x, 0.90, 0); m.frustumCulled = false; this.group.add(m); return m; }; const b = new THREE.Mesh(geo(PROPS.man_body)); b.frustumCulled = false; this.group.add(b); this.l = mk(-0.095); this.r = mk(0.095); this.on = true; this.c = new THREE.Vector3(); this.y = 0; }
  update(dt, P) { const a = Math.sin(P.bob) * 0.52 * Math.min(1, P.amp); this.l.rotation.x = a; this.r.rotation.x = -a; this.y = P.cy; this.group.position.set(P.x, P.cy - 0.02, P.z); this.group.rotation.y = P.yaw; }
  center(P) { return this.c.set(P.x, P.cy + 0.92, P.z); }
}
