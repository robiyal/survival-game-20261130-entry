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
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + 0.5;
    const r = FIRE.lightRadius - 10; // at the firelight's edge, half-lit and readable
    game.enemies.push(createWraith(world.fire.x + Math.cos(a) * r, world.fire.y + Math.sin(a) * r, false));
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
      game.player.facing = 1;
    }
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
  ringWraiths(game, 3);
  for (const w of game.enemies) w.burning = 2.5; // dawn burns them where they stand
  game.showBanner('FAJAR — PANEN BONUS +6', 'Malam 2 selamat · Wraith terbakar · Kesehatan pulih', 999);
  return 'play';
}
