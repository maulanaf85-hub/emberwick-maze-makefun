// Breadth-first paths for click-to-walk and for wardens hunting the player.
// Doors block everyone until opened; wardens are too proud to use keys.

import { CELL } from './maze-gen.js';

export function findPath(floor, sx, sy, tx, ty, { throughDoors = false } = {}) {
  const { grid, cols, rows } = floor;
  if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return null;
  const prev = new Map();
  const seen = new Set([`${sx},${sy}`]);
  const queue = [[sx, sy]];
  const open = (x, y) => {
    const c = grid[y][x];
    if (c === CELL.FLOOR) return true;
    if (c === CELL.DOOR) {
      const door = floor.doors.find((d) => d.x === x && d.y === y);
      return throughDoors || (door && door.open);
    }
    return false;
  };
  if (!open(tx, ty)) return null;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === tx && y === ty) {
      const path = [];
      let cur = `${x},${y}`;
      while (cur) {
        const [cx, cy] = cur.split(',').map(Number);
        path.push({ x: cx, y: cy });
        cur = prev.get(cur);
      }
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (seen.has(key) || !open(nx, ny)) continue;
      seen.add(key);
      prev.set(key, `${x},${y}`);
      queue.push([nx, ny]);
    }
  }
  return null;
}
