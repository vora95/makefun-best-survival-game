// Emberfall — the game loop and the state machine. Wires the modules
// together: world, player, wolves, crafting, rendering, input and sound.
// ?seed=N picks the island; ?shot=cover|dusk|night|fight stages a fixed
// scene for screenshots and sets window.__shotReady when drawn.
import { CONFIG } from './config.js';
import { hashSeed } from './random.js';
import { generateWorld, nearestNode, inPond } from './world.js';
import { createPlayer, updatePlayer, eatBerry, hurtPlayer, addItem, countItems } from './player.js';
import { createWolves, spawnNightWolves, updateWolves, wolvesFleeAtDawn, hitWolves } from './wolves.js';
import { createStructures, craft, cookAtFire, updateStructures } from './craft.js';
import { prerenderTerrain, renderFrame, skyState } from './render.js';
import { createInput, consumePressed } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedText = params.get('seed') ?? 'emberfall-1';
const seed = /^\d+$/.test(seedText) ? Number(seedText) : hashSeed(seedText);
const shotName = params.get('shot');
const shotMode = shotName !== null;

const audio = createAudio();
const input = createInput(canvas);

const world = generateWorld(seed);
const game = {
  seed,
  world,
  terrain: prerenderTerrain(world),
  player: createPlayer(world.spawn),
  wolves: createWolves(),
  structures: createStructures(),
  cam: { x: 0, y: 0 },
  day: 1,
  dayT: 0.12,
  nightsSurvived: 0,
  rain: false,
  messages: [],
  objective: 'Day 1 — gather wood, stone and berries. Build a campfire before dark.',
  state: shotMode ? 'play' : 'title',
  target: null,
  time: 0,
  wasNight: false,
  nightAnnounced: false,
};

if (shotMode) {
  stageShot(game, shotName, seed);
  game.terrain = prerenderTerrain(game.world);
}

function say(text, good = true) {
  game.messages.push({ text, at: game.time, good });
  if (game.messages.length > 4) game.messages.shift();
}

function updateCamera() {
  const p = game.player;
  const cx = Math.max(0, Math.min(CONFIG.worldW - CONFIG.viewW, p.x - CONFIG.viewW / 2));
  const cy = Math.max(0, Math.min(CONFIG.worldH - CONFIG.viewH, p.y - CONFIG.viewH / 2));
  game.cam.x += (cx - game.cam.x) * 0.12;
  game.cam.y += (cy - game.cam.y) * 0.12;
}

function doGatherOrStrike() {
  const p = game.player;
  if (p.swingCd > 0) return;
  p.swingCd = CONFIG.attackCooldown;
  p.swing = 0.3;
  // Face the click.
  const click = input.click;
  const wx = click ? click.x + game.cam.x : p.x + p.face * 60;
  const wy = click ? click.y + game.cam.y : p.y;
  p.face = wx >= p.x ? 1 : -1;
  const arcDir = Math.atan2(wy - p.y, wx - p.x);
  // Wolves first: a swing that meets fur is a fight, not a harvest.
  const hits = hitWolves(game.wolves, p.x, p.y, CONFIG.attackRange, arcDir, CONFIG.axeDamage);
  if (hits > 0) {
    audio.chop();
    say(`Your hatchet finds fur — ${CONFIG.axeDamage} damage`);
    return;
  }
  // Otherwise harvest the nearest node in reach, toward the click.
  const target = nearestNode(game.world, p.x, p.y, CONFIG.gatherRange);
  if (!target) {
    say('Nothing to gather here — walk to a tree, rock, bush or tall grass.', false);
    return;
  }
  const { node, type } = target;
  node.hp -= 1;
  audio.chop();
  if (node.hp > 0) { say(`${type === 'tree' ? 'Chop' : type === 'rock' ? 'Chip' : type === 'bush' ? 'Pick' : 'Cut'}… (${node.hp} left)`); return; }
  if (type === 'tree') { addItem(p, 'wood', CONFIG.woodPerTree); say(`+${CONFIG.woodPerTree} Wood — the tree comes down`); }
  if (type === 'rock') { addItem(p, 'stone', CONFIG.stonePerRock); say(`+${CONFIG.stonePerRock} Stone — good, solid rock`); }
  if (type === 'bush') { addItem(p, 'berry', CONFIG.berryPerBush); say(`+${CONFIG.berryPerBush} Berry — sweet, and they keep`); }
  if (type === 'grass') { addItem(p, 'fiber', CONFIG.fiberPerGrass); say(`+${CONFIG.fiberPerGrass} Fiber — strong enough to lash with`); }
  audio.pickup();
}

function tryCraft(kind) {
  const res = craft(game.player, game.structures, kind);
  if (!res.ok) { say(`Cannot build: ${res.why}`, false); return; }
  audio.craft();
  if (res.built === 'campfire') { say('Campfire built — the night will fear this light'); audio.fireStart(); audio.startFireLoop(); }
  if (res.built === 'shelter') say('Shelter raised — rest near it to mend wounds');
  if (res.built === 'torch') say('Torch lit — a ring of light that walks with you');
}

function update(dt) {
  const p = game.player;
  const sky = skyState(game.dayT);
  const isNight = sky.phase === 'night';

  // Day cycle.
  if (game.state === 'play') {
    game.dayT += dt / CONFIG.dayLength;
    if (game.dayT >= 1) {
      game.dayT -= 1;
      game.day += 1;
      game.rain = Math.random() < CONFIG.rainChance;
      game.objective = `Day ${game.day} — the island provides. Gather, build, be ready for dark.`;
      if (game.day > 1) say(`Day ${game.day} dawns — you made it through the night`);
    }
    // Night falls: the wolves arrive, once per night.
    if (isNight && !game.nightAnnounced) {
      game.nightAnnounced = true;
      const n = spawnNightWolves(game.wolves, game.day, p, game.seed);
      say(`Night falls — ${n} gloomwolves slip from the trees`, false);
      audio.howl();
    }
    if (!isNight) {
      if (game.nightAnnounced && game.wolves.length > 0) {
        game.nightsSurvived += 1;
        wolvesFleeAtDawn(game.wolves);
        say(`Dawn — the wolves melt away. Nights survived: ${game.nightsSurvived}`);
        if (game.nightsSurvived >= CONFIG.goalNights && game.state === 'play') {
          game.state = 'won';
          audio.win();
        }
      }
      game.nightAnnounced = false;
    }
    game.wasNight = isNight;
  }

  // One-shot keys.
  if (consumePressed(input, 'Enter') && game.state === 'title') { game.state = 'play'; audio.unlock(); }
  if (consumePressed(input, 'KeyR') && (game.state === 'over' || game.state === 'won')) restart();
  if (consumePressed(input, 'KeyM')) { const m = audio.toggleMute(); audio.setMuted(m); say(m ? 'Sound off' : 'Sound on'); }
  // Click (or tap) on the title screen starts the game.
  if (input.click && game.state === 'title') {
    audio.unlock();
    game.state = 'play';
    input.click = null;
  }
  if (game.state !== 'play') return;

  if (consumePressed(input, 'KeyE')) {
    const ate = eatBerry(p);
    if (ate) { audio.eat(); say(`Ate a ${ate} — hunger eases`); }
    else say('Nothing to eat — pick berries from the bushes', false);
  }
  if (consumePressed(input, 'KeyF') || consumePressed(input, 'Digit1')) tryCraft('campfire');
  if (consumePressed(input, 'KeyB') || consumePressed(input, 'Digit2')) tryCraft('shelter');
  if (consumePressed(input, 'Digit3')) tryCraft('torch');
  if (consumePressed(input, 'KeyC')) {
    const res = cookAtFire(p, game.structures);
    if (res.ok) { audio.craft(); say(`Roasted ${res.n} berr${res.n > 1 ? 'ies' : 'y'} at the fire`); }
    else say(`Cannot cook: ${res.why}`, false);
  }

  // Click: gather or strike.
  if (input.click) {
    audio.unlock();
    if (game.state === 'title') game.state = 'play';
    else doGatherOrStrike();
    input.click = null;
  }

  updatePlayer(p, input, game.world, game.structures, dt, isNight, game.rain);
  updateStructures(game.structures, dt);
  updateWolves(game.wolves, p, game.structures, dt, isNight,
    (w, dmg) => {
      const dead = hurtPlayer(p, dmg);
      audio.hurt();
      say(`${w.name} bites — ${dmg} damage!`, false);
      if (dead) { game.state = 'over'; audio.lose(); }
    },
    (dead) => {
      addItem(p, 'fiber', 2);
      audio.wolfDie();
      say(`${dead.name} falls — +2 Fiber hide`);
    });
  game.target = nearestNode(game.world, p.x, p.y, CONFIG.gatherRange);
  updateCamera();
}

function restart() {
  const w = generateWorld(game.seed + game.day * 31);
  game.world = w;
  game.terrain = prerenderTerrain(w);
  game.player = createPlayer(w.spawn);
  game.wolves = createWolves();
  game.structures = createStructures();
  game.day = 1; game.dayT = 0.12; game.nightsSurvived = 0;
  game.messages = [];
  game.objective = 'Day 1 — gather wood, stone and berries. Build a campfire before dark.';
  game.state = 'play';
  game.nightAnnounced = false;
}

// Fixed-step loop; render every frame.
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  game.time += dt;
  acc += dt;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  renderFrame(ctx, game, game.time);
  frames++;
  if (shotMode && frames === 3) window.__shotReady = true;
  if (!shotMode && frames === 3) window.__gameReady = true;
}
requestAnimationFrame(frame);

// A tiny handle for the playtest script and for curious players.
window.__emberfall = {
  game,
  state: () => ({ state: game.state, day: game.day, hp: Math.round(game.player.hp), hunger: Math.round(game.player.hunger), inv: { ...game.player.inv }, wolves: game.wolves.length, items: countItems(game.player) }),
};
