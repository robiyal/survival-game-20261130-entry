// EMBERFALL: Last Hearth — tuning, palette and recipes in one place.
// Every number the game balances on lives here, so a balance change is one edit.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2400, height: 1800, islandRadius: 980 };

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

// Day cycle: 90 s — day 60 s, dusk 15 s, night 15 s. Night is the threat.
export const DAY_LENGTH = 90;
export const DAY_PARTS = { day: 60, dusk: 15, night: 15 };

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
};

export const FIRE = {
  lightRadius: 260, // safe circle: wraiths will not cross it
  fuelMax: 100,
  fuelBurnPerSecond: 0.55, // wood feeds the fire; a dark fire means death
  cookTime: 2.0,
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

// Night waves: night 1 is a warning, night 3 brings a brute.
export const NIGHT_WAVES = [
  { wraiths: 2, brutes: 0 },
  { wraiths: 4, brutes: 0 },
  { wraiths: 6, brutes: 1 },
];

export const RECIPES = [
  { id: 'torch', name: 'OBOR', need: { wood: 1, fiber: 1 }, desc: 'Cahaya kecil di tangan' },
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

export const INVENTORY_SLOTS = 8;

export const SCORE = { nightSurvived: 250, wraithSlain: 40, bruteSlain: 120, dawnHarvest: 60 };
