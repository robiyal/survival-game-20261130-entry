// The survivor: movement, gathering, hunger, health, stamina and the 8-slot
// inventory. Every point of damage and every berry passes through here.
import { PLAYER, SLOT_IDS, FIRE, WORLD, ISLAND_PLAY_RADIUS, INVENTORY_CAP_PER_ITEM } from './config.js';
import { nodesNear, harvestNode, placeFence, placeTrap, feedFire } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1, // 1 right, -1 left
    health: PLAYER.maxHealth,
    hunger: 92,
    stamina: PLAYER.maxStamina,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, mushroom: 0, cooked: 0 },
    slots: [...SLOT_IDS],
    hasSpear: false,
    hasTorch: false,
    selected: 0,
    chopTimer: 0,
    chopTarget: null,
    attackTimer: 0,
    swing: 0, // axe swing animation 0..1
    hurtFlash: 0,
    eating: 0,
    cooking: null, // {item:'berry'|'mushroom', t: seconds} while a cook channel runs — one item at a time
    dead: false,
    steps: 0,
  };
}

export function inventoryCount(player) {
  let n = 0;
  for (const k of Object.keys(player.inventory)) n += player.inventory[k];
  return n;
}

export function addItem(player, item, count) {
  // Per-item cap (M-4): the stockpile stops at INVENTORY_CAP_PER_ITEM — any
  // excess is lost, so gathering past the cap wastes the node. Refunds
  // (fence/trap/cook-cancel) only ever restore what was just taken, so they
  // can never be clipped by the cap in practice.
  player.inventory[item] = Math.min(
    INVENTORY_CAP_PER_ITEM, (player.inventory[item] || 0) + count);
}

export function takeItem(player, item, count) {
  if ((player.inventory[item] || 0) < count) return false;
  player.inventory[item] -= count;
  return true;
}

export function eat(player, item) {
  if (item === 'berry') {
    if (!takeItem(player, 'berry', 1)) return false;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 12);
    player.eating = 0.6;
    return true;
  }
  if (item === 'mushroom') {
    if (!takeItem(player, 'mushroom', 1)) return false;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 8);
    player.health = Math.max(1, player.health - 4); // raw mushroom: filling, slightly risky
    player.eating = 0.6;
    return true;
  }
  if (item === 'cooked') {
    if (!takeItem(player, 'cooked', 1)) return false;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 34);
    player.health = Math.min(PLAYER.maxHealth, player.health + 10);
    player.eating = 0.6;
    return true;
  }
  return false;
}

export function hurtPlayer(player, damage) {
  if (player.dead) return;
  player.health -= damage;
  player.hurtFlash = 0.5;
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
}

// Cooking is a channel, not an instant swap (M-3): one raw item at a time,
// FIRE.cookTime seconds beside a lit fire. Starting takes the raw item now;
// finishing pays the cooked meal; walking away (or the fire going out)
// cancels the channel and REFUNDS the raw item, so the player never loses
// food to a cancelled cook — only the time spent standing at the fire.
export function startCook(player, world) {
  if (player.cooking) return false; // one item at a time
  const nearFire = Math.hypot(player.x - world.fire.x, player.y - world.fire.y) < FIRE.interactRadius;
  if (!nearFire || !world.fire.lit) return false;
  if ((player.inventory.berry || 0) > 0 && takeItem(player, 'berry', 1)) {
    player.cooking = { item: 'berry', t: 0 };
    return true;
  }
  if ((player.inventory.mushroom || 0) > 0 && takeItem(player, 'mushroom', 1)) {
    player.cooking = { item: 'mushroom', t: 0 };
    return true;
  }
  return false;
}

export function stepCooking(player, world, dt, onEvent) {
  if (!player.cooking) return;
  const nearFire = Math.hypot(player.x - world.fire.x, player.y - world.fire.y) < FIRE.interactRadius;
  if (!nearFire || !world.fire.lit) {
    addItem(player, player.cooking.item, 1); // cancel: raw item refunded
    player.cooking = null;
    if (onEvent) onEvent({ type: 'cookCancelled' });
    return;
  }
  player.cooking.t += dt;
  if (player.cooking.t >= FIRE.cookTime) {
    const item = player.cooking.item;
    player.cooking = null;
    addItem(player, 'cooked', item === 'mushroom' ? 2 : 1);
    if (onEvent) onEvent({ type: 'cooked', item });
  }
}

export function stepPlayer(player, world, input, dt, onEvent) {
  if (player.dead) return;
  const speed = input.run && player.stamina > 1 ? PLAYER.speed * 1.35 : PLAYER.speed;
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len; my /= len;
    player.x += mx * speed * dt;
    player.y += my * speed * dt;
    player.facing = mx !== 0 ? Math.sign(mx) : player.facing;
    player.steps += speed * dt;
    player.stamina = Math.max(0, player.stamina - (input.run ? 9 : 2) * dt);
  } else {
    player.stamina = Math.min(PLAYER.maxStamina, player.stamina + 14 * dt);
  }
  // Stay on the island.
  const cx = WORLD.width / 2; const cy = WORLD.height / 2;
  const d = Math.hypot(player.x - cx, player.y - cy);
  if (d > ISLAND_PLAY_RADIUS) {
    player.x = cx + ((player.x - cx) / d) * ISLAND_PLAY_RADIUS;
    player.y = cy + ((player.y - cy) / d) * ISLAND_PLAY_RADIUS;
  }
  // Hunger drains; starving drains health.
  // Was 0.55/s: net −31.5 hunger/cycle after the +18 dawn heal, so a player
  // who never ate finished 3 nights at 61 HP. At 0.8/s the net is −62/cycle
  // and hunger hits 0 mid-cycle-2 without food — eating becomes a decision.
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrainPerSecond * dt);
  if (player.hunger <= 0) player.health = Math.max(0, player.health - 1.6 * dt);
  if (player.health <= 0) { player.health = 0; player.dead = true; }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eating > 0) player.eating -= dt;
  if (player.chopTimer > 0) player.chopTimer -= dt;
  if (player.attackTimer > 0) player.attackTimer -= dt;
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt * 2.2);
  // A cook channel only advances while the player stays by the fire —
  // stepCooking cancels (with refund) the moment they walk away.
  stepCooking(player, world, dt, onEvent);

  // Mouse action: chop / gather / attack the nearest node or wraith in range.
  if (input.action && player.chopTimer <= 0) {
    const node = nodesNear(world, player.x, player.y, PLAYER.gatherRange);
    if (node) {
      player.chopTimer = PLAYER.chopTime;
      player.swing = 1;
      player.chopTarget = node;
      const loot = harvestNode(world, node);
      if (loot) {
        for (const k of Object.keys(loot)) addItem(player, k, loot[k]);
        onEvent({ type: 'harvest', node: node.kind, loot });
      } else {
        onEvent({ type: 'chop', node: node.kind });
      }
    } else if (player.attackTimer <= 0) {
      player.attackTimer = PLAYER.attackCooldown;
      player.swing = 1;
      onEvent({ type: 'attack', x: player.x + player.facing * 60, y: player.y });
    }
  }
  // E: interact — feed the fire with wood, or cook at a lit fire.
  // One press = one feed attempt, even on a lagged frame: interact is
  // consumed here so a 6-substep frame cannot eat 6 wood for one press
  // (F-03 — at 60 fps this is identical, one substep per press).
  if (input.interact) {
    const nearFire = Math.hypot(player.x - world.fire.x, player.y - world.fire.y) < FIRE.interactRadius;
    if (nearFire && player.inventory.wood > 0 && world.fire.fuel < 90) {
      takeItem(player, 'wood', 1);
      feedFire(world, 1);
      onEvent({ type: 'feed' });
    }
    input.interact = false;
  }
  // 1-4: eat from the inventory (berry / mushroom / cooked).
  if (input.eatSlot) {
    const item = ['berry', 'mushroom', 'cooked'][input.eatSlot - 1];
    if (item && eat(player, item)) onEvent({ type: 'eat', item });
    input.eatSlot = 0;
  }
}

export function buildFence(player, world) {
  if (!takeItem(player, 'wood', 3)) return false;
  if (!placeFence(world, player.x + player.facing * 70, player.y)) {
    addItem(player, 'wood', 3); // no room there — refund
    return false;
  }
  return true;
}

export function buildTrap(player, world) {
  if ((player.inventory.wood || 0) < 1 || (player.inventory.stone || 0) < 2) return false;
  takeItem(player, 'wood', 1);
  takeItem(player, 'stone', 2);
  if (!placeTrap(world, player.x + player.facing * 70, player.y)) {
    addItem(player, 'wood', 1); // placement failed — refund (same pattern as buildFence)
    addItem(player, 'stone', 2);
    return false;
  }
  return true;
}
