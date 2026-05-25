// Pure board engine: state mutation, collision, line clearing, scoring.
// No DOM, no canvas, no input. Tests drive it with synthetic inputs.

import { SHAPES, SPAWN_COL, getKicks } from "./pieces.js";

export const COLS = 10;
export const ROWS = 20;
// Two hidden rows above the visible 20 so spawned pieces have a real row to
// occupy. Renderers should crop to the bottom 20.
export const TOTAL_ROWS = ROWS + 2;

export function emptyBoard() {
  return Array.from({ length: TOTAL_ROWS }, () => new Array(COLS).fill(0));
}

// A "piece state" is { piece, rot, x, y } where (x, y) is the top-left of
// the piece's bounding matrix on the board.
export function spawn(pieceName) {
  return {
    piece: pieceName,
    rot: 0,
    x: SPAWN_COL[pieceName],
    y: 0,
  };
}

// Does the piece's filled cells fit in `board` without going out of bounds
// or overlapping a non-empty cell?
export function fits(board, state) {
  const shape = SHAPES[state.piece][state.rot];
  for (let dy = 0; dy < shape.length; dy++) {
    for (let dx = 0; dx < shape[dy].length; dx++) {
      if (shape[dy][dx] === 0) continue;
      const x = state.x + dx;
      const y = state.y + dy;
      if (x < 0 || x >= COLS) return false;
      if (y < 0) return false; // bottom-up clip is bad; spawn pad uses y >= 0
      if (y >= TOTAL_ROWS) return false;
      if (board[y][x] !== 0) return false;
    }
  }
  return true;
}

// Try to move the piece by (dx, dy). Returns the new state or null if blocked.
export function move(board, state, dx, dy) {
  const next = { ...state, x: state.x + dx, y: state.y + dy };
  return fits(board, next) ? next : null;
}

// Try to rotate the piece by `dir` (+1 = CW, -1 = CCW). Tries SRS wall kicks
// in order. Returns the new state (with the successful kick applied) or null
// if every kick failed.
export function rotate(board, state, dir) {
  const fromRot = state.rot;
  const toRot = (state.rot + dir + 4) % 4;
  const kicks = getKicks(state.piece, fromRot, toRot);
  for (const [kx, ky] of kicks) {
    const next = { ...state, rot: toRot, x: state.x + kx, y: state.y + ky };
    if (fits(board, next)) return next;
  }
  return null;
}

// Drop the piece one row at a time until it can't drop further. Returns the
// final state.
export function hardDrop(board, state) {
  let cur = state;
  while (true) {
    const next = move(board, cur, 0, 1);
    if (next === null) return cur;
    cur = next;
  }
}

// Place the piece's cells permanently on the board. Mutates the board.
export function lock(board, state) {
  const shape = SHAPES[state.piece][state.rot];
  for (let dy = 0; dy < shape.length; dy++) {
    for (let dx = 0; dx < shape[dy].length; dx++) {
      if (shape[dy][dx] === 0) continue;
      board[state.y + dy][state.x + dx] = shape[dy][dx];
    }
  }
}

// Scan the board for full rows, remove them, drop everything above by the
// number of cleared rows. Returns the count of cleared lines.
export function clearLines(board) {
  let cleared = 0;
  for (let y = TOTAL_ROWS - 1; y >= 0; y--) {
    if (board[y].every((c) => c !== 0)) {
      board.splice(y, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      y++; // re-check this y (everything shifted down)
    }
  }
  return cleared;
}

// Classic scoring (NES-style): linesCleared → score points at given level.
// Tetris (4-line) gets the big bonus; doubles/triples scale linearly-ish.
export function lineScore(lines, level) {
  const base = { 0: 0, 1: 40, 2: 100, 3: 300, 4: 1200 }[lines] ?? 0;
  return base * (level + 1);
}

// Frames-per-cell at a given level (NES gravity table, simplified).
// Higher level = faster drop. Returns ms-per-cell.
export function gravityMs(level) {
  // Rough NES-style: level 0 = ~800ms, halving every ~3 levels until level 19+
  const table = [
    800, 720, 630, 550, 470, 380, 300, 220, 130, 100,
    80, 80, 80, 70, 70, 70, 50, 50, 50, 30,
  ];
  if (level >= table.length) return 30;
  return table[level];
}

// Game state container — kept here so tests can construct synthetic games.
export function newGame(rng) {
  return {
    board: emptyBoard(),
    rng,
    bag: null, // attached by app
    current: null,
    next: null,
    score: 0,
    lines: 0,
    level: 0,
    isOver: false,
  };
}
