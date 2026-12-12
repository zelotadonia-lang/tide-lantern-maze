// Tide Lantern game flow: districts, the rising tide timer, keyboard, mouse
// and touch walking, chalk marks, oil hints, and the win and flood screens.

import { DIRS, cellKey, generateMaze, openNeighbours, placeTreasures, routeBetween } from "./maze.js";
import { DISTRICT_PALETTES, boardGeometry, drawBoard, drawMinimap } from "./render.js";
import { createSoundKit } from "./audio.js";

const DISTRICTS = [
  { width: 15, height: 11, keys: 2, oil: 2, loops: 5, seconds: 95 },
  { width: 19, height: 13, keys: 3, oil: 2, loops: 8, seconds: 130 },
  { width: 23, height: 15, keys: 3, oil: 3, loops: 12, seconds: 165 },
];
const TIDE_SPEED = { stroll: 1.45, lantern: 1, flood: 0.72 };

const board = document.getElementById("board");
const boardCtx = board.getContext("2d");
const minimapCtx = document.getElementById("minimap").getContext("2d");
const overlay = document.getElementById("overlay");
const sound = createSoundKit();
const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get("seed")) || Math.floor(Math.random() * 900000) + 1000;

const state = {
  phase: "title",
  district: 0,
  maze: null,
  gate: { x: 0, y: 0 },
  gateOpen: false,
  keys: [],
  oil: [],
  par: 0,
  player: { x: 0, y: 0, px: 0, py: 0, facing: 1 },
  explored: new Set(),
  chalk: new Set(),
  chalkLeft: 6,
  hintsLeft: 3,
  hintRoute: [],
  hintUntil: 0,
  steps: 0,
  totalSteps: 0,
  totalTime: 0,
  timeLeft: 0,
  timeTotal: 1,
  walkQueue: [],
  moving: null,
  particles: [],
  message: "",
};

function el(id) { return document.getElementById(id); }
function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}
function say(text) {
  state.message = text;
  el("message").textContent = text;
}

function revealAround(x, y) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 2) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= state.maze.width || ny >= state.maze.height) continue;
      state.explored.add(cellKey(nx, ny));
    }
  }
}

function startDistrict(index) {
  const spec = DISTRICTS[index];
  state.district = index;
  state.maze = generateMaze(spec.width, spec.height, baseSeed + index * 7919, spec.loops);
  const start = { x: 0, y: spec.height - 1 };
  const placed = placeTreasures(state.maze, start, spec.keys, spec.oil);
  state.gate = placed.gate;
  state.keys = placed.keys;
  state.oil = placed.oil;
  state.par = placed.par;
  state.gateOpen = false;
  state.player = { x: start.x, y: start.y, px: start.x, py: start.y, facing: 1 };
  state.explored = new Set();
  state.chalk = new Set();
  state.chalkLeft = 6;
  state.hintsLeft = 3;
  state.hintRoute = [];
  state.steps = 0;
  state.walkQueue = [];
  state.moving = null;
  state.particles = [];
  const speed = TIDE_SPEED[el("difficulty").value] || 1;
  state.timeTotal = Math.round(spec.seconds * speed);
  state.timeLeft = state.timeTotal;
  revealAround(start.x, start.y);
  el("district-name").textContent =
    "District " + (index + 1) + " of 3 · " + DISTRICT_PALETTES[index].name;
  say("Find " + spec.keys + " brass keys, then the gold tide gate. The water is already at your ankles.");
  syncHud();
}

function syncHud() {
  el("stat-time").textContent = formatTime(state.timeLeft);
  el("stat-time").classList.toggle("low", state.timeLeft <= 20 && state.phase === "playing");
  el("stat-steps").textContent = String(state.steps);
  const held = state.keys.filter((key) => key.taken).length;
  el("stat-keys").textContent = held + " / " + state.keys.length;
  const drawn = Math.round((state.explored.size / state.maze.cells.length) * 100);
  el("stat-map").textContent = drawn + "%";
  el("chalk-count").textContent = String(state.chalkLeft);
  el("hint-count").textContent = String(state.hintsLeft);
}

function showOverlay(kicker, title, sub, body, stats, button) {
  el("overlay-kicker").textContent = kicker;
  el("overlay-title").textContent = title;
  el("overlay-sub").textContent = sub;
  el("overlay-body").textContent = body;
  el("overlay-stats").innerHTML = stats
    .map(([label, value]) => "<div><strong>" + value + "</strong>" + label + "</div>")
    .join("");
  el("overlay-button").textContent = button;
  overlay.classList.remove("hidden");
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + 0.5, y: y + 0.5,
      vx: (Math.random() - 0.5) * 0.09,
      vy: -Math.random() * 0.07 - 0.02,
      size: 2 + Math.random() * 3,
      life: 1,
      color,
    });
  }
}

function arriveAt(x, y) {
  state.steps++;
  revealAround(x, y);
  for (const key of state.keys) {
    if (!key.taken && key.x === x && key.y === y) {
      key.taken = true;
      sound.key();
      burst(x, y, "#ffd75e", 16);
      const left = state.keys.filter((k) => !k.taken).length;
      if (left === 0) {
        state.gateOpen = true;
        say("Last key pocketed. The tide gate is open, and it is gold on your map. Run.");
      } else {
        say("Brass key pocketed. " + left + " more before the gate will turn.");
      }
    }
  }
  for (const flask of state.oil) {
    if (!flask.taken && flask.x === x && flask.y === y) {
      flask.taken = true;
      state.timeLeft += 10;
      state.hintsLeft++;
      sound.oil();
      burst(x, y, "#5eead4", 12);
      say("Lamp oil. Ten more seconds before the tide, and one more route glimpse.");
    }
  }
  if (x === state.gate.x && y === state.gate.y) {
    if (state.gateOpen) finishDistrict();
    else {
      sound.locked();
      const left = state.keys.filter((k) => !k.taken).length;
      say("The tide gate is chained shut. It wants " + left + " more brass " + (left === 1 ? "key" : "keys") + ".");
    }
  }
  syncHud();
}

function tryStep(dirName) {
  if (state.phase !== "playing" || state.moving) return false;
  const next = openNeighbours(state.maze, state.player.x, state.player.y)
    .find((cell) => cell.dir === dirName);
  if (!next) {
    sound.bump();
    state.walkQueue = [];
    return false;
  }
  if (dirName === "left") state.player.facing = -1;
  if (dirName === "right") state.player.facing = 1;
  state.moving = {
    fromX: state.player.x, fromY: state.player.y,
    toX: next.x, toY: next.y, t: 0,
  };
  state.player.x = next.x;
  state.player.y = next.y;
  sound.step();
  return true;
}

function walkTo(goal) {
  if (state.phase !== "playing") return;
  const route = routeBetween(state.maze, state.player, goal);
  if (route.length < 2) return;
  state.walkQueue = [];
  for (let i = 1; i < route.length; i++) {
    const dx = route[i].x - route[i - 1].x;
    const dy = route[i].y - route[i - 1].y;
    state.walkQueue.push(DIRS.find((dir) => dir.dx === dx && dir.dy === dy).name);
  }
  if (!state.moving) tryStep(state.walkQueue.shift());
}

function dropChalk() {
  if (state.phase !== "playing") return;
  const key = cellKey(state.player.x, state.player.y);
  if (state.chalk.has(key)) {
    state.chalk.delete(key);
    state.chalkLeft++;
    say("Chalk rubbed out. That lane earned a second look.");
  } else if (state.chalkLeft > 0) {
    state.chalk.add(key);
    state.chalkLeft--;
    sound.chalk();
    say("Chalk cross down. Future you says thanks.");
  } else {
    say("Out of chalk. Rub out an old cross to get a stick back.");
  }
  syncHud();
}

function burnOilHint() {
  if (state.phase !== "playing") return;
  if (state.hintsLeft <= 0) {
    say("The lamp is dry. Find a teal oil flask for another glimpse.");
    return;
  }
  const target = state.keys.find((key) => !key.taken) || state.gate;
  state.hintRoute = routeBetween(state.maze, state.player, target);
  state.hintUntil = performance.now() + 3400;
  state.hintsLeft--;
  sound.hint();
  say(state.gateOpen || !state.keys.some((k) => !k.taken)
    ? "Oil flares. The dotted line runs to the tide gate."
    : "Oil flares. The dotted line runs to the nearest brass key.");
  syncHud();
}

function finishDistrict() {
  state.phase = "between";
  state.totalSteps += state.steps;
  state.totalTime += state.timeTotal - state.timeLeft;
  sound.gate();
  burst(state.gate.x, state.gate.y, "#ffd75e", 42);
  const drawn = Math.round((state.explored.size / state.maze.cells.length) * 100);
  const stats = [
    ["time left", formatTime(state.timeLeft)],
    ["steps, par " + state.par, String(state.steps)],
    ["map drawn", drawn + "%"],
  ];
  if (state.district >= DISTRICTS.length - 1) {
    state.phase = "finished";
    showOverlay(
      "Dry ground, at last",
      "The Lantern Holds",
      "All three districts crossed",
      "The gate swings shut behind you and the market bells ring from the rooftops. Every stall keeper owes you a bowl of noodles.",
      [["total steps", String(state.totalSteps)], ["time in the water", formatTime(state.totalTime)], ["map drawn", drawn + "%"]],
      "Walk it again",
    );
  } else {
    showOverlay(
      "District crossed",
      DISTRICT_PALETTES[state.district].name + " Cleared",
      "The water is higher in the next lanes",
      "You slip through the tide gate with the lantern still lit. The next district is wider, and the tide is less patient.",
      stats,
      "Enter district " + (state.district + 2),
    );
  }
  syncHud();
}

function floodOut() {
  state.phase = "flooded";
  sound.flood();
  showOverlay(
    "The tide wins this round",
    "Water Over the Stalls",
    DISTRICT_PALETTES[state.district].name + " is under",
    "You climb a noodle stall and watch your chalk map dissolve. The keys are still down there. The lantern, somehow, is still lit.",
    [["steps taken", String(state.steps)], ["keys held", state.keys.filter((k) => k.taken).length + " / " + state.keys.length], ["map drawn", Math.round((state.explored.size / state.maze.cells.length) * 100) + "%"]],
    "Try the district again",
  );
}

el("overlay-button").addEventListener("click", () => {
  overlay.classList.add("hidden");
  if (state.phase === "title" || state.phase === "finished") {
    state.totalSteps = 0;
    state.totalTime = 0;
    startDistrict(0);
  } else if (state.phase === "between") {
    startDistrict(state.district + 1);
  } else if (state.phase === "flooded") {
    startDistrict(state.district);
  }
  state.phase = "playing";
  syncHud();
});

const KEY_DIRS = {
  ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
};
window.addEventListener("keydown", (event) => {
  if (KEY_DIRS[event.code]) {
    event.preventDefault();
    state.walkQueue = [];
    tryStep(KEY_DIRS[event.code]);
  } else if (event.code === "KeyC") dropChalk();
  else if (event.code === "KeyH") burnOilHint();
  else if (event.code === "KeyR" && state.phase === "playing") {
    startDistrict(state.district);
    say("Back to the district edge. The tide clock starts over.");
  } else if ((event.code === "Enter" || event.code === "Space") && state.phase !== "playing") {
    el("overlay-button").click();
  }
});

board.addEventListener("pointerdown", (event) => {
  const rect = board.getBoundingClientRect();
  const px = ((event.clientX - rect.left) / rect.width) * board.width;
  const py = ((event.clientY - rect.top) / rect.height) * board.height;
  const geo = boardGeometry(board, state.maze);
  const gx = Math.floor((px - geo.ox) / geo.cell);
  const gy = Math.floor((py - geo.oy) / geo.cell);
  if (gx < 0 || gy < 0 || gx >= state.maze.width || gy >= state.maze.height) return;
  walkTo({ x: gx, y: gy });
});

let touchStart = null;
board.addEventListener("touchstart", (event) => {
  touchStart = event.touches[0];
}, { passive: true });
board.addEventListener("touchend", (event) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.clientX;
  const dy = touch.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  state.walkQueue = [];
  tryStep(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
});

document.querySelectorAll("#dpad button").forEach((button) => {
  button.addEventListener("click", () => {
    state.walkQueue = [];
    tryStep(button.dataset.dir);
  });
});
el("tool-chalk").addEventListener("click", dropChalk);
el("tool-hint").addEventListener("click", burnOilHint);
el("tool-restart").addEventListener("click", () => {
  if (state.phase === "playing") startDistrict(state.district);
});
el("tool-sound").addEventListener("click", (event) => {
  event.target.textContent = sound.toggle() ? "Sound on" : "Sound off";
});
el("difficulty").addEventListener("change", () => {
  if (state.phase === "playing") startDistrict(state.district);
});

// Screenshot setups: deterministic mid-run states so the cover shows the
// maze, the filled map, the keys, and the timer all at once.
function poseForScreenshot(kind) {
  if (kind === "title") {
    startDistrict(0);
    state.phase = "title";
    return;
  }
  if (kind === "deep") {
    startDistrict(2);
  } else {
    startDistrict(0);
  }
  state.phase = "playing";
  overlay.classList.add("hidden");
  const firstKey = state.keys[0];
  const route = routeBetween(state.maze, state.player, firstKey);
  const walk = route.slice(1, Math.max(2, Math.floor(route.length * 0.72)));
  for (const cell of walk) {
    state.player.x = cell.x;
    state.player.y = cell.y;
    state.steps++;
    revealAround(cell.x, cell.y);
  }
  state.player.px = state.player.x;
  state.player.py = state.player.y;
  state.chalk.add(cellKey(state.player.x, Math.min(state.maze.height - 1, state.player.y + 1)));
  state.chalkLeft = 5;
  state.hintRoute = routeBetween(state.maze, state.player, firstKey);
  state.hintUntil = performance.now() + 60000;
  state.hintsLeft = 2;
  state.timeLeft = kind === "deep" ? 74 : 58;
  say("One brass key glints at the end of the dotted lane. The gold gate waits past it.");
  if (kind === "win") {
    for (const key of state.keys) key.taken = true;
    state.gateOpen = true;
    state.player.x = state.gate.x;
    state.player.y = state.gate.y;
    state.player.px = state.gate.x;
    state.player.py = state.gate.y;
    revealAround(state.gate.x, state.gate.y);
    state.steps = state.par + 9;
    state.timeLeft = 41;
    finishDistrict();
  }
  syncHud();
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.phase === "playing") {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      floodOut();
    }
    if (Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) syncHud();
  }
  if (state.moving) {
    state.moving.t += dt * 6.5;
    const t = Math.min(1, state.moving.t);
    const ease = 1 - (1 - t) * (1 - t);
    state.player.px = state.moving.fromX + (state.moving.toX - state.moving.fromX) * ease;
    state.player.py = state.moving.fromY + (state.moving.toY - state.moving.fromY) * ease;
    if (t >= 1) {
      const arrived = { x: state.moving.toX, y: state.moving.toY };
      state.moving = null;
      arriveAt(arrived.x, arrived.y);
      if (state.phase === "playing" && state.walkQueue.length) {
        tryStep(state.walkQueue.shift());
      }
    }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.002;
    p.life -= dt * 1.4;
  }
  drawBoard(boardCtx, state, now);
  drawMinimap(minimapCtx, state);
  requestAnimationFrame(frame);
}

const shot = params.get("shot");
if (shot) poseForScreenshot(shot);
else {
  startDistrict(0);
  state.phase = "title";
}
syncHud();
requestAnimationFrame(frame);
