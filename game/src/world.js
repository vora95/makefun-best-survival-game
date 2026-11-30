// Emberfall — the island. Pure generation from a seed: trees, rocks, berry
// bushes, grass, a pond and a sandy shore. Nothing here touches the DOM.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';

function scatter(rng, count, margin, avoid, minGap) {
  const pts = [];
  let guard = 0;
  while (pts.length < count && guard < count * 40) {
    guard++;
    const x = rng.range(margin, CONFIG.worldW - margin);
    const y = rng.range(margin, CONFIG.worldH - margin);
    if (avoid && avoid.some((a) => Math.hypot(x - a.x, y - a.y) < a.r)) continue;
    if (pts.some((p) => Math.hypot(x - p.x, y - p.y) < minGap)) continue;
    pts.push({ x, y });
  }
  return pts;
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const cx = CONFIG.worldW / 2;
  const cy = CONFIG.worldH / 2;
  const pond = { x: cx + 420, y: cy - 320, r: 150 };
  const spawn = { x: cx - 120, y: cy + 60 };
  const avoid = [pond, { x: spawn.x, y: spawn.y, r: 130 }];

  const trees = scatter(rng, 64, 90, avoid, 74).map((p) => ({
    ...p, kind: rng.pick(['pine', 'pine', 'oak', 'birch']), hp: CONFIG.treeHits,
    maxHp: CONFIG.treeHits, sway: rng.range(0, Math.PI * 2),
  }));
  const rocks = scatter(rng, 26, 90, avoid, 90).map((p) => ({
    ...p, kind: rng.pick(['granite', 'granite', 'flint']), hp: CONFIG.rockHits,
    maxHp: CONFIG.rockHits, size: rng.range(15, 26),
  }));
  const bushes = scatter(rng, 22, 90, avoid, 80).map((p) => ({
    ...p, hp: CONFIG.bushHits, maxHp: CONFIG.bushHits, berries: CONFIG.berryPerBush,
  }));
  const grass = scatter(rng, 90, 70, avoid, 46).map((p) => ({
    ...p, hp: CONFIG.grassHits, maxHp: CONFIG.grassHits,
  }));
  const flowers = scatter(rng, 46, 70, avoid, 60).map((p) => ({
    ...p, color: rng.pick(['#e86a8a', '#f2c14e', '#c9a7eb', '#f6f0dc']),
  }));
  // A few clearings of soft ground where a campfire feels at home.
  const clearings = scatter(rng, 5, 200, avoid, 420).map((p) => ({ ...p, r: rng.range(90, 140) }));
  return { seed, trees, rocks, bushes, grass, flowers, pond, spawn, clearings };
}

export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (list, type) => {
    for (const n of list) {
      if (n.hp <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = { node: n, type, dist: d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  consider(world.grass, 'grass');
  return best;
}

export function inPond(world, x, y) {
  return Math.hypot(x - world.pond.x, y - world.pond.y) < world.pond.r - 6;
}

export function onShore(x, y) {
  const m = 46;
  return x < m || y < m || x > CONFIG.worldW - m || y > CONFIG.worldH - m;
}
