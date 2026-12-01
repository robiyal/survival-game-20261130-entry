// EMBERFALL: Last Hearth — tuning, palette and recipes in one place.
// Every number the game balances on lives here, so a balance change is one edit.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2400, height: 1800, islandRadius: 980 };

// Walkable radius: islandRadius 980 minus a 20 px margin so the player never
// touches the water ring (rendered at r 985). Do NOT raise this to 980
// without a playtest — it changes how far the player can walk.
export const ISLAND_PLAY_RADIUS = 960;

// Palette: five colours + one fire accent. Warm fire vs cold blue night.
export const PALETTE = {
  charcoal: '#1A1512', // night ground / shadow
  ash: '#6B5D4F',      // rock, dead trunks
  moss: '#7A8B5A',     // grass, leaves
  ember: '#FF7A1A',    // fire accent — the one warm colour
  moon: '#BFD4E6',     // moonlight fill, cold
  groundDay: '#3E4A2F',
  groundDusk: '#4A3626',
  groundNight: '#241D18',
  leaf: '#5C7038',
  trunk: '#4A3220',
  berry: '#D94F4F',
  stone: '#8A8378',
  hudBg: 'rgba(12, 9, 7, 0.78)',
  hudEdge: '#FF7A1A',
};

// Day cycle: 90 s — day 50 s, dusk 15 s, night 25 s. Night is the threat.
// (Was day 60 / night 15: a 15 s night gave the wave ~12 s of threat and
// the firelight repel made the player untouchable — the sim proved every
// policy won 100%. Night 25 s + a brute that pierces firelight (R1) makes
// night 3 a real test while night 1 stays winnable.)
export const DAY_LENGTH = 90;
export const DAY_PARTS = { day: 50, dusk: 15, night: 25 };

export const PLAYER = {
  radius: 26,
  height: 96, // hero >= 12% of frame height at 720p
  speed: 250,
  maxHealth: 100,
  maxHunger: 100,
  maxStamina: 100,
  chopTime: 0.55, // seconds per axe swing
  gatherRange: 90,
  attackRange: 110,
  attackDamage: 34,
  attackCooldown: 0.45,
  hungerDrainPerSecond: 0.8, // was 0.55: hunger hit 0 only in cycle 3 and
  // starvation never killed. At 0.8 the net is −62 hunger/cycle after the
  // +18 dawn heal, so food becomes a real decision from night 2 on.
  spearBonus: 26, // spear damage = 34 + 26 = 60: exactly one wraith (R2).
  // Was +22 (56 dmg): the spear saved 0 hits vs a wraith and the upgrade
  // felt like nothing. At 60 it one-shots wraiths and 3-shots brutes.
};

export const FIRE = {
  lightRadius: 260, // safe circle: wraiths will not cross it
  fuelMax: 100,
  fuelBurnPerSecond: 1.1, // wood feeds the fire; a dark fire means death
  // Was 0.55: the opening 78 fuel lasted 141.8 s and covered night 1 with
  // no effort at all. At 1.1 it runs out at ~71 s — mid-night-1 — so the
  // player who never feeds the fire loses the light as the wraiths arrive.
  cookTime: 2.0,
  interactRadius: 150, // E feed + cook distance from the fire (feed in player.js, cook in crafting.js)
};

export const WRAITH = {
  radius: 24,
  speed: 132,
  hp: 60,
  damage: 12,
  attackWindup: 0.6, // telegraphed attack the player can dodge
  attackCooldown: 1.4,
  burnAtDawn: true,
};

export const BRUTE = {
  radius: 36,
  speed: 96,
  hp: 180,
  damage: 22,
  attackWindup: 0.9,
  attackCooldown: 1.8,
};

// Night waves: night 1 is a warning, night 3 brings TWO brutes — one brute
// can be kited and killed by a skilled player with 0 damage, so night 3
// needs a second one converging from the other side (R1 follow-up: the
// 600-game sim showed SKILLED still 100% / 0 damage vs a single brute).
export const NIGHT_WAVES = [
  { wraiths: 2, brutes: 0 },
  { wraiths: 4, brutes: 0 },
  { wraiths: 6, brutes: 2 },
];

export const RECIPES = [
  { id: 'torch', name: 'OBOR', need: { wood: 1, fiber: 1 }, desc: 'Cahaya di tangan · Wraith melambat' },
  { id: 'spear', name: 'TOMBAK', need: { wood: 2, stone: 1 }, desc: 'Serang lebih jauh & kuat' },
  { id: 'fence', name: 'PAGAR DURI', need: { wood: 3 }, desc: 'Wraith tak bisa lewat' },
  { id: 'trap', name: 'PERANGKAP', need: { wood: 1, stone: 2 }, desc: 'Lukai wraith yang lewat' },
];

export const ITEMS = {
  wood: { name: 'Kayu', color: '#C89B5A' },
  stone: { name: 'Batu', color: '#8A8378' },
  berry: { name: 'Buah', color: '#D94F4F' },
  fiber: { name: 'Serat', color: '#A8B878' },
  mushroom: { name: 'Jamur', color: '#D8C8A8' },
  cooked: { name: 'Masakan', color: '#FF7A1A' },
};

// The 8 inventory slots, in HUD order — the single source of truth.
// player.slots and the HUD both read this; never literal-copy the list.
export const SLOT_IDS = ['wood', 'stone', 'berry', 'fiber', 'mushroom', 'cooked', 'spear', 'torch'];
export const INVENTORY_SLOTS = SLOT_IDS.length;

// Per-item inventory cap (M-4, V4): no single resource stockpiles past 25.
// Hoarding 71.9 wood + 93.7 cooked at dawn 3 had zero cost in V3; the cap
// makes the stockpile a real budget — gather too much early and the excess
// is LOST (nodes are finite: 46 trees = 92 wood). It is per-item, NOT a
// total cap: a total cap of 40 would punish gathering itself (SIM-REPORT).
export const INVENTORY_CAP_PER_ITEM = 25;

export const SCORE = { nightSurvived: 250, wraithSlain: 40, bruteSlain: 120, dawnHarvest: 60 };
