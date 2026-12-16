// 雨：画在 canvas 上的斜线。关闭动画时退化为一帧静止的雨丝。
export class Rain {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.on = false;
    this.motion = true;
    this.drops = [];
    this.raf = 0;
    this.last = 0;
    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    globalThis.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.on) this.start(); });
  }

  resize() {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    const count = Math.round(Math.min(220, (w * h) / 5200));
    this.drops = Array.from({ length: count }, () => this.spawn(true));
    if (this.on && !this.motion) this.draw();
  }

  spawn(anywhere) {
    const z = 0.35 + Math.random() * 0.65;
    return { x: Math.random() * (this.w + 120) - 20, y: anywhere ? Math.random() * this.h : -40, z, len: 12 + z * 26, v: 620 + z * 900 };
  }

  toggle(on) {
    if (on === this.on) return;
    this.on = on;
    this.canvas.classList.toggle('on', on);
    if (on) { this.resize(); this.start(); } else { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  setMotion(motion) {
    this.motion = motion;
    if (this.on) this.start();
  }

  start() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (!this.ctx) return;
    if (!this.motion) { this.draw(); return; }
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);
    c.lineCap = 'round';
    for (const d of this.drops) {
      c.strokeStyle = `rgba(190,210,255,${(0.1 + d.z * 0.32).toFixed(2)})`;
      c.lineWidth = 0.6 + d.z * 0.9;
      c.beginPath();
      c.moveTo(d.x, d.y);
      c.lineTo(d.x - d.len * 0.22, d.y + d.len);
      c.stroke();
    }
  }

  frame(now) {
    if (!this.on || document.hidden) { this.raf = 0; return; }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d.y += d.v * dt;
      d.x -= d.v * dt * 0.22;
      if (d.y > this.h + 20) this.drops[i] = this.spawn(false);
    }
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  }
}
