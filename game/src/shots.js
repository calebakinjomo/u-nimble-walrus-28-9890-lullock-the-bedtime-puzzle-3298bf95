// Lullock — shot states: the game reads ?shot= from the URL so a
// screenshot is a true render of that moment of the session, never a
// staged picture. start is the bright opening, play is mid-session
// with most lights home and the room dimmed, end is the breathing cue.
import { CONFIG } from './config.js';

export function shotSeed(params) {
  const seed = Number(params.get('seed') ?? '1');
  return Number.isFinite(seed) ? seed : 1;
}

export function applyShot(world, params) {
  const shot = params.get('shot') ?? 'start';
  if (shot === 'play') {
    // Five lights home, the room well dimmed, the ring mid-turn.
    for (let i = 0; i < 5; i++) {
      world.motes[i].settled = true;
    }
    world.settledCount = 5;
    world.angle = world.motes[4].targetTurn;
    world.targetAngle = world.angle;
    world.dim = 5 / CONFIG.moteCount;
  } else if (shot === 'end') {
    // Every light home, the room near-dark, mid-way through the
    // second breath: the circle is open and the cue is legible.
    for (const mote of world.motes) mote.settled = true;
    world.settledCount = CONFIG.moteCount;
    world.angle = world.motes[6].targetTurn;
    world.targetAngle = world.angle;
    world.dim = 1;
    world.phase = 'breath';
    world.breathIndex = 1;
    world.breathPhase = 'in';
    world.breathTime = CONFIG.breathInSeconds * 0.55;
  }
  // 'start' (and anything else) is the fresh bright opening.
}
