// Boot: read the seed (?seed=1234, default a daily-feeling fixed seed so the
// first screen is always a good pass), build the world, wire input, draw.
// ?shot=cover|encounter|return|end stages that scene for a screenshot.
import { createWorld } from './world.js';
import { act } from './rules.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') ?? '20261215';
const shot = params.get('shot');

let world = createWorld(seed);
const renderer = createRenderer(document.getElementById('app'));
const status = document.getElementById('status');

function draw() {
  renderer.draw(world);
  const region = world.log[world.log.length - 1] ?? '';
  status.textContent = region;
}

if (shot) {
  world = stageShot(shot, world);
  draw();
  requestAnimationFrame(() => {
    draw();
    window.__shotReady = true;
  });
} else {
  draw();
  attachInput({
    mapElement: document.querySelector('#map'),
    world: () => world,
    onAction(action) {
      act(world, action);
      draw();
    },
    onRestart() {
      world = createWorld(seed);
      draw();
    },
  });
}
