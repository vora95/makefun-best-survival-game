// Emberfall — deterministic screenshot staging. Each shot is a fixed scene
// built from the same seed, so the screenshots are real renders of the
// game's own code, in a state a player can actually reach.
import { CONFIG } from './config.js';
import { generateWorld } from './world.js';

function baseGame(seed) {
  const world = generateWorld(seed);
  return { world };
}

// Find a tree / rock / bush near a point, for staging the gatherer.
function near(world, list, x, y) {
  let best = null; let bd = 1e9;
  for (const n of world[list]) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

export function stageShot(game, name, seed) {
  const { world } = baseGame(seed);
  game.world = world;
  game.seed = seed;
  game.structures = [];
  game.wolves = [];
  game.messages = [];
  game.day = 1;
  game.nightsSurvived = 0;
  game.rain = false;
  const p = game.player;
  p.hp = 100; p.hunger = 100;
  p.inv = { wood: 0, stone: 0, fiber: 0, berry: 0, cooked: 0, torch: 0 };
  p.hasTorch = false; p.swing = 0; p.hurtFlash = 0;

  const sx = world.spawn.x, sy = world.spawn.y;
  if (name === 'cover') {
    // Bright day: fire and shelter already built, the survivor mid-chop,
    // a full pack, and a gloomwolf watching from the treeline.
    game.dayT = 0.22; game.day = 1;
    p.x = sx; p.y = sy;
    p.inv = { wood: 7, stone: 4, fiber: 5, berry: 6, cooked: 2, torch: 1 };
    p.hasTorch = true;
    game.structures.push({ type: 'campfire', x: sx + 150, y: sy - 40, lit: true, age: 12 });
    game.structures.push({ type: 'shelter', x: sx - 210, y: sy + 90, lit: false, age: 30 });
    const tree = near(world, 'trees', sx + 60, sy);
    if (tree) { tree.hp = 2; p.x = tree.x - 52; p.y = tree.y + 26; p.swing = 0.22; p.face = 1; }
    game.wolves.push({ x: sx + 430, y: sy - 150, hp: 30, maxHp: 30, biteCd: 0, lunge: 0, howl: 0, name: 'Gloomwolf', phase: 1.2 });
    game.objective = 'Day 1 — gather wood and stone, raise a campfire before dark.';
    game.messages.push({ text: '+3 Wood — the axe bites clean', at: 0, good: true });
    game.messages.push({ text: 'Campfire built — the night will fear this light', at: 0, good: true });
  } else if (name === 'dusk') {
    // Golden dusk: the survivor hauls wood home past the berry bushes.
    game.dayT = 0.72; game.day = 1;
    p.x = sx + 40; p.y = sy + 30;
    p.inv = { wood: 12, stone: 6, fiber: 7, berry: 9, cooked: 0, torch: 0 };
    game.structures.push({ type: 'campfire', x: sx + 170, y: sy - 60, lit: true, age: 4 });
    const bush = near(world, 'bushes', sx - 120, sy + 40);
    if (bush) { bush.berries = 3; }
    const rock = near(world, 'rocks', sx + 260, sy + 60);
    if (rock) { rock.hp = 2; }
    game.objective = 'Dusk — the sun is going. Get to the fire.';
    game.messages.push({ text: '+3 Berry — sweet, and they keep', at: 0, good: true });
  } else if (name === 'night') {
    // Deep night: the fire is the whole world, and three wolves close in.
    game.dayT = 0.9; game.day = 2; game.nightsSurvived = 1;
    p.x = sx; p.y = sy;
    p.inv = { wood: 4, stone: 2, fiber: 3, berry: 2, cooked: 3, torch: 1 };
    p.hasTorch = true;
    p.hunger = 64;
    game.structures.push({ type: 'campfire', x: sx + 90, y: sy - 30, lit: true, age: 40 });
    game.structures.push({ type: 'shelter', x: sx - 190, y: sy + 80, lit: false, age: 90 });
    const spots = [[430, -120], [-380, -180], [300, 220]];
    spots.forEach(([dx, dy], i) => {
      game.wolves.push({ x: sx + dx, y: sy + dy, hp: 30, maxHp: 30, biteCd: 0, lunge: 0, howl: 0, name: 'Gloomwolf', phase: i * 2.1 });
    });
    game.objective = 'Night 2 — hold the fire. The wolves are hungry too.';
    game.messages.push({ text: 'Night falls — something howls beyond the trees', at: 0, good: false });
  } else if (name === 'fight') {
    // The fight: a wolf lunges at the fire's edge, the hatchet is mid-swing.
    game.dayT = 0.94; game.day = 2; game.nightsSurvived = 1;
    p.x = sx; p.y = sy;
    p.hp = 62; p.hunger = 48;
    p.inv = { wood: 3, stone: 1, fiber: 6, berry: 1, cooked: 1, torch: 1 };
    p.hasTorch = true;
    p.swing = 0.22; p.face = 1;
    game.structures.push({ type: 'campfire', x: sx - 120, y: sy - 50, lit: true, age: 55 });
    game.structures.push({ type: 'shelter', x: sx - 260, y: sy + 100, lit: false, age: 120 });
    game.wolves.push({ x: sx + 58, y: sy - 6, hp: 18, maxHp: 30, biteCd: 0.4, lunge: 0.25, howl: 0, name: 'Nightfang', phase: 0.4 });
    game.wolves.push({ x: sx + 320, y: sy + 140, hp: 30, maxHp: 30, biteCd: 0, lunge: 0, howl: 0, name: 'Ashwolf', phase: 3.1 });
    game.objective = 'Fight! Drive the wolves back — or run for the fire.';
    game.messages.push({ text: 'Nightfang bites — 9 damage!', at: 0, good: false });
    game.messages.push({ text: 'Your hatchet finds fur — 12 damage', at: 0, good: true });
  }
  // Rebuild the terrain for the staged world and recenter the camera.
  // Night shots already have their wolves: mark the night announced so the
  // loop does not spawn a second pack on the first frame.
  if (name === 'night' || name === 'fight') game.nightAnnounced = true;
  game.terrain = null;
  // Snap the camera straight onto the survivor: the shot is taken a few
  // frames in, long before the camera's lerp would settle.
  game.cam = {
    x: Math.max(0, Math.min(CONFIG.worldW - CONFIG.viewW, p.x - CONFIG.viewW / 2)),
    y: Math.max(0, Math.min(CONFIG.worldH - CONFIG.viewH, p.y - CONFIG.viewH / 2)),
  };
  // The page's key hint sits below the canvas and would be cut off mid-line
  // in a 1280x480 shot: hide it while staging.
  if (typeof document !== 'undefined') {
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none';
  }
  return game;
}

export const SHOT_NAMES = ['cover', 'dusk', 'night', 'fight'];
