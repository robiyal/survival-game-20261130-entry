// The island: one seeded world — volcano backdrop, forest, rocks, berry bushes,
// mushrooms, and the campfire the whole game revolves around.
import { WORLD, DAY_LENGTH, DAY_PARTS, FIRE, NIGHT_WAVES } from './config.js';
import { makeRng, range } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_MUSHROOM = 'mushroom';

export function phaseOf(time) {
  // time is seconds into the 90 s cycle, 0 = dawn.
  const t = time % DAY_LENGTH;
  if (t < DAY_PARTS.day) return 'day';
  if (t < DAY_PARTS.day + DAY_PARTS.dusk) return 'dusk';
  return 'night';
}

export function phaseLabel(time, night) {
  const phase = phaseOf(time);
  if (phase === 'day') return `SIANG — HARI ${night}`;
  if (phase === 'dusk') return `SENJA — MALAM ${night} SEGERA TIBA`;
  return `MALAM ${night} — BERTAHANLAH`;
}

export function daylight(time) {
  // 1.0 at noon, 0.0 deep in the night; drives sky tint and the darkness mask.
  const t = time % DAY_LENGTH;
  const { day, dusk } = DAY_PARTS;
  if (t < 8) return 0.45 + (t / 8) * 0.55; // dawn: warm half-light climbing to day
  if (t < day * 0.75) return 1;
  if (t < day) return 1 - ((t - day * 0.75) / (day * 0.25)) * 0.45;
  if (t < day + dusk) return 0.55 - ((t - day) / dusk) * 0.45;
  return 0.1;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;
  const nodes = [];
  const scatter = (kind, count, minR, maxR, minDist) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const angle = rng() * Math.PI * 2;
      const r = range(rng, minR, maxR);
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (Math.hypot(x - cx, y - cy) < 190) continue; // keep the hearth clearing open
      let ok = true;
      for (const n of nodes) {
        if (Math.hypot(n.x - x, n.y - y) < minDist) { ok = false; break; }
      }
      if (!ok) continue;
      nodes.push({ kind, x, y, hp: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 3 : 1, alive: true, sway: rng() * Math.PI * 2 });
      placed += 1;
    }
  };
  scatter(KIND_TREE, 46, 220, 900, 95);
  scatter(KIND_ROCK, 18, 240, 880, 110);
  scatter(KIND_BUSH, 16, 230, 860, 100);
  scatter(KIND_MUSHROOM, 12, 240, 820, 90);
  // Ember tufts: small ash embers drifting in the wind, purely visual.
  const embers = [];
  for (let i = 0; i < 70; i += 1) {
    embers.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, s: range(rng, 1.5, 3.5), v: range(rng, 12, 42) });
  }
  return {
    seed,
    nodes,
    embers,
    fire: { x: cx, y: cy + 40, fuel: 78, lit: true },
    fences: [], // {x, y, hp}
    traps: [], // {x, y, armed}
    time: 8, // seconds into the cycle — morning light
    night: 1,
    nightsSurvived: 0,
    dawnBonus: 0,
  };
}

export function nodesNear(world, x, y, rangePx, kind) {
  let best = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    if (!n.alive) continue;
    if (kind && n.kind !== kind) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < rangePx && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export function harvestNode(world, node) {
  node.hp -= 1;
  if (node.hp > 0) return null;
  node.alive = false;
  if (node.kind === KIND_TREE) return { wood: 2, fiber: 1 };
  if (node.kind === KIND_ROCK) return { stone: 2 };
  if (node.kind === KIND_BUSH) return { berry: 3 };
  return { mushroom: 2 };
}

export function placeFence(world, x, y) {
  // F-13: a dead fence (hp <= 0) is invisible (render skips it) and must not
  // block a rebuild forever — ignore it in the spacing check.
  for (const f of world.fences) {
    if (f.hp > 0 && Math.hypot(f.x - x, f.y - y) < 46) return false;
  }
  world.fences.push({ x, y, hp: 3 });
  return true;
}

export function placeTrap(world, x, y) {
  world.traps.push({ x, y, armed: true });
  return true;
}

export function feedFire(world, wood) {
  world.fire.fuel = Math.min(FIRE.fuelMax, world.fire.fuel + wood * 22);
  world.fire.lit = true;
}

export function stepWorld(world, dt) {
  world.time += dt;
  if (world.time >= DAY_LENGTH) {
    world.time -= DAY_LENGTH;
    // The night counter advances at dawn in main.js stepGame
    // (phase day && prevPhase night); the wave spawns at the dusk→night
    // transition, also in main.js — not here.
  }
  // The fire eats fuel; a starved fire goes out and the dark closes in.
  if (world.fire.lit) {
    world.fire.fuel -= FIRE.fuelBurnPerSecond * dt;
    if (world.fire.fuel <= 0) {
      world.fire.fuel = 0;
      world.fire.lit = false;
    }
  }
  // F-13: sweep dead fences out of the array — a fence at hp <= 0 is
  // invisible and can never be repaired, so keeping it would leak entries
  // and (before the placeFence fix) block rebuilds at that spot forever.
  if (world.fences.length > 0) {
    world.fences = world.fences.filter((f) => f.hp > 0);
  }
  for (const e of world.embers) {
    e.x += e.v * dt;
    e.y += Math.sin(e.x * 0.01) * 6 * dt;
    if (e.x > WORLD.width + 10) { e.x = -10; e.y = (e.y + 137) % WORLD.height; }
  }
}

export function nightWave(night) {
  return NIGHT_WAVES[Math.min(night - 1, NIGHT_WAVES.length - 1)];
}
