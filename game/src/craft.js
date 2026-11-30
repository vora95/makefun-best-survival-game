// Emberfall — crafting and building. Gathering leads to crafting, crafting
// answers the night: fire for light and cooking, shelter for mending, torch
// for a light that walks with you.
import { CONFIG, RECIPES } from './config.js';

export function createStructures() {
  return [];
}

export function canAfford(player, recipe) {
  return Object.entries(recipe)
    .filter(([k]) => k !== 'name' && k !== 'key' && k !== 'blurb')
    .every(([item, cost]) => (player.inv[item] ?? 0) >= cost);
}

export function missingFor(player, recipe) {
  return Object.entries(recipe)
    .filter(([k]) => k !== 'name' && k !== 'key' && k !== 'blurb')
    .filter(([item, cost]) => (player.inv[item] ?? 0) < cost)
    .map(([item, cost]) => `${cost - (player.inv[item] ?? 0)} ${item}`);
}

export function craft(player, structures, kind) {
  const recipe = RECIPES[kind];
  if (!recipe) return { ok: false, why: 'no such recipe' };
  if (!canAfford(player, recipe)) {
    return { ok: false, why: `need ${missingFor(player, recipe).join(', ')}` };
  }
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'name' || item === 'key' || item === 'blurb') continue;
    player.inv[item] -= cost;
  }
  if (kind === 'torch') {
    player.inv.torch += 1;
    player.hasTorch = true;
    return { ok: true, built: 'torch' };
  }
  // Structures go up beside the survivor, nudged off their feet.
  const angle = kind === 'campfire' ? -0.6 : 0.9;
  const dist = kind === 'campfire' ? 74 : 120;
  const x = player.x + Math.cos(angle) * dist;
  const y = player.y + Math.sin(angle) * dist;
  structures.push({ type: kind, x, y, lit: kind === 'campfire', age: 0 });
  return { ok: true, built: kind };
}

// Cooking happens at a lit campfire: raw berries become roast berries.
export function cookAtFire(player, structures) {
  const nearFire = structures.some((s) => s.type === 'campfire' && Math.hypot(s.x - player.x, s.y - player.y) < 130);
  if (!nearFire) return { ok: false, why: 'stand by a campfire to cook' };
  if ((player.inv.berry ?? 0) < 1) return { ok: false, why: 'no berries to roast' };
  const n = Math.min(player.inv.berry, 3);
  player.inv.berry -= n;
  player.inv.cooked += n;
  return { ok: true, n };
}

export function updateStructures(structures, dt) {
  for (const s of structures) s.age += dt;
}

export { RECIPES };
