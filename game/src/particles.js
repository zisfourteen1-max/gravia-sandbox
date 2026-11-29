// particles.js — impact dust, explosion sparks, motion trails and floating text.
// Purely cosmetic: the simulation never depends on it.

export class Particles {
  constructor() { this.list = []; this.trails = []; }

  burst(x, y, power, color = '#ffd166', count = 14) {
    const n = Math.round(count * (0.4 + power));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (60 + Math.random() * 320) * (0.5 + power);
      this.list.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.45 + Math.random() * 0.5, max: 0.95, size: 2 + Math.random() * 4,
        color, gravity: 500,
      });
    }
  }

  dust(x, y, power) {
    for (let i = 0; i < Math.round(4 + power * 8); i++) {
      this.list.push({
        x: x + (Math.random() - 0.5) * 26, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 60,
        life: 0.4 + Math.random() * 0.35, max: 0.75, size: 3 + Math.random() * 5,
        color: 'rgba(200,205,220,0.55)', gravity: -40,
      });
    }
  }

  /** Record a fast body's position so render can draw a fading trail. */
  track(body) {
    const speed = Math.hypot(body.vx, body.vy);
    if (speed < 420) return;
    this.trails.push({ x: body.x, y: body.y, r: body.r ?? 14, life: 0.3, color: body.color });
    if (this.trails.length > 90) this.trails.splice(0, this.trails.length - 90);
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.trails) t.life -= dt;
    this.trails = this.trails.filter((t) => t.life > 0);
  }

  draw(ctx) {
    for (const t of this.trails) {
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * (t.life / 0.3), 0, Math.PI * 2);
      ctx.fillStyle = t.color;
      ctx.globalAlpha = (t.life / 0.3) * 0.25;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
