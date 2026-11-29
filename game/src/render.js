// render.js — everything drawn on the canvas: sky, ground, bodies, ropes,
// the placement ghost, the drop zone and the wind indicator.

import { drawBody, drawAnchor, drawLink, roundRect } from './materials.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      this.clouds.push({
        x: Math.random() * canvas.width, y: 40 + Math.random() * 130,
        s: 0.6 + Math.random() * 0.9, v: 4 + Math.random() * 8,
      });
    }
  }

  drawSky(ctx, w, h, t) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b2b52');
    g.addColorStop(0.55, '#2c4a7c');
    g.addColorStop(0.8, '#7a6a8a');
    g.addColorStop(1, '#c98a6b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Sun.
    const sg = ctx.createRadialGradient(w - 150, 90, 8, w - 150, 90, 90);
    sg.addColorStop(0, 'rgba(255,214,120,0.95)');
    sg.addColorStop(0.4, 'rgba(255,190,90,0.45)');
    sg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(w - 260, 0, 220, 200);
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (const c of this.clouds) {
      const cx = ((c.x + t * c.v) % (w + 220)) - 110;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, 52 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34 * c.s, c.y + 4, 36 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = 'rgba(20,32,60,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, h - 26);
    ctx.quadraticCurveTo(w * 0.25, h - 150, w * 0.5, h - 60);
    ctx.quadraticCurveTo(w * 0.75, h - 130, w, h - 40);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  }

  drawFloor(ctx, w, floorY) {
    ctx.fillStyle = '#3a2f28';
    ctx.fillRect(0, floorY, w, 26);
    ctx.fillStyle = '#57453a';
    ctx.fillRect(0, floorY, w, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 12; x < w; x += 46) ctx.fillRect(x, floorY + 10, 22, 3);
  }

  /** The glowing drop zone: balls that land inside it score a point. */
  drawDropZone(ctx, zone) {
    if (!zone) return;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(127,227,208,0.12)'; ctx.fill();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3; ctx.strokeStyle = '#7fe3d0'; ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7fe3d0';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DROP ZONE', zone.x, zone.y - zone.r - 8);
    ctx.restore();
  }

  drawGhost(ctx, ghost) {
    if (!ghost) return;
    drawBody(ctx, ghost, true);
  }

  drawDragLine(ctx, drag) {
    if (!drag || !drag.body) return;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(drag.body.x, drag.body.y);
    ctx.lineTo(drag.x, drag.y);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,209,102,0.8)';
    ctx.setLineDash([5, 5]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(drag.x, drag.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
    ctx.restore();
  }

  drawWind(ctx, w, wind) {
    if (Math.abs(wind) < 4) return;
    ctx.save();
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const dir = wind > 0 ? '→' : '←';
    const strength = Math.min(3, Math.round(Math.abs(wind) / 30));
    ctx.fillText(`wind ${dir.repeat(strength)}`, 16, 34);
    ctx.restore();
  }

  drawWorld(state, t) {
    const { ctx, canvas } = this;
    const w = canvas.width, h = canvas.height;
    this.drawSky(ctx, w, h, t);
    this.drawDropZone(ctx, state.dropZone);
    for (const l of state.world.links) drawLink(ctx, l);
    for (const b of state.world.bodies) {
      if (b.shape === 'anchor') drawAnchor(ctx, b);
      else drawBody(ctx, b);
    }
    state.particles.draw(ctx);
    this.drawGhost(ctx, state.ghost);
    this.drawDragLine(ctx, state.drag);
    this.drawFloor(ctx, w, state.world.floorY);
    this.drawWind(ctx, w, state.world.wind);
    void roundRect;
  }
}
