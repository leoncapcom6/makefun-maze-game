[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![make.fun rank](https://make.fun/badge/best-maze-game-20261212-1200/leoncapcom6/makefun-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![make.fun reward](https://make.fun/badge/best-maze-game-20261212-1200/leoncapcom6/makefun-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# EMBERWICK: the maze burns behind you — 120 seeded labyrinths × 6 biomes, 48 relics, 16 wardens, 9 tools that reroute you, 4 modes, daily ghost races

Every corridor you leave ignites and seals behind you. Wrong turns cost the
route itself. Chart the fog, bank four checkpoints, draft relics with a green
gain and a red cost, dodge 16 kinds of wardens, and reach the one green exit
before your ghost does.

- 120 labyrinths: 20 seeds × 6 biomes, seeded recursive-backtracker mazes
  with braided loops, fog of war, and a minimap that fills in as you explore.
- 48 relics hidden in dead ends and offered in three-card drafts.
- 16 wardens that patrol, chase by sight, and cost you +15s when they catch you.
- 9 tools on keys 1–9: Douse reopens burned cells, Chalk marks the minimap,
  Compass reveals the route, Snare and Bell freeze wardens, Ash-Walk crosses
  burned cells, Flare and Lantern burn away fog, the Iron Key opens a wall.
- 4 modes: Campaign, Daily Ember, Ghost Race, Time Trial. 24 upgrades.

## Run

Open `game/index.html` in a browser, or serve it locally:

```sh
bun serve.ts
# then open http://localhost:8080/
```

Build the make.fun dossier with `bun main.ts` (writes to
`MAKEFUN_OUTPUT_DIR` or `/output`).

## Controls

- WASD / arrow keys or click a neighbouring cell: move (the cell behind you burns)
- Space: dash three cells
- 1–9: use a tool (in the relic draft, 1–3 pick a card)
- Tab: relic draft · M: next mode · N: next labyrinth · R: restart run

Screenshots are staged with `?shot=cover|draft|ledger|ghost`, which walks the
true route to a late-game state before drawing.
