// EMBERWICK entry point: input, game loop, and screenshot staging.
// Staging walks the true route so every shot shows a real late-game state:
// burned trail behind, fog charted, checkpoints banked.

import { newRun, movePlayer, useTool, dash, openDraft, chooseDraft, tickWardens } from './run-state.js';
import { draw, MAZE_X, MAZE_Y, CELL, DRAFT_CARDS, TOOL_BUTTONS } from './render.js';
import { cellXY } from './maze-gen.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let labIndex = 36; // Labyrinth 37/120
let modeIndex = 0;
let runNo = 37;
let state = newRun(labIndex, modeIndex, runNo);

function walkRoute(fraction, totalTime) {
  const route = state.maze.route;
  const steps = Math.floor((route.length - 1) * fraction);
  for (let i = 1; i <= steps; i++) {
    state.time = totalTime * (i / (route.length - 1));
    const a = cellXY(state.maze.w, route[i - 1]);
    const b = cellXY(state.maze.w, route[i]);
    movePlayer(state, b.x - a.x, b.y - a.y);
  }
  state.time = totalTime * fraction;
}

function placeWardensAhead() {
  const route = state.maze.route;
  [0.71, 0.78, 0.85].forEach((f, i) => {
    const cell = route[Math.floor(route.length * f)];
    if (state.wardens[i]) {
      state.wardens[i].cell = cell;
      state.wardens[i].spawn = cell;
      // Only chart the warden if it stands near explored ground, so no
      // lone lit cell floats in the fog.
      const { x, y } = cellXY(state.maze.w, cell);
      let nearSeen = false;
      for (let dy = -2; dy <= 2 && !nearSeen; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx; const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= state.maze.w || ny >= state.maze.h) continue;
          if (state.seen.has(ny * state.maze.w + nx)) { nearSeen = true; break; }
        }
      }
      if (nearSeen) state.seen.add(cell);
    }
  });
}

function stage(shot) {
  if (shot === 'cover') {
    walkRoute(0.73, 408);
    state.time = 289.4;
    state.score = 141260;
    state.tools = [2, 4, 2, 2, 1, 2, 1, 2, 1];
    state.chalk.add(state.maze.route[Math.floor(state.maze.route.length * 0.3)]);
    state.compassCells = new Set(
      state.maze.route.slice(state.steps + 1, state.steps + 11));
    state.compassCells.forEach((c) => state.seen.add(c));
    // A lantern sweep charts the halls around the exit approach too, so the
    // last stretch reads as explored ground, not a lone lit cell in fog.
    const exitCell = state.maze.route[state.maze.route.length - 1];
    const ex = exitCell % state.maze.w;
    const ey = Math.floor(exitCell / state.maze.w);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const nx = ex + dx; const ny = ey + dy;
        if (nx < 0 || ny < 0 || nx >= state.maze.w || ny >= state.maze.h) continue;
        if (dx * dx + dy * dy <= 10) state.seen.add(ny * state.maze.w + nx);
      }
    }
    placeWardensAhead();
    state.message = 'Checkpoint 3/4 banked. The exit burns green ahead — wardens patrol the last halls.';
  } else if (shot === 'draft') {
    walkRoute(0.42, 400);
    state.time = 168.5;
    state.score = 64210;
    placeWardensAhead();
    openDraft(state);
  } else if (shot === 'ledger') {
    walkRoute(1, 259.2);
    state.time = 259.2;
    state.score = 142860;
    openDraft(state);
    state.relicsHeld.push(...state.draftChoices.slice(0, 2));
    state.view = 'ledger';
  } else if (shot === 'ghost') {
    modeIndex = 2; // Ghost Race
    state = newRun(labIndex, modeIndex, runNo);
    walkRoute(0.55, 217.5);
    state.ghostFrac = 0.48;
    state.time = state.ghostTime * state.ghostFrac - 9.2;
    state.score = 88420;
    placeWardensAhead();
    state.view = 'ghost';
    state.message = 'Your best run is the cyan trail. Stay ahead — the fire seals every step.';
  }
}

// Screenshot staging hooks: ?shot=cover|draft|ledger|ghost
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot);

function restart(nextLab = false, nextMode = false) {
  if (nextLab) labIndex = (labIndex + 1) % 120;
  if (nextMode) modeIndex = (modeIndex + 1) % 4;
  runNo++;
  state = newRun(labIndex, modeIndex, runNo);
  if (modeIndex === 2) state.view = 'ghost';
}

const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

addEventListener('keydown', (event) => {
  if (KEYS[event.code]) {
    event.preventDefault();
    const [dx, dy] = KEYS[event.code];
    movePlayer(state, dx, dy);
    return;
  }
  if (event.code === 'Space') { event.preventDefault(); dash(state); return; }
  if (event.code === 'Tab') {
    event.preventDefault();
    if (state.view === 'draft') state.view = 'play';
    else openDraft(state);
    return;
  }
  if (event.code === 'KeyM') { restart(false, true); return; }
  if (event.code === 'KeyN') { restart(true, false); return; }
  if (event.code === 'KeyR') { restart(false, false); return; }
  const digit = /^Digit([1-9])$/.exec(event.code);
  if (digit) {
    const n = Number(digit[1]);
    if (state.view === 'draft' && n <= 3) chooseDraft(state, n - 1);
    else useTool(state, n - 1);
  }
});

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (1280 / rect.width);
  const y = (event.clientY - rect.top) * (720 / rect.height);
  if (state.view === 'draft') {
    const i = DRAFT_CARDS.findIndex((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
    if (i >= 0) chooseDraft(state, i);
    return;
  }
  const tool = TOOL_BUTTONS.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (tool >= 0) { useTool(state, tool); return; }
  const cx = Math.floor((x - MAZE_X) / CELL);
  const cy = Math.floor((y - MAZE_Y) / CELL);
  const p = cellXY(state.maze.w, state.player);
  const dx = cx - p.x; const dy = cy - p.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) movePlayer(state, dx, dy);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot && !state.escaped && state.view !== 'draft') {
    state.time += dt;
    if (modeIndex === 2) {
      state.ghostFrac = Math.min(1, state.time / state.ghostTime);
      if (state.view === 'play') state.view = 'ghost';
    }
    tickWardens(state, dt);
  }
  // Staged screenshots render at a fixed instant so captures are identical
  // on every run; live play animates with the real clock.
  draw(ctx, state, shot ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
