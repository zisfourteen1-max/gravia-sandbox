// physics.js — Gravia's hand-rolled 2D rigid-body engine.
// Circles and boxes, gravity + wind, SAT collision with impulse + friction,
// distance constraints (ropes and springs), pins, and explosion impulses.
// No dependencies; everything here is written for this game.

export function vec(x = 0, y = 0) { return { x, y }; }

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

let nextBodyId = 1;

/** Make a circle body. */
export function makeBall(x, y, r, opts = {}) {
  return {
    id: nextBodyId++, shape: 'circle', x, y, vx: 0, vy: 0,
    angle: 0, angVel: 0, r,
    mass: opts.mass ?? (Math.PI * r * r * 0.0012),
    restitution: opts.restitution ?? 0.55,
    friction: opts.friction ?? 0.25,
    color: opts.color ?? '#ff6b6b',
    material: opts.material ?? 'rubber',
    pinned: false, sleepy: 0, born: performance.now(),
  };
}

/** Make a rectangular body (block or plank). */
export function makeBox(x, y, w, h, opts = {}) {
  return {
    id: nextBodyId++, shape: 'box', x, y, vx: 0, vy: 0,
    angle: opts.angle ?? 0, angVel: 0, w, h,
    mass: opts.mass ?? (w * h * 0.0012),
    restitution: opts.restitution ?? 0.15,
    friction: opts.friction ?? 0.55,
    color: opts.color ?? '#e8a34c',
    material: opts.material ?? 'wood',
    pinned: false, sleepy: 0, born: performance.now(),
  };
}

function invMass(b) { return b.pinned ? 0 : 1 / b.mass; }
function invInertia(b) {
  if (b.pinned) return 0;
  if (b.shape === 'circle') return 1 / (0.5 * b.mass * b.r * b.r);
  return 12 / (b.mass * (b.w * b.w + b.h * b.h));
}

/** A distance constraint: rope (pulls only when stretched) or spring (Hooke). */
export function makeLink(a, b, opts = {}) {
  return {
    kind: opts.kind ?? 'rope',
    a, b,
    ax: opts.ax ?? 0, ay: opts.ay ?? 0,   // local anchor offsets on a
    bx: opts.bx ?? 0, by: opts.by ?? 0,   // local anchor offsets on b
    rest: opts.rest ?? 0,
    stiffness: opts.stiffness ?? 0.9,
    color: opts.color ?? '#c9d4ea',
    broken: false,
  };
}

/** A fixed world anchor a rope/spring can hang from. */
export function makeAnchor(x, y) {
  return { id: nextBodyId++, shape: 'anchor', x, y, vx: 0, vy: 0, angle: 0, angVel: 0,
    mass: Infinity, pinned: true, color: '#8fa3c8', material: 'anchor', sleepy: 0, born: 0 };
}

function worldPoint(b, lx, ly) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return { x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c };
}

export class World {
  constructor(width, height) {
    this.width = width; this.height = height;
    this.bodies = []; this.links = [];
    this.gravity = 900;      // px/s^2 downward (scaled by gravityScale)
    this.gravityScale = 1;
    this.wind = 0;           // px/s^2 horizontal
    this.airDrag = 0.12;     // per-second velocity damping
    this.floorY = height - 26;
    this.impacts = [];       // {x, y, power} — filled each step for particles/sound
    this.iterations = 10;
  }

  add(body) { this.bodies.push(body); return body; }
  addLink(link) { this.links.push(link); return link; }
  remove(body) {
    this.bodies = this.bodies.filter((b) => b !== body);
    this.links = this.links.filter((l) => l.a !== body && l.b !== body);
  }
  clear() { this.bodies = []; this.links = []; }

  /** Radial explosion: pushes bodies away, stronger near the centre. */
  explode(x, y, radius, power) {
    for (const b of this.bodies) {
      if (b.pinned || b.shape === 'anchor') continue;
      const dx = b.x - x, dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > radius) continue;
      const fall = 1 - d / radius;
      const imp = power * fall / b.mass;
      b.vx += (dx / d) * imp;
      b.vy += (dy / d) * imp - imp * 0.35;
      b.angVel += (Math.random() - 0.5) * imp * 0.02;
      this.impacts.push({ x: b.x, y: b.y, power: fall * 0.9 });
    }
  }

  step(dt) {
    this.impacts.length = 0;
    const g = this.gravity * this.gravityScale;
    for (const b of this.bodies) {
      if (b.pinned || b.shape === 'anchor') continue;
      b.vy += g * dt;
      b.vx += this.wind * dt;
      const drag = Math.max(0, 1 - this.airDrag * dt);
      b.vx *= drag; b.vy *= drag; b.angVel *= Math.max(0, 1 - 0.4 * dt);
    }
    for (const b of this.bodies) {
      if (b.pinned || b.shape === 'anchor') continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.angle += b.angVel * dt;
    }
    this.solveLinks();
    this.collide(dt);
    this.constrainBounds();
  }

  solveLinks() {
    for (let it = 0; it < this.iterations; it++) {
      for (const l of this.links) {
        if (l.broken) continue;
        const pa = worldPoint(l.a, l.ax, l.ay);
        const pb = worldPoint(l.b, l.bx, l.by);
        let dx = pb.x - pa.x, dy = pb.y - pa.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = dist - l.rest;
        if (l.kind === 'rope' && diff <= 0) continue; // rope goes slack
        dx /= dist; dy /= dist;
        const w1 = invMass(l.a), w2 = invMass(l.b);
        const w = w1 + w2;
        if (w === 0) continue;
        const k = l.kind === 'spring' ? l.stiffness * 0.5 : 1;
        const corr = (diff * k) / w;
        const off1 = corr * w1, off2 = corr * w2;
        if (!l.a.pinned && l.a.shape !== 'anchor') { l.a.x += dx * off1; l.a.y += dy * off1; }
        if (!l.b.pinned && l.b.shape !== 'anchor') { l.b.x -= dx * off2; l.b.y -= dy * off2; }
      }
    }
  }

  collide(dt) {
    const bs = this.bodies;
    for (let i = 0; i < bs.length; i++) {
      for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i], b = bs[j];
        if (a.shape === 'anchor' || b.shape === 'anchor') continue;
        if (a.pinned && b.pinned) continue;
        this.collidePair(a, b, dt);
      }
    }
  }

  collidePair(a, b, dt) {
    let nx = 0, ny = 0, depth = 0;
    if (a.shape === 'circle' && b.shape === 'circle') {
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.r + b.r;
      if (d >= min || d === 0) return;
      nx = dx / d; ny = dy / d; depth = min - d;
    } else if (a.shape === 'circle' || b.shape === 'circle') {
      const c = a.shape === 'circle' ? a : b;
      const q = a.shape === 'circle' ? b : a;
      const hit = circleBoxHit(c, q);
      if (!hit) return;
      nx = hit.nx; ny = hit.ny; depth = hit.depth;
      if (a.shape !== 'circle') { nx = -nx; ny = -ny; }
    } else {
      const hit = boxBoxHit(a, b);
      if (!hit) return;
      nx = hit.nx; ny = hit.ny; depth = hit.depth;
    }
    this.resolve(a, b, nx, ny, depth, dt);
  }

  resolve(a, b, nx, ny, depth, dt) {
    const wa = invMass(a), wb = invMass(b);
    const w = wa + wb;
    if (w === 0) return;
    // Positional correction (split by inverse mass, with a little slop).
    const corr = Math.max(depth - 0.5, 0) * 0.8 / w;
    if (!a.pinned) { a.x -= nx * corr * wa; a.y -= ny * corr * wa; }
    if (!b.pinned) { b.x += nx * corr * wb; b.y += ny * corr * wb; }
    // Relative velocity along the normal.
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const vn = rvx * nx + rvy * ny;
    if (vn > 0) return;
    const e = Math.min(a.restitution, b.restitution);
    const j = -(1 + e) * vn / w;
    const ix = j * nx, iy = j * ny;
    if (!a.pinned) { a.vx -= ix * wa; a.vy -= iy * wa; }
    if (!b.pinned) { b.vx += ix * wb; b.vy += iy * wb; }
    // Friction (Coulomb, approximated on the contact normal's tangent).
    const tx = -ny, ty = nx;
    const vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = clamp(-vt / w, -Math.abs(j) * mu, Math.abs(j) * mu);
    if (!a.pinned) { a.vx -= jt * tx * wa; a.vy -= jt * ty * wa; }
    if (!b.pinned) { b.vx += jt * tx * wb; b.vy += jt * ty * wb; }
    // Spin a little from off-centre hits so boxes tumble believably.
    const spin = (Math.random() - 0.5) * 0.0; // kept deterministic; tumble comes from shape
    void spin;
    const impact = Math.abs(vn);
    if (impact > 90) {
      const px = (a.x + b.x) / 2, py = (a.y + b.y) / 2;
      this.impacts.push({ x: px, y: py, power: Math.min(1, impact / 900) });
      if (impact > 320) {
        if (!a.pinned && a.shape === 'box') a.angVel += (Math.random() - 0.5) * impact * 0.0012;
        if (!b.pinned && b.shape === 'box') b.angVel += (Math.random() - 0.5) * impact * 0.0012;
      }
    }
    void dt;
  }

  constrainBounds() {
    for (const b of this.bodies) {
      if (b.pinned || b.shape === 'anchor') continue;
      const r = b.shape === 'circle' ? b.r : Math.max(b.w, b.h) * 0.5;
      if (b.x < r) { b.x = r; if (b.vx < 0) b.vx = -b.vx * b.restitution; }
      if (b.x > this.width - r) { b.x = this.width - r; if (b.vx > 0) b.vx = -b.vx * b.restitution; }
      if (b.y < r) { b.y = r; if (b.vy < 0) b.vy = -b.vy * b.restitution; }
      const floor = b.shape === 'circle' ? this.floorY - b.r : this.floorY - b.h * 0.5;
      if (b.y > floor) {
        b.y = floor;
        if (b.vy > 0) {
          if (b.vy > 120) this.impacts.push({ x: b.x, y: this.floorY, power: Math.min(1, b.vy / 900) });
          b.vy = -b.vy * b.restitution;
          if (Math.abs(b.vy) < 24) b.vy = 0;
          b.vx *= 0.985; b.angVel *= 0.92;
        }
      }
    }
  }
}

// ---- collision helpers ----

function circleBoxHit(c, q) {
  const cos = Math.cos(-q.angle), sin = Math.sin(-q.angle);
  const dx = c.x - q.x, dy = c.y - q.y;
  const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
  const cx = clamp(lx, -q.w / 2, q.w / 2), cy = clamp(ly, -q.h / 2, q.h / 2);
  let px = lx - cx, py = ly - cy;
  let d2 = px * px + py * py;
  if (d2 > c.r * c.r) return null;
  if (d2 === 0) {
    // Centre inside the box: push out along the smallest penetration axis.
    const ox = q.w / 2 - Math.abs(lx), oy = q.h / 2 - Math.abs(ly);
    if (ox < oy) { px = ox * Math.sign(lx || 1); py = 0; }
    else { px = 0; py = oy * Math.sign(ly || 1); }
    d2 = px * px + py * py;
  }
  const d = Math.sqrt(d2) || 0.0001;
  const c2 = Math.cos(q.angle), s2 = Math.sin(q.angle);
  const nx = (px / d) * c2 - (py / d) * s2;
  const ny = (px / d) * s2 + (py / d) * c2;
  return { nx, ny, depth: c.r - d };
}

function boxCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    { x: b.x - hw * c + hh * s, y: b.y - hw * s - hh * c },
    { x: b.x + hw * c + hh * s, y: b.y + hw * s - hh * c },
    { x: b.x + hw * c - hh * s, y: b.y + hw * s + hh * c },
    { x: b.x - hw * c - hh * s, y: b.y - hw * s + hh * c },
  ];
}

function project(corners, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (const p of corners) {
    const v = p.x * ax + p.y * ay;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { min, max };
}

function boxBoxHit(a, b) {
  const ca = boxCorners(a), cb = boxCorners(b);
  const axes = [];
  for (const ang of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    axes.push({ x: Math.cos(ang), y: Math.sin(ang) });
  }
  let bestDepth = Infinity, bestAxis = null;
  for (const ax of axes) {
    const pa = project(ca, ax.x, ax.y), pb = project(cb, ax.x, ax.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) { bestDepth = overlap; bestAxis = ax; }
  }
  // Normal should point from a towards b.
  let nx = bestAxis.x, ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  return { nx, ny, depth: bestDepth };
}
