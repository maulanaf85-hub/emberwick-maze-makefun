// Canvas rendering: the flooded maze from above, lantern light and fog,
// wardens with name tags, the exit's beacon, particles and floating text.

import { VIEW } from './config.js';
import { CELL } from './maze-gen.js';

const TILE = VIEW.tile;

export function cameraFor(state) {
  const viewW = VIEW.hudX, viewH = VIEW.height;
  const px = state.player.x * TILE, py = state.player.y * TILE;
  const maxX = Math.max(0, state.floor.cols * TILE - viewW);
  const maxY = Math.max(0, state.floor.rows * TILE - viewH);
  return {
    x: Math.min(maxX, Math.max(0, px - viewW / 2)),
    y: Math.min(maxY, Math.max(0, py - viewH / 2)),
  };
}

function tileRect(ctx, cam, x, y, inset = 0) {
  ctx.fillRect(x * TILE - cam.x + inset, y * TILE - cam.y + inset, TILE - inset * 2, TILE - inset * 2);
}

export function drawWorld(ctx, state, now) {
  const { floor, player } = state;
  const spec = floor.spec;
  const cam = cameraFor(state);
  ctx.fillStyle = '#05080d';
  ctx.fillRect(0, 0, VIEW.hudX, VIEW.height);

  const x0 = Math.max(0, Math.floor(cam.x / TILE)), x1 = Math.min(floor.cols - 1, x0 + Math.ceil(VIEW.hudX / TILE) + 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE)), y1 = Math.min(floor.rows - 1, y0 + Math.ceil(VIEW.height / TILE) + 1);

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const cell = floor.grid[y][x];
      const seen = floor.explored[y][x];
      const px = x * TILE - cam.x, py = y * TILE - cam.y;
      if (cell === CELL.WALL) {
        ctx.fillStyle = seen ? spec.wall : '#1d2839';
        ctx.fillRect(px, py, TILE, TILE);
        if (seen) {
          ctx.fillStyle = spec.wallTop;
          ctx.fillRect(px, py, TILE, 7);
          ctx.fillStyle = 'rgba(0,0,0,.28)';
          ctx.fillRect(px, py + TILE - 6, TILE, 6);
          // damp brick joints, seeded by position so they never swim
          ctx.fillStyle = 'rgba(0,0,0,.18)';
          const jx = ((x * 31 + y * 17) % 3) * 11;
          ctx.fillRect(px + 4 + jx, py + 12, 2, 14);
          ctx.fillRect(px + 20 - jx, py + 22, 2, 10);
        }
      } else {
        ctx.fillStyle = (x + y) % 2 ? spec.floor : spec.floorAlt;
        if (!seen) ctx.fillStyle = '#121a26';
        ctx.fillRect(px, py, TILE, TILE);
        if (seen) {
          // standing water: a slow shimmering sheen on some tiles
          const wet = (x * 13 + y * 29) % 5 === 0;
          if (wet) {
            ctx.fillStyle = spec.water;
            ctx.globalAlpha = 0.55 + 0.2 * Math.sin(now / 700 + x + y);
            ctx.fillRect(px + 3, py + TILE - 12, TILE - 6, 7);
            ctx.globalAlpha = 1;
          }
          ctx.strokeStyle = 'rgba(255,255,255,.045)';
          ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        }
      }
    }
  }

  drawChalk(ctx, state, cam);
  drawPickups(ctx, state, cam, now);
  drawDoors(ctx, state, cam);
  drawTraps(ctx, state, cam, now);
  drawWardens(ctx, state, cam, now);
  drawFog(ctx, state, cam, now);
  // the bell-light beacon and your own lantern pierce the dark
  drawExit(ctx, state, cam, now);
  drawPlayer(ctx, state, cam, now);
  drawParticles(ctx, state, cam);
  drawFloaters(ctx, state, cam);
  return cam;
}

function center(cam, x, y) { return [x * TILE - cam.x + TILE / 2, y * TILE - cam.y + TILE / 2]; }

function drawChalk(ctx, state, cam) {
  ctx.fillStyle = 'rgba(255,255,240,.75)';
  for (const mark of state.chalk) {
    const [cx, cy] = center(cam, mark.x, mark.y);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.7);
    ctx.fillRect(-7, -2, 14, 4);
    ctx.fillRect(-2, -7, 4, 14);
    ctx.restore();
  }
}

function drawExit(ctx, state, cam, now) {
  const { floor } = state;
  const [cx, cy] = center(cam, floor.exit.x, floor.exit.y);
  if (cx < -80 || cy < -80 || cx > VIEW.hudX + 80 || cy > VIEW.height + 80) return;
  const pulse = 0.5 + 0.5 * Math.sin(now / 420);
  // beacon of bell-light rising from the stairwell
  const grad = ctx.createLinearGradient(cx, cy - 190, cx, cy);
  grad.addColorStop(0, 'rgba(255,227,140,0)');
  grad.addColorStop(1, `rgba(255,227,140,${0.24 + 0.14 * pulse})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy);
  ctx.lineTo(cx + 7, cy);
  ctx.lineTo(cx + 34, cy - 190);
  ctx.lineTo(cx - 34, cy - 190);
  ctx.closePath();
  ctx.fill();
  // stairwell arch
  ctx.fillStyle = '#2b2110';
  ctx.fillRect(cx - 16, cy - 18, 32, 34);
  ctx.strokeStyle = '#ffe38c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 15, Math.PI, 0);
  ctx.lineTo(cx + 15, cy + 16);
  ctx.lineTo(cx - 15, cy + 16);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#fff3b0';
  for (let i = 0; i < 3; i++) ctx.fillRect(cx - 11 + i * 2, cy + 4 + i * 5, 22 - i * 4, 3);
  // ring + label
  ctx.strokeStyle = `rgba(255,227,140,${0.55 + 0.4 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 22 + 4 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, cx, cy - 30, state.floorIndex === 11 ? 'THE BELL' : 'STAIR UP', '#ffe38c');
}

function label(ctx, x, y, text, color) {
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,.65)';
  const w = ctx.measureText(text).width + 12;
  ctx.fillRect(x - w / 2, y - 11, w, 17);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 2);
}

function drawPickups(ctx, state, cam, now) {
  const { floor } = state;
  const bob = Math.sin(now / 300) * 2.5;
  for (const gem of floor.gems) {
    if (gem.taken || !floor.explored[gem.y][gem.x]) continue;
    const [cx, cy] = center(cam, gem.x, gem.y);
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#6be8ff';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#d9fbff';
    ctx.fillRect(-6, -6, 6, 6);
    ctx.restore();
  }
  for (const key of floor.keys) {
    if (key.taken || !floor.explored[key.y][key.x]) continue;
    const [cx, cy] = center(cam, key.x, key.y);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx - 6, cy + bob, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + bob); ctx.lineTo(cx + 13, cy + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 9, cy + bob); ctx.lineTo(cx + 9, cy + bob + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 13, cy + bob); ctx.lineTo(cx + 13, cy + bob + 7); ctx.stroke();
  }
  for (const oil of floor.oils) {
    if (oil.taken || !floor.explored[oil.y][oil.x]) continue;
    const [cx, cy] = center(cam, oil.x, oil.y);
    ctx.fillStyle = '#8a5a1f';
    ctx.fillRect(cx - 6, cy - 4 + bob, 12, 15);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(cx, cy - 8 + bob, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const flare of floor.flares) {
    if (flare.taken || !floor.explored[flare.y][flare.x]) continue;
    const [cx, cy] = center(cam, flare.x, flare.y);
    ctx.fillStyle = '#e64533';
    ctx.fillRect(cx - 4, cy - 11 + bob, 8, 20);
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 4, cy - 4 + bob, 8, 4);
  }
  for (const relic of floor.relics) {
    if (relic.taken || !floor.explored[relic.y][relic.x]) continue;
    const [cx, cy] = center(cam, relic.x, relic.y);
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    glow.addColorStop(0, 'rgba(255,215,110,.75)');
    glow.addColorStop(1, 'rgba(255,215,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();
    // little handbell
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath();
    ctx.arc(cx, cy - 2 + bob, 9, Math.PI, 0);
    ctx.lineTo(cx + 11, cy + 7 + bob);
    ctx.lineTo(cx - 11, cy + 7 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a1f';
    ctx.fillRect(cx - 2, cy - 16 + bob, 4, 7);
    ctx.beginPath(); ctx.arc(cx, cy + 10 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDoors(ctx, state, cam) {
  for (const door of state.floor.doors) {
    if (!state.floor.explored[door.y][door.x]) continue;
    const px = door.x * TILE - cam.x, py = door.y * TILE - cam.y;
    if (door.open) {
      ctx.fillStyle = 'rgba(120,90,40,.5)';
      ctx.fillRect(px + 2, py + 2, 7, TILE - 4);
      continue;
    }
    ctx.fillStyle = '#5d3d17';
    ctx.fillRect(px + 2, py + 1, TILE - 4, TILE - 2);
    ctx.fillStyle = '#7a5220';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 6 + i * 11, py + 3, 7, TILE - 6);
    ctx.strokeStyle = '#2e1d08';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 2, TILE - 6, TILE - 4);
    // padlock
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(px + TILE / 2 - 6, py + TILE / 2 - 2, 12, 11);
    ctx.strokeStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2 - 2, 5, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#2e1d08';
    ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2 + 3, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTraps(ctx, state, cam, now) {
  for (const trap of state.floor.traps) {
    if (!state.floor.explored[trap.y][trap.x]) continue;
    const px = trap.x * TILE - cam.x, py = trap.y * TILE - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
    const rise = trap.sprung ? 1 : 0.35 + 0.2 * Math.sin(now / 500 + trap.phase);
    ctx.fillStyle = trap.sprung ? '#c9d4e0' : '#7e8b99';
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const sx = px + 8 + i * 8, sy = py + TILE - 7 - j * 2;
        ctx.beginPath();
        ctx.moveTo(sx - 3, py + TILE - 6);
        ctx.lineTo(sx, py + TILE - 6 - 15 * rise - j);
        ctx.lineTo(sx + 3, py + TILE - 6);
        ctx.closePath(); ctx.fill();
        void sy;
      }
    }
  }
}

function drawWardens(ctx, state, cam, now) {
  for (const w of state.wardens) {
    const [cx, cy] = center(cam, w.x - 0.5, w.y - 0.5);
    if (cx < -60 || cy < -60 || cx > VIEW.hudX + 60 || cy > VIEW.height + 60) continue;
    const sway = Math.sin(now / 260 + w.phase) * 2;
    // tattered robe
    ctx.fillStyle = w.stunned > 0 ? '#4a5568' : '#232b3a';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy + 16);
    ctx.quadraticCurveTo(cx - 15, cy - 12, cx, cy - 16 + sway * 0.3);
    ctx.quadraticCurveTo(cx + 15, cy - 12, cx + 13, cy + 16);
    ctx.lineTo(cx + 7, cy + 11); ctx.lineTo(cx + 2, cy + 17);
    ctx.lineTo(cx - 3, cy + 11); ctx.lineTo(cx - 8, cy + 17);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,170,220,.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // hood + eyes
    ctx.fillStyle = '#11161f';
    ctx.beginPath(); ctx.arc(cx, cy - 8 + sway * 0.3, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.stunned > 0 ? '#9fb4cc' : '#ff5348';
    ctx.beginPath(); ctx.arc(cx - 3.4, cy - 8 + sway * 0.3, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3.4, cy - 8 + sway * 0.3, 1.9, 0, Math.PI * 2); ctx.fill();
    if (w.stunned > 0) {
      ctx.fillStyle = '#ffe38c';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ ✦', cx, cy - 24);
    }
    label(ctx, cx, cy + 30, w.name.toUpperCase(), '#c8d6ea');
  }
}

function drawPlayer(ctx, state, cam, now) {
  const p = state.player;
  const [cx, cy] = center(cam, p.x - 0.5, p.y - 0.5);
  const blink = p.hurt > 0 && Math.floor(now / 90) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  // cloak, ringed so the hero reads at a glance
  ctx.strokeStyle = 'rgba(255,227,140,.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + 2, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#c94a30';
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 16);
  ctx.quadraticCurveTo(cx - 15, cy - 11, cx, cy - 16);
  ctx.quadraticCurveTo(cx + 15, cy - 11, cx + 13, cy + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93331f';
  ctx.fillRect(cx - 13, cy + 10, 26, 6);
  // face + hood rim
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(cx, cy - 7, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7e2a18';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy - 7, 8.5, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.fillStyle = '#26221f';
  ctx.beginPath(); ctx.arc(cx - 2.8 + p.faceX * 1.6, cy - 7 + p.faceY * 1.2, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 2.8 + p.faceX * 1.6, cy - 7 + p.faceY * 1.2, 1.5, 0, Math.PI * 2); ctx.fill();
  // lantern in hand
  const lx = cx + 15 + p.faceX * 3, ly = cy + 4 + Math.sin(now / 240) * 1.6;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 44);
  glow.addColorStop(0, 'rgba(255,205,110,.85)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx, ly, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(lx - 5, ly - 7, 10, 14);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(lx - 3, ly - 4, 6, 8);
  ctx.globalAlpha = 1;
}

function drawFog(ctx, state, cam, now) {
  const p = state.player;
  const [cx, cy] = center(cam, p.x - 0.5, p.y - 0.5);
  const flicker = 1 + 0.03 * Math.sin(now / 130) + 0.02 * Math.sin(now / 47);
  const radius = state.lightRadius * TILE * flicker;
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.32, cx, cy, radius);
  grad.addColorStop(0, 'rgba(3,5,10,0)');
  grad.addColorStop(0.62, 'rgba(3,5,10,.16)');
  grad.addColorStop(1, 'rgba(3,5,10,.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.hudX, VIEW.height);
  // warm lantern tint inside the light
  const warm = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius * 0.8);
  warm.addColorStop(0, 'rgba(255,190,90,.13)');
  warm.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, VIEW.hudX, VIEW.height);
  if (state.flareGlow > 0) {
    ctx.fillStyle = `rgba(255,240,200,${0.16 * state.flareGlow})`;
    ctx.fillRect(0, 0, VIEW.hudX, VIEW.height);
  }
}

function drawParticles(ctx, state, cam) {
  for (const pt of state.particles) {
    const x = pt.x * TILE - cam.x, y = pt.y * TILE - cam.y;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(x, y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state, cam) {
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const x = f.x * TILE - cam.x, y = f.y * TILE - cam.y - (1 - f.life / f.maxLife) * 42;
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = 'rgba(0,0,0,.7)';
    ctx.fillText(f.text, x + 1, y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
}
