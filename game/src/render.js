// Emberfall — everything the eye sees: the island, the light of the hour,
// the survivor, the wolves, the fire, and a HUD in the same hand-drawn art.
import { CONFIG, ITEM_DEFS, RECIPES } from './config.js';
import { onShore } from './world.js';

const TAU = Math.PI * 2;

// --- terrain, pre-rendered once per world onto an offscreen canvas -------
export function prerenderTerrain(world) {
  const c = document.createElement('canvas');
  c.width = CONFIG.worldW; c.height = CONFIG.worldH;
  const g = c.getContext('2d');
  // Meadow base with soft mottling.
  g.fillStyle = '#5d7a3a'; g.fillRect(0, 0, c.width, c.height);
  const rng = { s: 1234567, next() { this.s = (this.s * 1103515245 + 12345) & 0x7fffffff; return this.s / 0x7fffffff; } };
  for (let i = 0; i < 900; i++) {
    const x = rng.next() * c.width, y = rng.next() * c.height, r = 14 + rng.next() * 42;
    g.fillStyle = rng.next() < 0.5 ? 'rgba(70,96,44,0.35)' : 'rgba(126,150,74,0.30)';
    g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, TAU); g.fill();
  }
  // Sandy shore ring, then the water beyond it.
  g.strokeStyle = '#d9c184'; g.lineWidth = 46; g.strokeRect(23, 23, c.width - 46, c.height - 46);
  g.strokeStyle = '#3f6d8e'; g.lineWidth = 26; g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; g.strokeRect(50, 50, c.width - 100, c.height - 100);
  // Soft clearings.
  for (const cl of world.clearings) {
    g.fillStyle = 'rgba(150,128,74,0.30)';
    g.beginPath(); g.ellipse(cl.x, cl.y, cl.r, cl.r * 0.7, 0, 0, TAU); g.fill();
  }
  // The pond, with a pale rim and a glint.
  const p = world.pond;
  g.fillStyle = '#7fb2c9'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
  g.fillStyle = '#4a7d99'; g.beginPath(); g.arc(p.x, p.y, p.r - 14, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(p.x - 30, p.y - 34, 52, 12, -0.4, 0, TAU); g.stroke();
  // Flowers.
  for (const f of world.flowers) {
    g.fillStyle = f.color;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      g.beginPath(); g.arc(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4, 3, 0, TAU); g.fill();
    }
    g.fillStyle = '#f7e9a0'; g.beginPath(); g.arc(f.x, f.y, 2.5, 0, TAU); g.fill();
  }
  // Grass tufts.
  g.strokeStyle = '#476b2e'; g.lineWidth = 2;
  for (const gr of world.grass) {
    if (gr.hp <= 0) continue;
    for (let k = -1; k <= 1; k++) {
      g.beginPath(); g.moveTo(gr.x + k * 4, gr.y + 4);
      g.lineTo(gr.x + k * 6, gr.y - 7 - Math.abs(k)); g.stroke();
    }
  }
  return c;
}

// --- sky light for a moment in the day cycle -----------------------------
export function skyState(t) {
  // t: 0..1 through the day. Returns daylight 0..1 and a tint.
  const dayEnd = CONFIG.dayFraction;
  const duskEnd = CONFIG.dayFraction + CONFIG.duskFraction;
  if (t < dayEnd) return { light: 1, tint: '#fff3c4', phase: 'day' };
  if (t < duskEnd) {
    const k = (t - dayEnd) / CONFIG.duskFraction;
    return { light: 1 - k * 0.45, tint: '#ff9a4d', phase: 'dusk' };
  }
  const k = (t - duskEnd) / (1 - duskEnd);
  return { light: 0.34 - Math.sin(k * Math.PI) * 0.08, tint: '#5a76b8', phase: 'night' };
}

function drawTree(g, t, sway) {
  const lean = Math.sin(sway) * 2;
  if (t.kind === 'pine') {
    g.fillStyle = '#4a3520'; g.fillRect(t.x - 3, t.y - 8, 6, 22);
    g.fillStyle = '#2f5d2a';
    for (let i = 0; i < 3; i++) {
      const w = 30 - i * 8, y = t.y - 12 - i * 16;
      g.beginPath(); g.moveTo(t.x + lean - w / 2, y + 14); g.lineTo(t.x + lean, y - 12); g.lineTo(t.x + lean + w / 2, y + 14); g.closePath(); g.fill();
    }
    if (t.hp < t.maxHp) { g.fillStyle = '#e8c85a'; g.font = 'bold 13px sans-serif'; g.fillText('×' + (t.maxHp - t.hp), t.x + 14, t.y - 26); }
  } else {
    g.fillStyle = '#5d4126'; g.fillRect(t.x - 4, t.y - 6, 8, 24);
    g.fillStyle = t.kind === 'birch' ? '#7fae4e' : '#4f7a33';
    g.beginPath(); g.arc(t.x + lean, t.y - 22, 22, 0, TAU); g.fill();
    g.fillStyle = t.kind === 'birch' ? '#a8c86a' : '#639144';
    g.beginPath(); g.arc(t.x + lean - 10, t.y - 30, 13, 0, TAU); g.fill();
    g.beginPath(); g.arc(t.x + lean + 11, t.y - 28, 11, 0, TAU); g.fill();
  }
  if (t.hp < t.maxHp) {
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(t.x - 14, t.y - 46, 28, 5);
    g.fillStyle = '#ffb347'; g.fillRect(t.x - 14, t.y - 46, 28 * (t.hp / t.maxHp), 5);
  }
}

function drawRock(g, r) {
  g.fillStyle = r.kind === 'flint' ? '#6e6a72' : '#8b8f96';
  g.beginPath(); g.ellipse(r.x, r.y, r.size, r.size * 0.72, 0.3, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.ellipse(r.x - r.size * 0.25, r.y - r.size * 0.3, r.size * 0.4, r.size * 0.22, 0.3, 0, TAU); g.fill();
  if (r.hp < r.maxHp) {
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(r.x - 14, r.y - r.size - 10, 28, 5);
    g.fillStyle = '#ffb347'; g.fillRect(r.x - 14, r.y - r.size - 10, 28 * (r.hp / r.maxHp), 5);
  }
}

function drawBush(g, b) {
  g.fillStyle = '#3d6b2f';
  g.beginPath(); g.arc(b.x - 10, b.y, 12, 0, TAU); g.fill();
  g.beginPath(); g.arc(b.x + 10, b.y, 12, 0, TAU); g.fill();
  g.beginPath(); g.arc(b.x, b.y - 8, 13, 0, TAU); g.fill();
  g.fillStyle = '#d84a6e';
  for (let i = 0; i < b.berries; i++) {
    const a = (i / 3) * TAU + 0.5;
    g.beginPath(); g.arc(b.x + Math.cos(a) * 10, b.y - 4 + Math.sin(a) * 7, 3.4, 0, TAU); g.fill();
  }
  if (b.hp < b.maxHp) {
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(b.x - 14, b.y - 28, 28, 5);
    g.fillStyle = '#ffb347'; g.fillRect(b.x - 14, b.y - 28, 28 * (b.hp / b.maxHp), 5);
  }
}

function drawCampfire(g, s, time) {
  // Stone ring.
  g.fillStyle = '#7d7a72';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    g.beginPath(); g.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 12, 6, 0, TAU); g.fill();
  }
  // Logs.
  g.strokeStyle = '#5d4126'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(s.x - 12, s.y + 4); g.lineTo(s.x + 12, s.y - 2); g.stroke();
  g.beginPath(); g.moveTo(s.x + 12, s.y + 4); g.lineTo(s.x - 12, s.y - 2); g.stroke();
  // Flame, flickering.
  const f = 1 + Math.sin(time * 9 + s.x) * 0.12 + Math.sin(time * 23) * 0.06;
  g.fillStyle = '#e07b39';
  g.beginPath(); g.ellipse(s.x, s.y - 12, 11 * f, 18 * f, 0, 0, TAU); g.fill();
  g.fillStyle = '#f2c14e';
  g.beginPath(); g.ellipse(s.x, s.y - 8, 6.5 * f, 11 * f, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff3c4';
  g.beginPath(); g.ellipse(s.x, s.y - 5, 3 * f, 6 * f, 0, 0, TAU); g.fill();
}

function drawShelter(g, s) {
  g.fillStyle = '#6b4a2a';
  g.beginPath(); g.moveTo(s.x - 46, s.y + 14); g.lineTo(s.x - 34, s.y - 34); g.lineTo(s.x + 40, s.y - 30); g.lineTo(s.x + 48, s.y + 14); g.closePath(); g.fill();
  g.strokeStyle = '#4a3520'; g.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const x0 = s.x - 40 + i * 20;
    g.beginPath(); g.moveTo(x0, s.y + 12); g.lineTo(x0 + 8, s.y - 30); g.stroke();
  }
  g.fillStyle = '#3d6b2f';
  g.beginPath(); g.moveTo(s.x - 46, s.y + 14); g.lineTo(s.x - 34, s.y - 34); g.lineTo(s.x - 18, s.y - 32); g.lineTo(s.x - 30, s.y + 14); g.closePath(); g.fill();
}

function drawPlayer(g, p, time) {
  const bob = Math.sin(p.steps) * 1.5;
  const x = p.x, y = p.y + bob * 0.4;
  // Shadow.
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(x, y + 16, 15, 5, 0, 0, TAU); g.fill();
  // Legs.
  g.fillStyle = '#3a2f22';
  g.fillRect(x - 7, y + 6, 5, 10); g.fillRect(x + 2, y + 6, 5, 10);
  // Cloak (ember-orange, the survivor's mark).
  g.fillStyle = p.hurtFlash > 0 ? '#ff6b5e' : '#c65a1e';
  g.beginPath(); g.moveTo(x - 13, y + 8); g.lineTo(x - 10, y - 12); g.lineTo(x + 10, y - 12); g.lineTo(x + 13, y + 8); g.closePath(); g.fill();
  // Head + hood.
  g.fillStyle = '#e8b98a'; g.beginPath(); g.arc(x, y - 18, 9, 0, TAU); g.fill();
  g.fillStyle = '#8a4a1a';
  g.beginPath(); g.arc(x, y - 20, 10, Math.PI, 0); g.fill();
  // Hatchet, swinging when gathering or fighting.
  const sw = p.swing > 0 ? Math.sin((1 - p.swing / 0.3) * Math.PI) * -1.4 : 0.25;
  const hx = x + p.face * 14, hy = y - 6;
  g.save(); g.translate(hx, hy); g.rotate(p.face * sw);
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(p.face * 12, -12); g.stroke();
  g.fillStyle = '#c8ccd2';
  g.beginPath(); g.moveTo(p.face * 12, -18); g.lineTo(p.face * 20, -10); g.lineTo(p.face * 12, -6); g.closePath(); g.fill();
  g.restore();
  // Torch glow handled by the light pass; the torch itself:
  if (p.hasTorch) {
    g.fillStyle = '#ffb347';
    g.beginPath(); g.arc(x - p.face * 14, y - 12, 4, 0, TAU); g.fill();
  }
}

function drawWolf(g, w, time) {
  const x = w.x, y = w.y + Math.sin(time * 6 + w.phase) * 1.5;
  const dir = w.x < 0 ? 1 : 1;
  void dir;
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.ellipse(x, y + 12, 17, 5, 0, 0, TAU); g.fill();
  // Body, low and lean.
  g.fillStyle = '#4a4a55';
  g.beginPath(); g.ellipse(x, y, 20, 11, 0, 0, TAU); g.fill();
  // Head, toward the player (wolves always face their prey: left here is fine, the snout reads).
  const hx = x - 20, hy = y - 8;
  g.beginPath(); g.arc(hx, hy, 9, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(hx - 6, hy - 7); g.lineTo(hx - 9, hy - 16); g.lineTo(hx - 1, hy - 9); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(hx + 2, hy - 8); g.lineTo(hx + 1, hy - 17); g.lineTo(hx + 8, hy - 8); g.closePath(); g.fill();
  // Snout + glowing eyes.
  g.fillStyle = '#33333c';
  g.beginPath(); g.ellipse(hx - 8, hy + 2, 6, 4, 0, 0, TAU); g.fill();
  g.fillStyle = '#ff5340';
  g.beginPath(); g.arc(hx - 3, hy - 2, 2.2, 0, TAU); g.fill();
  g.beginPath(); g.arc(hx + 3, hy - 2, 2.2, 0, TAU); g.fill();
  // Tail, raised when lunging.
  g.strokeStyle = '#4a4a55'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(x + 19, y - 2); g.lineTo(x + 30, y - (w.lunge > 0 ? 14 : 6)); g.stroke();
  // Legs.
  g.strokeStyle = '#3a3a44'; g.lineWidth = 3.5;
  const run = Math.sin(time * 14 + w.phase) * 4;
  g.beginPath(); g.moveTo(x - 12, y + 8); g.lineTo(x - 12 + run, y + 16); g.stroke();
  g.beginPath(); g.moveTo(x + 12, y + 8); g.lineTo(x + 12 - run, y + 16); g.stroke();
  if (w.hp < w.maxHp) {
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(w.x - 16, w.y - 30, 32, 5);
    g.fillStyle = '#ff5340'; g.fillRect(w.x - 16, w.y - 30, 32 * (w.hp / w.maxHp), 5);
  }
}

function drawTargetRing(g, target, time) {
  if (!target) return;
  const pulse = 1 + Math.sin(time * 5) * 0.08;
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2;
  g.beginPath(); g.arc(target.node.x, target.node.y, 30 * pulse, 0, TAU); g.stroke();
  g.fillStyle = '#fff';
  g.font = 'bold 12px sans-serif'; g.textAlign = 'center';
  const label = { tree: 'CHOP — click', rock: 'MINE — click', bush: 'PICK — click', grass: 'CUT — click' }[target.type];
  g.fillText(label, target.node.x, target.node.y - 34);
  g.textAlign = 'left';
}

// --- the whole frame ------------------------------------------------------
export function renderFrame(ctx, game, time) {
  const { world, player, wolves, structures, terrain, cam, dayT, day, messages, rain, state } = game;
  const sky = skyState(dayT);
  const g = ctx;
  g.clearRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  g.save();
  g.translate(-cam.x, -cam.y);
  g.drawImage(terrain, 0, 0);
  // Pond ripple.
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(world.pond.x, world.pond.y, 60 + Math.sin(time * 1.4) * 8, 26, 0, 0, TAU); g.stroke();
  // World objects, back to front.
  const drawables = [];
  for (const t of world.trees) if (t.hp > 0) drawables.push({ y: t.y, fn: () => drawTree(g, t, time + t.sway) });
  for (const r of world.rocks) if (r.hp > 0) drawables.push({ y: r.y, fn: () => drawRock(g, r) });
  for (const b of world.bushes) if (b.hp > 0) drawables.push({ y: b.y, fn: () => drawBush(g, b) });
  for (const s of structures) drawables.push({ y: s.y, fn: () => (s.type === 'campfire' ? drawCampfire(g, s, time) : drawShelter(g, s)) });
  for (const w of wolves) drawables.push({ y: w.y, fn: () => drawWolf(g, w, time) });
  drawables.push({ y: player.y, fn: () => drawPlayer(g, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawTargetRing(g, game.target, time);
  // Rain.
  if (rain) {
    g.strokeStyle = 'rgba(180,200,220,0.5)'; g.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      const rx = ((i * 173 + time * 420) % (CONFIG.viewW + 40)) + cam.x - 20;
      const ry = ((i * 97 + time * 620) % (CONFIG.viewH + 40)) + cam.y - 20;
      g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 4, ry + 14); g.stroke();
    }
  }
  g.restore();

  // --- light: the day's tint, then night darkness cut by firelight -------
  // The darkness lives on its own offscreen canvas: punching light-holes
  // into it must never erase the game drawn underneath.
  if (sky.phase === 'day') {
    g.fillStyle = 'rgba(255,243,196,0.05)';
    g.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  } else {
    if (!renderFrame._light) {
      renderFrame._light = document.createElement('canvas');
      renderFrame._light.width = CONFIG.viewW;
      renderFrame._light.height = CONFIG.viewH;
    }
    const lg = renderFrame._light.getContext('2d');
    lg.clearRect(0, 0, CONFIG.viewW, CONFIG.viewH);
    lg.globalCompositeOperation = 'source-over';
    lg.fillStyle = sky.phase === 'dusk' ? 'rgba(255,120,60,0.10)' : 'rgba(8,12,34,0.46)';
    lg.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
    const lights = [];
    for (const s of structures) if (s.type === 'campfire') lights.push({ x: s.x - cam.x, y: s.y - cam.y, r: 200 });
    if (player.hasTorch) lights.push({ x: player.x - cam.x, y: player.y - cam.y, r: 130 });
    if (lights.length) {
      lg.globalCompositeOperation = 'destination-out';
      for (const l of lights) {
        const grad = lg.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r);
        grad.addColorStop(0, 'rgba(0,0,0,0.96)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        lg.fillStyle = grad;
        lg.beginPath(); lg.arc(l.x, l.y, l.r, 0, TAU); lg.fill();
      }
      lg.globalCompositeOperation = 'source-over';
    }
    g.drawImage(renderFrame._light, 0, 0);
    // Warm tint inside the light.
    if (lights.length) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        const grad = g.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r);
        grad.addColorStop(0, 'rgba(255,170,60,0.10)');
        grad.addColorStop(1, 'rgba(255,170,60,0)');
        g.fillStyle = grad;
        g.beginPath(); g.arc(l.x, l.y, l.r, 0, TAU); g.fill();
      }
      g.restore();
    }
  }
  // Vignette.
  const vg = g.createRadialGradient(640, 240, 260, 640, 240, 720);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = vg; g.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);

  drawHud(g, game, sky, time);
  if (state === 'title') drawTitle(g, game, time);
  if (state === 'over') drawGameOver(g, game, time);
  if (state === 'won') drawWon(g, game, time);
}

function bar(g, x, y, w, h, frac, fill, label, text) {
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#2a2118'; g.fillRect(x, y, w, h);
  g.fillStyle = fill; g.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'left';
  g.fillText(label, x + 6, y + h - 4);
  if (text) { g.textAlign = 'right'; g.fillText(text, x + w - 6, y + h - 4); g.textAlign = 'left'; }
}

function drawHud(g, game, sky, time) {
  const { player, day, dayT, wolves } = game;
  // Top-left: the survivor's vitals.
  g.fillStyle = 'rgba(12,14,10,0.62)';
  g.beginPath(); g.roundRect(10, 10, 330, 92, 10); g.fill();
  g.fillStyle = '#f2e6c8'; g.font = 'bold 15px sans-serif';
  g.fillText('EMBERFALL', 22, 32);
  g.font = '12px sans-serif'; g.fillStyle = '#c9b98f';
  g.fillText('Survive the Long Night', 118, 32);
  bar(g, 22, 42, 200, 15, player.hp / player.maxHp, player.hp < 30 ? '#e0392f' : '#7ec850', 'HEALTH', `${Math.ceil(player.hp)}`);
  bar(g, 22, 62, 200, 15, player.hunger / player.maxHunger, player.hunger < 30 ? '#e07b39' : '#e8a13c', 'HUNGER', `${Math.ceil(player.hunger)}`);
  g.fillStyle = '#c9b98f'; g.font = '12px sans-serif';
  g.fillText(`Day ${day}  ·  ${sky.phase.toUpperCase()}${game.rain ? '  ·  RAIN' : ''}`, 232, 54);
  // Day dial: sun / moon around a ring, hour beneath it.
  const cx = 296, cy = 66, r = 13;
  g.strokeStyle = '#c9b98f'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
  const ang = -Math.PI / 2 + dayT * TAU;
  const ox = cx + Math.cos(ang) * r, oy = cy + Math.sin(ang) * r;
  if (sky.phase === 'night') {
    g.fillStyle = '#e8ecf5'; g.beginPath(); g.arc(ox, oy, 6, 0, TAU); g.fill();
    g.fillStyle = '#8a94b8'; g.beginPath(); g.arc(ox - 2, oy - 1, 4.5, 0, TAU); g.fill();
  } else {
    g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(ox, oy, 7, 0, TAU); g.fill();
  }
  g.fillStyle = '#c9b98f'; g.font = '11px sans-serif'; g.textAlign = 'center';
  g.fillText(`${String(Math.floor(dayT * 24)).padStart(2, '0')}:00`, cx, 95);
  g.textAlign = 'left';

  // Top-right: nights survived + wolves near.
  g.fillStyle = 'rgba(12,14,10,0.62)';
  g.beginPath(); g.roundRect(1020, 10, 250, 64, 10); g.fill();
  g.fillStyle = '#f2e6c8'; g.font = 'bold 14px sans-serif';
  g.fillText(`Nights survived: ${game.nightsSurvived} / ${CONFIG.goalNights}`, 1034, 34);
  g.fillStyle = wolves.length ? '#ff8a7a' : '#9fc98a'; g.font = '12px sans-serif';
  g.fillText(wolves.length ? `⚠ ${wolves.length} gloomwolf${wolves.length > 1 ? 'ves' : ''} near` : 'The island is quiet… for now', 1034, 56);

  // Bottom: inventory hotbar + crafting.
  const items = ['wood', 'stone', 'fiber', 'berry', 'cooked', 'torch'];
  const bw = 62, gap = 8, total = items.length * (bw + gap) - gap;
  const x0 = (CONFIG.viewW - total) / 2, y0 = CONFIG.viewH - 58;
  g.fillStyle = 'rgba(12,14,10,0.62)';
  g.beginPath(); g.roundRect(x0 - 12, y0 - 26, total + 24, 84, 10); g.fill();
  g.fillStyle = '#c9b98f'; g.font = 'bold 11px sans-serif';
  g.fillText('INVENTORY — click a resource to gather it', x0, y0 - 8);
  items.forEach((item, i) => {
    const x = x0 + i * (bw + gap);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x, y0, bw, 40);
    g.strokeStyle = '#5a4a32'; g.lineWidth = 1.5; g.strokeRect(x, y0, bw, 40);
    g.fillStyle = ITEM_DEFS[item].color;
    g.beginPath(); g.arc(x + 14, y0 + 20, 8, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif';
    g.fillText(String(player.inv[item] ?? 0), x + 28, y0 + 25);
    g.fillStyle = '#c9b98f'; g.font = '10px sans-serif';
    g.fillText(ITEM_DEFS[item].label, x + 4, y0 + 52);
  });
  // Crafting strip.
  const recipes = Object.entries(RECIPES);
  g.fillStyle = '#c9b98f'; g.font = 'bold 11px sans-serif';
  g.fillText('CRAFT  [1] Campfire 5 wood + 3 stone    [2] Shelter 8 wood + 4 fiber    [3] Torch 2 wood + 1 fiber    [E] eat    [C] cook at fire', x0, y0 + 68);

  // Messages, newest last, fading.
  game.messages.forEach((m, i) => {
    const age = time - m.at;
    if (age > 5) return;
    g.globalAlpha = Math.max(0, 1 - (age - 3.5) / 1.5);
    g.fillStyle = m.good ? '#ffe9a8' : '#ff9a8a';
    g.font = 'bold 13px sans-serif';
    g.fillText(m.text, 22, 154 + i * 18);
    g.globalAlpha = 1;
  });
  // Objective line.
  g.fillStyle = 'rgba(12,14,10,0.62)';
  g.beginPath(); g.roundRect(10, 112, 470, 26, 8); g.fill();
  g.fillStyle = '#ffe9a8'; g.font = '13px sans-serif';
  g.fillText(game.objective, 22, 130);
}

function drawTitle(g, game, time) {
  g.fillStyle = 'rgba(6,8,14,0.55)'; g.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  g.textAlign = 'center';
  g.fillStyle = '#f2c14e'; g.font = 'bold 64px Georgia, serif';
  g.fillText('EMBERFALL', 640, 150);
  g.fillStyle = '#f2e6c8'; g.font = '22px Georgia, serif';
  g.fillText('Survive the Long Night', 640, 190);
  g.font = '15px sans-serif'; g.fillStyle = '#c9b98f';
  g.fillText('A castaway. An island. Three nights of gloomwolves.', 640, 224);
  g.fillText('Gather wood, stone and berries by day. Build fire and shelter.', 640, 248);
  g.fillText('When the moon rises, the wolves come — and hunger never sleeps.', 640, 272);
  const blink = 0.6 + Math.sin(time * 4) * 0.4;
  g.globalAlpha = blink;
  g.fillStyle = '#ffe9a8'; g.font = 'bold 18px sans-serif';
  g.fillText('Click anywhere, or press ENTER, to begin', 640, 330);
  g.globalAlpha = 1;
  g.textAlign = 'left';
}

function drawGameOver(g, game, time) {
  g.fillStyle = 'rgba(10,4,4,0.6)'; g.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  g.textAlign = 'center';
  g.fillStyle = '#ff6b5e'; g.font = 'bold 52px Georgia, serif';
  g.fillText('THE NIGHT TOOK YOU', 640, 190);
  g.fillStyle = '#f2e6c8'; g.font = '18px sans-serif';
  g.fillText(`You survived ${game.day - 1} day${game.day - 1 === 1 ? '' : 's'} and ${game.nightsSurvived} night${game.nightsSurvived === 1 ? '' : 's'} on the island.`, 640, 232);
  g.fillStyle = '#c9b98f'; g.font = '15px sans-serif';
  g.fillText('Press R to try again — the island is always waiting.', 640, 268);
  g.textAlign = 'left';
}

function drawWon(g, game, time) {
  g.fillStyle = 'rgba(6,14,8,0.55)'; g.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  g.textAlign = 'center';
  g.fillStyle = '#f2c14e'; g.font = 'bold 52px Georgia, serif';
  g.fillText('DAWN BREAKS — YOU LIVE', 640, 190);
  g.fillStyle = '#f2e6c8'; g.font = '18px sans-serif';
  g.fillText(`Three nights survived. The fire held, the shelter stood, and the wolves went hungry.`, 640, 232);
  g.fillStyle = '#c9b98f'; g.font = '15px sans-serif';
  g.fillText('Press R to play again — or keep gathering, the island is yours now.', 640, 268);
  g.textAlign = 'left';
}
