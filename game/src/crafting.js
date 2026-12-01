// Crafting: the fire economy. Wood and stone become tools, tools become safety,
// safety buys the daylight to gather more. Every recipe spends one resource to
// save another — that trade is the game's depth.
import { RECIPES } from './config.js';
import { takeItem, startCook } from './player.js';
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
// Since M-3 this STARTS a 2.0 s channel (see startCook in player.js) —
// cookAtFire returns true when a channel starts, false while one is already
// running or when there is nothing to cook. The meal lands when the channel
// finishes in stepPlayer; walking away cancels it with a refund.
export function cookAtFire(player, world) {
  return startCook(player, world);
}
