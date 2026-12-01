// Ember Plot — boot: one canvas, one world, one animation frame. With a
// ?shot= name in the URL the game stages that day and holds the frame still,
// which is how the screenshots are taken; without it, it plays live.
import { CANVAS_H, CANVAS_W } from './config.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { freshWorld } from './world.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

let world = freshWorld(seed);
const ui = { hoverBed: -1, mouse: { x: CANVAS_W / 2, y: CANVAS_H / 2 } };
attachInput(canvas, () => world, (next) => { world = next; }, ui);

if (shot) {
  // A staged frame: play the plan, draw once, and stay put. Draw twice so
  // any font or layout pass settles before the screenshot is taken.
  stageShot(shot, world, ui);
  render(ctx, world, ui);
  render(ctx, world, ui);
  document.getElementById('status').textContent =
    'Ember Plot, day ' + world.day + ' of 14, ' + world.coins + ' coins.';
} else {
  const loop = () => {
    render(ctx, world, ui);
    document.getElementById('status').textContent =
      'Ember Plot, day ' + world.day + ' of 14, ' + world.coins + ' coins. ' + world.message;
    window.requestAnimationFrame(loop);
  };
  window.requestAnimationFrame(loop);
}
