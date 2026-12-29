// A surface you can drag and zoom: the desk and the research tree both use it. `pick(e)` may hand back something else to do with a pointer: {move, up, cancel}.
import { clamp } from './dom.js';
export class Pan {
  constructor(el, o) {
    this.el = el; this.o = { min: .15, max: 1.75, ...o }; this.v = { x: 0, y: 0, z: 1 }; this.to = null; this.P = new Map(); this.busy = new Map(); this.act = null; this.moved = false; this.glide = null; this.at = { x: innerWidth / 2, y: innerHeight / 2 };
    let w = innerWidth, h = innerHeight; addEventListener('resize', () => { const a = innerWidth - w, b = innerHeight - h; h = innerHeight; if (!a) return; w = innerWidth; this.to = this.trip = this.glide = null; this.set(this.v.x + a / 2, this.v.y + b / 2, this.v.z); });      // a phone turned round or folded open: what was in the middle stays there. Only the height: that's the keyboard
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.move(e)); el.addEventListener('pointerup', e => this.up(e)); el.addEventListener('pointercancel', e => this.up(e, true)); el.addEventListener('lostpointercapture', e => { if (e.target === el && this.P.has(e.pointerId)) this.up(e, true); });
    el.addEventListener('wheel', e => this.wheel(e), { passive: false }); el.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
  }
  world(x, y) { const v = this.v; return [(x - v.x) / v.z, (y - v.y) / v.z]; }
  screen(x, y) { const v = this.v; return [x * v.z + v.x, y * v.z + v.y]; }
  set(x, y, z) { const v = this.v; v.x = x; v.y = y; v.z = z; this.o.view?.(v); }
  down(e) {
    this.at = { x: e.clientX, y: e.clientY }; this.to = null; this.glide = null; if (e.pointerType === 'touch') { for (const i of this.busy.keys()) if (i === e.pointerId) this.busy.delete(i); if (this.P.size >= 2) return; if (!this.P.size && this.busy.size) { const [i, q] = [...this.busy][0]; this.busy.clear(); this.P.set(i, q); } }                                  // the other finger was on a button or a slider: it counts for zooming all the same
    if (this.P.size === 1 && e.pointerType === 'touch') { this.P.set(e.pointerId, [e.clientX, e.clientY]); this.act?.cancel?.(); this.act = null; const [a, b] = [...this.P.values()]; this.pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: this.v.z, w: this.world((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; this.moved = true; this.o.begin?.(); this.grab(e); return; }
    const side = e.button === 1 || e.button === 2; let act = side ? null : this.o.pick?.(e); if (act === false) { if (e.pointerType === 'touch') this.busy.set(e.pointerId, [e.clientX, e.clientY]); return; } if (e.button === 1) e.preventDefault();
    this.P.set(e.pointerId, [e.clientX, e.clientY]); this.start = [e.clientX, e.clientY]; this.moved = false; this.button = e.button; this.act = act || null; this.target = e.target; this.vel = [0, 0, performance.now()]; if (act?.now) this.grab(e);
  }
  grab(e) { try { this.el.setPointerCapture(e.pointerId); } catch { } }
  move(e) {
    this.at = { x: e.clientX, y: e.clientY }; const p = this.P.get(e.pointerId); if (!p) { this.o.hover?.(e); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (this.pin && this.P.size === 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...this.P.values()], z = clamp(this.pin.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / this.pin.d, this.o.min, this.o.max); this.set((a[0] + b[0]) / 2 - this.pin.w[0] * z, (a[1] + b[1]) / 2 - this.pin.w[1] * z, z); return; }
    if (!this.moved) { if (Math.hypot(e.clientX - this.start[0], e.clientY - this.start[1]) < (e.pointerType === 'touch' ? 9 : 4)) return; this.moved = true; this.o.begin?.(); this.grab(e); this.act?.begin?.(e); if (!this.act) this.el.classList.add('panning'); }
    p[0] = e.clientX; p[1] = e.clientY; if (this.act) { this.act.move?.(e, dx, dy); return; }
    const t = performance.now(), dt = Math.max(1, t - this.vel[2]); this.vel = [this.vel[0] * .6 + dx / dt * .4, this.vel[1] * .6 + dy / dt * .4, t]; this.set(this.v.x + dx, this.v.y + dy, this.v.z);
  }
  up(e, stop) {
    this.busy.delete(e.pointerId); if (!this.P.has(e.pointerId)) return; this.P.delete(e.pointerId); this.el.classList.remove('panning');
    if (this.pin) { if (this.P.size < 2) { this.pin = null; const r = [...this.P.values()][0]; if (r) { this.start = [...r]; this.moved = true; } } return; }
    const act = this.act; this.act = null; if (act) { if (stop) act.cancel?.(); else act.up?.(e, this.moved); return; }
    if (stop) return; if (!this.moved) this.o.click?.(e, this.button, this.target); else if (performance.now() - this.vel[2] < 60 && Math.hypot(this.vel[0], this.vel[1]) > .25) this.glide = [this.vel[0], this.vel[1]];
  }
  wheel(e) {
    if (e.target.closest('textarea,.scroll')) return; e.preventDefault(); const k = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * k, dy = e.deltaY * k; this.glide = null;
    if (e.shiftKey || (this.o.wheelPans?.() && !e.ctrlKey)) { this.to = null; this.set(this.v.x - (e.shiftKey && !dx ? dy : dx), this.v.y - (e.shiftKey && !dx ? 0 : dy), this.v.z); return; }
    this.zoom(Math.exp(-dy * (e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY, e.ctrlKey);
  }
  zoom(f, x = innerWidth / 2, y = innerHeight / 2, now) { const z = clamp((this.to?.z ?? this.v.z) * f, this.o.min, this.o.max), w = this.world(x, y); if (now) { this.to = null; this.set(x - w[0] * z, y - w[1] * z, z); } else this.to = { z, x, y, w }; }
  fit(b, pad = 60, max = 1.1, box = { l: 0, t: 0, r: innerWidth, b: innerHeight }) {                                                           // glide so that box b (x, y, w, h) fills the screen
    const W = box.r - box.l - pad * 2, H = box.b - box.t - pad * 2, z = clamp(Math.min(W / Math.max(1, b.w), H / Math.max(1, b.h), max), this.o.min, this.o.max); this.fly((box.l + box.r) / 2 - (b.x + b.w / 2) * z, (box.t + box.b) / 2 - (b.y + b.h / 2) * z, z);
  }
  fly(x, y, z, ms = 420) { this.to = null; this.glide = null; this.trip = { a: { ...this.v }, b: { x, y, z }, t: 0, ms }; }
  tick(dt) {                                                                                                                                  // once a frame. Says whether anything moved
    if (this.trip) { const r = this.trip; if (this.P.size) { this.trip = null; return false; } r.t = Math.min(1, r.t + dt * 1000 / r.ms); const k = 1 - (1 - r.t) ** 3, z = r.a.z * (r.b.z / r.a.z) ** k, q = r.a.z === r.b.z ? k : (z - r.a.z) / (r.b.z - r.a.z), cx = innerWidth / 2, cy = innerHeight / 2, wa = [(cx - r.a.x) / r.a.z, (cy - r.a.y) / r.a.z], wb = [(cx - r.b.x) / r.b.z, (cy - r.b.y) / r.b.z]; const wx = wa[0] + (wb[0] - wa[0]) * (r.a.z === r.b.z ? k : q * r.b.z / z), wy = wa[1] + (wb[1] - wa[1]) * (r.a.z === r.b.z ? k : q * r.b.z / z); if (r.t >= 1) { this.trip = null; this.set(r.b.x, r.b.y, r.b.z); } else this.set(cx - wx * z, cy - wy * z, z); return true; }
    if (this.to) { const o = this.to, k = 1 - Math.exp(-dt * 18); let z = this.v.z + (o.z - this.v.z) * k; if (Math.abs(z - o.z) < o.z * .002) { z = o.z; this.to = null; } this.set(o.x - o.w[0] * z, o.y - o.w[1] * z, z); return true; }
    if (this.glide) { const k = Math.exp(-dt * 5); this.glide[0] *= k; this.glide[1] *= k; if (Math.hypot(...this.glide) < .02) this.glide = null; else this.set(this.v.x + this.glide[0] * dt * 1000, this.v.y + this.glide[1] * dt * 1000, this.v.z); return true; }
    return false;
  }
}
