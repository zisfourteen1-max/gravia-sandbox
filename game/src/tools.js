// tools.js — the build/spawn toolbar: what each tool does when the player
// clicks or drags on the canvas, and the toolbar buttons that select them.

import { makeBall, makeBox, makeLink, makeAnchor } from './physics.js';

export const TOOLS = [
  { id: 'grab', label: 'Grab', icon: '✋', key: '1',
    hint: 'Drag parts to move them. Scroll to rotate a held part. Throw by flinging.' },
  { id: 'ball', label: 'Ball', icon: '🔴', key: '2',
    hint: 'Click to drop a bouncy ball. Drag to throw it.' },
  { id: 'block', label: 'Block', icon: '🟧', key: '3',
    hint: 'Click to drop a block. Drag to place it, scroll to rotate while placing.' },
  { id: 'plank', label: 'Plank', icon: '🪵', key: '4',
    hint: 'Click to drop a long wooden plank. Drag to place it, scroll to rotate while placing.' },
  { id: 'rope', label: 'Rope', icon: '🪢', key: '5',
    hint: 'Click a part, then click another part (or the sky) to tie a rope between them.' },
  { id: 'spring', label: 'Spring', icon: '🌀', key: '6',
    hint: 'Click a part, then click another part to join them with a bouncy spring.' },
  { id: 'pin', label: 'Pin', icon: '📌', key: '7',
    hint: 'Click a part to nail it in place. Click a pinned part to unpin it.' },
  { id: 'bomb', label: 'Bomb', icon: '💣', key: '8',
    hint: 'Click anywhere to detonate a blast. Great for demolitions.' },
  { id: 'erase', label: 'Erase', icon: '🧹', key: '9',
    hint: 'Click a part to remove it. Drag to sweep many away.' },
];

const BALL_COLORS = ['#ff6b6b', '#ffd166', '#6bcBff', '#c084fc', '#7fe3d0'];
let colorCycle = 0;

/** Spawn the body a build tool drops at (x, y). Returns the new body. */
export function spawnForTool(toolId, world, x, y, angle = 0) {
  if (toolId === 'ball') {
    const r = 16 + ((colorCycle * 7) % 3) * 6;
    const color = BALL_COLORS[colorCycle++ % BALL_COLORS.length];
    return world.add(makeBall(x, y, r, { material: 'rubber', color, restitution: 0.6 }));
  }
  if (toolId === 'block') {
    const mats = [
      { material: 'wood', color: '#e8a34c' },
      { material: 'metal', color: '#9fb4d8' },
      { material: 'stone', color: '#8d99ae' },
    ];
    const m = mats[colorCycle++ % mats.length];
    return world.add(makeBox(x, y, 52, 52, { ...m, angle }));
  }
  if (toolId === 'plank') {
    return world.add(makeBox(x, y, 150, 16, { material: 'wood', color: '#e8a34c', angle }));
  }
  return null;
}

/** Find the topmost non-anchor body under a point (within `pad` px). */
export function pickBody(world, x, y, pad = 6) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.shape === 'anchor') continue;
    if (b.shape === 'circle') {
      if (Math.hypot(b.x - x, b.y - y) <= b.r + pad) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const dx = x - b.x, dy = y - b.y;
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.w / 2 + pad && Math.abs(ly) <= b.h / 2 + pad) return b;
    }
  }
  return null;
}

/** A rope/spring link's first end: either a body or a sky anchor. */
export function linkEndPoint(world, bodyOrNull, x, y) {
  if (bodyOrNull) return { body: bodyOrNull, ax: 0, ay: 0 };
  const anchor = world.add(makeAnchor(x, y));
  return { body: anchor, ax: 0, ay: 0, anchor };
}

/** Build the toolbar buttons into the DOM. Returns a map id -> button element. */
export function buildToolbar(groupEl, onSelect) {
  const buttons = new Map();
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = tool.id;
    btn.innerHTML = `<span class="icon">${tool.icon}</span><span>${tool.label}</span><span class="key">${tool.key}</span>`;
    btn.addEventListener('click', () => onSelect(tool.id));
    groupEl.appendChild(btn);
    buttons.set(tool.id, btn);
  }
  return buttons;
}
export function toolById(id) { return TOOLS.find((t) => t.id === id) ?? TOOLS[0]; }
