// The survivor: movement, gathering, hunger, health, stamina and the 8-slot
// inventory. Every point of damage and every berry passes through here.
import { PLAYER, INVENTORY_SLOTS, FIRE } from './config.js';
import { nodesNear, harvestNode, placeFence, placeTrap, feedFire } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1, // 1 right, -1 left
    health: 100,
    hunger: 92,
    stamina: 100,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, mushroom: 0, cooked: 0 },
    slots: ['wood', 'stone', 'berry', 'fiber', 'mushroom', 'cooked', 'spear', 'torch'],
    hasSpear: false,
    hasTorch: false,
    selected: 0,
    chopTimer: 0,
    chopTarget: null,
    attackTimer: 0,
    swing: 0, // axe swing animation 0..1
    hurtFlash: 0,
    eating: 0,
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
  player.inventory[item] = (player.inventory[item] || 0) + count;
}

export function takeItem(player, item, count) {
  if ((player.inventory[item] || 0) < count) return false;
  player.inventory[item] -= count;
  return true;
}

export function eat(player, item) {
  if (item === 'berry') {
    if (!takeItem(player, 'berry', 1)) return false;
    player.hunger = Math.min(100, player.hunger + 12);
    player.eating = 0.6;
    return true;
  }
  if (item === 'mushroom') {
    if (!takeItem(player, 'mushroom', 1)) return false;
    player.hunger = Math.min(100, player.hunger + 8);
    player.health = Math.max(1, player.health - 4); // raw mushroom: filling, slightly risky
    player.eating = 0.6;
    return true;
  }
  if (item === 'cooked') {
    if (!takeItem(player, 'cooked', 1)) return false;
    player.hunger = Math.min(100, player.hunger + 34);
    player.health = Math.min(100, player.health + 10);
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
    player.stamina = Math.min(100, player.stamina + 14 * dt);
  }
  // Stay on the island.
  const cx = 1200; const cy = 900;
  const d = Math.hypot(player.x - cx, player.y - cy);
  if (d > 960) {
    player.x = cx + ((player.x - cx) / d) * 960;
    player.y = cy + ((player.y - cy) / d) * 960;
  }
  // Hunger drains; starving drains health.
  player.hunger = Math.max(0, player.hunger - 0.55 * dt);
  if (player.hunger <= 0) player.health = Math.max(0, player.health - 1.6 * dt);
  if (player.health <= 0) { player.health = 0; player.dead = true; }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eating > 0) player.eating -= dt;
  if (player.chopTimer > 0) player.chopTimer -= dt;
  if (player.attackTimer > 0) player.attackTimer -= dt;
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt * 2.2);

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
  if (input.interact) {
    const nearFire = Math.hypot(player.x - world.fire.x, player.y - world.fire.y) < 150;
    if (nearFire && player.inventory.wood > 0 && world.fire.fuel < 90) {
      takeItem(player, 'wood', 1);
      feedFire(world, 1);
      onEvent({ type: 'feed' });
    }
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
  return placeTrap(world, player.x + player.facing * 70, player.y);
}
