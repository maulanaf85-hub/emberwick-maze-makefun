// Screenshot staging: ?shot=cover|deep|final|victory freezes the game at a
// dense, readable moment of real play — mid-chase with the map half charted,
// a deep floor with its locked door, the Bell chamber, and the victory tally.
// Everything shown is the game's own code rendering its own state.

import { findPath } from './pathfinding.js';

export function stageShot(state, shot) {
  if (shot === 'cover') {
    state.startRun(4); // The Flooded Nave
    playAlong(state, 0.62);
    state.flaresHeld = 2;
    state.useFlare();
    state.elapsed = 71.4;
    state.steps = 214;
    state.gems = 7;
    state.score = 2450;
    state.hearts = 4;
    state.keysHeld = 1;
  } else if (shot === 'deep') {
    state.startRun(8); // The Gilded Sump
    playAlong(state, 0.48);
    state.elapsed = 96.2;
    state.steps = 301;
    state.gems = 15;
    state.score = 5980;
    state.hearts = 3;
    state.keysHeld = 1;
    state.flaresHeld = 1;
  } else if (shot === 'final') {
    state.startRun(11); // Chamber of the Bell
    playAlong(state, 0.8);
    state.useFlare();
    state.elapsed = 158.7;
    state.steps = 402;
    state.gems = 23;
    state.score = 9640;
    state.hearts = 4;
    state.keysHeld = 2;
  } else if (shot === 'victory') {
    state.startRun(11);
    playAlong(state, 1);
    state.mode = 'victory';
    state.totalTime = 1426;
    state.totalSteps = 3917;
    state.gems = 31;
    state.floorsCleared = 12;
    state.score = 14850;
    state.relicsFound = ['Brass Handbell', 'Verdigris Tide Compass', 'Emberglass Bell Clapper', 'Brass Choir Key'];
    state.elapsed = 183.2;
    state.steps = 438;
  } else {
    return false;
  }
  state.frozen = true;
  return true;
}

// Walk the player along the true solution path, charting the map as real
// play would, collecting what lies on the way and waking the wardens.
function playAlong(state, fraction) {
  const { floor } = state;
  const path = findPath(floor, floor.start.x, floor.start.y, floor.exit.x, floor.exit.y, { throughDoors: true });
  if (!path) return;
  const stop = Math.min(path.length - 2, Math.max(2, Math.floor(path.length * fraction)));
  for (let i = 0; i <= stop; i++) {
    state.player.x = path[i].x + 0.5;
    state.player.y = path[i].y + 0.5;
    state.chartAround(state.player.x, state.player.y, state.lightRadius);
    state.collectAt(path[i].x, path[i].y, true);
  }
  // chart a few side corridors too, as a curious player would
  for (let i = 4; i < stop; i += 7) {
    state.chartAround(path[i].x + 2.5, path[i].y + 0.5, 3.4);
    state.chartAround(path[i].x + 0.5, path[i].y + 2.5, 3.4);
  }
  const ahead = path[Math.min(path.length - 1, stop + 1)];
  state.player.faceX = Math.sign(ahead.x + 0.5 - state.player.x);
  state.player.faceY = Math.sign(ahead.y + 0.5 - state.player.y);
  // bring the nearest warden into the lantern light, mid-chase
  if (state.wardens.length) {
    const behind = path[Math.max(0, stop - 4)];
    state.wardens[0].x = behind.x + 0.5;
    state.wardens[0].y = behind.y + 0.5;
  }
  state.burst(state.player.x, state.player.y, '#ffd97a', 5);
}
