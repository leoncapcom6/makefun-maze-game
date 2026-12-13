// EMBERWICK rendering, second pass: same layout, stronger silhouettes.
// Fog is textured mist with faint wall ghosts instead of a flat void, the
// burned trail glows as one connected ember path, wardens read as horned
// hunters, and the exit is a lit portal. One readable idea per screen.

import { CENSUS, TOOLS } from './catalog.js';
import { cellXY } from './maze-gen.js';
import { formatTime, formatScore, chartedPct } from './run-state.js';

export const MAZE_X = 18; export const MAZE_Y = 82; export const CELL = 26;
export const PANEL_X = 842; export const PANEL_W = 420;
export const DRAFT_CARDS = [0, 1, 2].map((i) => ({ x: 100 + i * 370, y: 168, w: 340, h: 404 }));
export const TOOL_BUTTONS = TOOLS.map((t, i) => ({
  x: PANEL_X + (i % 3) * 142, y: 430 + Math.floor(i / 3) * 58, w: 136, h: 52,
}));

const INK = '#f4ecd9'; const DIM = '#c2b294'; const PANEL = '#17130e';
const LINE = '#463723'; const FIRE = '#ff7a1a'; const EMBER = '#ffc46b';
const EXIT_GREEN = '#37e08b'; const GHOST_CYAN = '#37d5e8';
const WARDEN_RED = '#e5484d';

// Deterministic per-cell hash so mist and sparks never shimmer randomly.
function hash(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 13; x = (x * 1274126177) >>> 0; x ^= x >> 16;
  return (x >>> 0) / 4294967295;
}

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
  const grad = ctx.createLinearGradient(0, 0, 0, 72);
  grad.addColorStop(0, '#171008'); grad.addColorStop(1, '#0e0a06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = FIRE;
  ctx.fillRect(0, 72, 1280, 3);
  ctx.fillStyle = 'rgba(255,122,26,0.25)';
  ctx.fillRect(0, 75, 1280, 5);
  text(ctx, 'EMBERWICK', 18, 27, 32, INK, 'left', '800');
  text(ctx, 'the maze burns behind you', 216, 29, 16, '#ffb35c', 'left', '600');
  const info = state.info;
  text(ctx,
    `Labyrinth ${info.number}/120 · ${info.name} · ${state.mode.name} · Run #${state.runNo}`,
    18, 56, 15, DIM);
  for (let i = 0; i < 4; i++) {
    const x = 560 + i * 30;
    ctx.beginPath();
    ctx.arc(x, 30, 11, 0, Math.PI * 2);
    ctx.fillStyle = i < state.checkpointIdx ? EXIT_GREEN : '#33291a';
    ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, String(i + 1), x, 31, 12, i < state.checkpointIdx ? '#0b2417' : DIM, 'center', '800');
  }
  text(ctx, `CHECKPOINT ${state.checkpointIdx}/4`, 620, 56, 14, DIM, 'center', '700');
  text(ctx, 'TIME', 800, 18, 13, DIM, 'center', '700');
  text(ctx, formatTime(state.time), 800, 44, 31, INK, 'center', '800');
  text(ctx, 'SCORE', 960, 18, 13, DIM, 'center', '700');
  text(ctx, formatScore(state.score), 960, 44, 31, '#ffd98a', 'center', '800');
  text(ctx, 'MAP CHARTED', 1118, 18, 13, DIM, 'center', '700');
  text(ctx, `${chartedPct(state)}%`, 1118, 44, 31, INK, 'center', '800');
  text(ctx, `${state.steps} steps`, 1264, 44, 14, DIM, 'right');
}

function cellCenter(maze, idx) {
  const { x, y } = cellXY(maze.w, idx);
  return [MAZE_X + x * CELL + CELL / 2, MAZE_Y + y * CELL + CELL / 2];
}

// Uncharted ground: layered mist, faint wall ghosts, drifting ember motes.
function drawFogCell(ctx, state, idx, px, py, now) {
  const biome = state.info.biome;
  ctx.fillStyle = biome.fog;
  ctx.fillRect(px, py, CELL, CELL);
  const h = hash(idx * 7 + state.info.number);
  ctx.fillStyle = `rgba(150,170,200,${0.03 + h * 0.05})`;
  ctx.beginPath();
  ctx.ellipse(px + 6 + h * 14, py + 8 + hash(idx) * 10, 15, 7, h * 2, 0, Math.PI * 2);
  ctx.fill();
  if (h > 0.86) {
    const tw = 0.35 + 0.3 * Math.sin(now / 900 + idx);
    ctx.fillStyle = `rgba(255,180,92,${tw})`;
    ctx.beginPath();
    ctx.arc(px + 4 + h * 18, py + 5 + hash(idx * 3) * 16, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFogWalls(ctx, state) {
  const { maze } = state;
  ctx.strokeStyle = 'rgba(140,165,195,0.13)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    if (state.seen.has(idx)) continue;
    const { x, y } = cellXY(maze.w, idx);
    const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
    const adj = maze.adj[idx];
    if (y === 0 || !adj.includes(idx - maze.w)) { ctx.moveTo(px, py); ctx.lineTo(px + CELL, py); }
    if (x === 0 || !adj.includes(idx - 1)) { ctx.moveTo(px, py); ctx.lineTo(px, py + CELL); }
  }
  ctx.stroke();
}

function drawFloor(ctx, state, idx, px, py) {
  const biome = state.info.biome;
  const { x, y } = cellXY(state.maze.w, idx);
  ctx.fillStyle = state.burned.has(idx) ? '#40200a' : biome.floorSeen;
  ctx.fillRect(px, py, CELL, CELL);
  if ((x + y) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fillRect(px, py, CELL, CELL);
  }
  const h = hash(idx * 11);
  if (h > 0.72 && !state.burned.has(idx)) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.arc(px + 5 + h * 16, py + 6 + hash(idx * 5) * 14, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The signature: one connected river of fire sealing the route behind you.
function drawFireTrail(ctx, state, now) {
  const { maze } = state;
  const burned = [...state.burned].filter((i) => state.seen.has(i));
  if (!burned.length) return;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Wide soft underglow between neighbouring burned cells.
  for (const [width, style] of [[19, 'rgba(255,90,10,0.20)'], [12, 'rgba(255,122,26,0.55)']]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const idx of burned) {
      const [cx, cy] = cellCenter(maze, idx);
      for (const n of maze.adj[idx]) {
        if (n > idx && state.burned.has(n)) {
          const [nx, ny] = cellCenter(maze, n);
          ctx.moveTo(cx, cy); ctx.lineTo(nx, ny);
        }
      }
    }
    ctx.stroke();
  }
  for (const idx of burned) {
    const [cx, cy] = cellCenter(maze, idx);
    const flicker = 4.6 + Math.sin(now / 150 + idx * 1.7) * 1.1;
    ctx.fillStyle = FIRE;
    ctx.beginPath(); ctx.arc(cx, cy, flicker + 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = EMBER;
    ctx.beginPath(); ctx.arc(cx, cy, flicker, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(cx, cy, flicker * 0.45, 0, Math.PI * 2); ctx.fill();
    // Rising sparks, deterministic per cell.
    const h = hash(idx * 13);
    if (h > 0.55) {
      const rise = ((now / 26 + h * 40) % 16);
      ctx.fillStyle = `rgba(255,196,107,${0.75 - rise / 24})`;
      ctx.beginPath();
      ctx.arc(cx + (h - 0.5) * 12, cy - 4 - rise, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWalls(ctx, state) {
  const { maze } = state;
  const biome = state.info.biome;
  const segments = [];
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    if (!state.seen.has(idx)) continue;
    const { x, y } = cellXY(maze.w, idx);
    const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
    const adj = maze.adj[idx];
    if (y === 0 || !adj.includes(idx - maze.w)) segments.push([px, py, px + CELL, py]);
    if (x === 0 || !adj.includes(idx - 1)) segments.push([px, py, px, py + CELL]);
    if (y === maze.h - 1) segments.push([px, py + CELL, px + CELL, py + CELL]);
    if (x === maze.w - 1) segments.push([px + CELL, py, px + CELL, py + CELL]);
  }
  // Drop shadow, body, then a lit top edge so walls read as raised stone.
  for (const [dy, width, style] of [
    [2.5, 5, 'rgba(0,0,0,0.45)'],
    [0, 4.6, biome.wall],
    [-1.8, 1.6, 'rgba(210,228,250,0.5)'],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = 'square';
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) {
      ctx.moveTo(x1, y1 + dy); ctx.lineTo(x2, y2 + dy);
    }
    ctx.stroke();
  }
}

function drawExit(ctx, state, pulse) {
  const { maze } = state;
  const { x, y } = cellXY(maze.w, maze.exit);
  const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
  const cx = px + CELL / 2; const cy = py + CELL / 2;
  // Light beam spilling from the portal.
  const beam = ctx.createRadialGradient(cx, cy, 2, cx, cy, CELL * 2.6);
  beam.addColorStop(0, 'rgba(55,224,139,0.4)');
  beam.addColorStop(1, 'rgba(55,224,139,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(cx - CELL * 2.6, cy - CELL * 2.6, CELL * 5.2, CELL * 5.2);
  ctx.save();
  ctx.shadowColor = EXIT_GREEN;
  ctx.shadowBlur = 20 * pulse;
  const grad = ctx.createLinearGradient(px, py, px, py + CELL);
  grad.addColorStop(0, '#7dffbe'); grad.addColorStop(1, '#1fae66');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(px + 1, py + 1, CELL - 2, CELL - 2, 6);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#d9ffe9'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(px + 1, py + 1, CELL - 2, CELL - 2, 6); ctx.stroke();
  text(ctx, '➜', cx, cy + 1, 17, '#04331c', 'center', '800');
  const labelW = 58;
  const lx = Math.min(cx - labelW / 2, MAZE_X + maze.w * CELL - labelW - 2);
  const ly = py < MAZE_Y + 34 ? py + CELL + 5 : py - 27;
  ctx.fillStyle = '#0b3d27';
  ctx.beginPath(); ctx.roundRect(lx, ly, labelW, 22, 7); ctx.fill();
  ctx.strokeStyle = EXIT_GREEN; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, 'EXIT', lx + labelW / 2, ly + 12, 14, EXIT_GREEN, 'center', '800');
}

function drawGhostTrail(ctx, state) {
  const { maze } = state;
  if (state.ghostFrac <= 0) return;
  const upto = Math.floor(maze.route.length * state.ghostFrac);
  ctx.strokeStyle = 'rgba(55,213,232,0.35)';
  ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= upto; i++) {
    const [gx, gy] = cellCenter(maze, maze.route[i]);
    if (i === 0) ctx.moveTo(gx, gy); else ctx.lineTo(gx, gy);
  }
  ctx.stroke();
  for (let i = 0; i <= upto; i += 2) {
    const [gx, gy] = cellCenter(maze, maze.route[i]);
    ctx.strokeStyle = GHOST_CYAN; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(gx, gy, 8.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = GHOST_CYAN;
    ctx.beginPath(); ctx.arc(gx, gy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  const [hx, hy] = cellCenter(maze, maze.route[upto]);
  ctx.strokeStyle = GHOST_CYAN; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.stroke();
  const lw = 66;
  const lx = Math.max(MAZE_X + 2, Math.min(hx - lw / 2, MAZE_X + maze.w * CELL - lw - 2));
  const ly = Math.max(MAZE_Y + 4, hy - 36);
  ctx.fillStyle = '#07303a';
  ctx.beginPath(); ctx.roundRect(lx, ly, lw, 22, 7); ctx.fill();
  ctx.strokeStyle = GHOST_CYAN; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, 'GHOST', lx + lw / 2, ly + 12, 14, GHOST_CYAN, 'center', '800');
}

// Horned hunter silhouette with a danger ring: readable at thumbnail size.
function drawWarden(ctx, cx, cy, frozen, now, seed) {
  const bob = Math.sin(now / 420 + seed) * 1.2;
  ctx.strokeStyle = frozen ? 'rgba(143,183,201,0.65)' : 'rgba(229,72,77,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 13.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 11, 9, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  const body = frozen ? '#8fb7c9' : '#8e2434';
  const dark = frozen ? '#5d8296' : '#5c1420';
  // Cloak
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12 + bob);
  ctx.quadraticCurveTo(cx + 11, cy - 2 + bob, cx + 9, cy + 11);
  ctx.lineTo(cx + 4, cy + 8); ctx.lineTo(cx, cy + 11.5);
  ctx.lineTo(cx - 4, cy + 8); ctx.lineTo(cx - 9, cy + 11);
  ctx.quadraticCurveTo(cx - 11, cy - 2 + bob, cx, cy - 12 + bob);
  ctx.fill();
  // Horns
  ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 9 + bob); ctx.quadraticCurveTo(cx - 12, cy - 13 + bob, cx - 13, cy - 18 + bob);
  ctx.moveTo(cx + 5, cy - 9 + bob); ctx.quadraticCurveTo(cx + 12, cy - 13 + bob, cx + 13, cy - 18 + bob);
  ctx.stroke();
  // Face + eyes
  ctx.fillStyle = '#160a0c';
  ctx.beginPath(); ctx.arc(cx, cy - 5 + bob, 5.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = frozen ? '#dff3ff' : '#ffd166';
  ctx.beginPath();
  ctx.arc(cx - 2.4, cy - 5.4 + bob, 1.5, 0, Math.PI * 2);
  ctx.arc(cx + 2.4, cy - 5.4 + bob, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

// Hooded runner carrying the lantern that charts the fog.
function drawPlayer(ctx, state) {
  const [cx, cy] = cellCenter(state.maze, state.player);
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, CELL * 3.4);
  glow.addColorStop(0, 'rgba(255,214,140,0.38)');
  glow.addColorStop(0.55, 'rgba(255,180,92,0.14)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - CELL * 3.4, cy - CELL * 3.4, CELL * 6.8, CELL * 6.8);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 11, 9, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak
  ctx.fillStyle = '#f0e3c8';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 13);
  ctx.quadraticCurveTo(cx + 10.5, cy - 3, cx + 8.5, cy + 11);
  ctx.lineTo(cx - 8.5, cy + 11);
  ctx.quadraticCurveTo(cx - 10.5, cy - 3, cx, cy - 13);
  ctx.fill();
  ctx.strokeStyle = '#7a4d16'; ctx.lineWidth = 2; ctx.stroke();
  // Hood shadow + face
  ctx.fillStyle = '#3a2a16';
  ctx.beginPath(); ctx.arc(cx, cy - 6, 5.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath();
  ctx.arc(cx + state.facing.dx * 2.2, cy - 5.4 + state.facing.dy * 2.2, 3.6, 0, Math.PI * 2);
  ctx.fill();
  // Lantern in the facing hand
  const lx = cx + state.facing.dx * 11 + 7;
  const ly = cy + 4 + state.facing.dy * 6;
  ctx.save();
  ctx.shadowColor = EMBER; ctx.shadowBlur = 14;
  ctx.fillStyle = EMBER;
  ctx.beginPath(); ctx.roundRect(lx - 3.4, ly - 4.4, 6.8, 8.8, 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#7a4d16'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(lx - 3.4, ly - 4.4, 6.8, 8.8, 2); ctx.stroke();
  // Direction tick
  ctx.fillStyle = '#7a4d16';
  ctx.beginPath();
  ctx.arc(cx + state.facing.dx * 13, cy + state.facing.dy * 13, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMaze(ctx, state, now) {
  const { maze } = state;
  const mw = maze.w * CELL; const mh = maze.h * CELL;
  panel(ctx, MAZE_X - 6, MAZE_Y - 6, mw + 12, mh + 12, '#0b0e13');
  const pulse = 0.65 + 0.35 * Math.sin(now / 280);
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    const { x, y } = cellXY(maze.w, idx);
    const px = MAZE_X + x * CELL; const py = MAZE_Y + y * CELL;
    if (!state.seen.has(idx)) drawFogCell(ctx, state, idx, px, py, now);
    else drawFloor(ctx, state, idx, px, py);
  }
  drawFogWalls(ctx, state);
  drawFireTrail(ctx, state, now);
  for (const idx of state.compassCells) {
    if (!state.seen.has(idx)) continue;
    const [cx, cy] = cellCenter(maze, idx);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const idx of state.chalk) {
    const [cx, cy] = cellCenter(maze, idx);
    text(ctx, '✕', cx, cy, 15, '#ffffff', 'center', '800');
  }
  for (const idx of state.relicsOnMap) {
    if (!state.seen.has(idx)) continue;
    const [cx, cy] = cellCenter(maze, idx);
    ctx.save();
    ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 12 * pulse;
    text(ctx, '◆', cx, cy, 19, '#ffd98a', 'center', '800');
    ctx.restore();
  }
  drawWalls(ctx, state);
  const [sx, sy] = cellCenter(maze, maze.start);
  text(ctx, 'S', sx, sy, 14, '#ffffff', 'center', '800');
  drawGhostTrail(ctx, state);
  drawExit(ctx, state, pulse);
  state.wardens.forEach((wd, i) => {
    if (!state.seen.has(wd.cell)) return;
    const [cx, cy] = cellCenter(maze, wd.cell);
    drawWarden(ctx, cx, cy, wd.frozen, now, i * 2.1);
  });
  drawPlayer(ctx, state);
  // Soft vignette so the maze edge melts into the frame.
  const vig = ctx.createRadialGradient(
    MAZE_X + mw / 2, MAZE_Y + mh / 2, mh * 0.42,
    MAZE_X + mw / 2, MAZE_Y + mh / 2, mw * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(MAZE_X, MAZE_Y, mw, mh);
}

function drawMinimap(ctx, state) {
  const { maze } = state;
  const mc = 12;
  const mx = PANEL_X + 24; const my = 108;
  panel(ctx, PANEL_X, 82, PANEL_W, 316);
  text(ctx, 'MINIMAP — charted as you explore', PANEL_X + 16, 97, 14, DIM, 'left', '700');
  text(ctx, `${chartedPct(state)}%`, PANEL_X + PANEL_W - 16, 97, 17, INK, 'right', '800');
  for (let idx = 0; idx < maze.w * maze.h; idx++) {
    const { x, y } = cellXY(maze.w, idx);
    const px = mx + x * mc; const py = my + y * mc;
    if (!state.seen.has(idx)) ctx.fillStyle = '#10151d';
    else if (state.burned.has(idx)) ctx.fillStyle = FIRE;
    else ctx.fillStyle = '#6b5433';
    ctx.fillRect(px, py, mc - 1, mc - 1);
  }
  const dot = (idx, color, r = 4.5) => {
    const { x, y } = cellXY(maze.w, idx);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx + x * mc + mc / 2, my + y * mc + mc / 2, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(maze.exit, EXIT_GREEN, 6);
  state.wardens.forEach((wd) => { if (state.seen.has(wd.cell)) dot(wd.cell, WARDEN_RED, 4); });
  state.chalk.forEach((c) => dot(c, '#ffffff', 2.6));
  dot(state.player, '#ffffff', 5.4);
  text(ctx, 'orange = burned shut · green = exit · red = warden · white = you',
    PANEL_X + PANEL_W / 2, 382, 12.5, DIM, 'center');
}

function drawTools(ctx, state) {
  text(ctx, 'TOOLS — press 1-9 or click', PANEL_X + 2, 416, 14, DIM, 'left', '700');
  TOOLS.forEach((tool, i) => {
    const b = TOOL_BUTTONS[i];
    const count = state.tools[i];
    panel(ctx, b.x, b.y, b.w, b.h, count > 0 ? '#241b10' : '#14100b');
    text(ctx, tool.key, b.x + 14, b.y + 17, 15, '#ffb35c', 'center', '800');
    text(ctx, tool.name, b.x + 28, b.y + 17, 15.5, count > 0 ? INK : DIM, 'left', '700');
    text(ctx, `x${count}`, b.x + b.w - 12, b.y + 17, 15, count > 0 ? '#ffd98a' : DIM, 'right', '800');
    text(ctx, tool.effect, b.x + 10, b.y + 38, 11, DIM, 'left', '500');
  });
}

function drawMessage(ctx, state) {
  panel(ctx, PANEL_X, 612, PANEL_W, 64, '#20170a');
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
  ctx.fillStyle = '#100c08';
  ctx.fillRect(0, 688, 1280, 32);
  ctx.fillStyle = FIRE;
  ctx.fillRect(0, 688, 1280, 2);
  text(ctx, CENSUS, 640, 705, 18, INK, 'center', '800');
}

function drawDraft(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,4,0.9)';
  ctx.fillRect(0, 75, 1280, 613);
  text(ctx, 'RELIC DRAFT — choose one, the maze keeps the rest', 640, 122, 31, INK, 'center', '800');
  text(ctx, 'Every relic is a bargain: a green gain, a red cost. Press 1, 2 or 3.',
    640, 150, 16, DIM, 'center');
  const tierColor = { Common: '#cbbd9d', Rare: '#6fc3ff', Epic: '#c792ff', Legendary: '#ffd98a' };
  state.draftChoices.forEach((relic, i) => {
    const c = DRAFT_CARDS[i];
    const color = tierColor[relic.tier];
    panel(ctx, c.x, c.y, c.w, c.h, '#1e1710');
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 12); ctx.stroke();
    text(ctx, relic.tier.toUpperCase(), c.x + c.w / 2, c.y + 34, 16, color, 'center', '800');
    // Emblem medallion with a tier-coloured halo.
    const halo = ctx.createRadialGradient(
      c.x + c.w / 2, c.y + 104, 6, c.x + c.w / 2, c.y + 104, 62);
    halo.addColorStop(0, 'rgba(255,214,140,0.30)');
    halo.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(c.x + c.w / 2 - 62, c.y + 42, 124, 124);
    ctx.fillStyle = '#2e2214';
    ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + 104, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + 104, 37, 0, Math.PI * 2); ctx.stroke();
    text(ctx, relic.emblem, c.x + c.w / 2, c.y + 106, 42, color, 'center', '800');
    wrap(ctx, relic.name, c.x + 24, c.y + 176, c.w - 48, 24, INK, 29);
    wrap(ctx, `+ ${relic.gain}`, c.x + 24, c.y + 234, c.w - 48, 17, EXIT_GREEN, 22);
    wrap(ctx, `- ${relic.cost}`, c.x + 24, c.y + 280, c.w - 48, 17, '#ff8a7a', 22);
    text(ctx, `POWER ${relic.power}`, c.x + c.w / 2, c.y + 318, 17, DIM, 'center', '800');
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath(); ctx.roundRect(c.x + 70, c.y + 340, c.w - 140, 40, 8); ctx.fill();
    text(ctx, `PRESS ${i + 1}`, c.x + c.w / 2, c.y + 361, 17, INK, 'center', '800');
  });
}

function drawLedger(ctx, state) {
  ctx.fillStyle = 'rgba(8,6,4,0.9)';
  ctx.fillRect(0, 75, 1280, 613);
  panel(ctx, 240, 104, 800, 548, '#1b140d');
  text(ctx, 'ESCAPED — RUN LEDGER', 640, 142, 33, EXIT_GREEN, 'center', '800');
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
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(292, y - 19, 696, 38);
    }
    const you = state.splits[i] ?? state.time * (0.2 * (i + 1));
    const diff = you - ghostSplits[i];
    text(ctx, `Checkpoint ${i + 1} · ${(i + 1) * 20}% route`, cols.label, y, 17, INK);
    text(ctx, formatTime(you), cols.you, y, 17, INK, 'center', '700');
    text(ctx, formatTime(ghostSplits[i]), cols.ghost, y, 17, GHOST_CYAN, 'center', '700');
    text(ctx, `${diff <= 0 ? '-' : '+'}${Math.abs(diff).toFixed(1)}s`, cols.diff, y, 17,
      diff <= 0 ? EXIT_GREEN : '#ff8a7a', 'center', '800');
  }
  ctx.beginPath(); ctx.moveTo(292, 446); ctx.lineTo(988, 446); ctx.stroke();
  const finalDiff = state.time - state.ghostTime;
  text(ctx, 'Final escape', cols.label, 478, 19, INK, 'left', '800');
  text(ctx, formatTime(state.time), cols.you, 478, 19, INK, 'center', '800');
  text(ctx, formatTime(state.ghostTime), cols.ghost, 478, 19, GHOST_CYAN, 'center', '800');
  text(ctx, `${finalDiff <= 0 ? '-' : '+'}${Math.abs(finalDiff).toFixed(1)}s`, cols.diff, 478, 19,
    finalDiff <= 0 ? EXIT_GREEN : '#ff8a7a', 'center', '800');
  text(ctx, `Map charted ${chartedPct(state)}% · Relics ${state.relicsHeld.length} · Warden catches ${state.catches}`,
    640, 524, 17, DIM, 'center');
  text(ctx, `FINAL SCORE ${formatScore(state.score)}`, 640, 560, 29, '#ffd98a', 'center', '800');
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
