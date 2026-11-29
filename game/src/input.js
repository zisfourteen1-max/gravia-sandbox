// input.js — mouse + keyboard for the sandbox.
// Dragging uses a spring: the held body is pulled toward the pointer each
// physics step, so throws feel weighty and parts never teleport.

import { pickBody, spawnForTool, linkEndPoint, toolById } from './tools.js';

export class Input {
  constructor(canvas, state) {
    this.canvas = canvas;
    this.state = state;
    this.pointer = { x: 0, y: 0, down: false };
    this.placeAngle = 0;
    this.linkStart = null; // {body, ax, ay, anchor?} for rope/spring tools
    this.attach();
  }

  canvasPos(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (this.canvas.width / r.width),
      y: (e.clientY - r.top) * (this.canvas.height / r.height),
    };
  }

  attach() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this.onDown(e));
    c.addEventListener('pointermove', (e) => this.onMove(e));
    c.addEventListener('pointerup', (e) => this.onUp(e));
    c.addEventListener('pointerleave', () => this.onUp(null));
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.placeAngle += (e.deltaY > 0 ? 1 : -1) * 0.12;
      if (this.state.drag?.body) this.state.drag.body.angle = this.placeAngle;
      if (this.state.ghost) this.state.ghost.angle = this.placeAngle;
    }, { passive: false });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  onDown(e) {
    const s = this.state;
    const p = this.canvasPos(e);
    this.pointer = { ...p, down: true };
    if (e.button === 2) return; // right button: nothing (no pan in this build)
    const tool = s.selectedTool;
    if (tool === 'grab') {
      const b = pickBody(s.world, p.x, p.y);
      if (b && !b.pinned) {
        s.drag = { body: b, x: p.x, y: p.y, ox: p.x - b.x, oy: p.y - b.y };
        this.placeAngle = b.angle;
      }
      return;
    }
    if (tool === 'ball' || tool === 'block' || tool === 'plank') {
      const b = spawnForTool(tool, s.world, p.x, p.y, this.placeAngle);
      if (b) {
        s.drag = { body: b, x: p.x, y: p.y, ox: 0, oy: 0 };
        s.onSpawned?.(b);
      }
      return;
    }
    if (tool === 'rope' || tool === 'spring') {
      const b = pickBody(s.world, p.x, p.y, 10);
      if (!this.linkStart) {
        this.linkStart = linkEndPoint(s.world, b, p.x, p.y);
        s.toast(b ? 'Rope start tied — now click the other end' : 'Anchor set in the sky — now click a part');
      } else {
        const end = linkEndPoint(s.world, b, p.x, p.y);
        const a = this.linkStart.body, c = end.body;
        if (a !== c) {
          const rest = Math.hypot(
            (c.x + (end.ax || 0)) - (a.x + (this.linkStart.ax || 0)),
            (c.y + (end.ay || 0)) - (a.y + (this.linkStart.ay || 0)));
          s.world.addLink({
            kind: tool, a, b: c,
            ax: this.linkStart.ax ?? 0, ay: this.linkStart.ay ?? 0,
            bx: end.ax ?? 0, by: end.ay ?? 0,
            rest: tool === 'rope' ? rest : rest * 0.8,
            stiffness: 0.9, color: tool === 'rope' ? '#e8d9a8' : '#7fe3d0', broken: false,
          });
          s.toast(tool === 'rope' ? 'Rope tied' : 'Spring attached');
        } else {
          s.toast('Pick two different ends');
        }
        this.linkStart = null;
      }
      return;
    }
    if (tool === 'pin') {
      const b = pickBody(s.world, p.x, p.y);
      if (b) {
        b.pinned = !b.pinned;
        b.vx = 0; b.vy = 0; b.angVel = 0;
        s.toast(b.pinned ? 'Pinned in place' : 'Unpinned — it can fall now');
      }
      return;
    }
    if (tool === 'bomb') {
      s.world.explode(p.x, p.y, 280, 1700);
      s.particles.burst(p.x, p.y, 1, '#ff9d5c', 34);
      s.particles.burst(p.x, p.y, 0.8, '#ffd166', 22);
      s.shake = 9;
      return;
    }
    if (tool === 'erase') {
      const b = pickBody(s.world, p.x, p.y);
      if (b) { s.world.remove(b); s.particles.dust(p.x, p.y, 0.6); }
      this.erasing = true;
    }
  }

  onMove(e) {
    const p = this.canvasPos(e);
    this.pointer.x = p.x; this.pointer.y = p.y;
    const s = this.state;
    if (s.drag) { s.drag.x = p.x; s.drag.y = p.y; }
    if (this.erasing && s.selectedTool === 'erase') {
      const b = pickBody(s.world, p.x, p.y);
      if (b) s.world.remove(b);
    }
    // Placement ghost follows the pointer for build tools.
    if (['ball', 'block', 'plank'].includes(s.selectedTool) && !s.drag) {
      const kind = s.selectedTool;
      s.ghost = kind === 'ball'
        ? { shape: 'circle', x: p.x, y: p.y, r: 20, angle: 0, material: 'rubber', color: '#ff6b6b' }
        : kind === 'block'
          ? { shape: 'box', x: p.x, y: p.y, w: 52, h: 52, angle: this.placeAngle, material: 'wood', color: '#e8a34c' }
          : { shape: 'box', x: p.x, y: p.y, w: 150, h: 16, angle: this.placeAngle, material: 'wood', color: '#e8a34c' };
    } else if (!s.drag) {
      s.ghost = null;
    }
  }

  onUp(e) {
    this.pointer.down = false;
    this.erasing = false;
    const s = this.state;
    if (s.drag) {
      // A fling: keep the velocity the spring built up, then let go.
      s.drag = null;
    }
  }

  onKey(e) {
    const s = this.state;
    if (e.key >= '1' && e.key <= '9') {
      const tool = toolById(TOOLS_INDEX[e.key]);
      s.selectTool(tool.id);
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); s.togglePause(); }
    if (e.key === 'c' || e.key === 'C') s.clearWorld();
    if (e.key === 'g' || e.key === 'G') s.flipGravity();
  }
}

const TOOLS_INDEX = { 1: 'grab', 2: 'ball', 3: 'block', 4: 'plank', 5: 'rope', 6: 'spring', 7: 'pin', 8: 'bomb', 9: 'erase' };
