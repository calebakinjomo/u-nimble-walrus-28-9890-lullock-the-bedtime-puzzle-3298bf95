// Lullock — main: wire the world, the input and the sound together and
// run the frame loop. One session, one slow turn of the ring, then the
// room dims, the hum quiets, and three slow breaths close the night.
import { createAudio } from './audio.js';
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { applyShot, shotSeed } from './shots.js';
import { breathProgress, createWorld, resetWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const world = createWorld(shotSeed(params));
applyShot(world, params);

const audio = createAudio();
let lastStatus = '';

const input = createInput(canvas, world, {
  onFirstGesture: () => audio.ensure(),
  onRestart: () => {
    resetWorld(world);
    applyShot(world, params);
  },
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce() {
  let text;
  if (world.phase === 'play') {
    const remaining = CONFIG.moteCount - world.settledCount;
    text =
      world.settledCount === 0
        ? 'Lullock. Drag the ring slowly, or use the arrow keys, to guide each light home.'
        : `${remaining} light${remaining === 1 ? '' : 's'} still to settle.`;
  } else if (world.phase === 'settling') {
    text = 'All the lights are home.';
  } else if (world.phase === 'breath') {
    text = `Breath ${world.breathIndex + 1} of ${CONFIG.breathCount}: ${world.breathPhase === 'in' ? 'breathe in' : 'breathe out'}.`;
  } else {
    text = 'Goodnight. Tap anywhere to begin again.';
  }
  if (text !== lastStatus) {
    status.textContent = text;
    lastStatus = text;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.update(dt);
  updateWorld(world, dt);
  if (world.justSettled >= 0) audio.chime(world.justSettled);
  audio.update(world, breathProgress(world));
  render(ctx, world, window.innerWidth, window.innerHeight);
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
