import {
  emptyBoard, spawn, fits, move, rotate, hardDrop, lock, clearLines,
  lineScore, gravityMs,
} from "./board.js";
import { createBag } from "./pieces.js";
import { Renderer } from "./render.js";

const $ = (id) => document.getElementById(id);
const BEST_KEY = "tetris-best";

const renderer = new Renderer($("playfield"), $("nextPreview"));

const game = {
  board: emptyBoard(),
  bag: createBag(Math.random),
  current: null,
  next: null,
  score: 0,
  lines: 0,
  level: 0,
  best: Number(localStorage.getItem(BEST_KEY) || 0),
  paused: false,
  isOver: false,
  dropTimer: 0,
};

function startGame() {
  game.board = emptyBoard();
  game.bag = createBag(Math.random);
  game.score = 0;
  game.lines = 0;
  game.level = 0;
  game.paused = false;
  game.isOver = false;
  game.dropTimer = 0;
  game.next = game.bag.next();
  spawnNext();
  hideOverlay();
  updateHud();
  renderer.draw(game);
}

function spawnNext() {
  game.current = spawn(game.next);
  game.next = game.bag.next();
  if (!fits(game.board, game.current)) {
    game.isOver = true;
    showOverlay("Game Over", `Score: ${game.score}`, "New game");
  }
}

function tick(ms) {
  if (game.paused || game.isOver) return;
  game.dropTimer += ms;
  const interval = gravityMs(game.level);
  while (game.dropTimer >= interval) {
    game.dropTimer -= interval;
    const next = move(game.board, game.current, 0, 1);
    if (next === null) {
      lockAndSpawn();
      break;
    }
    game.current = next;
  }
}

function lockAndSpawn() {
  lock(game.board, game.current);
  const cleared = clearLines(game.board);
  if (cleared > 0) {
    game.score += lineScore(cleared, game.level);
    game.lines += cleared;
    game.level = Math.floor(game.lines / 10);
  }
  if (game.score > game.best) {
    game.best = game.score;
    localStorage.setItem(BEST_KEY, String(game.best));
  }
  updateHud();
  spawnNext();
}

function updateHud() {
  $("score").textContent = String(game.score);
  $("lines").textContent = String(game.lines);
  $("level").textContent = String(game.level);
  $("best").textContent = String(game.best);
}

function showOverlay(title, sub, btnLabel) {
  $("overlayTitle").textContent = title;
  $("overlaySub").textContent = sub;
  $("overlayBtn").textContent = btnLabel;
  $("overlay").hidden = false;
}

function hideOverlay() {
  $("overlay").hidden = true;
}

// Input handling with simple key-repeat (DAS).
const keysHeld = {};
const DAS_DELAY = 170; // ms before key-repeat kicks in
const DAS_INTERVAL = 50; // ms between repeats
const dasTimers = {};

function applyAction(action) {
  if (game.isOver || game.paused) return;
  let next = null;
  switch (action) {
    case "left":  next = move(game.board, game.current, -1, 0); break;
    case "right": next = move(game.board, game.current, +1, 0); break;
    case "down":
      next = move(game.board, game.current, 0, +1);
      if (next === null) { lockAndSpawn(); return; }
      game.score += 1;
      updateHud();
      break;
    case "rotCW":  next = rotate(game.board, game.current, +1); break;
    case "rotCCW": next = rotate(game.board, game.current, -1); break;
    case "hardDrop": {
      const landed = hardDrop(game.board, game.current);
      game.score += 2 * (landed.y - game.current.y);
      game.current = landed;
      lockAndSpawn();
      return;
    }
  }
  if (next !== null) game.current = next;
}

const KEYMAP = {
  ArrowLeft: "left", ArrowRight: "right", ArrowDown: "down", ArrowUp: "rotCW",
  a: "left", d: "right", s: "down", w: "rotCW",
  A: "left", D: "right", S: "down", W: "rotCW",
  z: "rotCCW", Z: "rotCCW", x: "rotCW", X: "rotCW",
  " ": "hardDrop",
};

function onKeyDown(e) {
  if (e.key === "p" || e.key === "P") {
    if (game.isOver) return;
    game.paused = !game.paused;
    if (game.paused) showOverlay("Paused", "Press P to resume", "Resume");
    else hideOverlay();
    return;
  }
  const action = KEYMAP[e.key];
  if (!action) return;
  e.preventDefault();
  if (keysHeld[e.key]) return; // ignore OS key-repeat; we manage DAS ourselves
  keysHeld[e.key] = true;
  applyAction(action);
  // Schedule DAS for movement keys only.
  if (action === "left" || action === "right" || action === "down") {
    dasTimers[e.key] = setTimeout(() => startRepeat(e.key, action), DAS_DELAY);
  }
}

function onKeyUp(e) {
  delete keysHeld[e.key];
  if (dasTimers[e.key]) {
    clearTimeout(dasTimers[e.key]);
    clearInterval(dasTimers[e.key]);
    delete dasTimers[e.key];
  }
}

function startRepeat(key, action) {
  dasTimers[key] = setInterval(() => {
    if (!keysHeld[key]) {
      clearInterval(dasTimers[key]);
      delete dasTimers[key];
      return;
    }
    applyAction(action);
  }, DAS_INTERVAL);
}

// Game loop
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(now - lastFrame, 100);
  lastFrame = now;
  tick(dt);
  renderer.draw(game);
  requestAnimationFrame(loop);
}

function attach() {
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  $("newGameBtn").addEventListener("click", startGame);
  $("overlayBtn").addEventListener("click", () => {
    if (game.isOver) startGame();
    else { game.paused = false; hideOverlay(); }
  });
}

attach();
startGame();
requestAnimationFrame(loop);
