// Emberfall — the survivor. Movement, hunger, health and the inventory.
// One clear job: what the player is, and what happens to them over time.
import { CONFIG, ITEM_DEFS } from './config.js';
import { inPond, onShore } from './world.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y,
    vx: 0, vy: 0,
    face: 1, // 1 = right, -1 = left
    hp: 100, maxHp: 100,
    hunger: 100, maxHunger: 100,
    swing: 0, swingCd: 0, hurtFlash: 0,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, cooked: 0, torch: 0 },
    hasTorch: false,
    steps: 0,
  };
}

export function addItem(player, item, n) {
  player.inv[item] = (player.inv[item] ?? 0) + n;
}

export function countItems(player) {
  return Object.values(player.inv).reduce((a, b) => a + b, 0);
}

export function updatePlayer(player, input, world, structures, dt, isNight, rain) {
  // Movement: WASD or arrows, slowed in the pond and on the wet shore.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; player.face = mx !== 0 ? Math.sign(mx) : player.face; }
  let speed = CONFIG.playerSpeed;
  if (inPond(world, player.x, player.y)) speed *= 0.55;
  else if (onShore(player.x, player.y)) speed *= 0.85;
  player.x = Math.min(CONFIG.worldW - 24, Math.max(24, player.x + mx * speed * dt));
  player.y = Math.min(CONFIG.worldH - 24, Math.max(24, player.y + my * speed * dt));
  if (len > 0) player.steps += dt * 9;

  // Hunger drains always, faster at night and in the rain.
  const drain = (isNight ? CONFIG.hungerDrainNight : CONFIG.hungerDrainPerSec) * (rain ? 1.15 : 1);
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) player.hp = Math.max(0, player.hp - CONFIG.starveDamagePerSec * dt);

  // Warmth and rest: a lit campfire mends you, a shelter mends you faster.
  const nearFire = structures.some((s) => s.type === 'campfire' && Math.hypot(s.x - player.x, s.y - player.y) < 120);
  const nearShelter = structures.some((s) => s.type === 'shelter' && Math.hypot(s.x - player.x, s.y - player.y) < 110);
  if (nearFire && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + CONFIG.fireHealPerSec * dt);
  if (nearShelter && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + CONFIG.shelterHealPerSec * dt);

  if (player.swing > 0) player.swing -= dt;
  if (player.swingCd > 0) player.swingCd -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  return { nearFire, nearShelter };
}

export function eatBerry(player) {
  if (player.inv.cooked > 0) {
    player.inv.cooked -= 1;
    player.hunger = Math.min(player.maxHunger, player.hunger + CONFIG.cookedFood);
    player.hp = Math.min(player.maxHp, player.hp + CONFIG.cookedHeal);
    return 'roast berry';
  }
  if (player.inv.berry > 0) {
    player.inv.berry -= 1;
    player.hunger = Math.min(player.maxHunger, player.hunger + CONFIG.berryFood);
    player.hp = Math.min(player.maxHp, player.hp + CONFIG.berryHeal);
    return 'berry';
  }
  return null;
}

export function hurtPlayer(player, dmg) {
  player.hp = Math.max(0, player.hp - dmg);
  player.hurtFlash = 0.35;
  return player.hp <= 0;
}

export function itemLabel(item) {
  return ITEM_DEFS[item]?.label ?? item;
}
