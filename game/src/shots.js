// Ember Plot — the scenes behind ?shot=start|play|festival|end. Each one plays
// the real rules forward from a fresh garden with a fixed planting plan, so the
// frame is what a real game looks like on that day and the same seed always
// gives the same frame. No randomness, no clock: the shots are reproducible.
import { CROPS, SEASON_EVENTS } from './config.js';
import { bedRect } from './render.js';
import { endDay, harvest, plant, water } from './world.js';

function plantIn(world, bedIndex, cropId) {
  world.selectedSeed = cropId;
  world.tool = 'seed:' + cropId;
  plant(world, bedIndex);
}

function waterAll(world) {
  for (let i = 0; i < world.beds.length; i += 1) {
    if (world.beds[i].crop) water(world, i);
  }
}

function harvestRipe(world) {
  for (let i = 0; i < world.beds.length; i += 1) {
    if (world.beds[i].ready) harvest(world, i);
  }
}

/** One full day: harvest what's ripe, plant the plan, water everything, sleep. */
function playDay(world, plan) {
  harvestRipe(world);
  for (const [bed, crop] of plan) plantIn(world, bed, crop);
  waterAll(world);
  endDay(world);
}

/**
 * The farmer's own rule for an empty bed: plant the festival crop when it
 * would ripen exactly on its festival day; otherwise the dearest crop that
 * still ripens before the season ends and the purse allows; else quick lettuce.
 */
function pickCrop(world) {
  const daysLeft = 14 - world.day;
  let best = null;
  for (const crop of CROPS) {
    if (world.seeds[crop.id] <= 0 || world.coins < crop.cost) continue;
    if (crop.days > daysLeft) continue;
    const ev = SEASON_EVENTS.find((e) => e.kind === 'festival' && e.crop === crop.id);
    if (ev && world.day + crop.days === ev.day) return crop;
    if (!best || crop.price > best.price) best = crop;
  }
  return best || CROPS[0];
}

function farmDay(world) {
  harvestRipe(world);
  for (let i = 0; i < world.beds.length; i += 1) {
    if (!world.beds[i].crop) plantIn(world, i, pickCrop(world).id);
  }
  waterAll(world);
  endDay(world);
}

function finishWithCan(world, bedIndex) {
  world.tool = 'water';
  const r = bedRect(bedIndex);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/**
 * Set `world` to the named scene and return where the mouse should rest so the
 * watering can in hand is visible over a bed. Any other name is the start scene.
 */
export function stageShot(name, world, ui) {
  if (name === 'play' || name === 'festival' || name === 'end') {
    // Day 1: a full first planting — fast lettuce beside slow pumpkin, so the
    // beds grow apart from the very start. Then the farmer takes over.
    playDay(world, [[0, 'lettuce'], [1, 'radish'], [2, 'carrot'], [3, 'sunflower'], [4, 'tomato'], [5, 'pumpkin']]);
    farmDay(world); // day 2 -> 3
    farmDay(world); // day 3 -> 4
    farmDay(world); // day 4 -> 5, Rain Day
    if (name === 'play') {
      ui.mouse = finishWithCan(world, 2);
      return;
    }
    farmDay(world); // day 5 -> 6
    farmDay(world); // day 6 -> 7
    farmDay(world); // day 7 -> 8, the Sunflower Fair
    if (name === 'festival') {
      ui.mouse = finishWithCan(world, 6);
      return;
    }
    // Days 8-13: keep the beds turning over, always replanting the dearest
    // crop the purse allows, and water every night.
    for (let d = 0; d < 6; d += 1) farmDay(world); // day 8 -> 14
    // Day 14 morning: beds stand at every stage, the last ones ripe and
    // ready for the final harvest. Nothing is picked yet.
    waterAll(world);
    ui.mouse = finishWithCan(world, 0);
    return;
  }
  // Start: day 1, four beds just planted and watered, can in hand over bed 2.
  plantIn(world, 0, 'lettuce');
  plantIn(world, 1, 'radish');
  plantIn(world, 2, 'carrot');
  plantIn(world, 3, 'sunflower');
  waterAll(world);
  ui.mouse = finishWithCan(world, 2);
}
