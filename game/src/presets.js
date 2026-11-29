// presets.js — one-click structures the player can spawn, topple and rebuild.
// Each preset returns the bodies it added. A seeded RNG keeps screenshot
// scenes identical every time they are staged.

import { makeBall, makeBox, makeLink, makeAnchor } from './physics.js';

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const WOOD = '#e8a34c', METAL = '#9fb4d8', STONE = '#8d99ae';
const RUBBER = '#ff6b6b', GLASS = '#7fe3d0';

/** A stack of crates on a platform — the challenge tower. 8 crates. */
export function spawnTower(world, rng = Math.random) {
  const floorY = world.floorY;
  const cx = world.width * 0.5;
  const added = [];
  // Platform the tower stands on.
  const platform = makeBox(cx, floorY - 14, 340, 28, { material: 'stone', color: STONE, restitution: 0.05 });
  platform.pinned = true;
  world.add(platform); added.push(platform);
  const s = 46;
  const rows = [3, 2, 2, 1]; // 8 crates: the challenge counts exactly 8
  let count = 0;
  for (let r = 0; r < rows.length; r++) {
    const n = rows[r];
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * (s + 2);
      const y = floorY - 28 - s / 2 - r * (s + 2);
      const mat = count % 3 === 0 ? 'metal' : 'wood';
      const col = mat === 'metal' ? METAL : WOOD;
      const b = makeBox(x, y, s, s, { material: mat, color: col });
      b.challengeCrate = true;
      b.homeX = x; b.homeY = y; // toppled = moved well away from its stack slot
      world.add(b); added.push(b); count++;
    }
  }
  // One glass ball crowning the tower.
  const crown = makeBall(cx, floorY - 28 - 4 * (s + 2) - 16, 16, { material: 'glass', color: GLASS, restitution: 0.7 });
  world.add(crown); added.push(crown);
  return added;
}

/** A rope bridge across two posts, with planks hanging from ropes. */
export function spawnBridge(world, rng = Math.random) {
  const floorY = world.floorY;
  const added = [];
  const leftX = world.width * 0.22, rightX = world.width * 0.78;
  const topY = 190;
  for (const [px, top] of [[leftX, topY], [rightX, topY]]) {
    const post = makeBox(px, floorY - 130, 26, 260, { material: 'stone', color: STONE, restitution: 0.05 });
    post.pinned = true;
    world.add(post); added.push(post);
    const cap = makeAnchor(px, top);
    world.add(cap); added.push(cap);
  }
  const planks = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = leftX + (rightX - leftX) * t;
    const y = topY + 84 + Math.sin(t * Math.PI) * 26;
    const p = makeBox(x, y, 74, 14, { material: 'wood', color: WOOD });
    world.add(p); added.push(p); planks.push(p);
  }
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = leftX + (rightX - leftX) * t;
    const anchorX = t < 0.5 ? leftX : rightX;
    const anchorY = topY;
    const anchor = world.bodies.find((b) => b.shape === 'anchor' && b.x === anchorX);
    const rest = Math.hypot(planks[i].x - anchorX, planks[i].y - anchorY);
    world.addLink(makeLink(anchor, planks[i], { kind: 'rope', rest }));
    if (i > 0) {
      const prev = planks[i - 1];
      const d = Math.hypot(planks[i].x - prev.x, planks[i].y - prev.y);
      world.addLink(makeLink(prev, planks[i], { kind: 'rope', rest: d }));
    }
  }
  // A couple of balls resting on the bridge deck.
  for (const t of [0.3, 0.62]) {
    const x = leftX + (rightX - leftX) * t;
    const ball = makeBall(x, topY + 40, 17, { material: 'rubber', color: RUBBER });
    world.add(ball); added.push(ball);
  }
  return added;
}

/** A domino run: a line of standing planks + a ball to knock the first one. */
export function spawnDominoes(world, rng = Math.random) {
  const floorY = world.floorY;
  const added = [];
  const startX = world.width * 0.16;
  for (let i = 0; i < 11; i++) {
    const x = startX + i * 52;
    const d = makeBox(x, floorY - 42, 12, 84, { material: 'wood', color: i % 2 ? WOOD : METAL });
    world.add(d); added.push(d);
  }
  // Stair of blocks at the end for the last domino to hit.
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 3 - r; i++) {
      const x = startX + 11 * 52 + 30 + i * 48;
      const b = makeBox(x, floorY - 24 - r * 48, 46, 46, { material: 'stone', color: STONE });
      world.add(b); added.push(b);
    }
  }
  const ball = makeBall(startX - 70, floorY - 60, 22, { material: 'rubber', color: RUBBER });
  ball.vx = 420;
  world.add(ball); added.push(ball);
  return added;
}

/** A seesaw catapult: a plank on a tall pivot, a heavy ball drops on one end. */
export function spawnCatapult(world, rng = Math.random) {
  const floorY = world.floorY;
  const added = [];
  const cx = world.width * 0.42;
  const pivot = makeBox(cx, floorY - 100, 30, 200, { material: 'stone', color: STONE });
  pivot.pinned = true;
  world.add(pivot); added.push(pivot);
  const arm = makeBox(cx, floorY - 212, 300, 16, { material: 'wood', color: WOOD, angle: -0.12 });
  world.add(arm); added.push(arm);
  const anchor = makeAnchor(cx, floorY - 212);
  world.add(anchor); added.push(anchor);
  world.addLink(makeLink(anchor, arm, { kind: 'rope', rest: 2, ax: 0, ay: 0 }));
  const load = makeBall(cx + 128, floorY - 262, 15, { material: 'glass', color: GLASS, restitution: 0.75 });
  world.add(load); added.push(load);
  const weight = makeBall(cx - 150, floorY - 420, 34, { material: 'metal', color: METAL, restitution: 0.2 });
  world.add(weight); added.push(weight);
  return added;
}

/** A wrecking ball on a long rope, swinging over a small block wall. */
export function spawnWreckingBall(world, rng = Math.random) {
  const floorY = world.floorY;
  const added = [];
  const ax = world.width * 0.3, ay = 120;
  const anchor = makeAnchor(ax, ay);
  world.add(anchor); added.push(anchor);
  const ball = makeBall(ax + 240, ay + 300, 42, { material: 'metal', color: METAL, restitution: 0.25 });
  ball.vx = -160;
  world.add(ball); added.push(ball);
  world.addLink(makeLink(anchor, ball, { kind: 'rope', rest: Math.hypot(240, 300) }));
  const wallX = world.width * 0.68;
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 4 - (r % 2); i++) {
      const x = wallX + i * 48 + (r % 2) * 24;
      const b = makeBox(x, floorY - 24 - r * 48, 46, 46, { material: 'wood', color: WOOD });
      world.add(b); added.push(b);
    }
  }
  return added;
}

/** A busy mixed scene for the cover shot: bridge + tower + rolling balls. */
export function spawnShowcase(world, rng = Math.random) {
  const added = [];
  added.push(...spawnTower(world, rng));
  added.push(...spawnBridge(world, rng));
  const floorY = world.floorY;
  for (let i = 0; i < 5; i++) {
    const colors = [RUBBER, GLASS, METAL, WOOD, '#c084fc'];
    const ball = makeBall(120 + rng() * (world.width - 240), 120 + rng() * 160, 14 + rng() * 16,
      { material: 'rubber', color: colors[i % colors.length], restitution: 0.6 + rng() * 0.2 });
    ball.vx = (rng() - 0.5) * 240;
    world.add(ball); added.push(ball);
  }
  return added;
}

export const PRESETS = [
  { id: 'tower', label: 'Tower', icon: '🗼', spawn: spawnTower, hint: 'A crate tower on a platform. Knock every crate off to win the challenge.' },
  { id: 'bridge', label: 'Bridge', icon: '🌉', spawn: spawnBridge, hint: 'A rope bridge. Drop balls on it and watch it sway — or snap it.' },
  { id: 'dominoes', label: 'Dominoes', icon: '🎲', spawn: spawnDominoes, hint: 'A domino run with a rolling ball. Sit back and watch it fall.' },
  { id: 'catapult', label: 'Catapult', icon: '🚀', spawn: spawnCatapult, hint: 'A heavy ball drops on the seesaw and launches the glass ball sky-high.' },
  { id: 'wrecking', label: 'Wrecking ball', icon: '🔨', spawn: spawnWreckingBall, hint: 'A swinging wrecking ball over a block wall. Give it a push.' },
];
