// Emberfall — every tunable number lives here, so balance is one file.
export const CONFIG = {
  viewW: 1280,
  viewH: 480,
  worldW: 2600,
  worldH: 1700,
  // A full day lasts 150 s of play: 100 s daylight, 20 s dusk, 30 s night.
  dayLength: 150,
  dayFraction: 0.66, // portion of the cycle that is daylight
  duskFraction: 0.13,
  playerSpeed: 205,
  playerRadius: 16,
  gatherRange: 78,
  attackRange: 64,
  attackArc: 1.15,
  attackCooldown: 0.42,
  treeHits: 3,
  rockHits: 3,
  bushHits: 2,
  grassHits: 1,
  woodPerTree: 3,
  stonePerRock: 3,
  berryPerBush: 3,
  fiberPerGrass: 2,
  hungerDrainPerSec: 0.55, // 100 hunger lasts ~3 min without food
  hungerDrainNight: 0.85,
  starveDamagePerSec: 2.2,
  berryHeal: 12,
  berryFood: 26,
  cookedFood: 48,
  cookedHeal: 20,
  fireHealPerSec: 1.6, // standing near your own campfire
  shelterHealPerSec: 2.4,
  wolfSpeed: 132,
  wolfSpeedNight: 158,
  wolfHp: 30,
  wolfBite: 9,
  wolfBiteCooldown: 1.1,
  wolfSpawnNight: 3, // wolves joining each night (grows with the day count)
  wolfDespawnDay: true,
  axeDamage: 12,
  maxWolves: 7,
  rainChance: 0.22, // chance a day starts rainy
  goalNights: 3, // survive this many nights to win the run
};

export const RECIPES = {
  campfire: { name: 'Campfire', wood: 5, stone: 3, key: '1', blurb: 'light + warmth, cooks berries, keeps wolves at bay' },
  shelter: { name: 'Lean-to Shelter', wood: 8, fiber: 4, key: '2', blurb: 'rest here to mend wounds through the night' },
  torch: { name: 'Torch', wood: 2, fiber: 1, key: '3', blurb: 'a ring of light that follows you after dark' },
};

export const ITEM_DEFS = {
  wood: { label: 'Wood', color: '#b07a3e' },
  stone: { label: 'Stone', color: '#9aa0a8' },
  fiber: { label: 'Fiber', color: '#c9b458' },
  berry: { label: 'Berry', color: '#d84a6e' },
  cooked: { label: 'Roast Berry', color: '#e07b39' },
  torch: { label: 'Torch', color: '#ffb347' },
};

export const WOLF_NAMES = ['Gloomwolf', 'Ashwolf', 'Nightfang'];
