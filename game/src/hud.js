// The right-hand panel: floor name, timer and step counter (the run is
// timed and counted), hearts, keys, gems, tools, the compass to the stair,
// and the parchment minimap that fills in as you explore.

import { VIEW, FLOORS, TOOLS } from './config.js';
import { CELL } from './maze-gen.js';

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, state, now) {
  const x = VIEW.hudX;
  const w = VIEW.width - x;
  const spec = state.floor.spec;
  ctx.fillStyle = '#0d1320';
  ctx.fillRect(x, 0, w, VIEW.height);
  ctx.fillStyle = '#1c2940';
  ctx.fillRect(x, 0, 3, VIEW.height);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('EMBERWICK', x + 22, 42);
  ctx.fillStyle = '#93a7c4';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('the sunken bell maze', x + 22, 64);

  ctx.fillStyle = spec.accent;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`Floor ${state.floorIndex + 1} of 12`, x + 22, 102);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(spec.name, x + 22, 124);

  // timer + steps: big, because the run is timed and counted
  ctx.fillStyle = '#131e31';
  roundRect(ctx, x + 18, 140, w - 36, 74, 10); ctx.fill();
  ctx.strokeStyle = '#2c3f5f'; ctx.stroke();
  ctx.fillStyle = '#93a7c4';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('TIME', x + 34, 162);
  ctx.fillText('STEPS', x + 150, 162);
  ctx.fillText('PAR', x + 240, 162);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(formatTime(state.elapsed), x + 34, 196);
  ctx.fillText(String(state.steps), x + 150, 196);
  ctx.fillStyle = state.elapsed <= spec.par ? '#8fe388' : '#ffb0a0';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(formatTime(spec.par), x + 240, 196);

  // hearts
  for (let i = 0; i < state.maxHearts; i++) {
    heart(ctx, x + 36 + i * 30, 240, 11, i < state.hearts ? '#ff5a6e' : '#33415c');
  }
  // keys, gems, flares, score
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`KEY ${state.keysHeld}`, x + 172, 247);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#6be8ff';
  ctx.fillText(`◆ ${state.gems}`, x + 218, 247);
  ctx.fillStyle = '#ff8a75';
  ctx.fillText(`✹ ${state.flaresHeld}`, x + 256, 247);
  ctx.fillStyle = '#93a7c4';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('SCORE', x + 22, 276);
  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(state.score.toLocaleString('en-US'), x + 84, 278);

  drawCompass(ctx, state, x + 52, 330, now);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = '15px Georgia, serif';
  const dx = state.floor.exit.x + 0.5 - state.player.x;
  const dy = state.floor.exit.y + 0.5 - state.player.y;
  const dist = Math.round(Math.hypot(dx, dy));
  ctx.fillText(state.floorIndex === 11 ? 'Reach the Bell' : 'Find the stair up', x + 96, 324);
  ctx.fillStyle = '#93a7c4';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`${dist} paces as the crow flies`, x + 96, 344);
  if (state.wardens.some((wd) => wd.stunned > 0)) {
    ctx.fillStyle = '#ffe38c';
    ctx.fillText('Wardens stunned by flare!', x + 96, 364);
  }

  drawMinimap(ctx, state, x + 18, 386, w - 36, 252);

  // tools
  ctx.fillStyle = '#93a7c4';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('TOOLS', x + 22, 666);
  ctx.font = '14px Georgia, serif';
  TOOLS.forEach((tool, i) => {
    const ty = 688 + i * 24;
    ctx.fillStyle = '#ffe38c';
    ctx.fillText(tool.key, x + 22, ty);
    ctx.fillStyle = '#e8eef7';
    ctx.fillText(tool.name, x + 72, ty);
    ctx.fillStyle = '#7d90ad';
    ctx.font = '11.5px Georgia, serif';
    ctx.fillText(tool.hint, x + 140, ty);
    ctx.font = '14px Georgia, serif';
  });
  ctx.fillStyle = '#5d708c';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('WASD / arrows move · P pause · M mute', x + 22, 788);
}

function drawCompass(ctx, state, cx, cy, now) {
  ctx.fillStyle = '#131e31';
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#93a7c4';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 19);
  const dx = state.floor.exit.x + 0.5 - state.player.x;
  const dy = state.floor.exit.y + 0.5 - state.player.y;
  const angle = Math.atan2(dy, dx) + Math.sin(now / 600) * 0.04;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffe38c';
  ctx.beginPath();
  ctx.moveTo(21, 0); ctx.lineTo(-6, -6); ctx.lineTo(-2, 0); ctx.lineTo(-6, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0d1320';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'left';
}

export function drawMinimap(ctx, state, x, y, w, h) {
  const { floor } = state;
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = '#b39b63';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#6b5732';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('MAP — FILLS AS YOU GO', x + 12, y + 18);
  const exploredCount = floor.explored.flat().filter(Boolean).length;
  const pct = Math.round((exploredCount / (floor.cols * floor.rows)) * 100);
  ctx.textAlign = 'right';
  ctx.fillText(`${pct}% charted`, x + w - 12, y + 18);
  ctx.textAlign = 'left';

  const mapY = y + 26, mapH = h - 36;
  const cell = Math.min(w / floor.cols, mapH / floor.rows);
  const ox = x + (w - cell * floor.cols) / 2;
  const oy = mapY + (mapH - cell * floor.rows) / 2;
  for (let cy = 0; cy < floor.rows; cy++) {
    for (let cx = 0; cx < floor.cols; cx++) {
      if (!floor.explored[cy][cx]) continue;
      const c = floor.grid[cy][cx];
      ctx.fillStyle = c === CELL.WALL ? '#8a744a' : c === CELL.DOOR ? '#b3542e' : '#f7efdb';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  // exit, keys and wardens only once charted (exit always: the bell calls)
  dot(ctx, ox + (floor.exit.x + 0.5) * cell, oy + (floor.exit.y + 0.5) * cell, 5, '#d4a017', '#fff3b0');
  for (const key of floor.keys) {
    if (!key.taken && floor.explored[key.y][key.x]) {
      dot(ctx, ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, 3, '#b8860b');
    }
  }
  for (const warden of state.wardens) {
    dot(ctx, ox + warden.x * cell, oy + warden.y * cell, 3.4, '#c0392b');
  }
  for (const mark of state.chalk) {
    dot(ctx, ox + (mark.x + 0.5) * cell, oy + (mark.y + 0.5) * cell, 2.2, '#5d708c');
  }
  dot(ctx, ox + state.player.x * cell, oy + state.player.y * cell, 4.6, '#b8432f', '#ffffff');
}

function dot(ctx, x, y, r, color, ring) {
  if (ring) {
    ctx.fillStyle = ring;
    ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function heart(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.9);
  ctx.bezierCurveTo(cx - r * 1.5, cy - r * 0.1, cx - r * 0.7, cy - r * 1.2, cx, cy - r * 0.35);
  ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.2, cx + r * 1.5, cy - r * 0.1, cx, cy + r * 0.9);
  ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,14,.72)';
  ctx.fillRect(0, 0, VIEW.hudX, VIEW.height);
  ctx.textAlign = 'center';
  const cx = VIEW.hudX / 2;
  if (state.mode === 'title') {
    ctx.fillStyle = '#ffe38c';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERWICK', cx, 250);
    ctx.fillStyle = '#c8d6ea';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Twelve flooded floors. One drowned bell. Get down, ring it, get out.', cx, 292);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#e8eef7';
    const lines = [
      'WASD / arrow keys — move        Click a corridor — pathfind there',
      'Shift — dash        F — flare (stuns wardens)        C — chalk mark',
      'Find keys for locked doors. Mind the spikes. The wardens know your name.',
      'Every floor is timed and your steps are counted. Beat par for glory.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, 356 + i * 34));
    ctx.fillStyle = '#8fe388';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Press ENTER to descend', cx, 540);
  } else if (state.mode === 'floorclear') {
    ctx.fillStyle = '#ffe38c';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText(`${FLOORS[state.floorIndex].name} — escaped!`, cx, 300);
    ctx.fillStyle = '#e8eef7';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Time ${formatTime(state.lastFloorTime)} (par ${formatTime(FLOORS[state.floorIndex].par)}) · ${state.lastFloorSteps} steps`, cx, 348);
    ctx.fillText(`Floor bonus +${state.lastFloorBonus} · Score ${state.score.toLocaleString('en-US')}`, cx, 384);
    ctx.fillStyle = '#8fe388';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(`Press ENTER for floor ${state.floorIndex + 2}: ${FLOORS[state.floorIndex + 1].name}`, cx, 452);
  } else if (state.mode === 'paused') {
    ctx.fillStyle = '#ffe38c';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText('Paused', cx, 380);
    ctx.fillStyle = '#e8eef7';
    ctx.font = '19px Georgia, serif';
    ctx.fillText('The water waits. Press P to keep going.', cx, 424);
  } else if (state.mode === 'gameover' || state.mode === 'victory') {
    const won = state.mode === 'victory';
    ctx.fillStyle = won ? '#ffe38c' : '#ff8a75';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(won ? 'THE BELL RINGS AGAIN' : 'THE WATER TAKES YOU', cx, 210);
    ctx.fillStyle = '#e8eef7';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText(won
      ? 'Twelve floors down, one great toll, and the flood lets you go.'
      : `You reached floor ${state.floorIndex + 1} of 12 — ${FLOORS[state.floorIndex].name}.`, cx, 250);
    const rows = [
      ['Total time', formatTime(state.totalTime)],
      ['Total steps', String(state.totalSteps)],
      ['Gems gathered', String(state.gems)],
      ['Relics recovered', `${state.relicsFound.length} of 36`],
      ['Floors escaped', `${state.floorsCleared} of 12`],
      ['Final score', state.score.toLocaleString('en-US')],
    ];
    ctx.font = '19px Georgia, serif';
    rows.forEach(([k, v], i) => {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#93a7c4';
      ctx.fillText(k, cx - 16, 312 + i * 34);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(v, cx + 16, 312 + i * 34);
    });
    ctx.textAlign = 'center';
    if (state.relicsFound.length) {
      ctx.fillStyle = '#ffe38c';
      ctx.font = 'italic 16px Georgia, serif';
      ctx.fillText(state.relicsFound.slice(0, 4).join(' · '), cx, 536);
    }
    ctx.fillStyle = '#8fe388';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText('Press ENTER to descend again', cx, 592);
  }
  ctx.textAlign = 'left';
}
