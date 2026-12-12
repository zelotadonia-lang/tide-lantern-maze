// Maze building for Tide Lantern: seeded generation, solving, and placement
// of the brass keys, oil flasks, and tide gate. Pure data, no drawing here.

export const DIRS = [
  { name: "up", dx: 0, dy: -1, wall: "n", opposite: "s" },
  { name: "right", dx: 1, dy: 0, wall: "e", opposite: "w" },
  { name: "down", dx: 0, dy: 1, wall: "s", opposite: "n" },
  { name: "left", dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function seededRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

export function cellKey(x, y) {
  return x + "," + y;
}

// Recursive-backtracker maze, then a few walls knocked through so the market
// has loops: a wrong turn costs tide time, never a full restart.
export function generateMaze(width, height, seed, loopCount) {
  const random = seededRng(seed);
  const cells = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => cells[y * width + x];
  const stack = [at(0, height - 1)];
  stack[0].seen = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < width && ny < height && !at(nx, ny).seen;
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(random() * options.length)];
    const next = at(current.x + dir.dx, current.y + dir.dy);
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.seen = true;
    stack.push(next);
  }
  let loops = 0;
  let guard = 0;
  while (loops < loopCount && guard < loopCount * 40) {
    guard++;
    const cell = cells[Math.floor(random() * cells.length)];
    const dir = DIRS[Math.floor(random() * DIRS.length)];
    const nx = cell.x + dir.dx;
    const ny = cell.y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
    if (!cell.walls[dir.wall]) continue;
    cell.walls[dir.wall] = false;
    at(nx, ny).walls[dir.opposite] = false;
    loops++;
  }
  for (const cell of cells) delete cell.seen;
  return { width, height, cells };
}

export function openNeighbours(maze, x, y) {
  const cell = maze.cells[y * maze.width + x];
  const result = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    result.push({ x: x + dir.dx, y: y + dir.dy, dir: dir.name });
  }
  return result;
}

// Breadth-first distances from one cell, plus the parent chain for routes.
export function floodDistances(maze, start) {
  const distance = new Map([[cellKey(start.x, start.y), 0]]);
  const parent = new Map();
  const queue = [start];
  while (queue.length) {
    const current = queue.shift();
    const here = distance.get(cellKey(current.x, current.y));
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (distance.has(key)) continue;
      distance.set(key, here + 1);
      parent.set(key, current);
      queue.push(next);
    }
  }
  return { distance, parent };
}

export function routeBetween(maze, start, goal) {
  const { parent, distance } = floodDistances(maze, start);
  if (!distance.has(cellKey(goal.x, goal.y))) return [];
  const route = [goal];
  let cursor = goal;
  while (!(cursor.x === start.x && cursor.y === start.y)) {
    cursor = parent.get(cellKey(cursor.x, cursor.y));
    route.push(cursor);
  }
  return route.reverse();
}

function deadEnds(maze) {
  return maze.cells.filter((cell) => {
    const open = Object.values(cell.walls).filter((wall) => !wall).length;
    return open === 1;
  });
}

// The gate sits at the far end of the longest walk. Keys hide in dead ends
// spread away from both the start and each other, so exploring pays.
export function placeTreasures(maze, start, keyCount, oilCount) {
  const { distance } = floodDistances(maze, start);
  const byDistance = [...maze.cells].sort(
    (a, b) => distance.get(cellKey(b.x, b.y)) - distance.get(cellKey(a.x, a.y)),
  );
  const gate = { x: byDistance[0].x, y: byDistance[0].y };
  const taken = new Set([cellKey(start.x, start.y), cellKey(gate.x, gate.y)]);
  const ends = deadEnds(maze)
    .filter((cell) => !taken.has(cellKey(cell.x, cell.y)))
    .sort((a, b) => distance.get(cellKey(b.x, b.y)) - distance.get(cellKey(a.x, a.y)));
  const keys = [];
  for (const cell of ends) {
    if (keys.length >= keyCount) break;
    const farFromKeys = keys.every(
      (key) => Math.abs(key.x - cell.x) + Math.abs(key.y - cell.y) >= 5,
    );
    if (!farFromKeys) continue;
    keys.push({ x: cell.x, y: cell.y, taken: false });
    taken.add(cellKey(cell.x, cell.y));
  }
  for (const cell of byDistance) {
    if (keys.length >= keyCount) break;
    if (taken.has(cellKey(cell.x, cell.y))) continue;
    keys.push({ x: cell.x, y: cell.y, taken: false });
    taken.add(cellKey(cell.x, cell.y));
  }
  const oil = [];
  const middle = byDistance.slice(Math.floor(byDistance.length / 3));
  for (const cell of middle) {
    if (oil.length >= oilCount) break;
    if (taken.has(cellKey(cell.x, cell.y))) continue;
    if (oil.some((flask) => Math.abs(flask.x - cell.x) + Math.abs(flask.y - cell.y) < 6)) continue;
    oil.push({ x: cell.x, y: cell.y, taken: false });
    taken.add(cellKey(cell.x, cell.y));
  }
  const par = routeBetween(maze, start, gate).length - 1;
  return { gate, keys, oil, par };
}
