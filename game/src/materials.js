// materials.js — the look of each material: palette, grain, shading.
// Every body draws itself through drawBody(); ropes and anchors have their own draws.

export const MATERIALS = {
  wood:   { base: '#e8a34c', dark: '#b97a2e', light: '#f7c877', edge: '#8a5a1d' },
  metal:  { base: '#9fb4d8', dark: '#6d84ab', light: '#d5e2f5', edge: '#4c617f' },
  rubber: { base: '#ff6b6b', dark: '#d14b4b', light: '#ff9d9d', edge: '#a83232' },
  stone:  { base: '#8d99ae', dark: '#6b7688', light: '#b6c0d1', edge: '#525c6b' },
  glass:  { base: '#7fe3d0', dark: '#4fbfa9', light: '#c2f5ea', edge: '#2f8f7d' },
  bomb:   { base: '#2b2f3a', dark: '#171a21', light: '#565d6e', edge: '#000000' },
};

function shade(ctx, x, y, r, c1, c2) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  return g;
}

/** Draw one body on ctx. `ghost` draws it translucent (placement preview). */
export function drawBody(ctx, b, ghost = false) {
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.55;
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const m = MATERIALS[b.material] || MATERIALS.wood;
  if (b.shape === 'circle') {
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = shade(ctx, 0, 0, b.r, m.light, m.base);
    ctx.fill();
    ctx.lineWidth = Math.max(2, b.r * 0.08); ctx.strokeStyle = m.edge; ctx.stroke();
    // Highlight + a little spin marker so rolling reads on screen.
    ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.r * 0.8, 0);
    ctx.lineWidth = Math.max(2, b.r * 0.1); ctx.strokeStyle = m.dark; ctx.stroke();
    ctx.beginPath(); ctx.arc(b.r * 0.8, 0, Math.max(2, b.r * 0.12), 0, Math.PI * 2);
    ctx.fillStyle = m.dark; ctx.fill();
  } else if (b.shape === 'box') {
    const hw = b.w / 2, hh = b.h / 2;
    const g = ctx.createLinearGradient(-hw, -hh, hw, hh);
    g.addColorStop(0, m.light); g.addColorStop(0.55, m.base); g.addColorStop(1, m.dark);
    ctx.fillStyle = g;
    roundRect(ctx, -hw, -hh, b.w, b.h, Math.min(6, hh * 0.4));
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = m.edge; ctx.stroke();
    if (b.material === 'wood') {
      // Wood grain: two long lines along the plank.
      ctx.beginPath();
      ctx.moveTo(-hw + 4, -hh * 0.3); ctx.lineTo(hw - 4, -hh * 0.3);
      ctx.moveTo(-hw + 4, hh * 0.3); ctx.lineTo(hw - 4, hh * 0.3);
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(120,70,20,0.45)'; ctx.stroke();
      // Nails at the ends.
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.arc(sx * (hw - 7), 0, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#5d4326'; ctx.fill();
      }
    } else if (b.material === 'metal') {
      ctx.beginPath();
      ctx.moveTo(-hw + 5, -hh + 5); ctx.lineTo(hw - 5, -hh + 5);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        ctx.beginPath(); ctx.arc(sx * (hw - 8), sy * (hh - 8), 3, 0, Math.PI * 2);
        ctx.fillStyle = '#4c617f'; ctx.fill();
      }
    } else if (b.material === 'stone') {
      ctx.beginPath();
      ctx.moveTo(-hw + 6, 0); ctx.lineTo(hw - 6, 0);
      ctx.moveTo(0, -hh + 6); ctx.lineTo(0, hh - 6);
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.stroke();
    }
    if (b.pinned) {
      // A pin cap in the middle: this part is nailed to the world.
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd166'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#8a6d1d'; ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawAnchor(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#8a6d1d'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#8a6d1d'; ctx.fill();
  ctx.restore();
}

export function drawLink(ctx, l) {
  if (l.broken) return;
  const ax = l.a.x + (l.ax || 0) * Math.cos(l.a.angle) - (l.ay || 0) * Math.sin(l.a.angle);
  const ay = l.a.y + (l.ax || 0) * Math.sin(l.a.angle) + (l.ay || 0) * Math.cos(l.a.angle);
  const bx = l.b.x + (l.bx || 0) * Math.cos(l.b.angle) - (l.by || 0) * Math.sin(l.b.angle);
  const by = l.b.y + (l.bx || 0) * Math.sin(l.b.angle) + (l.by || 0) * Math.cos(l.b.angle);
  ctx.save();
  if (l.kind === 'rope') {
    // Slight sag: draw as two segments dipping below the straight line.
    const mx = (ax + bx) / 2, my = (ay + by) / 2 + Math.hypot(bx - ax, by - ay) * 0.06;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by);
    ctx.lineWidth = 3; ctx.strokeStyle = '#e8d9a8'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by);
    ctx.lineWidth = 1; ctx.strokeStyle = '#8a7a4d'; ctx.stroke();
  } else {
    // Spring: zig-zag coil between the anchors.
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const px = -uy, py = ux;
    const coils = Math.max(3, Math.round(len / 22));
    ctx.beginPath(); ctx.moveTo(ax, ay);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const off = (i % 2 === 0 ? 1 : -1) * 7;
      ctx.lineTo(ax + dx * t + px * off, ay + dy * t + py * off);
    }
    ctx.lineTo(bx, by);
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#7fe3d0'; ctx.stroke();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
