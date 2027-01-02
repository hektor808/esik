// Klavye + fare, dokunmatik ve oyun kolu tek bir arayüzde.
export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.edge = new Set(); this.dx = this.dy = 0; this.use = false; this.useEdge = false; this.locked = false; this.enabled = false; this.sens = 1; this.invert = false; this.vib = true;
    this.isTouch = matchMedia('(pointer: coarse)').matches; this.stick = null; this.lookT = null; this.mx = this.my = 0; this.pad = { x: 0, y: 0, lx: 0, ly: 0, use: false, run: false }; this.mouseUse = this.keyUse = this.touchUse = false; this.on = {};
    // tuşların klavyedeki gerçek harfi: F klavyede W A S D yerinde G U İ E durur. Düzen sorulamıyorsa ilk basışta öğrenilir
    this.names = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyE: 'E' }; const learn = (c, v) => { if (this.names[c] && v?.length === 1 && v.trim()) this.names[c] = v.toLocaleUpperCase('tr'); }; try { navigator.keyboard?.getLayoutMap?.().then((m) => { for (const c in this.names) learn(c, m.get(c)); }).catch(() => {}); } catch { /* izin yok */ }
    const k = (e, d) => {
      if (e.repeat) { if (this.enabled) e.preventDefault(); return; } const c = e.code; if (d && !e.ctrlKey && !e.altKey && !e.metaKey) learn(c, e.key); if (d) { this.keys.add(c); this.edge.add(c); } else this.keys.delete(c);
      if (c === 'KeyE' || c === 'Enter' || c === 'KeyF') this.keyUse = d; if (this.enabled && /^(Arrow|Space|Tab)/.test(c)) e.preventDefault(); if (d) { this.last = 'key'; this.on.key?.(c); }
    };
    addEventListener('keydown', (e) => k(e, true)); addEventListener('keyup', (e) => k(e, false)); addEventListener('blur', () => { this.keys.clear(); this.keyUse = this.mouseUse = this.touchUse = false; this.on.blur?.(); });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked) this.ever = true; if (was && !this.locked && !this.releasing) this.on.unlock?.(); this.releasing = false; });
    document.addEventListener('pointerlockerror', () => this.lockFail());
    addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
    el.addEventListener('pointerdown', (e) => this.down(e)); addEventListener('pointermove', (e) => this.moveEv(e)); addEventListener('pointerup', (e) => this.up(e)); addEventListener('pointercancel', (e) => this.up(e));
  }
  lock() { if (this.isTouch || this.locked || this.noLock || this.last === 'pad') return; if (!this.el.requestPointerLock) { this.noLock = true; return; } try { const p = this.el.requestPointerLock(); p?.catch?.(() => this.lockFail()); } catch { this.lockFail(); } }
  // ilk istek reddedilirse sürükleyerek bakılır; Esc'ten hemen sonra reddedilirse biraz bekleyip yeniden denenir
  lockFail() { if (this.locked) return; if (!this.ever) { this.noLock = true; document.body.classList.add('nolock'); return; } if (!this.again) this.again = setTimeout(() => { this.again = 0; if (this.enabled) this.lock(); }, 1400); }
  unlock() { if (this.locked) { this.releasing = true; try { document.exitPointerLock(); } catch { /* yok say */ } } }
  down(e) {
    if (!this.enabled) return; this.last = e.pointerType === 'touch' ? 'touch' : 'mouse';
    if (e.pointerType === 'touch') {
      this.isTouch = true; e.preventDefault(); const left = e.clientX < innerWidth * 0.42;
      if (left && !this.stick) { this.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; this.on.stick?.(this.stick); } else if (!this.lookT) this.lookT = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: performance.now() };
      return;
    }
    if (e.button !== 0) return; if (!this.locked && !this.noLock) { this.lock(); return; }
    if (this.locked) this.mouseUse = true; else this.drag = { x: e.clientX, y: e.clientY, d: 0, t: performance.now() };
  }
  moveEv(e) {
    if (this.stick?.id === e.pointerId) { this.stick.x = e.clientX; this.stick.y = e.clientY; this.on.stick?.(this.stick); return; }
    if (this.lookT?.id === e.pointerId) { const a = e.clientX - this.lookT.x, b = e.clientY - this.lookT.y; this.lookT.x = e.clientX; this.lookT.y = e.clientY; this.lookT.d += Math.abs(a) + Math.abs(b); this.dx += a * 2.1; this.dy += b * 2.1; return; }
    if (this.locked) { const mx = e.movementX || 0, my = e.movementY || 0; if (Math.abs(mx) < 400 && Math.abs(my) < 400) { this.dx += mx; this.dy += my; } }
    else if (this.drag) { const a = e.clientX - this.drag.x, b = e.clientY - this.drag.y; this.drag.x = e.clientX; this.drag.y = e.clientY; this.drag.d += Math.abs(a) + Math.abs(b); this.dx += a * 1.6; this.dy += b * 1.6; }
  }
  up(e) {
    if (this.stick?.id === e.pointerId) { this.stick = null; this.on.stick?.(null); return; }
    if (this.lookT?.id === e.pointerId) { if (this.lookT.d < 9 && performance.now() - this.lookT.t < 260) this.tap = true; this.lookT = null; return; }
    if (this.drag) { if (this.drag.d < 6 && performance.now() - this.drag.t < 300) this.tap = true; this.drag = null; } this.mouseUse = false;
  }
  gamepad() {
    const g = [...(navigator.getGamepads?.() || [])].find((p) => p && p.connected); const z = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84); if (!g) { this.menu = null; this.pad.x = this.pad.y = this.pad.lx = this.pad.ly = 0; this.pad.use = this.pad.run = false; return; }
    this.pad.x = z(g.axes[0] || 0); this.pad.y = z(g.axes[1] || 0); this.pad.lx = z(g.axes[2] || 0); this.pad.ly = z(g.axes[3] || 0); const b = (i) => g.buttons[i]?.pressed; this.pad.use = b(0) || b(7); this.pad.run = b(10) || b(1) || b(6);
    if (this.pad.use || this.pad.x || this.pad.y || this.pad.lx) this.last = 'pad'; const st = b(9); if (st && !this.padStart) this.on.key?.('Escape'); this.padStart = st; const mv = (b(13) || g.axes[1] > 0.6 ? 1 : 0) - (b(12) || g.axes[1] < -0.6 ? 1 : 0), side = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), ok = b(0), back = b(1); this.menu = { move: mv && !this.pm ? mv : 0, side: side && !this.ps ? side : 0, ok: ok && !this.po, back: back && !this.pb }; this.pm = mv; this.ps = side; this.po = ok; this.pb = back;
  }
  // titreşim: k şiddet (0..1), ms süre. Kolda iki motor, telefonda kısa darbe
  buzz(k, ms = 30) { if (!this.vib || k < 0.04) return; if (this.last === 'pad') { const g = [...(navigator.getGamepads?.() || [])].find((p) => p && p.connected); try { g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * 0.7) })?.catch?.(() => {}); } catch { /* desteklenmiyor */ } } else if (this.isTouch) { try { navigator.vibrate?.(Math.max(6, Math.round(ms * (0.35 + 0.65 * k)))); } catch { /* desteklenmiyor */ } } }
  // kare başında çağrılır
  poll(dt) {
    this.gamepad(); const K = (...c) => c.some((i) => this.keys.has(i)); let x = (K('KeyD', 'ArrowRight') ? 1 : 0) - (K('KeyA', 'ArrowLeft') ? 1 : 0), y = (K('KeyW', 'ArrowUp') ? 1 : 0) - (K('KeyS', 'ArrowDown') ? 1 : 0); this.run = K('ShiftLeft', 'ShiftRight') || this.pad.run;
    if (this.stick) { const a = this.stick.x - this.stick.x0, b = this.stick.y - this.stick.y0, l = Math.hypot(a, b), m = Math.min(1, l / 46); if (l > 5) { x += a / l * m; y -= b / l * m; } if (l > 78) this.run = true; }
    x += this.pad.x; y -= this.pad.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mx = x; this.my = y;
    const s = 0.0021 * this.sens; const c = (v) => Math.sign(v) * Math.abs(v) ** 1.6 * dt * this.sens; /* çubuk: ortası ince, ucu hızlı */ this.lookX = this.dx * s + c(this.pad.lx) * 2.6; this.lookY = (this.dy * s + c(this.pad.ly) * 1.9) * (this.invert ? -1 : 1); this.dx = this.dy = 0;
    const u = this.keyUse || this.mouseUse || this.touchUse || this.pad.use || this.autoUse; this.useEdge = (u && !this.use) || !!this.tap; this.use = u || !!this.tap; this.tap = false; if (!this.enabled) { this.use = this.useEdge = false; this.mx = this.my = this.lookX = this.lookY = 0; }
  }
  end() { this.edge.clear(); }
}
