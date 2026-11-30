// Emberfall — the threat. Gloomwolves come out after dark, circle the fire,
// and hunt the survivor. By day they slink back to the treeline.
import { CONFIG, WOLF_NAMES } from './config.js';
import { makeRng } from './random.js';

export function createWolves() {
  return [];
}

export function spawnNightWolves(wolves, day, player, seed) {
  const rng = makeRng(seed + day * 7919);
  const count = Math.min(CONFIG.maxWolves, CONFIG.wolfSpawnNight + Math.floor(day / 2));
  for (let i = 0; i < count; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(560, 760);
    wolves.push({
      x: player.x + Math.cos(angle) * dist,
      y: player.y + Math.sin(angle) * dist,
      hp: CONFIG.wolfHp, maxHp: CONFIG.wolfHp,
      biteCd: rng.range(0, 0.6),
      lunge: 0, howl: rng.range(0.5, 2.5),
      name: WOLF_NAMES[i % WOLF_NAMES.length],
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return count;
}

export function updateWolves(wolves, player, structures, dt, isNight, onBite, onKill) {
  const speed = isNight ? CONFIG.wolfSpeedNight : CONFIG.wolfSpeed;
  for (const w of wolves) {
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    // Wolves hesitate at the campfire's edge: light is the survivor's friend.
    const nearFire = structures.some((s) => s.type === 'campfire' && Math.hypot(s.x - w.x, s.y - w.y) < 105);
    const approach = nearFire ? 0.35 : 1;
    // Circle a little before closing in, so the player sees them coming.
    const wobble = Math.sin(w.phase + performance.now() / 900) * 0.45;
    const nx = dx / d + -dy / d * wobble * 0.4;
    const ny = dy / d + dx / d * wobble * 0.4;
    const nl = Math.hypot(nx, ny) || 1;
    w.x += (nx / nl) * speed * approach * dt;
    w.y += (ny / nl) * speed * approach * dt;
    if (w.biteCd > 0) w.biteCd -= dt;
    if (w.lunge > 0) w.lunge -= dt;
    if (w.howl > 0) w.howl -= dt;
    if (d < 34 && w.biteCd <= 0) {
      w.biteCd = CONFIG.wolfBiteCooldown;
      w.lunge = 0.25;
      onBite(w, CONFIG.wolfBite);
    }
  }
  // Remove the dead (a kill drops hide, which the player gathers as fiber).
  for (let i = wolves.length - 1; i >= 0; i--) {
    if (wolves[i].hp <= 0) {
      const dead = wolves.splice(i, 1)[0];
      onKill(dead);
    }
  }
}

export function wolvesFleeAtDawn(wolves) {
  wolves.length = 0;
}

export function hitWolves(wolves, x, y, range, arcDir, damage) {
  let hits = 0;
  for (const w of wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d > range + 18) continue;
    const ang = Math.atan2(w.y - y, w.x - x);
    let diff = Math.abs(ang - arcDir);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CONFIG.attackArc) continue;
    w.hp -= damage;
    w.x += Math.cos(ang) * 26;
    w.y += Math.sin(ang) * 26;
    hits++;
  }
  return hits;
}
