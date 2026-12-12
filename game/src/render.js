// All drawing: header, maze with fog and fire trail, minimap, tools,
// message box, census strip, plus draft / ledger / ghost-race views.

import { CENSUS, TOOLS } from './catalog.js';
import { cellXY } from './maze-gen.js';
import { formatTime, formatScore, chartedPct } from './run-state.js';

export const MAZE_X = 18; export const MAZE_Y = 82; export const CELL = 26;
export const PANEL_X = 842; export const PANEL_W = 420;
export const DRAFT_CARDS = [0, 1, 2].map((i) => ({ x: 100 + i * 370, y: 168, w: 340, h: 404 }));
export const TOOL_BUTTONS = TOOLS.map((t, i) => ({
  x: PANEL_X + (i % 3) * 142, y: 430 + Math.floor(i / 3) * 58, w: 136, h: 52,
}));

const INK = '#f2ead9'; const DIM = '#b8ab90'; const PANEL = '#17130e';
const LINE = '#3d3222'; const FIRE = '#ff7a1a'; const EXIT_GREEN = '#37e08b';
const GHOST_CYAN = '#37d5e8';

function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.font = `500 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = ''; let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, ly, size, color, 'left', '500');
      line = word; ly += lineH;
    } else line = trial;
  }
  if (line) text(ctx, line, x, ly, size, color, 'left', '500');
  return ly;
}

function drawHeader(ctx, state) {
  ctx.fillStyle = '#100c08';
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = FIRE;
  ctx.fillRect(0, 72, 1280, 3);
  text(ctx, 'EMBERWICK', 18, 27, 31, INK, 'left', '800');
  text(ctx, 'the maze burns behind you', 212, 29, 16, '#ffb35c', 'left', '600');
  const info = state.info;
  text(ctx,
    `Labyrinth ${info.number}/120 · ${info.name} · ${state.mode.name} · Run #${state.runNo}`,
    18, 56, 15, DIM);
  // Checkpoint pips
  for (let i = 0; i < 4; i++) {
    const x = 560 + i * 30;
    ctx.beginPath();
    ctx.arc(x, 30, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < state.checkpointIdx ? EXIT_GREEN : '#33291a';
    ctx.fill();
    ctx.strokeStyle = LINE; ctx.stroke();
    text(ctx, String(i + 1), x, 31, 12, i < state.checkpointIdx ? '#0b2417' : DIM, 'center', '800');
  }
  text(ctx, `CHECKPOINT ${state.checkpointIdx}/4`, 620, 56, 14, DIM, 'center', '700');
  text(ctx, 'TIME', 800, 18, 13, DIM, 'center', '700');
  text(ctx, formatTime(state.time), 800, 44, 30, INK, 'center', '800');
  text(ctx, 'SCORE', 960, 18, 13, DIM, 'center', '700');
  text(ctx, formatScore(state.score), 960, 44, 30, '#ffd98a', 'center', '800');
  text(ctx, 'MAP CHARTED', 1118, 18, 13, DIM, 'center', '700');
  text(ctx, `${chartedPct(state)}%`, 1118, 44, 30, INK, 'center', '800');
  text(ctx, `${state.steps} steps`, 1264, 44, 14, DIM, 'right');
}

function drawMaze(ctx, state, now) {
  const { maze } = state;
  const biome = state.info.biome;
  const mw = maze.w * CELL; const mh = maze.h * CELL;
  panel(ctx, MAZE_X - 6, MAZE_Y - 6, mw + 12, mh + 12, '#0d0a07');
  const pulse = 0.65 + 0.35 * Math.sin(now / 280);
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    const { x, y } = cellXY(maze.w, idx);
    const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
    const seen = state.seen.has(idx);
    if (!seen) {
      ctx.fillStyle = biome.fog;
      ctx.fillRect(px, py, CELL, CELL);
      continue;
    }
    ctx.fillStyle = state.burned.has(idx) ? '#3a1c08' : biome.floorSeen;
    ctx.fillRect(px, py, CELL, CELL);
    if (state.burned.has(idx)) {
      // Fire trail: the only orange in the maze.
      ctx.fillStyle = FIRE;
      const flicker = 3 + Math.sin(now / 160 + idx) * 1.2;
      ctx.beginPath();
      ctx.arc(px + CELL / 2, py + CELL / 2, flicker + 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffc46b';
      ctx.beginPath();
      ctx.arc(px + CELL / 2, py + CELL / 2, flicker, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.compassCells.has(idx)) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(px + CELL / 2, py + CELL / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.chalk.has(idx)) text(ctx, '✕', px + CELL / 2, py + CELL / 2, 14, '#ffffff', 'center', '800');
    if (state.relicsOnMap.has(idx)) {
      text(ctx, '◆', px + CELL / 2, py + CELL / 2, 16, '#ffd98a', 'center', '800');
    }
  }
  // Walls between non-adjacent seen cells.
  ctx.strokeStyle = biome.wall;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    if (!state.seen.has(idx)) continue;
    const { x, y } = cellXY(maze.w, idx);
    const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
    const adj = maze.adj[idx];
    if (y === 0 || !adj.includes(idx - maze.w)) { ctx.moveTo(px, py); ctx.lineTo(px + CELL, py); }
    if (x === 0 || !adj.includes(idx - 1)) { ctx.moveTo(px, py); ctx.lineTo(px, py + CELL); }
    if (y === maze.h - 1) { ctx.moveTo(px, py + CELL); ctx.lineTo(px + CELL, py + CELL); }
    if (x === maze.w - 1) { ctx.moveTo(px + CELL, py); ctx.lineTo(px + CELL, py + CELL); }
  }
  ctx.stroke();
  // Start marker
  {
    const { x, y } = cellXY(maze.w, maze.start);
    text(ctx, 'S', MAZE_X + x * CELL + CELL / 2, MAZE_Y + y * CELL + CELL / 2, 14, '#ffffff', 'center', '800');
  }
  // Exit: the only green thing, pulsing, labelled.
  {
    const { x, y } = cellXY(maze.w, maze.exit);
    const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
    ctx.save();
    ctx.shadowColor = EXIT_GREEN;
    ctx.shadowBlur = 18 * pulse;
    ctx.fillStyle = EXIT_GREEN;
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, CELL - 4, CELL - 4, 5);
    ctx.fill();
    ctx.restore();
    text(ctx, '➜', px + CELL / 2, py + CELL / 2 + 1, 15, '#06281a', 'center', '800');
    const labelW = 52;
    const lx = Math.min(px + CELL / 2 - labelW / 2, MAZE_X + mw - labelW - 2);
    const ly = py < MAZE_Y + 30 ? py + CELL + 4 : py - 24;
    ctx.fillStyle = '#0b3d27';
    ctx.beginPath();
    ctx.roundRect(lx, ly, labelW, 20, 6);
    ctx.fill();
    ctx.strokeStyle = EXIT_GREEN; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'EXIT', lx + labelW / 2, ly + 11, 13, EXIT_GREEN, 'center', '800');
  }
  // Ghost trail (cyan, dotted) under the player.
  if (state.ghostFrac > 0) {
    const upto = Math.floor(maze.route.length * state.ghostFrac);
    for (let i = 0; i <= upto; i += 2) {
      const { x, y } = cellXY(maze.w, maze.route[i]);
      const gx = MAZE_X + x * CELL + CELL / 2; const gy = MAZE_Y + y * CELL + CELL / 2;
      ctx.strokeStyle = GHOST_CYAN;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(gx, gy, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = GHOST_CYAN;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    const head = cellXY(maze.w, maze.route[upto]);
    const hx = MAZE_X + head.x * CELL + CELL / 2;
    const hy = MAZE_Y + head.y * CELL + CELL / 2;
    ctx.strokeStyle = GHOST_CYAN; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.stroke();
    const lw = 62;
    const lx = Math.max(MAZE_X + 2, Math.min(hx - lw / 2, MAZE_X + mw - lw - 2));
    const ly = Math.max(MAZE_Y + 4, hy - 34);
    ctx.fillStyle = '#07303a';
    ctx.beginPath(); ctx.roundRect(lx, ly, lw, 20, 6); ctx.fill();
    ctx.strokeStyle = GHOST_CYAN; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'GHOST', lx + lw / 2, ly + 11, 13, GHOST_CYAN, 'center', '800');
  }
  // Wardens
  for (const wd of state.wardens) {
    if (!state.seen.has(wd.cell)) continue;
    const { x, y } = cellXY(maze.w, wd.cell);
    const cx = MAZE_X + x * CELL + CELL / 2; const cy = MAZE_Y + y * CELL + CELL / 2;
    ctx.fillStyle = wd.frozen ? '#8fb7c9' : '#c94f6d';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 8, cy + 7); ctx.lineTo(cx - 8, cy + 7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy + 1, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Player with lantern glow
  {
    const { x, y } = cellXY(maze.w, state.player);
    const cx = MAZE_X + x * CELL + CELL / 2; const cy = MAZE_Y + y * CELL + CELL / 2;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, CELL * 3.2);
    glow.addColorStop(0, 'rgba(255,214,140,0.34)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - CELL * 3.2, cy - CELL * 3.2, CELL * 6.4, CELL * 6.4);
    ctx.fillStyle = '#fff6e0';
    ctx.strokeStyle = '#7a4d16'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b1c0c';
    ctx.beginPath();
    ctx.arc(cx + state.facing.dx * 3.5, cy + state.facing.dy * 3.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMinimap(ctx, state) {
  const { maze } = state;
  const mc = 12;
  const mx = PANEL_X + 24; const my = 108;
  panel(ctx, PANEL_X, 82, PANEL_W, 316);
  text(ctx, 'MINIMAP — charted as you explore', PANEL_X + 16, 97, 14, DIM, 'left', '700');
  text(ctx, `${chartedPct(state)}%`, PANEL_X + PANEL_W - 16, 97, 16, INK, 'right', '800');
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    const { x, y } = cellXY(maze.w, idx);
    const px = mx + x * mc; const py = my + y * mc;
    if (!state.seen.has(idx)) { ctx.fillStyle = '#0d0a07'; }
    else if (state.burned.has(idx)) ctx.fillStyle = FIRE;
    else ctx.fillStyle = '#57462e';
    ctx.fillRect(px, py, mc - 1, mc - 1);
  }
  const dot = (idx, color, r = 4.5) => {
    const { x, y } = cellXY(maze.w, idx);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx + x * mc + mc / 2, my + y * mc + mc / 2, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(maze.exit, EXIT_GREEN, 5.5);
  state.wardens.forEach((wd) => { if (state.seen.has(wd.cell)) dot(wd.cell, '#c94f6d', 3.6); });
  state.chalk.forEach((c) => dot(c, '#ffffff', 2.6));
  dot(state.player, '#ffffff', 5);
  text(ctx, 'orange = burned shut · green = exit · white = you',
    PANEL_X + PANEL_W / 2, 382, 13.5, DIM, 'center');
}

function drawTools(ctx, state) {
  text(ctx, 'TOOLS — press 1-9 or click', PANEL_X + 2, 416, 14, DIM, 'left', '700');
  TOOLS.forEach((tool, i) => {
    const b = TOOL_BUTTONS[i];
    const count = state.tools[i];
    panel(ctx, b.x, b.y, b.w, b.h, count > 0 ? '#211a11' : '#14100b');
    text(ctx, tool.key, b.x + 14, b.y + 17, 15, '#ffb35c', 'center', '800');
    text(ctx, tool.name, b.x + 28, b.y + 17, 15.5, count > 0 ? INK : DIM, 'left', '700');
    text(ctx, `x${count}`, b.x + b.w - 12, b.y + 17, 15, count > 0 ? '#ffd98a' : DIM, 'right', '800');
    text(ctx, tool.effect, b.x + 10, b.y + 38, 11, DIM, 'left', '500');
  });
}

function drawMessage(ctx, state) {
  panel(ctx, PANEL_X, 612, PANEL_W, 64, '#1d1509');
  text(ctx, 'WARDEN WATCH', PANEL_X + 14, 626, 12, '#ffb35c', 'left', '800');
  wrap(ctx, state.message, PANEL_X + 14, 644, PANEL_W - 28, 14.5, INK, 18);
}

function drawFooter(ctx, state) {
  text(ctx,
    'WASD move · Space dash · Tab draft · M mode · N next · R restart · click neighbour',
    18, 650, 14.5, DIM);
  const held = state.relicsHeld.length
    ? `Relics held: ${state.relicsHeld.map((r) => r.name).join(' · ')}`
    : 'Relics hide in dead ends — ◆ marks one. Draft with Tab after each checkpoint.';
  text(ctx, held.length > 108 ? `${held.slice(0, 107)}…` : held, 18, 672, 14.5, '#ffd98a');
  // Census strip: permanent, bottom of every screen.
  ctx.fillStyle = '#100c08';
  ctx.fillRect(0, 688, 1280, 32);
  ctx.fillStyle = FIRE;
  ctx.fillRect(0, 688, 1280, 2);
  text(ctx, CENSUS, 640, 705, 18, INK, 'center', '800');
}

function drawDraft(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,4,0.88)';
  ctx.fillRect(0, 75, 1280, 613);
  text(ctx, 'RELIC DRAFT — choose one, the maze keeps the rest', 640, 122, 30, INK, 'center', '800');
  text(ctx, 'Every relic is a bargain: a green gain, a red cost. Press 1, 2 or 3.',
    640, 150, 16, DIM, 'center');
  const tierColor = { Common: '#b8ab90', Rare: '#6fc3ff', Epic: '#c792ff', Legendary: '#ffd98a' };
  state.draftChoices.forEach((relic, i) => {
    const c = DRAFT_CARDS[i];
    panel(ctx, c.x, c.y, c.w, c.h, '#1d1710');
    ctx.strokeStyle = tierColor[relic.tier];
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 12); ctx.stroke();
    text(ctx, relic.tier.toUpperCase(), c.x + c.w / 2, c.y + 34, 16, tierColor[relic.tier], 'center', '800');
    ctx.fillStyle = '#2b2114';
    ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + 104, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tierColor[relic.tier]; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, relic.emblem, c.x + c.w / 2, c.y + 106, 40, tierColor[relic.tier], 'center', '800');
    wrap(ctx, relic.name, c.x + 24, c.y + 172, c.w - 48, 23, INK, 28);
    wrap(ctx, `+ ${relic.gain}`, c.x + 24, c.y + 232, c.w - 48, 16.5, EXIT_GREEN, 21);
    wrap(ctx, `- ${relic.cost}`, c.x + 24, c.y + 278, c.w - 48, 16.5, '#ff7a6b', 21);
    text(ctx, `POWER ${relic.power}`, c.x + c.w / 2, c.y + 316, 17, DIM, 'center', '800');
    ctx.fillStyle = '#33291a';
    ctx.beginPath(); ctx.roundRect(c.x + 70, c.y + 340, c.w - 140, 40, 8); ctx.fill();
    text(ctx, `PRESS ${i + 1}`, c.x + c.w / 2, c.y + 361, 17, INK, 'center', '800');
  });
}

function drawLedger(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,4,0.88)';
  ctx.fillRect(0, 75, 1280, 613);
  panel(ctx, 240, 104, 800, 548, '#1a140d');
  text(ctx, 'ESCAPED — RUN LEDGER', 640, 142, 32, EXIT_GREEN, 'center', '800');
  text(ctx, `${state.info.name} · ${state.mode.name} · Run #${state.runNo} · ${state.steps} steps`,
    640, 172, 16, DIM, 'center');
  const cols = { label: 300, you: 610, ghost: 760, diff: 920 };
  text(ctx, 'CHECKPOINT', cols.label, 214, 14, DIM, 'left', '800');
  text(ctx, 'YOU', cols.you, 214, 14, DIM, 'center', '800');
  text(ctx, 'GHOST (BEST)', cols.ghost, 214, 14, DIM, 'center', '800');
  text(ctx, 'DIFF', cols.diff, 214, 14, DIM, 'center', '800');
  ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(292, 230); ctx.lineTo(988, 230); ctx.stroke();
  const ghostSplits = [0.2, 0.4, 0.6, 0.8].map((f) => state.ghostTime * f);
  for (let i = 0; i < 4; i++) {
    const y = 262 + i * 44;
    const you = state.splits[i] ?? state.time * (0.2 * (i + 1));
    const diff = you - ghostSplits[i];
    text(ctx, `Checkpoint ${i + 1} · ${(i + 1) * 20}% route`, cols.label, y, 17, INK);
    text(ctx, formatTime(you), cols.you, y, 17, INK, 'center', '700');
    text(ctx, formatTime(ghostSplits[i]), cols.ghost, y, 17, GHOST_CYAN, 'center', '700');
    text(ctx, `${diff <= 0 ? '-' : '+'}${Math.abs(diff).toFixed(1)}s`, cols.diff, y, 17,
      diff <= 0 ? EXIT_GREEN : '#ff7a6b', 'center', '800');
  }
  ctx.beginPath(); ctx.moveTo(292, 446); ctx.lineTo(988, 446); ctx.stroke();
  const finalDiff = state.time - state.ghostTime;
  text(ctx, 'Final escape', cols.label, 478, 19, INK, 'left', '800');
  text(ctx, formatTime(state.time), cols.you, 478, 19, INK, 'center', '800');
  text(ctx, formatTime(state.ghostTime), cols.ghost, 478, 19, GHOST_CYAN, 'center', '800');
  text(ctx, `${finalDiff <= 0 ? '-' : '+'}${Math.abs(finalDiff).toFixed(1)}s`, cols.diff, 478, 19,
    finalDiff <= 0 ? EXIT_GREEN : '#ff7a6b', 'center', '800');
  text(ctx, `Map charted ${chartedPct(state)}% · Relics ${state.relicsHeld.length} · Warden catches ${state.catches}`,
    640, 524, 17, DIM, 'center');
  text(ctx, `FINAL SCORE ${formatScore(state.score)}`, 640, 560, 28, '#ffd98a', 'center', '800');
  text(ctx, 'N next labyrinth · Tab draft a relic · R run it again', 640, 600, 15, DIM, 'center');
}

function drawGhostBanner(ctx, state) {
  const ahead = state.ghostTime * state.ghostFrac;
  const delta = ahead - state.time;
  const label = delta >= 0
    ? `GHOST RACE — you are ${delta.toFixed(1)}s AHEAD of your best run`
    : `GHOST RACE — you are ${Math.abs(delta).toFixed(1)}s BEHIND your best run`;
  ctx.font = '800 19px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 44;
  const x = MAZE_X + (state.maze.w * CELL - w) / 2;
  ctx.fillStyle = '#07303a';
  ctx.beginPath(); ctx.roundRect(x, MAZE_Y + 10, w, 38, 19); ctx.fill();
  ctx.strokeStyle = GHOST_CYAN; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, MAZE_Y + 30, 19, '#d9f7ff', 'center', '800');
}

export function draw(ctx, state, now = 0) {
  ctx.fillStyle = '#0b0906';
  ctx.fillRect(0, 0, 1280, 720);
  drawHeader(ctx, state);
  drawMaze(ctx, state, now);
  drawMinimap(ctx, state);
  drawTools(ctx, state);
  drawMessage(ctx, state);
  drawFooter(ctx, state);
  if (state.view === 'ghost') drawGhostBanner(ctx, state);
  if (state.view === 'draft') drawDraft(ctx, state);
  if (state.view === 'ledger') drawLedger(ctx, state);
}
