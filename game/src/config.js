// Ember Plot — garden tuning: every crop, every season event, every number the
// world and the renderer share. Nothing here reads the clock or the network.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const SEASON_DAYS = 14;
export const GOAL_COINS = 150;
export const START_COINS = 30;

// Crops: days to ripen, coins a seed costs, coins one harvest pays, how many
// fruits one harvest fills the basket with, and the colours the renderer uses.
export const CROPS = [
  { id: 'lettuce',   name: 'Lettuce',   days: 1, cost: 2, price: 3,  yield: 2, leaf: '#7ec850', fruit: '#a8e063', start: 6 },
  { id: 'radish',    name: 'Radish',    days: 2, cost: 3, price: 5,  yield: 3, leaf: '#4da64d', fruit: '#e05555', start: 4 },
  { id: 'carrot',    name: 'Carrot',    days: 3, cost: 4, price: 8,  yield: 3, leaf: '#3f9142', fruit: '#f08a24', start: 3 },
  { id: 'sunflower', name: 'Sunflower', days: 3, cost: 5, price: 10, yield: 2, leaf: '#4da64d', fruit: '#f7c948', start: 3 },
  { id: 'tomato',    name: 'Tomato',    days: 4, cost: 6, price: 12, yield: 4, leaf: '#3f9142', fruit: '#d9382b', start: 2 },
  { id: 'pumpkin',   name: 'Pumpkin',   days: 6, cost: 8, price: 25, yield: 2, leaf: '#2f7d32', fruit: '#ef7d1a', start: 2 },
];

// The season's calendar: one festival doubles one crop's harvest price that day,
// and one rain day waters every bed for free. Planting for the festival, not just
// for today, is the choice the season asks for.
export const SEASON_EVENTS = [
  { day: 5,  label: 'Rain Day',        kind: 'rain',     note: 'Every bed watered free' },
  { day: 8,  label: 'Sunflower Fair',  kind: 'festival', crop: 'sunflower', note: 'Sunflowers pay double' },
  { day: 11, label: 'Tomato Feast',    kind: 'festival', crop: 'tomato',    note: 'Tomatoes pay double' },
  { day: 14, label: 'Last Day',        kind: 'last',     note: 'Harvest everything!' },
];

export const SEED_RESTOCK = 1;   // the seed merchant restocks each crop every morning
export const BED_COUNT = 8;
export const BED_COLS = 4;
export const BED_ROWS = 2;
export const WATER_PER_CAN = 60;   // moisture a watering adds
export const GROW_MOISTURE = 30;   // a crop only grows on a bed this wet
export const DAILY_DRY = 40;       // moisture a growing bed drinks each night
export const DRY_PENALTY = 10;     // moisture a thirsty bed still loses

export function cropById(id) {
  for (const c of CROPS) if (c.id === id) return c;
  return null;
}

export function eventOn(day) {
  for (const e of SEASON_EVENTS) if (e.day === day) return e;
  return null;
}

/** Harvest multiplier for a crop on a day (2 on its festival day, else 1). */
export function priceMultiplier(cropId, day) {
  const e = eventOn(day);
  return e && e.kind === 'festival' && e.crop === cropId ? 2 : 1;
}
