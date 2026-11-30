// Deterministic screenshot staging: each scene plays the real rules forward
// from a fixed seed with a simple autopilot (walk to the nearest tree, chop it,
// pick berries), then the scene sets its time of day and threat. The frame is
// what a short real game looks like — the same seed always gives the same frame.
import { nodesNear } from './world.js';
import { addItem } from './player.js';
import { createWraith } from './enemies.js';
import { FIRE } from './config.js';

const STEP = 1 / 30;

function autopilotInput(game) {
  const { player, world } = game;
  const input = { up: false, down: false, left: false, right: false, run: false, action: false, interact: false, eatSlot: 0 };
  const tree = nodesNear(world, player.x, player.y, 500, 'tree');
  const bush = nodesNear(world, player.x, player.y, 500, 'bush');
  const target = tree || bush;
  if (!target) return input;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 80) {
    input.action = true;
  } else {
    if (dx > 12) input.right = true;
    if (dx < -12) input.left = true;
    if (dy > 12) input.down = true;
    if (dy < -12) input.up = true;
  }
  return input;
}

function simulate(game, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    game.step(STEP, autopilotInput(game), true);
    if (game.player.dead) break;
  }
}

function stockForNight(game) {
  const p = game.player;
  addItem(p, 'wood', 6);
  addItem(p, 'stone', 4);
  addItem(p, 'berry', 3);
  addItem(p, 'fiber', 2);
  addItem(p, 'cooked', 1);
}

function ringWraiths(game, count) {
  const { world } = game;
  // Hand-picked angles (not evenly spaced): an even ring hides one wraith
  // behind the top HUD bar. These three land right, left and below-centre —
  // all in frame, clear of the banner above and the HUD below.
  const angles = [0.5, 2.6, 1.57];
  for (let i = 0; i < count; i += 1) {
    const a = angles[i % angles.length];
    const r = FIRE.lightRadius - 10; // at the firelight's edge, half-lit and readable
    game.enemies.push(createWraith(world.fire.x + Math.cos(a) * r, world.fire.y + Math.sin(a) * r, false));
  }
}

// Dawn burn staging: three wraiths placed close in (radius 180, inside the
// firelight) at hand-picked angles, so all three land in the lower-middle
// band of the frame — clear of the banner above and the HUD below, one of
// them right at the fence line that held the night.
function placeBurningWraiths(game) {
  const { world } = game;
  const angles = [0.5, 1.9, 3.0];
  for (const a of angles) {
    const w = createWraith(world.fire.x + Math.cos(a) * 180, world.fire.y + Math.sin(a) * 180, false);
    w.burning = 2.5;
    game.enemies.push(w);
  }
}

function placeTwoFences(game) {
  const { world, player } = game;
  world.fences.push({ x: world.fire.x - 150, y: world.fire.y + 90, hp: 3 });
  world.fences.push({ x: world.fire.x + 150, y: world.fire.y + 90, hp: 3 });
  player.x = world.fire.x + 10;
  player.y = world.fire.y + 110;
}

/** Stage one of the four scenes; returns the screen the renderer should draw. */
export function stageShot(name, game) {
  game.reset(7);
  game.mode = 'play';
  if (name === 'cover') {
    simulate(game, 50); // a full day of gathering, played for real
    game.world.night = 2;
    game.world.time = 76; // deep night
    game.world.fire.fuel = 64;
    game.player.health = 82;
    game.player.hunger = 64;
    game.score = 290; // night 1 survived (250) + 1 wraith slain (40)
    stockForNight(game);
    placeTwoFences(game);
    ringWraiths(game, 3);
    game.showBanner('MALAM 2 — BERTAHANLAH', 'Api menyala · 3 wraith mendekat', 999);
    return 'play';
  }
  if (name === 'day') {
    simulate(game, 14);
    game.world.time = 22; // bright midday
    game.world.night = 1;
    game.player.health = 96;
    game.player.hunger = 78;
    game.score = 40; // first wraith of the morning, slain at dawn
    addItem(game.player, 'wood', 4);
    addItem(game.player, 'stone', 2);
    addItem(game.player, 'berry', 3);
    placeTwoFences(game);
    // Mid-swing on the nearest tree so the chop reads in the frame.
    const tree = nodesNear(game.world, game.player.x, game.player.y, 500, 'tree');
    if (tree) {
      game.player.x = tree.x - 70;
      game.player.y = tree.y + 30;
      game.player.swing = 0.8;
      game.player.chopTarget = tree; // impact burst lands on THIS tree, not a stale autopilot target
      game.player.facing = 1;
    }
    // A scout wraith lurks at the forest edge, upper-left of the player —
    // glowing blue eyes in the tree shadow, ember trail behind it. Staging
    // only: the game never steps after staging, so it stays exactly here.
    const scout = createWraith(game.player.x - 380, game.player.y - 250, false);
    scout.scout = true;
    game.enemies.push(scout);
    return 'play';
  }
  if (name === 'craft') {
    simulate(game, 34);
    game.world.time = 63; // dusk — the light is turning
    game.world.night = 1;
    game.world.fire.fuel = 71;
    game.player.health = 88;
    game.player.hunger = 58;
    game.score = 120; // three wraiths slain across night 1
    addItem(game.player, 'wood', 5);
    addItem(game.player, 'stone', 3);
    addItem(game.player, 'fiber', 2);
    addItem(game.player, 'berry', 2);
    game.player.x = game.world.fire.x + 200; // right of the fire: player + fire stay left of the menu
    game.player.y = game.world.fire.y + 120;
    game.craftOpen = true;
    // One wraith presses the firelight's edge, left of the fire — winding up
    // its attack (red eyes + telegraph ring), so the threat is alive in the
    // still frame. Staging only; nothing steps after staging.
    const lurker = createWraith(game.world.fire.x - 235, game.world.fire.y + 60, false);
    lurker.windup = 0.3;
    game.enemies.push(lurker);
    return 'play';
  }
  // dawn
  simulate(game, 50);
  game.world.night = 2;
  game.world.time = 1.5; // first light after the night
  game.world.fire.fuel = 22;
  game.player.health = 90;
  game.player.hunger = 70;
  game.score = 370; // night 1 (250) + dawn harvest (60) + wraiths burned (60)
  addItem(game.player, 'cooked', 2);
  addItem(game.player, 'berry', 4);
  game.player.x = game.world.fire.x + 30;
  game.player.y = game.world.fire.y + 130;
  placeTwoFences(game); // the fence line that held the night, still standing at dawn
  game.player.x = game.world.fire.x + 30;
  game.player.y = game.world.fire.y + 130;
  placeBurningWraiths(game); // three wraiths burning in the open, not at the dark edge
  game.showBanner('FAJAR — PANEN BONUS +60', 'Malam 2 selamat · Wraith terbakar · Kesehatan pulih', 999);
  return 'play';
}
