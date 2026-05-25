import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  COLS, ROWS, TOTAL_ROWS,
  emptyBoard, spawn, fits, move, rotate, hardDrop, lock, clearLines, lineScore, gravityMs,
} from "../board.js";
import { createBag, PIECE_NAMES, rotateCW, SHAPES } from "../pieces.js";

describe("board shape", () => {
  test("emptyBoard is 22×10 of zeros", () => {
    const b = emptyBoard();
    assert.equal(b.length, TOTAL_ROWS);
    assert.equal(b[0].length, COLS);
    assert.ok(b.every((row) => row.every((c) => c === 0)));
  });
});

describe("spawn + fits", () => {
  test("a fresh T piece fits in an empty board", () => {
    const b = emptyBoard();
    const s = spawn("T");
    assert.ok(fits(b, s));
  });

  test("piece does not fit when overlapping an occupied cell", () => {
    const b = emptyBoard();
    b[1][3] = 9; // block where T-piece spawn occupies
    const s = spawn("T");
    assert.equal(fits(b, s), false);
  });

  test("piece does not fit when sticking out the left wall", () => {
    const b = emptyBoard();
    const s = { ...spawn("T"), x: -1 };
    assert.equal(fits(b, s), false);
  });

  test("piece does not fit when sticking out the right wall", () => {
    const b = emptyBoard();
    const s = { ...spawn("T"), x: COLS - 1 };
    assert.equal(fits(b, s), false);
  });
});

describe("move", () => {
  test("move left from spawn succeeds", () => {
    const b = emptyBoard();
    const s = spawn("T");
    const next = move(b, s, -1, 0);
    assert.equal(next.x, s.x - 1);
  });

  test("move into a wall returns null", () => {
    const b = emptyBoard();
    const s = { ...spawn("T"), x: 0 };
    assert.equal(move(b, s, -1, 0), null);
  });
});

describe("rotate (SRS)", () => {
  test("T piece rotates CW through all 4 rotations in empty board", () => {
    const b = emptyBoard();
    let s = spawn("T");
    for (let i = 0; i < 4; i++) {
      const next = rotate(b, s, +1);
      assert.notEqual(next, null, `rotation ${i} failed`);
      s = next;
    }
    assert.equal(s.rot, 0);
  });

  test("O piece rotation is a no-op (kicks return same position)", () => {
    const b = emptyBoard();
    const s = spawn("O");
    const next = rotate(b, s, +1);
    assert.notEqual(next, null);
    // O's rotations all look identical, so x/y unchanged is fine
    assert.equal(next.rot, 1);
  });

  test("rotation against a wall succeeds via SRS wall kick", () => {
    const b = emptyBoard();
    // Push J piece to the right edge, then rotate — should kick left.
    const s = { ...spawn("J"), x: COLS - 3 };
    const r1 = rotate(b, s, +1);
    assert.notEqual(r1, null, "first rotation should succeed");
  });
});

describe("hardDrop + lock + clearLines", () => {
  test("hardDrop lands on the floor", () => {
    const b = emptyBoard();
    const s = spawn("T");
    const dropped = hardDrop(b, s);
    assert.ok(dropped.y > s.y, "should have moved down");
  });

  test("lock writes the piece into the board", () => {
    const b = emptyBoard();
    const s = hardDrop(b, spawn("T"));
    lock(b, s);
    // T has 4 filled cells
    const filled = b.flat().filter((c) => c !== 0).length;
    assert.equal(filled, 4);
  });

  test("clearLines clears a full row", () => {
    const b = emptyBoard();
    // Fill the bottom row entirely
    for (let x = 0; x < COLS; x++) b[TOTAL_ROWS - 1][x] = 1;
    const cleared = clearLines(b);
    assert.equal(cleared, 1);
    assert.ok(b[TOTAL_ROWS - 1].every((c) => c === 0));
  });

  test("clearLines clears 4 rows for a tetris", () => {
    const b = emptyBoard();
    for (let y = TOTAL_ROWS - 4; y < TOTAL_ROWS; y++) {
      for (let x = 0; x < COLS; x++) b[y][x] = 1;
    }
    const cleared = clearLines(b);
    assert.equal(cleared, 4);
  });

  test("clearLines doesn't clear incomplete rows", () => {
    const b = emptyBoard();
    for (let x = 0; x < COLS - 1; x++) b[TOTAL_ROWS - 1][x] = 1;
    const cleared = clearLines(b);
    assert.equal(cleared, 0);
  });
});

describe("lineScore (NES-style)", () => {
  test("scoring table", () => {
    assert.equal(lineScore(0, 0), 0);
    assert.equal(lineScore(1, 0), 40);
    assert.equal(lineScore(2, 0), 100);
    assert.equal(lineScore(3, 0), 300);
    assert.equal(lineScore(4, 0), 1200);
  });

  test("scoring scales with level", () => {
    assert.equal(lineScore(4, 0), 1200);
    assert.equal(lineScore(4, 1), 2400);
    assert.equal(lineScore(4, 9), 12000);
  });
});

describe("gravity", () => {
  test("gravity speeds up with level", () => {
    assert.ok(gravityMs(0) > gravityMs(5));
    assert.ok(gravityMs(5) > gravityMs(15));
  });

  test("plateaus at level 19+", () => {
    assert.equal(gravityMs(19), gravityMs(25));
  });
});

describe("rotateCW helper", () => {
  test("rotates a 3×3 matrix", () => {
    const m = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    assert.deepEqual(rotateCW(m), [
      [7, 4, 1],
      [8, 5, 2],
      [9, 6, 3],
    ]);
  });

  test("T piece rotation 0 → 1 matches SHAPES table", () => {
    assert.deepEqual(rotateCW(SHAPES.T[0]), SHAPES.T[1]);
  });
});

describe("7-bag randomizer", () => {
  test("yields all 7 pieces before any repeat", () => {
    const bag = createBag(() => 0.5);
    const first7 = [];
    for (let i = 0; i < 7; i++) first7.push(bag.next());
    assert.deepEqual(first7.sort(), [...PIECE_NAMES].sort());
  });

  test("second bag also contains all 7", () => {
    const bag = createBag(Math.random);
    const seen = new Set();
    for (let i = 0; i < 7; i++) seen.add(bag.next());
    assert.equal(seen.size, 7);
    seen.clear();
    for (let i = 0; i < 7; i++) seen.add(bag.next());
    assert.equal(seen.size, 7);
  });
});
