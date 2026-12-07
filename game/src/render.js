// Midnight Pantry — canvas painting. All art is drawn in code: no images,
// no external assets, nothing fetched. draw(ctx, state, t, hoverId) paints
// one frame; t is milliseconds (drives the pulse, the cat's breathing and
// the moonlight shimmer). Hotspots always carry a soft shimmer ring so they
// look usable even in a still screenshot; hovering strengthens it.
import { CANVAS, HOTSPOTS, JAR_LOWERED, INVENTORY, DIALOGUE } from './config.js';
import { mulberry32 } from './random.js';

export { HOTSPOTS };

// Inventory slot rects for the items the player currently holds, in order.
export function inventoryRects(state) {
  return state.inventory.map((id, i) => ({
    id,
    x: INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap),
    y: INVENTORY.y,
    w: INVENTORY.slot,
    h: INVENTORY.h,
  }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawStars(ctx, seed, t) {
  const rnd = mulberry32(seed * 7919 + 13);
  for (let i = 0; i < 46; i++) {
    const x = 40 + rnd() * 1200;
    const y = 20 + rnd() * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + i));
    ctx.globalAlpha = tw * 0.9;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, y, 1 + rnd() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, t) {
  const x = 205;
  const y = 150;
  const glow = 0.16 + 0.05 * Math.sin(t / 1200);
  ctx.globalAlpha = glow;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x, y, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffedb8';
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d68f';
  ctx.beginPath();
  ctx.arc(x - 16, y - 10, 9, 0, Math.PI * 2);
  ctx.arc(x + 14, y + 12, 12, 0, Math.PI * 2);
  ctx.arc(x + 20, y - 18, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawFridge(ctx) {
  const f = HOTSPOTS.fridge;
  ctx.fillStyle = '#c8d2d8';
  rr(ctx, f.x, f.y, f.w, f.h, 14);
  ctx.fill();
  ctx.fillStyle = '#aeb9c0';
  rr(ctx, f.x + 8, f.y + 8, f.w - 16, 150, 10);
  ctx.fill();
  ctx.fillStyle = '#c8d2d8';
  rr(ctx, f.x + 8, f.y + 168, f.w - 16, f.h - 176, 10);
  ctx.fill();
  ctx.strokeStyle = '#8b98a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(f.x + 8, f.y + 164);
  ctx.lineTo(f.x + f.w - 8, f.y + 164);
  ctx.stroke();
  // Handles.
  ctx.fillStyle = '#7c8891';
  rr(ctx, f.x + f.w - 30, f.y + 40, 12, 90, 6);
  ctx.fill();
  rr(ctx, f.x + f.w - 30, f.y + 200, 12, 110, 6);
  ctx.fill();
  // Magnets: a tiny mouse, a star, a note.
  ctx.fillStyle = '#d94f4f';
  ctx.beginPath();
  ctx.arc(f.x + 40, f.y + 60, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(f.x + 76, f.y + 90, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.fillRect(f.x + 30, f.y + 110, 44, 34);
  ctx.fillStyle = '#5a4632';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('milk!', f.x + 36, f.y + 131);
  // Cold light spilling from the door seam.
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#bfe8ff';
  ctx.fillRect(f.x + f.w, f.y + 40, 26, 300);
  ctx.globalAlpha = 1;
}

function drawShelfAndJar(ctx, state, t) {
  // Wooden shelf.
  ctx.fillStyle = '#7a5230';
  rr(ctx, 848, 264, 340, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(848, 278, 340, 4);
  // Brackets.
  ctx.fillStyle = '#4a2e18';
  ctx.fillRect(880, 280, 10, 26);
  ctx.fillRect(1140, 280, 10, 26);
  // The jar: on the shelf, or lowered on the fishing line.
  const jarX = 928;
  const jarY = state.jarLowered ? 372 : 96;
  const jarW = 96;
  const jarH = 168;
  if (state.jarLowered) {
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(976, 280);
    ctx.lineTo(976, jarY);
    ctx.stroke();
  }
  // Glass body.
  ctx.fillStyle = 'rgba(210, 225, 235, 0.55)';
  rr(ctx, jarX, jarY, jarW, jarH, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  rr(ctx, jarX, jarY, jarW, jarH, 18);
  ctx.stroke();
  // Lid.
  ctx.fillStyle = '#b08d4f';
  rr(ctx, jarX - 6, jarY - 14, jarW + 12, 22, 8);
  ctx.fill();
  // The Moon Cookie inside, glowing.
  const pulse = 0.75 + 0.25 * Math.sin(t / 500);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(jarX + 48, jarY + 96, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(jarX + 48, jarY + 96, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a1e';
  ctx.beginPath();
  ctx.arc(jarX + 40, jarY + 88, 4, 0, Math.PI * 2);
  ctx.arc(jarX + 56, jarY + 100, 4, 0, Math.PI * 2);
  ctx.arc(jarX + 48, jarY + 108, 3, 0, Math.PI * 2);
  ctx.fill();
  // Jar label.
  ctx.fillStyle = '#fff8e0';
  ctx.fillRect(jarX + 22, jarY + 132, 52, 20);
  ctx.fillStyle = '#5a4632';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('MOON', jarX + 28, jarY + 146);
}

function drawCat(ctx, state, t) {
  const c = HOTSPOTS.cat;
  const breathe = 1 + 0.03 * Math.sin(t / 700);
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2 + 8;
  // Rug.
  ctx.fillStyle = '#7a3b4f';
  ellipse(ctx, cx, cy + 34, 150, 26);
  ctx.fill();
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 3;
  ellipse(ctx, cx, cy + 34, 132, 19);
  ctx.stroke();
  // Curled body.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(breathe, breathe);
  ctx.fillStyle = '#d97b2f';
  ellipse(ctx, 0, 0, 92, 46);
  ctx.fill();
  // Tail curled around.
  ctx.strokeStyle = '#c96a24';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(52, 8, 34, -0.4, 2.4);
  ctx.stroke();
  // Head resting on paws.
  ctx.fillStyle = '#e08a3c';
  ctx.beginPath();
  ctx.arc(-62, -8, 34, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#d97b2f';
  ctx.beginPath();
  ctx.moveTo(-88, -28);
  ctx.lineTo(-78, -52);
  ctx.lineTo(-64, -32);
  ctx.closePath();
  ctx.moveTo(-48, -36);
  ctx.lineTo(-40, -58);
  ctx.lineTo(-28, -34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8a0a8';
  ctx.beginPath();
  ctx.moveTo(-82, -30);
  ctx.lineTo(-77, -44);
  ctx.lineTo(-68, -32);
  ctx.closePath();
  ctx.fill();
  // Closed eye + nose.
  ctx.strokeStyle = '#5a2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-70, -10, 6, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.fillStyle = '#c96a6a';
  ctx.beginPath();
  ctx.arc(-92, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Floating Zzz.
  const bob = Math.sin(t / 600) * 4;
  ctx.fillStyle = '#cfd8ff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('z', cx + 92, cy - 52 + bob);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('z', cx + 108, cy - 66 + bob);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('z', cx + 120, cy - 78 + bob);
}

function drawPip(ctx, state, t) {
  const p = state.pip;
  const walking = Math.abs(p.x - state.pipTarget.x) > 2;
  const bob = walking ? Math.sin(t / 90) * 2 : Math.sin(t / 700) * 1.2;
  const facing = p.x <= state.pipTarget.x ? 1 : -1;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.scale(facing, 1);
  // Tail.
  ctx.strokeStyle = '#e8a0a8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 8);
  ctx.quadraticCurveTo(-52, 2, -58, -14 + Math.sin(t / 400) * 4);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#9aa0ad';
  ellipse(ctx, 0, 0, 30, 20);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#aab0bd';
  ctx.beginPath();
  ctx.arc(24, -14, 17, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#9aa0ad';
  ctx.beginPath();
  ctx.arc(14, -30, 9, 0, Math.PI * 2);
  ctx.arc(32, -30, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a0a8';
  ctx.beginPath();
  ctx.arc(14, -30, 5, 0, Math.PI * 2);
  ctx.arc(32, -30, 5, 0, Math.PI * 2);
  ctx.fill();
  // Eye + nose + whiskers.
  ctx.fillStyle = '#22242c';
  ctx.beginPath();
  ctx.arc(30, -16, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f4f';
  ctx.beginPath();
  ctx.arc(41, -10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,230,230,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(38, -12);
  ctx.lineTo(54, -16);
  ctx.moveTo(38, -8);
  ctx.lineTo(54, -6);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = '#e8a0a8';
  ellipse(ctx, -12, 18, 9, 4);
  ctx.fill();
  ellipse(ctx, 12, 18, 9, 4);
  ctx.fill();
  // The Moon Cookie in his paws, once won.
  if (state.phase === 'won') {
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.arc(30, 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a1e';
    ctx.beginPath();
    ctx.arc(27, 3, 2, 0, Math.PI * 2);
    ctx.arc(33, 9, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHotspotShimmer(ctx, state, t, hoverId) {
  for (const [id, base] of Object.entries(HOTSPOTS)) {
    // The jar's shimmer follows it down once it is lowered on the line.
    const r =
      id === 'jar' && state.jarLowered
        ? { ...JAR_LOWERED, label: base.label }
        : base;
    const hovered = id === hoverId;
    const pulse = 0.35 + 0.2 * Math.sin(t / 450);
    ctx.globalAlpha = hovered ? 0.9 : pulse;
    ctx.strokeStyle = hovered ? '#ffe9a8' : '#fff8e0';
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.setLineDash([8, 6]);
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    if (hovered) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(r.label, r.x, r.y - 12);
    }
  }
  ctx.globalAlpha = 1;
}

function drawItemIcon(ctx, id, x, y) {
  if (id === 'spoon') {
    ctx.strokeStyle = '#dfe6ec';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 48);
    ctx.lineTo(x + 44, y + 18);
    ctx.stroke();
    ctx.fillStyle = '#dfe6ec';
    ellipse(ctx, x + 48, y + 14, 12, 8);
    ctx.fill();
  } else if (id === 'string') {
    ctx.fillStyle = '#c96a6a';
    ctx.beginPath();
    ctx.arc(x + 34, y + 30, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a3d3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 34, y + 30, 12, 0.5, 2.6);
    ctx.arc(x + 34, y + 30, 6, 2.2, 4.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 48, y + 40);
    ctx.quadraticCurveTo(x + 60, y + 50, x + 56, y + 58);
    ctx.stroke();
  } else if (id === 'line') {
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 8);
    ctx.quadraticCurveTo(x + 30, y + 34, x + 44, y + 44);
    ctx.stroke();
    ctx.strokeStyle = '#dfe6ec';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 48, y + 50, 7, 0.4, Math.PI * 1.4);
    ctx.stroke();
  }
}

function drawInventory(ctx, state) {
  ctx.fillStyle = 'rgba(12, 16, 32, 0.85)';
  rr(ctx, INVENTORY.x - 12, INVENTORY.y - 8, 1200 - 24 + 24, INVENTORY.h + 16, 12);
  ctx.fill();
  ctx.fillStyle = '#8b93a8';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('POCKET', 1228, INVENTORY.y + 40);
  ctx.textAlign = 'left';
  for (const r of inventoryRects(state)) {
    ctx.fillStyle = state.selected === r.id ? '#3d3220' : '#232a44';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = state.selected === r.id ? '#ffe9a8' : '#4a5470';
    ctx.lineWidth = state.selected === r.id ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    drawItemIcon(ctx, r.id, r.x + 6, r.y + 2);
    ctx.fillStyle = '#cfd8ff';
    ctx.font = '12px Georgia, serif';
    const label = r.id === 'spoon' ? 'Bent spoon' : r.id === 'string' ? 'String' : 'Line';
    ctx.fillText(label, r.x + 6, r.y + r.h - 8);
  }
  // Hint when nothing is selected yet.
  if (state.phase === 'start' && state.clicks === 0) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Click a glowing spot — or an item in your pocket.', 320, INVENTORY.y + 40);
  }
}

function drawDialogue(ctx, state) {
  ctx.fillStyle = 'rgba(12, 16, 32, 0.9)';
  rr(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#4a5470';
  ctx.lineWidth = 1;
  rr(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('Pip', DIALOGUE.x + 18, DIALOGUE.y + 24);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '16px Georgia, serif';
  const lines = wrapText(ctx, state.dialogue, DIALOGUE.w - 90);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, DIALOGUE.x + 64, DIALOGUE.y + 26 + i * 22);
  });
}

function drawTitle(ctx) {
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Midnight Pantry', CANVAS.width / 2, 48);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#b9c2d8';
  ctx.fillText('a tiny heist', CANVAS.width / 2, 72);
  ctx.textAlign = 'left';
}

function drawWinOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 24, 0.62)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = 'rgba(20, 26, 52, 0.95)';
  rr(ctx, 340, 190, 600, 300, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  rr(ctx, 340, 190, 600, 300, 18);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Moon Cookie!', CANVAS.width / 2, 268);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Pip slips away into the night,', CANVAS.width / 2, 316);
  ctx.fillText('cookie in paw and whiskers clean.', CANVAS.width / 2, 342);
  ctx.fillStyle = '#b9c2d8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Solved in ${state.clicks} clicks — Mabel never woke up.`, CANVAS.width / 2, 392);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Click to play again', CANVAS.width / 2, 446);
  ctx.textAlign = 'left';
}

export function draw(ctx, state, t, hoverId = null) {
  // Wall.
  const wall = ctx.createLinearGradient(0, 0, 0, 520);
  wall.addColorStop(0, '#1b2340');
  wall.addColorStop(1, '#2c355e');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, CANVAS.width, 520);
  // Floor.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, 520, CANVAS.width, 200);
  ctx.fillStyle = '#5d3d22';
  for (let y = 560; y < 720; y += 40) ctx.fillRect(0, y, CANVAS.width, 3);
  drawStars(ctx, state.seed, t);
  drawMoon(ctx, t);
  // Window frame.
  ctx.strokeStyle = '#4a2e18';
  ctx.lineWidth = 10;
  ctx.strokeRect(84, 64, 240, 200);
  ctx.beginPath();
  ctx.moveTo(204, 64);
  ctx.lineTo(204, 264);
  ctx.moveTo(84, 164);
  ctx.lineTo(324, 164);
  ctx.stroke();
  drawFridge(ctx);
  drawShelfAndJar(ctx, state, t);
  drawCat(ctx, state, t);
  drawPip(ctx, state, t);
  drawHotspotShimmer(ctx, state, t, hoverId);
  drawTitle(ctx);
  drawDialogue(ctx, state);
  drawInventory(ctx, state);
  if (state.phase === 'won') drawWinOverlay(ctx, state);
}
