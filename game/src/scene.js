// scene.js — staged scenes for the screenshots (?shot=cover|c_collapse|build|flight).
// Each scene builds a real preset with a seeded RNG, then advances the real
// simulation a fixed number of steps, so every screenshot is a genuine render
// of the game's own code in motion — never a mock-up.

import { seededRandom, spawnTower, spawnBridge, spawnDominoes, spawnCatapult, spawnShowcase } from './presets.js';
import { makeBall, makeBox } from './physics.js';

export const SHOT_MODES = ['cover', 'collapse', 'build', 'flight'];

/** Advance the world `steps` fixed steps of dt. */
export function advance(world, steps, dt = 1 / 120) {
  for (let i = 0; i < steps; i++) world.step(dt);
}

/**
 * Stage a screenshot scene. `state` is the game state from main.js.
 * Returns a short caption used as the in-canvas toast for the shot.
 */
export function stageShot(state, mode) {
  const world = state.world;
  const rng = seededRandom(20261129);
  world.clear();
  state.particles.list.length = 0;
  state.particles.trails.length = 0;
  state.dropZone = null;
  state.challengeActive = false;

  if (mode === 'cover') {
    spawnShowcase(world, rng);
    advance(world, 150);
    return 'Gravia Sandbox — build it, break it';
  }
  if (mode === 'collapse') {
    spawnTower(world, rng);
    // A blast at the tower's base, then let the debris fly.
    world.explode(world.width * 0.5 - 60, world.floorY - 60, 260, 1400);
    state.particles.burst(world.width * 0.5 - 60, world.floorY - 80, 1, '#ff9d5c', 30);
    advance(world, 55);
    return 'One bomb. Eight crates. Zero survivors.';
  }
  if (mode === 'build') {
    spawnBridge(world, rng);
    // A plank ghost hovers over the deck as if the player is placing it.
    const ghost = makeBox(world.width * 0.5, 300, 150, 16, { material: 'wood', color: '#e8a34c', angle: 0.06 });
    state.ghost = ghost;
    state.selectTool('plank');
    advance(world, 90);
    return 'Build with blocks, planks, ropes and springs';
  }
  if (mode === 'flight') {
    spawnCatapult(world, rng);
    // Freeze just after the weight strikes: the glass ball is mid-flight.
    advance(world, 105);
    return 'The catapult launches — catch it in the drop zone';
  }
  return '';
}

/** Default free-play scene when the game opens with no ?shot=. */
export function stageWelcome(state) {
  const rng = seededRandom(7);
  spawnTower(state.world, rng);
  spawnDominoes(state.world, rng);
  state.challengeActive = true;
}
