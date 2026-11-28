// Lullock — input: dragging the ring with the mouse (or a finger) and
// turning it with the arrow keys. Nothing here is fast: a drag asks the
// ring to turn, and the world turns it at its own gentle pace.
import { CONFIG } from './config.js';
import { wrapAngle } from './world.js';

export function createInput(canvas, world, callbacks) {
  const input = {
    keys: new Set(),
    dragging: false,
    lastPointerAngle: 0,
  };
  let centerX = 0;
  let centerY = 0;

  function setCenter() {
    const rect = canvas.getBoundingClientRect();
    centerX = rect.width / 2;
    centerY = rect.height * 0.52;
  }
  setCenter();

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - centerX;
    const y = event.clientY - rect.top - centerY;
    return Math.atan2(y, x);
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    setCenter();
    callbacks.onFirstGesture();
    if (world.phase === 'goodnight') {
      callbacks.onRestart();
      return;
    }
    input.dragging = true;
    input.lastPointerAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const a = pointerAngle(event);
    const d = wrapAngle(a - input.lastPointerAngle);
    input.lastPointerAngle = a;
    world.targetAngle += d;
  });

  function endDrag() {
    input.dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      callbacks.onFirstGesture();
      input.keys.add(event.key);
    } else if (event.key === 'r' || event.key === 'R') {
      callbacks.onRestart();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key);
  });
  window.addEventListener('blur', () => input.keys.clear());
  window.addEventListener('resize', setCenter);

  // Called once a frame: held arrow keys ask the ring to turn slowly.
  input.update = (dt) => {
    if (world.phase !== 'play') return;
    if (input.keys.has('ArrowRight')) world.targetAngle += CONFIG.keyTurnSpeed * dt;
    if (input.keys.has('ArrowLeft')) world.targetAngle -= CONFIG.keyTurnSpeed * dt;
  };

  return input;
}
