// Lullock — the world: one moon dial, seven lights, and the slow dimming
// of the room. This file owns the session's state and how it changes;
// render.js draws it, audio.js listens to it, input.js turns it.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';

const TAU = Math.PI * 2;

export function wrapAngle(a) {
  let r = a % TAU;
  if (r > Math.PI) r -= TAU;
  if (r < -Math.PI) r += TAU;
  return r;
}

function angleDifference(a, b) {
  return wrapAngle(a - b);
}

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const sockets = [];
  const motes = [];
  for (let i = 0; i < CONFIG.moteCount; i++) {
    const socketAngle = (i * TAU) / CONFIG.moteCount - Math.PI / 2;
    sockets.push({ angle: socketAngle });
    motes.push({
      index: i,
      // Where the light sits on the ring before it is settled.
      baseAngle: socketAngle + CONFIG.moteOffsets[i],
      // The ring turn at which this light meets its socket.
      targetTurn: wrapAngle(-CONFIG.moteOffsets[i]),
      settled: false,
      settlePulse: 0,
      near: false,
    });
  }
  // The night sky: fixed stars, seeded so every run looks the same.
  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.92,
      r: 0.4 + rand() * 1.4,
      phase: rand() * TAU,
      speed: 0.25 + rand() * 0.6,
      bright: 0.35 + rand() * 0.55,
    });
  }
  return {
    seed,
    stars,
    sockets,
    motes,
    // The ring's turn, and where the player's hand is asking it to go.
    angle: 0,
    targetAngle: 0,
    // 0 is the bright opening, 1 is near-dark. Eases toward settled/7.
    dim: 0,
    settledCount: 0,
    // 'play' | 'settling' (pause after the last light) | 'breath' | 'goodnight'
    phase: 'play',
    phaseTime: 0,
    time: 0,
    // Breathing cue state.
    breathIndex: 0,
    breathPhase: 'in',
    breathTime: 0,
    // The most recent settle, for the chime and the status line.
    justSettled: -1,
  };
}

export function settledCount(world) {
  return world.motes.filter((m) => m.settled).length;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
}

export function updateWorld(world, dt) {
  world.time += dt;
  world.justSettled = -1;

  // The ring turns toward where the hand asked, never faster than a drift.
  const maxStep = CONFIG.maxTurnSpeed * dt;
  const wanted = world.targetAngle - world.angle;
  world.angle += Math.max(-maxStep, Math.min(maxStep, wanted));

  if (world.phase === 'play') {
    const turn = wrapAngle(world.angle);
    for (const mote of world.motes) {
      if (mote.settled) continue;
      const d = angleDifference(turn, mote.targetTurn);
      mote.near = Math.abs(d) < CONFIG.nearRadians;
      if (Math.abs(d) < CONFIG.snapRadians) {
        mote.settled = true;
        mote.settlePulse = 1;
        world.settledCount = settledCount(world);
        world.justSettled = mote.index;
        if (world.settledCount >= CONFIG.moteCount) {
          world.phase = 'settling';
          world.phaseTime = 0;
        }
      }
    }
  } else if (world.phase === 'settling') {
    world.phaseTime += dt;
    if (world.phaseTime >= CONFIG.settlePauseSeconds) {
      world.phase = 'breath';
      world.breathIndex = 0;
      world.breathPhase = 'in';
      world.breathTime = 0;
    }
  } else if (world.phase === 'breath') {
    world.breathTime += dt;
    const span = world.breathPhase === 'in' ? CONFIG.breathInSeconds : CONFIG.breathOutSeconds;
    if (world.breathTime >= span) {
      world.breathTime = 0;
      if (world.breathPhase === 'in') {
        world.breathPhase = 'out';
      } else {
        world.breathPhase = 'in';
        world.breathIndex += 1;
        if (world.breathIndex >= CONFIG.breathCount) {
          world.phase = 'goodnight';
          world.phaseTime = 0;
        }
      }
    }
  } else if (world.phase === 'goodnight') {
    world.phaseTime += dt;
  }

  // The room dims one smooth step per settled light.
  const dimTarget = world.settledCount / CONFIG.moteCount;
  const dimStep = CONFIG.dimEase * dt;
  world.dim += Math.max(-dimStep, Math.min(dimStep, dimTarget - world.dim));

  for (const mote of world.motes) {
    if (mote.settlePulse > 0) mote.settlePulse = Math.max(0, mote.settlePulse - dt * 0.5);
  }
}

// 0 at the start of an inhale, 1 at its fullest, back toward 0 on the exhale.
export function breathProgress(world) {
  if (world.phase !== 'breath') return 0;
  const span = world.breathPhase === 'in' ? CONFIG.breathInSeconds : CONFIG.breathOutSeconds;
  const t = Math.min(1, world.breathTime / span);
  if (world.breathPhase === 'in') return smooth(t);
  return 1 - smooth(t);
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function worldAngleOf(mote, world) {
  return mote.baseAngle + world.angle;
}
