// Lullock — sound, synthesised live with WebAudio: no audio files.
// A soft low hum under the whole session, a gentle chime when a light
// settles, and a slow swell that follows the breathing cue. Nothing
// starts until the player's first gesture (browser autoplay policy),
// and the hum quiets as the room dims.
import { CONFIG } from './config.js';

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    humGain: null,
    breathGain: null,
    breathOsc: null,
    started: false,
    volume: 0,
  };

  function ensure() {
    if (audio.started) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = 0;
    audio.master.connect(ctx.destination);

    // The hum: two low sines, a fifth apart, through a soft low-pass.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(audio.master);
    audio.humGain = ctx.createGain();
    audio.humGain.gain.value = 0.05;
    audio.humGain.connect(filter);
    for (const freq of [98, 147]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(audio.humGain);
      osc.start();
    }

    // The breath tone: a very soft sine that swells with each inhale.
    audio.breathGain = ctx.createGain();
    audio.breathGain.gain.value = 0;
    audio.breathGain.connect(audio.master);
    audio.breathOsc = ctx.createOscillator();
    audio.breathOsc.type = 'sine';
    audio.breathOsc.frequency.value = 196;
    audio.breathOsc.connect(audio.breathGain);
    audio.breathOsc.start();

    audio.started = true;
    if (ctx.state === 'suspended') void ctx.resume();
  }

  audio.ensure = ensure;

  // A gentle bell, a little higher with each light that comes home.
  audio.chime = (settledIndex) => {
    if (!audio.started) return;
    const ctx = audio.ctx;
    const steps = [0, 2, 4, 7, 9, 12, 14];
    const base = 392 * Math.pow(2, steps[settledIndex % steps.length] / 12);
    const now = ctx.currentTime;
    for (const [freq, level] of [[base, 0.12], [base * 2, 0.04]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(now);
      osc.stop(now + 3.4);
    }
  };

  // Called once a frame: the hum quiets as the room dims, and nearly
  // falls silent once the breathing cue has begun.
  audio.update = (world, breathProgress) => {
    if (!audio.started) return;
    const dim = world.dim;
    let target = 1 - dim * 0.8;
    if (world.phase === 'breath') target *= 0.4;
    if (world.phase === 'goodnight') target = 0.05;
    const step = CONFIG.volumeEase * 0.016;
    audio.volume += Math.max(-step, Math.min(step, target - audio.volume));
    audio.master.gain.setTargetAtTime(Math.max(0, audio.volume) * 0.9, audio.ctx.currentTime, 0.4);
    const breathTarget = world.phase === 'breath' ? 0.035 * breathProgress : 0;
    audio.breathGain.gain.setTargetAtTime(breathTarget, audio.ctx.currentTime, 0.5);
  };

  return audio;
}
