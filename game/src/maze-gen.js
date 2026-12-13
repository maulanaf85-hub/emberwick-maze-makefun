// Procedural maze carving: recursive backtracker, then braiding (knocking
// through extra walls so a wrong turn is a loop, not a death sentence),
// then placing the exit at the farthest reachable cell and dressing the
// corridors with gems, keys, doors, traps, oil and relics.

export const CELL = { WALL: 0, FLOOR: 1, DOOR: 2 };

export function carveMaze(cols, rows, rng) {
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(CELL.WALL));
  const stack = [[1, 1]];
  grid[1][1] = CELL.FLOOR;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = dirs
      .map(([dx, dy]) => [x + dx, y + dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === CELL.WALL);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny] = rng.pick(options);
    grid[(y + ny) / 2][(x + nx) / 2] = CELL.FLOOR;
    grid[ny][nx] = CELL.FLOOR;
    stack.push([nx, ny]);
  }
  // Braid: open ~14% of interior walls that join two corridors.
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] !== CELL.WALL) continue;
      const joins = (grid[y][x - 1] && grid[y][x + 1]) || (grid[y - 1][x] && grid[y + 1][x]);
      if (joins && rng.chance(0.14)) grid[y][x] = CELL.FLOOR;
    }
  }
  return grid;
}

export function floodDistances(grid, sx, sy, passable) {
  const rows = grid.length, cols = grid[0].length;
  const dist = Array.from({ length: rows }, () => new Array(cols).fill(-1));
  const queue = [[sx, sy]];
  dist[sy][sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny][nx] !== -1 || !passable(grid[ny][nx], nx, ny)) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

export function buildFloor(spec, floorIndex, rng) {
  const grid = carveMaze(spec.cols, spec.rows, rng);
  const start = { x: 1, y: 1 };
  const dist = floodDistances(grid, start.x, start.y, (c) => c !== CELL.WALL);
  let exit = start, best = -1;
  const floors = [];
  for (let y = 1; y < spec.rows - 1; y++) {
    for (let x = 1; x < spec.cols - 1; x++) {
      if (grid[y][x] !== CELL.FLOOR) continue;
      floors.push({ x, y, d: dist[y][x] });
      if (dist[y][x] > best) { best = dist[y][x]; exit = { x, y }; }
    }
  }
  const taken = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);
  const free = (minD, maxD = Infinity) =>
    rng.shuffle(floors.filter((f) => f.d >= minD && f.d <= maxD && !taken.has(`${f.x},${f.y}`)));
  const claim = (list, n) => {
    const out = [];
    for (const f of list) {
      if (out.length >= n) break;
      taken.add(`${f.x},${f.y}`);
      out.push({ x: f.x, y: f.y });
    }
    return out;
  };

  // Doors sit on chokepoints partway to the exit; their keys wait earlier.
  const doors = [];
  const doorSpots = free(Math.floor(best * 0.45), Math.floor(best * 0.85))
    .filter((f) => (f.x % 2 === 0) !== (f.y % 2 === 0));
  for (const spot of doorSpots) {
    if (doors.length >= spec.doors) break;
    // A door must not seal the exit even without its key: only place it where
    // the exit stays reachable treating this cell as a wall.
    const probe = floodDistances(grid, start.x, start.y,
      (c, x, y) => c !== CELL.WALL && !(x === spot.x && y === spot.y));
    if (probe[exit.y][exit.x] === -1) continue;
    grid[spot.y][spot.x] = CELL.DOOR;
    taken.add(`${spot.x},${spot.y}`);
    doors.push({ x: spot.x, y: spot.y, open: false });
  }
  const keys = claim(free(4, Math.floor(best * 0.6)), doors.length);
  const gems = claim(free(3), spec.gems).map((g) => ({ ...g, taken: false }));
  const traps = claim(free(6), spec.traps).map((t) => ({ ...t, sprung: false, phase: rng.range(0, 6.28) }));
  const oils = claim(free(5), 2).map((o) => ({ ...o, taken: false }));
  const flares = claim(free(5), 2).map((f) => ({ ...f, taken: false }));
  const relicSpots = claim(free(Math.floor(best * 0.55)), floorIndex % 3 === 2 ? 2 : 1);
  const relics = relicSpots.map((r, i) => ({
    ...r, taken: false, name: null, slot: (floorIndex * 3 + i) % 36,
  }));
  const wardenSpawns = claim(free(Math.floor(best * 0.5)), spec.wardens);

  return {
    spec, grid, cols: spec.cols, rows: spec.rows, start, exit, exitDistance: best,
    doors, keys: keys.map((k) => ({ ...k, taken: false })), gems, traps, oils, flares,
    relics, wardenSpawns,
    explored: Array.from({ length: spec.rows }, () => new Array(spec.cols).fill(false)),
  };
}
