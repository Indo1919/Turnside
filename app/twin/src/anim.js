// Motion for the twin. Everything that moves is a Spring or a timed callback on one Clock,
// so the whole UI can run in real time (requestAnimationFrame) or be stepped frame by frame
// (twin.setClock('manual'); twin.step(1/30)) to capture film UI passes from the same code.

export class Clock {
  constructor() {
    this.mode = 'raf';
    this.time = 0;
    this.subs = new Set();
    this.timers = [];
    this._raf = 0;
    this._last = 0;
  }
  start() {
    if (this.mode !== 'raf' || this._raf) return;
    const loop = (now) => {
      const dt = this._last ? Math.min(0.05, (now - this._last) / 1000) : 1 / 60;
      this._last = now;
      this.tick(dt);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }
  stop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._last = 0;
  }
  setMode(mode) {
    this.mode = mode === 'manual' ? 'manual' : 'raf';
    if (this.mode === 'manual') this.stop(); else this.start();
  }
  tick(dt) {
    this.time += dt;
    // timers first, so a callback's springs start moving this frame
    const due = this.timers.filter((t) => t.at <= this.time + 1e-9);
    if (due.length) {
      this.timers = this.timers.filter((t) => t.at > this.time + 1e-9);
      due.sort((a, b) => a.at - b.at).forEach((t) => t.fn());
    }
    for (const fn of [...this.subs]) fn(dt, this.time);
  }
  on(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }
  after(seconds, fn) {
    const t = { at: this.time + seconds, fn };
    this.timers.push(t);
    return () => { this.timers = this.timers.filter((x) => x !== t); };
  }
  clearTimers() { this.timers = []; }
}

// iOS-style spring: response (s) and dampingFraction, unit mass.
export class Spring {
  // eps / veps: how close (value, velocity per second) counts as at rest, when the spring snaps to its target
  constructor(value = 0, { response = 0.5, damping = 0.86, eps = 1e-4, veps = 1e-3 } = {}) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.response = response;
    this.damping = damping;
    this.eps = eps;
    this.veps = veps;
  }
  to(target, opts = {}) {
    this.target = target;
    if (opts.response) this.response = opts.response;
    if (opts.damping !== undefined) this.damping = opts.damping;
    if (opts.velocity !== undefined) this.velocity = opts.velocity;
    return this;
  }
  set(value) { this.value = this.target = value; this.velocity = 0; return this; }
  get active() { return Math.abs(this.value - this.target) > this.eps || Math.abs(this.velocity) > this.veps; }
  step(dt) {
    if (!this.active) { this.value = this.target; this.velocity = 0; return false; }
    const w = (2 * Math.PI) / this.response;
    const k = w * w;
    const c = 2 * this.damping * w;
    const n = Math.max(1, Math.ceil(dt / (1 / 480)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -k * (this.value - this.target) - c * this.velocity;
      this.velocity += a * h;
      this.value += this.velocity * h;
    }
    return true;
  }
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
