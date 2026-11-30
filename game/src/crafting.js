// Crafting: the fire economy. Wood and stone become tools, tools become safety,
// safety buys the daylight to gather more. Every recipe spends one resource to
// save another — that trade is the game's depth.
import { RECIPES, FIRE } from './config.js';
import { takeItem, addItem } from './player.js';
import { buildFence, buildTrap } from './player.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function canCraft(player, recipe) {
  for (const [item, count] of Object.entries(recipe.need)) {
    if ((player.inventory[item] || 0) < count) return false;
  }
  return true;
}

export function craft(player, world, recipeId) {
  const recipe = recipeById(recipeId);
  if (!recipe || !canCraft(player, recipe)) return false;
  if (recipeId === 'fence') {
    if (!buildFence(player, world)) return false;
    return true;
  }
  if (recipeId === 'trap') {
    if (!buildTrap(player, world)) return false;
    return true;
  }
  for (const [item, count] of Object.entries(recipe.need)) takeItem(player, item, count);
  if (recipeId === 'spear') player.hasSpear = true;
  if (recipeId === 'torch') player.hasTorch = true;
  return true;
}

// Cooking at a lit fire: raw food in, a real meal out. Only beside the flames.
export function cookAtFire(player, world) {
  const nearFire = Math.hypot(player.x - world.fire.x, player.y - world.fire.y) < FIRE.interactRadius;
  if (!nearFire || !world.fire.lit) return false;
  if ((player.inventory.berry || 0) > 0 && takeItem(player, 'berry', 1)) {
    addItem(player, 'cooked', 1);
    return true;
  }
  if ((player.inventory.mushroom || 0) > 0 && takeItem(player, 'mushroom', 1)) {
    addItem(player, 'cooked', 2);
    return true;
  }
  return false;
}
