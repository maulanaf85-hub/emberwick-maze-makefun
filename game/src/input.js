// Keyboard and mouse: WASD/arrows to move, click a corridor to pathfind,
// Shift dash, F flare, C chalk, P pause, M mute, Enter to advance screens.

import { VIEW } from './config.js';
import { cameraFor } from './render.js';

export function attachInput(state, canvas) {
  const held = new Set();
  state.held = held;

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
    held.add(key);
    if (key === 'enter') state.advance();
    else if (key === 'p' || key === 'escape') state.togglePause();
    else if (key === 'm') state.toggleMute();
    else if (key === 'f') state.useFlare();
    else if (key === 'c') state.dropChalk();
    else if (key === 'r' && state.mode === 'playing') state.restartFloor();
  });
  window.addEventListener('keyup', (ev) => held.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('click', (ev) => {
    if (state.mode !== 'playing') { state.advance(); return; }
    const rect = canvas.getBoundingClientRect();
    const mx = (ev.clientX - rect.left) * (VIEW.width / rect.width);
    const my = (ev.clientY - rect.top) * (VIEW.height / rect.height);
    if (mx >= VIEW.hudX) return;
    const cam = cameraFor(state);
    const tx = Math.floor((mx + cam.x) / VIEW.tile);
    const ty = Math.floor((my + cam.y) / VIEW.tile);
    state.walkTo(tx, ty);
  });
}

export function moveVector(held) {
  let dx = 0, dy = 0;
  if (held.has('a') || held.has('arrowleft')) dx -= 1;
  if (held.has('d') || held.has('arrowright')) dx += 1;
  if (held.has('w') || held.has('arrowup')) dy -= 1;
  if (held.has('s') || held.has('arrowdown')) dy += 1;
  if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
  return { dx, dy, dash: held.has('shift') };
}
