// Drawing for Tide Lantern: the flooded market board, the lantern keeper,
// the gold tide gate, and the chalk map that fills as the player explores.

import { cellKey } from "./maze.js";

export const DISTRICT_PALETTES = [
  { name: "Lantern Row", floor: "#2c4a4a", floorAlt: "#33544f", dark: "#16282f", wall: "#7a4a2b", wallTop: "#a86a38", awning: "#c8553d" },
  { name: "Salt Fish Alley", floor: "#2a465e", floorAlt: "#314f68", dark: "#14242f", wall: "#5d4a63", wallTop: "#82688c", awning: "#3d8b8b" },
  { name: "The Drowned Arcade", floor: "#3a3a5e", floorAlt: "#43436a", dark: "#171a2e", wall: "#6e3b3b", wallTop: "#96504a", awning: "#d9a441" },
];

function hashCell(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return (h % 1000) / 1000;
}

export function boardGeometry(canvas, maze) {
  const pad = 26;
  const cell = Math.min((canvas.width - pad * 2) / maze.width, (canvas.height - pad * 2) / maze.height);
  return {
    cell,
    ox: (canvas.width - cell * maze.width) / 2,
    oy: (canvas.height - cell * maze.height) / 2,
  };
}

function drawFloors(ctx, state, geo, palette) {
  const { maze, explored } = state;
  for (const cell of maze.cells) {
    const x = geo.ox + cell.x * geo.cell;
    const y = geo.oy + cell.y * geo.cell;
    const lit = explored.has(cellKey(cell.x, cell.y));
    ctx.fillStyle = lit
      ? ((cell.x + cell.y) % 2 ? palette.floor : palette.floorAlt)
      : palette.dark;
    ctx.fillRect(x, y, geo.cell + 1, geo.cell + 1);
    if (hashCell(cell.x, cell.y) > 0.72) {
      ctx.fillStyle = lit ? "rgba(120, 200, 220, 0.20)" : "rgba(90, 150, 180, 0.10)";
      ctx.beginPath();
      ctx.ellipse(
        x + geo.cell * (0.3 + hashCell(cell.y, cell.x) * 0.4),
        y + geo.cell * 0.68,
        geo.cell * 0.3, geo.cell * 0.11, 0, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    if (lit && hashCell(cell.x + 40, cell.y) > 0.86) {
      ctx.fillStyle = "rgba(255, 179, 64, 0.85)";
      ctx.beginPath();
      ctx.arc(x + geo.cell * 0.82, y + geo.cell * 0.2, Math.max(2, geo.cell * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function wallSegment(ctx, x1, y1, x2, y2, width, palette) {
  ctx.strokeStyle = palette.wall;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = palette.wallTop;
  ctx.lineWidth = Math.max(2, width * 0.42);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - width * 0.18);
  ctx.lineTo(x2, y2 - width * 0.18);
  ctx.stroke();
}

function drawWalls(ctx, state, geo, palette) {
  const { maze } = state;
  const width = Math.max(5, geo.cell * 0.17);
  for (const cell of maze.cells) {
    const x = geo.ox + cell.x * geo.cell;
    const y = geo.oy + cell.y * geo.cell;
    const c = geo.cell;
    if (cell.walls.n) wallSegment(ctx, x, y, x + c, y, width, palette);
    if (cell.walls.w) wallSegment(ctx, x, y, x, y + c, width, palette);
    if (cell.x === maze.width - 1 && cell.walls.e) wallSegment(ctx, x + c, y, x + c, y + c, width, palette);
    if (cell.y === maze.height - 1 && cell.walls.s) wallSegment(ctx, x, y + c, x + c, y + c, width, palette);
  }
  ctx.strokeStyle = palette.awning;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(geo.ox - 12, geo.oy - 12, geo.cell * maze.width + 24, geo.cell * maze.height + 24);
  ctx.setLineDash([]);
}

function drawKey(ctx, cx, cy, size, now) {
  const bob = Math.sin(now / 320 + cx) * size * 0.06;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.shadowColor = "rgba(255, 215, 94, 0.9)";
  ctx.shadowBlur = 16;
  ctx.strokeStyle = "#ffd75e";
  ctx.fillStyle = "#ffd75e";
  ctx.lineWidth = size * 0.13;
  ctx.beginPath();
  ctx.arc(-size * 0.22, 0, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 0.42, 0);
  ctx.stroke();
  ctx.fillRect(size * 0.26, 0, size * 0.1, size * 0.26);
  ctx.fillRect(size * 0.4, 0, size * 0.1, size * 0.34);
  ctx.restore();
}

function drawOilFlask(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = "rgba(94, 234, 212, 0.8)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#5eead4";
  ctx.beginPath();
  ctx.roundRect(-size * 0.18, -size * 0.05, size * 0.36, size * 0.44, size * 0.1);
  ctx.fill();
  ctx.fillRect(-size * 0.07, -size * 0.34, size * 0.14, size * 0.3);
  ctx.fillStyle = "#134e4a";
  ctx.fillRect(-size * 0.1, -size * 0.42, size * 0.2, size * 0.1);
  ctx.restore();
}

function drawGate(ctx, state, geo, now) {
  const { gate, gateOpen } = state;
  const x = geo.ox + gate.x * geo.cell;
  const y = geo.oy + gate.y * geo.cell;
  const c = geo.cell;
  const pulse = 0.75 + Math.sin(now / 260) * 0.25;
  ctx.save();
  ctx.shadowColor = gateOpen ? "rgba(255, 215, 94, 1)" : "rgba(255, 179, 64, 0.65)";
  ctx.shadowBlur = 26 * pulse;
  ctx.strokeStyle = "#ffd75e";
  ctx.lineWidth = Math.max(4, c * 0.1);
  ctx.beginPath();
  ctx.moveTo(x + c * 0.16, y + c * 0.92);
  ctx.lineTo(x + c * 0.16, y + c * 0.42);
  ctx.quadraticCurveTo(x + c * 0.5, y + c * 0.02, x + c * 0.84, y + c * 0.42);
  ctx.lineTo(x + c * 0.84, y + c * 0.92);
  ctx.stroke();
  ctx.fillStyle = gateOpen ? "rgba(255, 215, 94, 0.30)" : "rgba(255, 179, 64, 0.13)";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(10, 23, 33, 0.72)";
  ctx.fillRect(x + c * 0.08, y + c * 0.4, c * 0.84, c * 0.34);
  ctx.fillStyle = "#ffd75e";
  ctx.font = "bold " + Math.max(10, c * 0.23) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(gateOpen ? "EXIT" : "GATE", x + c / 2, y + c * 0.62);
  if (!gateOpen) {
    ctx.beginPath();
    ctx.arc(x + c / 2, y + c * 0.8, c * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKeeper(ctx, state, geo, now) {
  const px = geo.ox + (state.player.px + 0.5) * geo.cell;
  const py = geo.oy + (state.player.py + 0.5) * geo.cell;
  const c = geo.cell;
  const glow = ctx.createRadialGradient(px, py, 4, px, py, c * 2.6);
  glow.addColorStop(0, "rgba(255, 190, 80, 0.34)");
  glow.addColorStop(1, "rgba(255, 190, 80, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(px - c * 2.6, py - c * 2.6, c * 5.2, c * 5.2);
  const sway = Math.sin(now / 180) * c * 0.03;
  ctx.fillStyle = "#123f4d";
  ctx.beginPath();
  ctx.moveTo(px, py - c * 0.34);
  ctx.quadraticCurveTo(px + c * 0.3, py + c * 0.1, px + c * 0.24, py + c * 0.38);
  ctx.lineTo(px - c * 0.24, py + c * 0.38);
  ctx.quadraticCurveTo(px - c * 0.3, py + c * 0.1, px, py - c * 0.34);
  ctx.fill();
  ctx.strokeStyle = "#ffb340";
  ctx.lineWidth = Math.max(2, c * 0.05);
  ctx.stroke();
  ctx.fillStyle = "#f2c894";
  ctx.beginPath();
  ctx.arc(px, py - c * 0.22, c * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c8553d";
  ctx.beginPath();
  ctx.moveTo(px - c * 0.24, py - c * 0.3);
  ctx.lineTo(px + c * 0.24, py - c * 0.3);
  ctx.lineTo(px, py - c * 0.52);
  ctx.closePath();
  ctx.fill();
  const lx = px + state.player.facing * c * 0.34 + sway;
  const ly = py + c * 0.08;
  ctx.strokeStyle = "#8a5a24";
  ctx.lineWidth = Math.max(2, c * 0.05);
  ctx.beginPath();
  ctx.moveTo(px + state.player.facing * c * 0.16, py);
  ctx.lineTo(lx, ly - c * 0.14);
  ctx.stroke();
  ctx.shadowColor = "rgba(255, 200, 90, 1)";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#ffcf6e";
  ctx.beginPath();
  ctx.roundRect(lx - c * 0.11, ly - c * 0.14, c * 0.22, c * 0.3, c * 0.06);
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawBoard(ctx, state, now) {
  const palette = DISTRICT_PALETTES[state.district];
  const geo = boardGeometry(ctx.canvas, state.maze);
  const bg = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
  bg.addColorStop(0, "#10262f");
  bg.addColorStop(1, "#0a1a26");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawFloors(ctx, state, geo, palette);
  for (const key of state.chalk) {
    const [cx, cy] = key.split(",").map(Number);
    const x = geo.ox + (cx + 0.5) * geo.cell;
    const y = geo.oy + (cy + 0.5) * geo.cell;
    const s = geo.cell * 0.2;
    ctx.strokeStyle = "rgba(244, 234, 210, 0.9)";
    ctx.lineWidth = Math.max(2, geo.cell * 0.06);
    ctx.beginPath();
    ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s);
    ctx.stroke();
  }
  if (state.hintRoute.length && now < state.hintUntil) {
    ctx.fillStyle = "rgba(94, 234, 212, 0.95)";
    state.hintRoute.forEach((cell, i) => {
      if (i % 2) return;
      ctx.beginPath();
      ctx.arc(
        geo.ox + (cell.x + 0.5) * geo.cell,
        geo.oy + (cell.y + 0.5) * geo.cell,
        Math.max(3, geo.cell * 0.09), 0, Math.PI * 2,
      );
      ctx.fill();
    });
  }
  for (const key of state.keys) {
    if (!key.taken) drawKey(ctx, geo.ox + (key.x + 0.5) * geo.cell, geo.oy + (key.y + 0.5) * geo.cell, geo.cell * 0.9, now);
  }
  for (const flask of state.oil) {
    if (!flask.taken) drawOilFlask(ctx, geo.ox + (flask.x + 0.5) * geo.cell, geo.oy + (flask.y + 0.5) * geo.cell, geo.cell * 0.8);
  }
  drawWalls(ctx, state, geo, palette);
  drawGate(ctx, state, geo, now);
  drawKeeper(ctx, state, geo, now);
  for (const p of state.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(geo.ox + p.x * geo.cell, geo.oy + p.y * geo.cell, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const risen = 1 - Math.max(0, state.timeLeft) / state.timeTotal;
  if (risen > 0.55) {
    const depth = (risen - 0.55) * ctx.canvas.height * 0.5;
    ctx.fillStyle = "rgba(29, 95, 115, 0.35)";
    ctx.beginPath();
    ctx.moveTo(0, ctx.canvas.height);
    for (let x = 0; x <= ctx.canvas.width; x += 24) {
      ctx.lineTo(x, ctx.canvas.height - depth + Math.sin(now / 420 + x / 60) * 5);
    }
    ctx.lineTo(ctx.canvas.width, ctx.canvas.height);
    ctx.closePath();
    ctx.fill();
  }
  return geo;
}

export function drawMinimap(ctx, state) {
  const { maze, explored } = state;
  const pad = 8;
  const cell = Math.min((ctx.canvas.width - pad * 2) / maze.width, (ctx.canvas.height - pad * 2) / maze.height);
  const ox = (ctx.canvas.width - cell * maze.width) / 2;
  const oy = (ctx.canvas.height - cell * maze.height) / 2;
  ctx.fillStyle = "#0a1721";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const c of maze.cells) {
    if (!explored.has(cellKey(c.x, c.y))) continue;
    ctx.fillStyle = "#3d6b63";
    ctx.fillRect(ox + c.x * cell, oy + c.y * cell, cell + 0.5, cell + 0.5);
  }
  ctx.strokeStyle = "#d8c9a3";
  ctx.lineWidth = Math.max(1, cell * 0.14);
  ctx.beginPath();
  for (const c of maze.cells) {
    if (!explored.has(cellKey(c.x, c.y))) continue;
    const x = ox + c.x * cell;
    const y = oy + c.y * cell;
    if (c.walls.n) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
    if (c.walls.w) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
    if (c.walls.e) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
    if (c.walls.s) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
  }
  ctx.stroke();
  ctx.fillStyle = "#ffd75e";
  ctx.beginPath();
  ctx.arc(ox + (state.gate.x + 0.5) * cell, oy + (state.gate.y + 0.5) * cell, Math.max(3, cell * 0.34), 0, Math.PI * 2);
  ctx.fill();
  for (const key of state.keys) {
    if (key.taken || !explored.has(cellKey(key.x, key.y))) continue;
    ctx.fillStyle = "#ffb340";
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(2, cell * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#c8553d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + (state.player.x + 0.5) * cell, oy + (state.player.y + 0.5) * cell, Math.max(3, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
