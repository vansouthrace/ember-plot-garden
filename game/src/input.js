// Ember Plot — mouse and keyboard: picking seeds and tools, clicking beds,
// ending the day. Hit-testing reuses the renderer's own rectangles, so what
// you see is exactly what you can click.
import { CROPS } from './config.js';
import { endDay, freshWorld, useOnBed } from './world.js';
import { bedRect, endDayRect, inside, seedRect, toolRect } from './render.js';

/** Convert a pointer event on the canvas to game coordinates (canvas is scaled by CSS). */
function toGame(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) * (canvas.width / r.width),
    y: (event.clientY - r.top) * (canvas.height / r.height),
  };
}

/**
 * Attach input to a canvas. `getWorld`/`setWorld` let the main loop own the
 * state; `ui` is the shared hover/mouse record the renderer reads.
 */
export function attachInput(canvas, getWorld, setWorld, ui) {
  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(canvas, event);
    ui.mouse = p;
    ui.hoverBed = -1;
    const world = getWorld();
    for (let i = 0; i < world.beds.length; i += 1) {
      if (inside(bedRect(i), p.x, p.y)) { ui.hoverBed = i; break; }
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(canvas, event);
    ui.mouse = p;
    let world = getWorld();
    // Seed packets first: they choose the tool.
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(seedRect(i), p.x, p.y)) {
        world.tool = 'seed:' + CROPS[i].id;
        world.selectedSeed = CROPS[i].id;
        world.message = CROPS[i].name + ' seed in hand — click an empty bed to plant it (' + CROPS[i].cost + ' coins).';
        return;
      }
    }
    if (inside(toolRect('water'), p.x, p.y)) { world.tool = 'water'; world.message = 'Watering can in hand — click a planted bed.'; return; }
    if (inside(toolRect('shovel'), p.x, p.y)) { world.tool = 'shovel'; world.message = 'Shovel in hand — click a growing bed to clear it.'; return; }
    if (inside(endDayRect(), p.x, p.y)) { endDay(world); return; }
    for (let i = 0; i < world.beds.length; i += 1) {
      if (inside(bedRect(i), p.x, p.y)) { useOnBed(world, i); return; }
    }
  });

  window.addEventListener('keydown', (event) => {
    const world = getWorld();
    if (event.key >= '1' && event.key <= '6') {
      const crop = CROPS[Number(event.key) - 1];
      world.tool = 'seed:' + crop.id;
      world.selectedSeed = crop.id;
      world.message = crop.name + ' seed in hand — click an empty bed to plant it.';
      return;
    }
    if (event.key === 'w' || event.key === 'W') { world.tool = 'water'; return; }
    if (event.key === 'x' || event.key === 'X') { world.tool = 'shovel'; return; }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); endDay(world); return; }
    if (event.key === 'h' || event.key === 'H') {
      // Harvest the first ripe bed, for players who prefer the keyboard.
      for (let i = 0; i < world.beds.length; i += 1) {
        if (world.beds[i].ready) { useOnBed(world, i); break; }
      }
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (world.over) setWorld(freshWorld(world.seed));
    }
  });
}
