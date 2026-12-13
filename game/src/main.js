// Emberwick — The Sunken Bell Maze. Game state, the update loop, movement
// with wall sliding, warden hunting, pickups, damage and floor progression.
// Twelve procedural flooded floors; reach the stair (or, on the last floor,
// the Bell itself) before the wardens and the water finish you.

import { FLOORS, RELICS, TUNING, VIEW, WARDENS } from './config.js';
import { makeRng } from './random.js';
import { buildFloor, CELL } from './maze-gen.js';
import { findPath } from './pathfinding.js';
import { drawWorld } from './render.js';
import { drawHud, drawOverlay } from './hud.js';
import { attachInput, moveVector } from './input.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted, startAmbience } from './audio.js';

const params = new URLSearchParams(location.search);
const seedBase = params.get('seed') ?? 'emberwick';

const state = {
  mode: 'title',
  frozen: false,
  floorIndex: 0,
  floor: null,
  player: { x: 1.5, y: 1.5, faceX: 1, faceY: 0, hurt: 0, dashLeft: 0, dashCd: 0 },
  wardens: [],
  chalk: [],
  particles: [],
  floaters: [],
  held: new Set(),
  walkPath: null,
  elapsed: 0, steps: 0, totalTime: 0, totalSteps: 0,
  hearts: TUNING.maxHearts, maxHearts: TUNING.maxHearts,
  keysHeld: 0, gems: 0, flaresHeld: 1, oil: 0,
  score: 0, floorsCleared: 0, relicsFound: [],
  lightRadius: TUNING.lightRadius,
  flareGlow: 0,
  lastFloorTime: 0, lastFloorSteps: 0, lastFloorBonus: 0,
  stepAcc: 0, gemStreak: 0,
};

function loadFloor(index) {
  const spec = FLOORS[index];
  const rng = makeRng(`${seedBase}-floor-${index}`);
  state.floorIndex = index;
  state.floor = buildFloor(spec, index, rng);
  for (const relic of state.floor.relics) relic.name = RELICS[relic.slot];
  state.player.x = state.floor.start.x + 0.5;
  state.player.y = state.floor.start.y + 0.5;
  state.player.hurt = 0;
  state.walkPath = null;
  state.chalk = [];
  state.elapsed = 0;
  state.steps = 0;
  state.wardens = state.floor.wardenSpawns.map((spawn, i) => ({
    x: spawn.x + 0.5, y: spawn.y + 0.5,
    name: WARDENS[(index + i) % WARDENS.length],
    path: null, repath: Math.random() * 0.4, stunned: 0, phase: i * 1.7,
  }));
  chartAround(state.player.x, state.player.y, state.lightRadius);
}

function startRun(floorIndex = 0) {
  state.hearts = TUNING.maxHearts;
  state.keysHeld = 0;
  state.gems = 0;
  state.flaresHeld = 1;
  state.oil = 0;
  state.score = 0;
  state.floorsCleared = 0;
  state.relicsFound = [];
  state.totalTime = 0;
  state.totalSteps = 0;
  state.lightRadius = TUNING.lightRadius;
  loadFloor(floorIndex);
  state.mode = 'playing';
}
state.startRun = startRun;

function chartAround(px, py, radius) {
  const { floor } = state;
  const cx = Math.floor(px), cy = Math.floor(py);
  const r = Math.ceil(radius);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= floor.cols || y >= floor.rows) continue;
      if (Math.hypot(x + 0.5 - px, y + 0.5 - py) <= radius) floor.explored[y][x] = true;
    }
  }
}
state.chartAround = chartAround;

function solidAt(x, y) {
  const { floor } = state;
  const cx = Math.floor(x), cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= floor.cols || cy >= floor.rows) return true;
  const cell = floor.grid[cy][cx];
  if (cell === CELL.WALL) return true;
  if (cell === CELL.DOOR) {
    const door = floor.doors.find((d) => d.x === cx && d.y === cy);
    return !(door && door.open);
  }
  return false;
}

function moveActor(actor, dx, dy) {
  const r = 0.32;
  const tryX = actor.x + dx;
  if (!solidAt(tryX + Math.sign(dx) * r, actor.y - r * 0.7) &&
      !solidAt(tryX + Math.sign(dx) * r, actor.y + r * 0.7)) actor.x = tryX;
  const tryY = actor.y + dy;
  if (!solidAt(actor.x - r * 0.7, tryY + Math.sign(dy) * r) &&
      !solidAt(actor.x + r * 0.7, tryY + Math.sign(dy) * r)) actor.y = tryY;
}

function burst(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 0.6 + Math.random() * 1.8;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
      life: 0.7, maxLife: 0.7, color, size: 1.4 + Math.random() * 1.8,
    });
  }
}
state.burst = burst;

function floater(x, y, text, color = '#ffe38c') {
  state.floaters.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
}

function collectAt(cx, cy, silent = false) {
  const { floor } = state;
  for (const gem of floor.gems) {
    if (!gem.taken && gem.x === cx && gem.y === cy) {
      gem.taken = true;
      state.gems++;
      state.gemStreak++;
      state.score += TUNING.gemScore;
      if (!silent) { sfx.gem(state.gemStreak % 8); floater(cx + 0.5, cy, `+${TUNING.gemScore}`, '#6be8ff'); burst(cx + 0.5, cy + 0.5, '#6be8ff', 8); }
    }
  }
  for (const key of floor.keys) {
    if (!key.taken && key.x === cx && key.y === cy) {
      key.taken = true;
      state.keysHeld++;
      if (!silent) { sfx.key(); floater(cx + 0.5, cy, 'KEY!', '#ffd94d'); }
    }
  }
  for (const oil of floor.oils) {
    if (!oil.taken && oil.x === cx && oil.y === cy) {
      oil.taken = true;
      state.oil = Math.min(TUNING.oilCap, state.oil + 1);
      state.lightRadius = TUNING.lightRadius + state.oil * TUNING.oilBonus;
      if (!silent) { sfx.gem(3); floater(cx + 0.5, cy, 'LANTERN BRIGHTER', '#ffb347'); }
    }
  }
  for (const flare of floor.flares) {
    if (!flare.taken && flare.x === cx && flare.y === cy) {
      flare.taken = true;
      state.flaresHeld++;
      if (!silent) { sfx.key(); floater(cx + 0.5, cy, '+1 FLARE', '#ff8a75'); }
    }
  }
  for (const relic of floor.relics) {
    if (!relic.taken && relic.x === cx && relic.y === cy) {
      relic.taken = true;
      state.relicsFound.push(relic.name);
      state.score += TUNING.relicScore;
      if (!silent) { sfx.relic(); floater(cx + 0.5, cy, relic.name, '#ffcf5c'); burst(cx + 0.5, cy + 0.5, '#ffcf5c', 18); }
    }
  }
}
state.collectAt = collectAt;

function hurtPlayer(fromX, fromY, why) {
  const p = state.player;
  if (p.hurt > 0 || state.mode !== 'playing') return;
  state.hearts--;
  p.hurt = TUNING.hurtCooldown;
  state.gemStreak = 0;
  sfx.hurt();
  burst(p.x, p.y, '#ff5a6e', 16);
  floater(p.x, p.y - 0.6, why, '#ff8a75');
  const dx = p.x - fromX, dy = p.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  moveActor(p, (dx / len) * 0.9, (dy / len) * 0.9);
  if (state.hearts <= 0) {
    state.mode = 'gameover';
    state.totalTime += state.elapsed;
    state.totalSteps += state.steps;
    sfx.defeat();
  }
}

function clearFloor() {
  const spec = FLOORS[state.floorIndex];
  state.lastFloorTime = state.elapsed;
  state.lastFloorSteps = state.steps;
  const parBonus = Math.max(0, Math.round((spec.par - state.elapsed) * 4));
  const charted = state.floor.explored.flat().filter(Boolean).length /
    (state.floor.cols * state.floor.rows);
  state.lastFloorBonus = TUNING.floorBonus + parBonus + Math.round(charted * 200);
  state.score += state.lastFloorBonus;
  state.floorsCleared++;
  state.totalTime += state.elapsed;
  state.totalSteps += state.steps;
  sfx.bell(1 + state.floorIndex * 0.12);
  burst(state.floor.exit.x + 0.5, state.floor.exit.y + 0.5, '#ffe38c', 40);
  if (state.floorIndex === FLOORS.length - 1) {
    state.mode = 'victory';
    sfx.victory();
  } else {
    state.mode = 'floorclear';
  }
}

function update(dt) {
  // particles and floaters always drift, even under overlays
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 2.2 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floaters) f.life -= dt;
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.flareGlow = Math.max(0, state.flareGlow - dt * 0.7);
  if (state.mode !== 'playing' || state.frozen) return;

  state.elapsed += dt;
  const p = state.player;
  p.hurt = Math.max(0, p.hurt - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);

  const { dx, dy, dash } = moveVector(state.held);
  let mx = dx, my = dy;
  if (mx || my) state.walkPath = null;
  else if (state.walkPath && state.walkPath.length) {
    const target = state.walkPath[0];
    const tx = target.x + 0.5 - p.x, ty = target.y + 0.5 - p.y;
    if (Math.hypot(tx, ty) < 0.09) state.walkPath.shift();
    else { const l = Math.hypot(tx, ty); mx = tx / l; my = ty / l; }
  }
  if (dash && (mx || my) && p.dashCd <= 0) {
    p.dashLeft = TUNING.dashSeconds;
    p.dashCd = TUNING.dashCooldown;
    burst(p.x, p.y, '#ffd97a', 10);
  }
  const speed = p.dashLeft > 0 ? TUNING.dashSpeed : TUNING.playerSpeed;
  p.dashLeft = Math.max(0, p.dashLeft - dt);
  if (mx || my) {
    p.faceX = mx; p.faceY = my;
    const beforeX = p.x, beforeY = p.y;
    moveActor(p, mx * speed * dt, my * speed * dt);
    const moved = Math.hypot(p.x - beforeX, p.y - beforeY);
    state.stepAcc += moved;
    if (state.stepAcc >= 1) {
      state.stepAcc -= 1;
      state.steps++;
      sfx.step();
    }
  } else {
    state.gemStreak = 0;
  }

  chartAround(p.x, p.y, state.lightRadius);
  const cx = Math.floor(p.x), cy = Math.floor(p.y);
  collectAt(cx, cy);

  // locked doors open with a held key when you press against them
  for (const door of state.floor.doors) {
    if (door.open) continue;
    const near = Math.abs(door.x + 0.5 - p.x) < 1.05 && Math.abs(door.y + 0.5 - p.y) < 1.05;
    if (near && state.keysHeld > 0) {
      door.open = true;
      state.keysHeld--;
      sfx.door();
      floater(door.x + 0.5, door.y, 'UNLOCKED', '#ffd94d');
      burst(door.x + 0.5, door.y + 0.5, '#c9a227', 14);
    } else if (near && !door.warned) {
      door.warned = true;
      floater(door.x + 0.5, door.y, 'LOCKED — FIND A KEY', '#ffb0a0');
    }
  }

  for (const trap of state.floor.traps) {
    if (trap.x === cx && trap.y === cy && !trap.sprung) {
      trap.sprung = true;
      sfx.trap();
      hurtPlayer(cx + 0.5, cy + 1.4, 'SPIKES!');
    }
  }

  updateWardens(dt);

  if (cx === state.floor.exit.x && cy === state.floor.exit.y) clearFloor();
}

function updateWardens(dt) {
  const p = state.player;
  for (const w of state.wardens) {
    if (w.stunned > 0) { w.stunned -= dt; continue; }
    w.repath -= dt;
    if (w.repath <= 0) {
      w.repath = 0.45;
      w.path = findPath(state.floor, Math.floor(w.x), Math.floor(w.y),
        Math.floor(p.x), Math.floor(p.y));
      if (w.path && w.path.length > 1) w.path.shift();
    }
    if (w.path && w.path.length) {
      const target = w.path[0];
      const tx = target.x + 0.5 - w.x, ty = target.y + 0.5 - w.y;
      const len = Math.hypot(tx, ty);
      if (len < 0.08) w.path.shift();
      else {
        const sp = TUNING.wardenSpeed * (1 + state.floorIndex * 0.03);
        moveActor(w, (tx / len) * sp * dt, (ty / len) * sp * dt);
      }
    }
    if (Math.hypot(w.x - p.x, w.y - p.y) < 0.62) {
      hurtPlayer(w.x, w.y, `${w.name.toUpperCase()}!`);
      w.stunned = 1.1; // the warden savours it; you get a chance to run
    }
  }
}

state.advance = () => {
  startAmbience();
  if (state.mode === 'title' || state.mode === 'gameover' || state.mode === 'victory') {
    startRun(0);
    sfx.bell(1);
  } else if (state.mode === 'floorclear') {
    loadFloor(state.floorIndex + 1);
    state.mode = 'playing';
    sfx.bell(1 + state.floorIndex * 0.12);
  }
};
state.togglePause = () => {
  if (state.mode === 'playing') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'playing';
};
state.toggleMute = () => setMuted(!isMuted());
state.restartFloor = () => {
  state.hearts = Math.max(1, state.hearts - 1);
  loadFloor(state.floorIndex);
};
state.useFlare = () => {
  if (state.mode !== 'playing' || state.flaresHeld <= 0) return;
  state.flaresHeld--;
  state.flareGlow = 1;
  sfx.flare();
  chartAround(state.player.x, state.player.y, TUNING.flareRadius);
  for (const w of state.wardens) {
    if (Math.hypot(w.x - state.player.x, w.y - state.player.y) < TUNING.flareRadius) {
      w.stunned = Math.max(w.stunned, TUNING.flareStun);
    }
  }
  burst(state.player.x, state.player.y, '#fff3b0', 12);
  floater(state.player.x, state.player.y - 0.8, 'FLARE!', '#fff3b0');
};
state.dropChalk = () => {
  if (state.mode !== 'playing') return;
  const cx = Math.floor(state.player.x), cy = Math.floor(state.player.y);
  if (!state.chalk.some((m) => m.x === cx && m.y === cy)) {
    state.chalk.push({ x: cx, y: cy });
    floater(state.player.x, state.player.y - 0.7, '✕', '#ffffff');
  }
};
state.walkTo = (tx, ty) => {
  const path = findPath(state.floor, Math.floor(state.player.x), Math.floor(state.player.y), tx, ty);
  if (path && path.length > 1) {
    path.shift();
    state.walkPath = path;
    burst(tx + 0.5, ty + 0.5, '#ffe38c', 6);
  }
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(state, canvas);
loadFloor(0);
chartAround(6.5, 5.5, 6);
chartAround(12.5, 9.5, 6);

const shot = params.get('shot');
if (shot && stageShot(state, shot)) {
  // render a few frames so particles and fog settle, then signal readiness
  let frames = 0;
  const settle = (now) => {
    update(1 / 60);
    drawWorld(ctx, state, now);
    drawHud(ctx, state, now);
    if (state.mode !== 'playing') drawOverlay(ctx, state);
    if (++frames < 12) requestAnimationFrame(settle);
    else window.__shotReady = true;
  };
  requestAnimationFrame(settle);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    drawWorld(ctx, state, now);
    drawHud(ctx, state, now);
    if (state.mode !== 'playing') drawOverlay(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

void VIEW;
