// Run state: movement burns the cell you leave, fog charts as you explore,
// wardens hunt the corridors, tools bend the rules back in your favour.

import { RELICS, TOOLS, WARDENS, MODES, labyrinthInfo } from './catalog.js';
import { generateMaze, mulberry32, cellXY, cellIndex, shortestPath, DIRS } from './maze-gen.js';

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

export function formatScore(score) {
  return Math.max(0, Math.round(score)).toLocaleString('en-US');
}

export function chartedPct(state) {
  return Math.round((state.seen.size / (state.maze.w * state.maze.h)) * 100);
}

export function revealAround(state, idx, radius) {
  const { w, h } = state.maze;
  const { x, y } = cellXY(w, idx);
  let fresh = 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius + radius * 0.6) continue;
      const nx = x + dx; const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = cellIndex(w, nx, ny);
      if (!state.seen.has(n)) { state.seen.add(n); fresh++; }
    }
  }
  return fresh;
}

export function newRun(labIndex = 36, modeIndex = 0, runNo = 37) {
  const info = labyrinthInfo(labIndex);
  const maze = generateMaze(info.seed + modeIndex * 104729);
  const rng = mulberry32(info.seed ^ 0x9e3779b9);
  const state = {
    labIndex, info, maze, rng,
    mode: MODES[modeIndex], modeIndex, runNo,
    player: maze.start, facing: { dx: 1, dy: 0 },
    burned: new Set(), seen: new Set(), chalk: new Set(),
    compassCells: new Set(), trail: [maze.start],
    time: 0, score: 0, steps: 0, catches: 0,
    tools: TOOLS.map((t) => t.start),
    ashWalk: 0, freezeUntil: 0, dashReadyAt: 0,
    checkpointIdx: 0, splits: [],
    ghostTime: 268.4, ghostFrac: 0,
    relicsHeld: [], relicsOnMap: new Map(),
    wardens: [], view: 'play', escaped: false,
    message: 'The corridor behind you burns. Choose well — there is no way back.',
    draftChoices: [], wardenClock: 0, started: true,
  };
  // Relic pickups hide in dead ends, spread across the maze.
  const ends = [...maze.deadEnds];
  for (let i = ends.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ends[i], ends[j]] = [ends[j], ends[i]];
  }
  ends.slice(0, 6).forEach((cell, i) => {
    state.relicsOnMap.set(cell, RELICS[(labIndex * 7 + i * 11) % RELICS.length]);
  });
  // Three wardens patrol, drawn from the 16-warden roster.
  const far = maze.route.slice(Math.floor(maze.route.length * 0.45));
  for (let i = 0; i < 3; i++) {
    const def = WARDENS[(labIndex + i * 5) % WARDENS.length];
    const spawn = far[Math.floor(rng() * far.length)] ?? maze.exit;
    state.wardens.push({ def, cell: spawn, spawn, frozen: false });
  }
  revealAround(state, state.player, 5); // lantern ring charts the fog
  state.seen.add(maze.exit);
  return state;
}

function award(state, points) { state.score += points; }

export function movePlayer(state, dx, dy) {
  if (state.escaped || state.view !== 'play') return false;
  const { w, h, adj } = state.maze;
  const { x, y } = cellXY(w, state.player);
  const nx = x + dx; const ny = y + dy;
  state.facing = { dx, dy };
  if (nx < 0 || ny < 0 || nx >= w || ny >= h) return false;
  const target = cellIndex(w, nx, ny);
  if (!adj[state.player].includes(target)) {
    state.message = 'Solid wall. The Iron Key (9) opens one wall you face.';
    return false;
  }
  if (state.burned.has(target) && state.ashWalk <= 0) {
    state.message = 'That corridor is burned shut. Douse it (1) or Ash-Walk (6).';
    return false;
  }
  if (state.burned.has(target)) state.ashWalk--;
  // The core rule: the cell you leave ignites and seals behind you.
  state.burned.add(state.player);
  state.player = target;
  state.trail.push(target);
  state.steps++;
  const fresh = revealAround(state, target, 5);
  award(state, 90 + fresh * 35);
  if (state.relicsOnMap.has(target)) {
    const relic = state.relicsOnMap.get(target);
    state.relicsOnMap.delete(target);
    state.relicsHeld.push(relic);
    award(state, 1500 + relic.power * 20);
    state.message = `Relic claimed: ${relic.name} (${relic.tier}). ${relic.gain}.`;
  }
  const cp = state.maze.checkpoints[state.checkpointIdx];
  if (target === cp && state.checkpointIdx < 4) {
    state.splits.push(state.time);
    state.checkpointIdx++;
    award(state, 5000);
    state.message = `Checkpoint ${state.checkpointIdx}/4 banked at ${formatTime(state.time)}. Keep moving.`;
  }
  if (target === state.maze.exit) {
    state.escaped = true;
    state.view = 'ledger';
    award(state, Math.max(0, 30000 - state.time * 40) + chartedPct(state) * 120);
    state.message = 'Escaped. The maze keeps burning without you.';
  }
  return true;
}

export function dash(state) {
  if (state.time < state.dashReadyAt) return;
  state.dashReadyAt = state.time + 2.5;
  for (let i = 0; i < 3; i++) {
    if (!movePlayer(state, state.facing.dx, state.facing.dy)) break;
  }
  state.message = 'Dash! Three cells, three fresh fires behind you.';
}

export function useTool(state, index) {
  if (state.tools[index] <= 0) {
    state.message = `${TOOLS[index].name} is spent. Relic drafts restock tools.`;
    return false;
  }
  const { w, h } = state.maze;
  const { x, y } = cellXY(w, state.player);
  let used = true;
  switch (index) {
    case 0: { // Douse: reopen burned neighbours
      let opened = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx; const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (state.burned.delete(cellIndex(w, nx, ny))) opened++;
      }
      state.message = opened ? `Douse hisses — ${opened} burned cells reopen.` : 'Nothing burned within reach to douse.';
      used = opened > 0;
      break;
    }
    case 1: // Chalk
      state.chalk.add(state.player);
      revealAround(state, state.player, 2);
      state.message = 'Chalk mark left. It shows on the minimap forever.';
      break;
    case 2: { // Compass: reveal next route cells from here
      const path = shortestPath(state.maze.adj, state.player, state.maze.exit, state.burned);
      state.compassCells = new Set(path.slice(0, 14));
      path.slice(0, 14).forEach((c) => state.seen.add(c));
      state.message = path.length
        ? 'Compass needle settles: the pale dots are your next route.'
        : 'Compass spins — every route is burned. Douse or Ash-Walk.';
      break;
    }
    case 3: // Snare
      state.freezeUntil = state.time + 8;
      state.message = 'Snare snaps shut. Every warden freezes for 8 seconds.';
      break;
    case 4: // Bell
      state.freezeUntil = state.time + 6;
      state.wardens.forEach((wd) => state.seen.add(wd.cell));
      state.message = 'The bell tolls: wardens freeze and show on the map.';
      break;
    case 5: // Ash-Walk
      state.ashWalk += 5;
      state.message = 'Ash-Walk: you may cross 5 burned cells unharmed.';
      break;
    case 6: // Flare
      revealAround(state, state.player, 9);
      award(state, 600);
      state.message = 'Flare blooms — a wide ring of fog burns away.';
      break;
    case 7: // Lantern oil
      revealAround(state, state.player, 7);
      award(state, 300);
      state.message = 'Lantern oil poured. The charted map grows.';
      break;
    case 8: { // Iron Key: open the faced wall
      const nx = x + state.facing.dx; const ny = y + state.facing.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) { used = false; break; }
      const target = cellIndex(w, nx, ny);
      if (state.maze.adj[state.player].includes(target)) {
        state.message = 'No wall that way — face a wall first, then turn the key.';
        used = false;
        break;
      }
      state.maze.adj[state.player].push(target);
      state.maze.adj[target].push(state.player);
      state.seen.add(target);
      state.message = 'The Iron Key grinds. A new passage opens.';
      break;
    }
    default:
      used = false;
  }
  if (used) state.tools[index]--;
  return used;
}

export function openDraft(state) {
  const base = (state.labIndex * 13 + state.runNo * 7 + state.relicsHeld.length * 3) % RELICS.length;
  state.draftChoices = [0, 17, 31].map((off) => RELICS[(base + off) % RELICS.length]);
  state.view = 'draft';
}

export function chooseDraft(state, i) {
  const relic = state.draftChoices[i];
  if (!relic) return;
  state.relicsHeld.push(relic);
  state.tools = state.tools.map((n, t) => n + (t === i ? 2 : 0));
  award(state, relic.power * 30);
  state.view = 'play';
  state.message = `Drafted ${relic.name}. ${relic.gain} — but ${relic.cost.toLowerCase()}.`;
}

export function tickWardens(state, dt) {
  state.wardenClock += dt;
  if (state.wardenClock < 0.65) return;
  state.wardenClock = 0;
  const frozen = state.time < state.freezeUntil;
  for (const wd of state.wardens) {
    wd.frozen = frozen;
    if (frozen || state.escaped) continue;
    const path = shortestPath(state.maze.adj, wd.cell, state.player);
    const dist = path.length - 1;
    let next = null;
    if (dist > 0 && dist <= wd.def.sight) {
      next = path[1];
    } else {
      const options = state.maze.adj[wd.cell];
      next = options[Math.floor(state.rng() * options.length)];
    }
    if (next == null) continue;
    wd.cell = next;
    if (wd.cell === state.player) {
      state.catches++;
      state.time += 15;
      state.score = Math.max(0, state.score - 4000);
      wd.cell = wd.spawn;
      state.message = `${wd.def.name} caught you: +15s, -4,000 score. It slinks back to its post.`;
    }
  }
}

// How far along the true route the player stands, 0..1 (off-route keeps
// the last trail position's fraction).
export function routeFraction(state) {
  const i = state.maze.route.indexOf(state.player);
  return i < 0 ? 0 : i / (state.maze.route.length - 1);
}

export { DIRS };
