// Ember Plot — everything the player sees: the beds as the hero, the seed and
// harvest panels, the tools, and the season's calendar along the bottom.
// All drawing is plain canvas; no image or font is ever loaded.
import { BED_COLS, BED_ROWS, CANVAS_H, CANVAS_W, CROPS, GOAL_COINS, SEASON_DAYS, SEASON_EVENTS, cropById, eventOn } from './config.js';
import { growthStage, harvestValue } from './world.js';

export const LAYOUT = {
  headerH: 64,
  sideW: 196,
  rightW: 196,
  calH: 96,
  bedGap: 14,
};

export function bedRect(index) {
  const l = LAYOUT;
  const areaX = l.sideW + 12;
  const areaW = CANVAS_W - l.rightW - areaX - 12;
  const areaY = l.headerH + 12;
  const areaH = CANVAS_H - l.calH - areaY - 12;
  const w = (areaW - l.bedGap * (BED_COLS - 1)) / BED_COLS;
  const h = (areaH - l.bedGap * (BED_ROWS - 1)) / BED_ROWS;
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return { x: areaX + col * (w + l.bedGap), y: areaY + row * (h + l.bedGap), w, h };
}

export function seedRect(i) {
  return { x: 10, y: 104 + i * 62, w: LAYOUT.sideW - 20, h: 56 };
}

export function toolRect(kind) {
  const y = kind === 'water' ? 104 : 158;
  return { x: CANVAS_W - LAYOUT.rightW + 10, y, w: LAYOUT.rightW - 20, h: 46 };
}

export function endDayRect() {
  return { x: CANVAS_W - LAYOUT.rightW + 10, y: 216, w: LAYOUT.rightW - 20, h: 46 };
}

export function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, bold) {
  ctx.fillStyle = color;
  ctx.font = (bold ? 'bold ' : '') + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/** One plant, drawn by its growth stage so every stage reads at a glance. */
function drawPlant(ctx, crop, stage, cx, baseY, size) {
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  ctx.strokeStyle = '#2e7d32';
  ctx.fillStyle = leaf;
  ctx.lineWidth = 3;
  if (stage === 0) {
    // Two fresh sprout leaves poking out of the soil.
    ctx.beginPath(); ctx.ellipse(cx - 7, baseY - 6, 9, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 7, baseY - 6, 9, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const h = stage === 1 ? size * 0.45 : size * 0.7;
  ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.lineTo(cx, baseY - h); ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(cx + s * 11, baseY - h * 0.55, 13, 6, s * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 1) return;
  if (crop.id === 'sunflower') {
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.arc(cx, baseY - h - 12, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath(); ctx.arc(cx, baseY - h - 12, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (crop.id === 'pumpkin') {
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 12, 22, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, baseY - 26); ctx.quadraticCurveTo(cx + 3, baseY - 34, cx, baseY - 36); ctx.stroke();
    return;
  }
  if (crop.id === 'lettuce') {
    ctx.fillStyle = fruit;
    ctx.beginPath(); ctx.arc(cx, baseY - 10, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.arc(cx - 6, baseY - 16, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, baseY - 15, 8, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const spots = stage === 2
    ? [[-10, -h - 4], [10, -h - 10], [0, -h - 18]]
    : [[-14, -h - 2], [12, -h - 6], [-2, -h - 20], [14, -h - 20], [-8, -h - 26]];
  ctx.fillStyle = fruit;
  for (const [dx, dy] of spots) { ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, stage === 2 ? 5 : 8, 0, Math.PI * 2); ctx.fill(); }
}

/** The watering can the player holds: body, spout and a drip of water. */
function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f8fbf';
  roundRect(ctx, -16, -12, 34, 24, 6); ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  ctx.fillRect(-20, -16, 10, 6); // handle
  ctx.strokeStyle = '#2f6f9f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(16, -4); ctx.lineTo(30, -14); ctx.stroke();
  ctx.fillStyle = '#7ec8f0';
  ctx.beginPath(); ctx.arc(33, -15, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  for (const [dx, dy] of [[26, 2], [32, 8], [22, 12]]) { ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawBed(ctx, world, index, hover) {
  const r = bedRect(index);
  const bed = world.beds[index];
  ctx.fillStyle = hover ? '#8a5a33' : '#7a4a26';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
  ctx.fillStyle = '#6b3f1d';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(r.x + 12, r.y + 26 + i * ((r.h - 70) / 2), r.w - 24, 10);
  }
  // Moisture bar along the bed's top edge: wet soil grows, dry soil stalls.
  ctx.fillStyle = '#4a2c14';
  roundRect(ctx, r.x + 12, r.y + 8, r.w - 24, 8, 4); ctx.fill();
  ctx.fillStyle = bed.moisture >= 30 ? '#4da3ff' : '#c98f2e';
  roundRect(ctx, r.x + 12, r.y + 8, (r.w - 24) * (bed.moisture / 100), 8, 4); ctx.fill();
  text(ctx, 'Bed ' + (index + 1), r.x + 12, r.y + 26, 12, '#e8c9a0', 'left', true);
  if (!bed.crop) {
    text(ctx, 'empty — plant a seed', r.x + r.w / 2, r.y + r.h / 2 + 20, 13, '#d9b98c', 'center');
    return;
  }
  const crop = cropById(bed.crop);
  const stage = growthStage(bed);
  if (bed.ready) {
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
    roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10); ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 42;
  drawPlant(ctx, crop, stage, cx - 34, baseY, 60);
  drawPlant(ctx, crop, stage, cx + 34, baseY, 60);
  drawPlant(ctx, crop, stage, cx, baseY - 8, 72);
  text(ctx, crop.name, cx, r.y + r.h - 26, 14, '#fff', 'center', true);
  const stageLabel = bed.ready ? 'RIPE — click to harvest!' : 'Day ' + (bed.stage + 1) + ' of ' + crop.days;
  text(ctx, stageLabel, cx, r.y + r.h - 10, 11, bed.ready ? '#ffd54a' : '#e8c9a0', 'center', bed.ready);
  if (bed.ready) text(ctx, '+' + harvestValue(world, bed) + ' coins', cx, r.y + 40, 13, '#ffd54a', 'center', true);
}

function drawSeedsPanel(ctx, world) {
  const l = LAYOUT;
  text(ctx, 'SEED PACKETS', 14, 84, 13, '#fff', 'left', true);
  text(ctx, 'click, then a bed', 14, 100, 10, '#cbb98f', 'left');
  CROPS.forEach((crop, i) => {
    const r = seedRect(i);
    const selected = world.tool === 'seed:' + crop.id;
    ctx.fillStyle = selected ? '#3d2b12' : '#2a2118';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2; roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 16, r.y + 16, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(r.x + 16, r.y + 6, 7, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, r.x + 32, r.y + 14, 13, '#fff', 'left', true);
    text(ctx, crop.days + 'd · ' + crop.cost + 'c · sells ' + crop.price + 'c', r.x + 32, r.y + 32, 11, '#cbb98f', 'left');
    text(ctx, 'x' + world.seeds[crop.id], r.x + r.w - 10, r.y + 24, 15, world.seeds[crop.id] > 0 ? '#ffd54a' : '#8a7a5f', 'right', true);
  });
  text(ctx, 'Keys 1-6 pick a seed', 14, 104 + CROPS.length * 62 + 8, 11, '#cbb98f', 'left');
  text(ctx, 'W = watering can', 14, 104 + CROPS.length * 62 + 26, 11, '#cbb98f', 'left');
  text(ctx, 'X = shovel (clear)', 14, 104 + CROPS.length * 62 + 44, 11, '#cbb98f', 'left');
  text(ctx, 'Merchant: +1 seed each morning', 14, 104 + CROPS.length * 62 + 62, 11, '#cbb98f', 'left');
}

function drawToolsPanel(ctx, world) {
  const l = LAYOUT;
  const x0 = CANVAS_W - l.rightW + 10;
  text(ctx, 'TOOLS', x0, 84, 13, '#fff', 'left', true);
  for (const [kind, label, hint] of [['water', 'Watering Can', 'W — waters a bed'], ['shovel', 'Shovel', 'X — clears a bed']]) {
    const r = toolRect(kind);
    const selected = world.tool === kind;
    ctx.fillStyle = selected ? '#1d3a24' : '#2a2118';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#7ec850'; ctx.lineWidth = 2; roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    if (kind === 'water') drawWateringCan(ctx, r.x + 20, r.y + 24, 0.65);
    else { ctx.strokeStyle = '#cbb98f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x + 12, r.y + 34); ctx.lineTo(r.x + 30, r.y + 12); ctx.stroke(); }
    text(ctx, label, r.x + 56, r.y + 16, 12, '#fff', 'left', true);
    text(ctx, hint, r.x + 56, r.y + 32, 10, '#cbb98f', 'left');
  }
  const e = endDayRect();
  ctx.fillStyle = world.over ? '#4a4a4a' : '#b3541e';
  roundRect(ctx, e.x, e.y, e.w, e.h, 8); ctx.fill();
  text(ctx, world.over ? 'Season Over' : 'End Day  (Space)', e.x + e.w / 2, e.y + e.h / 2, 14, '#fff', 'center', true);
  // Harvest basket: what the season has paid for so far.
  text(ctx, 'HARVEST BASKET', x0, 292, 13, '#fff', 'left', true);
  let y = 314;
  let any = false;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id];
    if (!n) continue;
    any = true;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x0 + 8, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name + ' x' + n, x0 + 22, y, 12, '#fff', 'left');
    y += 22;
  }
  if (!any) text(ctx, 'Nothing harvested yet.', x0, y, 11, '#cbb98f', 'left');
  text(ctx, 'Earned: ' + world.earned + 'c', x0, y + 26, 12, '#ffd54a', 'left', true);
  text(ctx, 'Watered today: ' + world.wateredToday, x0, y + 46, 11, '#cbb98f', 'left');
  text(ctx, 'Planted today: ' + world.plantedToday, x0, y + 64, 11, '#cbb98f', 'left');
}

function drawCalendar(ctx, world) {
  const l = LAYOUT;
  const y0 = CANVAS_H - l.calH + 6;
  text(ctx, "SEASON'S CALENDAR", 14, y0 + 8, 12, '#fff', 'left', true);
  const cw = (CANVAS_W - 28 - 170) / SEASON_DAYS;
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const x = 14 + (d - 1) * cw;
    const ev = eventOn(d);
    ctx.fillStyle = d === world.day ? '#ffd54a' : ev ? '#5a3d1e' : '#2a2118';
    roundRect(ctx, x + 2, y0 + 20, cw - 4, 44, 6); ctx.fill();
    if (d < world.day) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, x + 2, y0 + 20, cw - 4, 44, 6); ctx.fill(); }
    text(ctx, '' + d, x + cw / 2, y0 + 34, 13, d === world.day ? '#1d1508' : '#fff', 'center', true);
    if (ev) text(ctx, ev.kind === 'rain' ? 'rain' : ev.kind === 'festival' ? 'x2' : 'end', x + cw / 2, y0 + 52, 9, d === world.day ? '#1d1508' : '#ffd54a', 'center', true);
  }
  const ev = eventOn(world.day);
  const note = ev ? 'Today: ' + ev.label + ' — ' + ev.note : 'No event today. Water well, harvest ripe beds.';
  text(ctx, note, CANVAS_W - 14, y0 + 8, 11, '#ffd54a', 'right', true);
  text(ctx, 'Rain waters free · Festivals double one crop', 14, y0 + 78, 11, '#cbb98f', 'left');
}

export function render(ctx, world, ui) {
  // Warm dusk sky over the whole plot.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#f7b267');
  sky.addColorStop(0.45, '#e8836b');
  sky.addColorStop(1, '#7a4a5e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Header: title, day, coins, goal.
  ctx.fillStyle = 'rgba(29,21,8,0.85)';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.headerH);
  text(ctx, 'EMBER PLOT', 16, 26, 26, '#ffd54a', 'left', true);
  text(ctx, 'a golden-hour garden', 16, 48, 12, '#e8c9a0', 'left');
  text(ctx, 'Day ' + world.day + ' / ' + SEASON_DAYS, 330, 26, 20, '#fff', 'left', true);
  text(ctx, world.message, 330, 48, 12, '#e8c9a0', 'left');
  text(ctx, 'Coins: ' + world.coins, 830, 26, 20, '#ffd54a', 'left', true);
  const goalW = 180;
  ctx.fillStyle = '#4a2c14';
  roundRect(ctx, 830, 40, goalW, 10, 5); ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 830, 40, goalW * Math.min(1, world.coins / GOAL_COINS), 10, 5); ctx.fill();
  text(ctx, 'Goal ' + GOAL_COINS + 'c', 1020, 45, 12, '#fff', 'left');
  // Side panels sit on dark soil boards.
  ctx.fillStyle = 'rgba(29,21,8,0.72)';
  roundRect(ctx, 4, 70, LAYOUT.sideW - 4, CANVAS_H - LAYOUT.calH - 76, 10); ctx.fill();
  roundRect(ctx, CANVAS_W - LAYOUT.rightW, 70, LAYOUT.rightW - 4, CANVAS_H - LAYOUT.calH - 76, 10); ctx.fill();
  drawSeedsPanel(ctx, world);
  drawToolsPanel(ctx, world);
  for (let i = 0; i < world.beds.length; i += 1) drawBed(ctx, world, i, ui.hoverBed === i);
  drawCalendar(ctx, world);
  // The tool in hand follows the mouse: the watering can is always visible.
  if (world.tool === 'water' && ui.mouse) drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 6, 1);
  if (world.tool.startsWith('seed:') && ui.mouse) {
    const crop = cropById(world.tool.slice(5));
    if (crop) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(ui.mouse.x, ui.mouse.y - 4, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(ui.mouse.x, ui.mouse.y - 12, 7, 3, -0.5, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name + ' seed', ui.mouse.x + 14, ui.mouse.y - 4, 12, '#fff', 'left', true);
    }
  }
  if (world.tool === 'shovel' && ui.mouse) {
    ctx.strokeStyle = '#e8c9a0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ui.mouse.x - 8, ui.mouse.y + 8); ctx.lineTo(ui.mouse.x + 8, ui.mouse.y - 10); ctx.stroke();
  }
  if (world.over) {
    ctx.fillStyle = 'rgba(20,12,6,0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#2a2118';
    roundRect(ctx, 340, 250, 600, 260, 16); ctx.fill();
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
    roundRect(ctx, 340, 250, 600, 260, 16); ctx.stroke();
    text(ctx, world.won ? 'A Bountiful Season!' : 'Season Complete', 640, 300, 30, '#ffd54a', 'center', true);
    text(ctx, 'Coins: ' + world.coins + '  (goal ' + GOAL_COINS + ')   ·   Earned: ' + world.earned, 640, 350, 16, '#fff', 'center');
    let y = 390;
    for (const crop of CROPS) {
      if (!world.harvest[crop.id]) continue;
      text(ctx, crop.name + ' x' + world.harvest[crop.id], 640, y, 14, '#e8c9a0', 'center');
      y += 22;
    }
    text(ctx, 'Press R to plant a new season.', 640, 470, 13, '#cbb98f', 'center');
  }
}
