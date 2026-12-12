// Seeded procedural maze: recursive backtracker plus braided loops so a
// burned corridor is a setback, not always a dead run.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DIRS = [
  { dx: 0, dy: -1, name: 'north' },
  { dx: 1, dy: 0, name: 'east' },
  { dx: 0, dy: 1, name: 'south' },
  { dx: -1, dy: 0, name: 'west' },
];

export function cellIndex(w, x, y) { return y * w + x; }
export function cellXY(w, idx) { return { x: idx % w, y: Math.floor(idx / w) }; }

function link(adj, a, b) {
  if (!adj[a].includes(b)) adj[a].push(b);
  if (!adj[b].includes(a)) adj[b].push(a);
}

export function generateMaze(seed, w = 31, h = 21) {
  const rng = mulberry32(seed);
  const total = w * h;
  const adj = Array.from({ length: total }, () => []);
  const visited = new Uint8Array(total);
  const start = cellIndex(w, 0, h - 1); // bottom-left
  const stack = [start];
  visited[start] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const { x, y } = cellXY(w, cur);
    const options = [];
    for (const d of DIRS) {
      const nx = x + d.dx; const ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = cellIndex(w, nx, ny);
      if (!visited[n]) options.push(n);
    }
    if (!options.length) { stack.pop(); continue; }
    const next = options[Math.floor(rng() * options.length)];
    link(adj, cur, next);
    visited[next] = 1;
    stack.push(next);
  }
  // Braid: knock through extra walls to create loops (~9% of cells).
  const braids = Math.floor(total * 0.09);
  for (let i = 0; i < braids; i++) {
    const x = Math.floor(rng() * w); const y = Math.floor(rng() * h);
    const d = DIRS[Math.floor(rng() * DIRS.length)];
    const nx = x + d.dx; const ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    link(adj, cellIndex(w, x, y), cellIndex(w, nx, ny));
  }
  for (const list of adj) list.sort((a, b) => a - b);

  const dist = distances(adj, start);
  let exit = start;
  for (let i = 0; i < total; i++) if (dist[i] > dist[exit]) exit = i;
  const route = shortestPath(adj, start, exit);
  const deadEnds = [];
  for (let i = 0; i < total; i++) {
    if (adj[i].length === 1 && i !== start && i !== exit) deadEnds.push(i);
  }
  const checkpoints = [0.2, 0.4, 0.6, 0.8].map((f) =>
    route[Math.min(route.length - 1, Math.floor(route.length * f))]);
  return { w, h, adj, start, exit, route, deadEnds, checkpoints, seed };
}

export function neighbours(maze, idx) {
  return maze.adj[idx];
}

export function distances(adj, from, blocked = null) {
  const dist = new Array(adj.length).fill(-1);
  const queue = [from];
  dist[from] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const n of adj[cur]) {
      if (dist[n] !== -1) continue;
      if (blocked && blocked.has(n) && n !== from) continue;
      dist[n] = dist[cur] + 1;
      queue.push(n);
    }
  }
  return dist;
}

export function shortestPath(adj, from, to, blocked = null) {
  const prev = new Array(adj.length).fill(-2);
  const queue = [from];
  prev[from] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === to) break;
    for (const n of adj[cur]) {
      if (prev[n] !== -2) continue;
      if (blocked && blocked.has(n) && n !== to) continue;
      prev[n] = cur;
      queue.push(n);
    }
  }
  if (prev[to] === -2) return [];
  const path = [];
  for (let cur = to; cur !== -1; cur = prev[cur]) path.push(cur);
  return path.reverse();
}

export function farthestCell(maze, from) {
  const dist = distances(maze.adj, from);
  let best = from;
  for (let i = 0; i < dist.length; i++) if (dist[i] > dist[best]) best = i;
  return best;
}

// Route progress of a cell: index along the shortest route, or -1 off-route.
export function routeIndex(maze, idx) {
  return maze.route.indexOf(idx);
}
