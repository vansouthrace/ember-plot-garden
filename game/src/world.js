// Ember Plot — the garden's state and rules: planting, watering, nights passing,
// harvests and the season's end. Pure logic; the renderer only reads this.
import { BED_COUNT, CROPS, DAILY_DRY, DRY_PENALTY, GOAL_COINS, GROW_MOISTURE, SEASON_DAYS, SEED_RESTOCK, START_COINS, WATER_PER_CAN, cropById, eventOn, priceMultiplier } from './config.js';

/** Tiny deterministic generator, so a screenshot seed always grows the same garden. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshWorld(seed) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) beds.push({ crop: null, stage: 0, moisture: 55, ready: false });
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) { seeds[c.id] = c.start; harvest[c.id] = 0; }
  return {
    seed,
    day: 1,
    coins: START_COINS,
    beds,
    seeds,
    harvest,
    earned: 0,
    tool: 'water',          // 'water' | 'shovel' | 'seed:<id>'
    selectedSeed: 'carrot',
    message: 'Welcome to Ember Plot! Pick a seed packet, plant it, water it, harvest it.',
    over: false,
    won: false,
    wateredToday: 0,
    plantedToday: 0,
  };
}

/** Coins one ripe bed pays right now (festival days double their crop). */
export function harvestValue(world, bed) {
  const crop = cropById(bed.crop);
  return crop.price * crop.yield * priceMultiplier(crop.id, world.day);
}

export function plant(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (world.over || !bed || bed.crop) return false;
  const crop = cropById(world.selectedSeed);
  if (!crop || world.seeds[crop.id] <= 0) { world.message = 'No ' + crop.name + ' seeds left!'; return false; }
  if (world.coins < crop.cost) { world.message = 'Not enough coins for ' + crop.name + ' seed.'; return false; }
  world.coins -= crop.cost;
  world.seeds[crop.id] -= 1;
  bed.crop = crop.id;
  bed.stage = 0;
  bed.ready = false;
  world.plantedToday += 1;
  world.message = 'Planted ' + crop.name + ' — water it so it grows tonight.';
  return true;
}

export function water(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (world.over || !bed || !bed.crop) return false;
  bed.moisture = Math.min(100, bed.moisture + WATER_PER_CAN);
  world.wateredToday += 1;
  world.message = 'Splashed the ' + cropById(bed.crop).name + ' bed. Moisture carries into tonight.';
  return true;
}

export function harvest(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (world.over || !bed || !bed.crop || !bed.ready) return false;
  const crop = cropById(bed.crop);
  const pay = harvestValue(world, bed);
  world.coins += pay;
  world.earned += pay;
  world.harvest[crop.id] += crop.yield;
  bed.crop = null;
  bed.stage = 0;
  bed.ready = false;
  bed.moisture = 45;
  const doubled = priceMultiplier(crop.id, world.day) === 2 ? ' — festival price, doubled!' : '.';
  world.message = 'Harvested ' + crop.yield + ' ' + crop.name + ' for ' + pay + ' coins' + doubled;
  return true;
}

export function clearBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (world.over || !bed || !bed.crop || bed.ready) return false;
  bed.crop = null;
  bed.stage = 0;
  bed.ready = false;
  world.message = 'Cleared the bed. The seed is gone, but the soil is ready again.';
  return true;
}

/** How ripe a bed looks: 0 sprout, 1 growing, 2 nearly there, 3 ripe. */
export function growthStage(bed) {
  if (!bed.crop) return -1;
  const crop = cropById(bed.crop);
  if (bed.ready) return 3;
  if (crop.days <= 1) return 2;
  const f = bed.stage / crop.days;
  return f <= 0 ? 0 : f < 0.6 ? 1 : 2;
}

/** Click a bed with the tool in hand: water, plant, harvest or clear, whichever fits. */
export function useOnBed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed) return false;
  if (bed.crop && bed.ready) return harvest(world, bedIndex);
  if (world.tool === 'water') return water(world, bedIndex);
  if (world.tool === 'shovel') return clearBed(world, bedIndex);
  if (world.tool.startsWith('seed:')) return plant(world, bedIndex);
  return false;
}

/**
 * Night falls: every planted bed drinks. A bed wet enough grows one stage;
 * a thirsty bed stalls and dries a little more. Rain Day waters everything
 * free before growth is counted. Past the last day the season ends.
 */
export function endDay(world) {
  if (world.over) return;
  const rain = eventOn(world.day) && eventOn(world.day).kind === 'rain';
  for (const bed of world.beds) {
    if (!bed.crop) continue;
    if (rain) bed.moisture = 100;
    if (bed.moisture >= GROW_MOISTURE) {
      bed.stage += 1;
      bed.moisture = Math.max(0, bed.moisture - DAILY_DRY);
      const crop = cropById(bed.crop);
      if (bed.stage >= crop.days) bed.ready = true;
    } else {
      bed.moisture = Math.max(0, bed.moisture - DRY_PENALTY);
    }
  }
  world.wateredToday = 0;
  world.plantedToday = 0;
  if (world.day >= SEASON_DAYS) {
    world.over = true;
    world.won = world.coins >= GOAL_COINS;
    world.message = world.won
      ? 'Season complete! ' + world.coins + ' coins — the Ember Plot thrives!'
      : 'Season complete with ' + world.coins + ' coins. The goal was ' + GOAL_COINS + ' — plant earlier next season!';
    return;
  }
  world.day += 1;
  // The seed merchant visits every morning: one fresh seed of each crop, so
  // the garden never runs dry mid-season.
  for (const c of CROPS) world.seeds[c.id] += SEED_RESTOCK;
  const ev = eventOn(world.day);
  world.message = ev
    ? 'Day ' + world.day + ' — ' + ev.label + ': ' + ev.note
    : 'Day ' + world.day + ' of ' + SEASON_DAYS + '. Water what you planted!';
}
