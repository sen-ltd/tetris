// Canvas renderer. Knows nothing about input or game state mutation —
// receives a board + current piece + ghost + next piece and draws.

import { COLS, ROWS, TOTAL_ROWS } from "./board.js";
import { SHAPES } from "./pieces.js";

const PIECE_COLOR = {
  1: "#c084fc", // T - purple
  2: "#60a5fa", // J - blue
  3: "#fb923c", // L - orange
  4: "#22c55e", // S - green
  5: "#ef4444", // Z - red
  6: "#22d3ee", // I - cyan
  7: "#facc15", // O - yellow
};

export class Renderer {
  constructor(canvas, nextCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.nextCanvas = nextCanvas;
    this.nextCtx = nextCanvas.getContext("2d");
  }

  // Compute the cell size from the canvas dimensions so the board fills it.
  cellSize() {
    return Math.floor(this.canvas.width / COLS);
  }

  draw(state) {
    this.clear();
    this.drawGrid();
    this.drawBoard(state.board);
    if (state.current) {
      this.drawGhost(state.board, state.current);
      this.drawPiece(state.current);
    }
    if (state.next) this.drawNext(state.next);
  }

  clear() {
    this.ctx.fillStyle = "#0c0e13";
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawGrid() {
    const s = this.cellSize();
    this.ctx.strokeStyle = "#1a1f29";
    this.ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      this.ctx.beginPath();
      this.ctx.moveTo(x * s, 0);
      this.ctx.lineTo(x * s, ROWS * s);
      this.ctx.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y * s);
      this.ctx.lineTo(COLS * s, y * s);
      this.ctx.stroke();
    }
  }

  drawBoard(board) {
    // Skip the 2 hidden rows at the top.
    const hidden = TOTAL_ROWS - ROWS;
    for (let y = hidden; y < TOTAL_ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (board[y][x] !== 0) {
          this.drawCell(this.ctx, x, y - hidden, board[y][x]);
        }
      }
    }
  }

  drawPiece(state) {
    const shape = SHAPES[state.piece][state.rot];
    const hidden = TOTAL_ROWS - ROWS;
    for (let dy = 0; dy < shape.length; dy++) {
      for (let dx = 0; dx < shape[dy].length; dx++) {
        if (shape[dy][dx] !== 0) {
          const gy = state.y + dy;
          if (gy >= hidden) {
            this.drawCell(this.ctx, state.x + dx, gy - hidden, shape[dy][dx]);
          }
        }
      }
    }
  }

  drawGhost(board, state) {
    // Drop the piece state to its landing position and draw a faded outline.
    let cur = state;
    while (true) {
      const next = { ...cur, y: cur.y + 1 };
      if (!this.fitsLocal(board, next)) break;
      cur = next;
    }
    const shape = SHAPES[cur.piece][cur.rot];
    const hidden = TOTAL_ROWS - ROWS;
    const s = this.cellSize();
    this.ctx.save();
    this.ctx.globalAlpha = 0.18;
    for (let dy = 0; dy < shape.length; dy++) {
      for (let dx = 0; dx < shape[dy].length; dx++) {
        if (shape[dy][dx] !== 0) {
          const gy = cur.y + dy;
          if (gy >= hidden) {
            this.drawCell(this.ctx, cur.x + dx, gy - hidden, shape[dy][dx]);
          }
        }
      }
    }
    this.ctx.restore();
  }

  // Local copy of fits() so the renderer is standalone for ghost calc.
  fitsLocal(board, state) {
    const shape = SHAPES[state.piece][state.rot];
    for (let dy = 0; dy < shape.length; dy++) {
      for (let dx = 0; dx < shape[dy].length; dx++) {
        if (shape[dy][dx] === 0) continue;
        const x = state.x + dx;
        const y = state.y + dy;
        if (x < 0 || x >= COLS) return false;
        if (y >= TOTAL_ROWS) return false;
        if (board[y] && board[y][x] !== 0) return false;
      }
    }
    return true;
  }

  drawCell(ctx, x, y, id) {
    const s = this.cellSize();
    const px = x * s;
    const py = y * s;
    ctx.fillStyle = PIECE_COLOR[id] || "#666";
    ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
    // Highlight bevel
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(px + 1, py + 1, s - 2, 4);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(px + 1, py + s - 5, s - 2, 4);
  }

  drawNext(pieceName) {
    const ctx = this.nextCtx;
    ctx.fillStyle = "#0c0e13";
    ctx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
    const shape = SHAPES[pieceName][0];
    const size = Math.floor(this.nextCanvas.width / 5);
    const offsetX = (this.nextCanvas.width - shape[0].length * size) / 2;
    const offsetY = (this.nextCanvas.height - shape.length * size) / 2;
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x] !== 0) {
          const px = offsetX + x * size;
          const py = offsetY + y * size;
          ctx.fillStyle = PIECE_COLOR[shape[y][x]];
          ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.fillRect(px + 1, py + 1, size - 2, 3);
        }
      }
    }
  }
}
