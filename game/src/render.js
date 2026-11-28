// Lullock — render: everything the player sees, drawn on one canvas.
// Deep indigo night, a soft gold moon dial, seven lights that come home
// one by one, and the room dimming around them. The palette stays
// low-contrast and readable even at its darkest.
import { CONFIG } from './config.js';
import { breathProgress, worldAngleOf } from './world.js';

const TAU = Math.PI * 2;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function render(ctx, world, w, h) {
  const p = CONFIG.palette;
  const dim = world.dim;
  // 1 is the bright opening, ~0.3 is the near-dark end.
  const light = 1 - dim * 0.68;
  const cx = w / 2;
  const cy = h * 0.52;
  const R = Math.min(w, h) * 0.3;

  drawSky(ctx, world, w, h, p, light);
  drawStars(ctx, world, w, h, light);
  // Once the puzzle is done, the dial itself fades away so the breathing
  // cue has the whole dark room to itself.
  const sceneFade = world.phase === 'breath' || world.phase === 'goodnight' ? 0.12 : 1;
  ctx.save();
  ctx.globalAlpha = sceneFade;
  drawMoon(ctx, cx, cy, R, p, light);
  drawDial(ctx, world, cx, cy, R, p, light);
  drawMotes(ctx, world, cx, cy, R, p, light);
  ctx.restore();
  drawDimOverlay(ctx, world, w, h, dim);

  if (world.phase === 'breath') drawBreath(ctx, world, cx, cy, w, h, p);
  drawText(ctx, world, w, h, p, dim);
}

function drawSky(ctx, world, w, h, p, light) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, shade(p.skyTop, light));
  g.addColorStop(0.55, shade(p.skyMid, light));
  g.addColorStop(1, shade(p.skyBottom, light));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Scale a hex colour toward black by `light` (1 keeps it, 0 is black).
function shade(hex, light) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.round(v * light);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function drawStars(ctx, world, w, h, light) {
  const t = world.time;
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
    ctx.globalAlpha = s.bright * tw * (1 - world.dim * 0.45);
    ctx.fillStyle = '#e8e4ff';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, cx, cy, R, p, light) {
  // A soft crescent resting in the middle of the dial.
  const r = R * 0.52;
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.1);
  glow.addColorStop(0, rgba(p.moon, 0.16 * light));
  glow.addColorStop(1, rgba(p.moon, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.1, 0, TAU);
  ctx.fill();

  // A soft crescent resting in the middle of the dial: one pale disc
  // with a second disc cut from it, drawn in a single even-odd fill.
  ctx.save();
  ctx.globalAlpha = 0.92 * light + 0.08;
  ctx.fillStyle = p.moon;
  ctx.beginPath();
  ctx.arc(cx - r * 0.08, cy - r * 0.05, r, 0, TAU);
  ctx.arc(cx + r * 0.38, cy - r * 0.32, r * 0.92, 0, TAU);
  ctx.fill('evenodd');
  ctx.restore();
}

function drawDial(ctx, world, cx, cy, R, p, light) {
  // The outer ring of the dial and its faint inner ring.
  ctx.strokeStyle = rgba(p.ring, 0.55 * light + 0.1);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = rgba(p.ringFaint, 0.35 * light + 0.06);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.78, 0, TAU);
  ctx.stroke();

  // Sockets: small open crescents waiting for their light.
  // Each mote's index is its socket's index, so no angle matching is needed.
  world.sockets.forEach((socket, i) => {
    const x = cx + Math.cos(socket.angle) * R;
    const y = cy + Math.sin(socket.angle) * R;
    const mote = world.motes[i];
    const settledHere = mote.settled;
    const nearHere = !mote.settled && mote.near;
    const a = (nearHere ? 0.95 : 0.6) * light + (settledHere ? 0.15 : 0);
    ctx.strokeStyle = rgba(p.socket, a);
    ctx.lineWidth = nearHere ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, 13, socket.angle + 0.6, socket.angle + TAU - 0.6);
    ctx.stroke();
    if (nearHere) {
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
      glow.addColorStop(0, rgba(p.moteGlow, 0.35));
      glow.addColorStop(1, rgba(p.moteGlow, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, TAU);
      ctx.fill();
    }
  });
}

function drawMotes(ctx, world, cx, cy, R, p, light) {
  for (const mote of world.motes) {
    let angle;
    let radius = R;
    if (mote.settled) {
      angle = world.sockets[mote.index].angle;
    } else {
      angle = worldAngleOf(mote, world);
    }
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const pulse = 1 + mote.settlePulse * 0.9;
    const nearBoost = mote.near && !mote.settled ? 0.35 : 0;
    const haloR = 30 * pulse + nearBoost * 18;

    const halo = ctx.createRadialGradient(x, y, 1, x, y, haloR);
    halo.addColorStop(0, rgba(p.moteGlow, (0.5 + nearBoost) * light));
    halo.addColorStop(1, rgba(p.moteGlow, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, TAU);
    ctx.fill();

    ctx.fillStyle = rgba(p.moteCore, 0.75 * light + 0.25);
    ctx.beginPath();
    ctx.arc(x, y, 7 * pulse, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba('#ffffff', 0.9);
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 2.4, 0, TAU);
    ctx.fill();
  }
}

function drawDimOverlay(ctx, world, w, h, dim) {
  // The room itself darkens: a slow veil over the scene, never a jump.
  if (dim <= 0) return;
  ctx.fillStyle = `rgba(3,4,10,${(dim * 0.42).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  // A gentle vignette gathers at the edges as the light goes.
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
  g.addColorStop(0, 'rgba(2,3,8,0)');
  g.addColorStop(1, `rgba(2,3,8,${(dim * 0.5).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawBreath(ctx, world, cx, cy, w, h, p) {
  const progress = breathProgress(world);
  const base = Math.min(w, h);
  // The breath circle grows well past the moon, so it reads as its own
  // shape even with the faded dial behind it.
  const r = base * (0.14 + 0.13 * progress);
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.6);
  glow.addColorStop(0, rgba(p.breathRing, 0.2));
  glow.addColorStop(1, rgba(p.breathRing, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.6, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = rgba(p.breathRing, 0.85);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();

  ctx.fillStyle = rgba(p.text, 0.95);
  ctx.textAlign = 'center';
  ctx.font = `300 ${Math.round(base * 0.032)}px Georgia, 'Times New Roman', serif`;
  const word = world.breathPhase === 'in' ? 'breathe in…' : 'breathe out…';
  // Below the circle's fullest reach, so the words never cross the ring.
  ctx.fillText(word, cx, cy + base * 0.31);
  ctx.fillStyle = rgba(p.textDim, 0.85);
  ctx.font = `400 ${Math.round(base * 0.02)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(`breath ${world.breathIndex + 1} of ${CONFIG.breathCount}`, cx, cy + base * 0.31 + base * 0.038);
}

function drawText(ctx, world, w, h, p, dim) {
  const base = Math.min(w, h);
  ctx.textAlign = 'center';

  // Title, always readable however dark the room has become.
  ctx.fillStyle = rgba(p.text, 0.95);
  ctx.font = `300 ${Math.round(base * 0.055)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText('Lullock', w / 2, h * 0.09);
  ctx.fillStyle = rgba(p.textDim, 0.85);
  ctx.font = `italic 400 ${Math.round(base * 0.021)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText('a bedtime puzzle', w / 2, h * 0.09 + base * 0.032);

  if (world.phase === 'play') {
    ctx.fillStyle = rgba(p.textDim, 0.9);
    ctx.font = `400 ${Math.round(base * 0.02)}px Georgia, 'Times New Roman', serif`;
    const remaining = CONFIG.moteCount - world.settledCount;
    const hint =
      world.settledCount === 0
        ? 'drag the ring slowly, or use ← → — guide each light home'
        : remaining === 1
          ? 'one light left — turn the ring gently'
          : `${remaining} lights still wandering — turn the ring gently`;
    ctx.fillText(hint, w / 2, h - base * 0.05);
  } else if (world.phase === 'settling') {
    const a = Math.min(1, world.phaseTime / 0.8) * 0.9;
    ctx.fillStyle = rgba(p.text, a);
    ctx.font = `italic 400 ${Math.round(base * 0.024)}px Georgia, 'Times New Roman', serif`;
    ctx.fillText('all the lights are home…', w / 2, h - base * 0.05);
  } else if (world.phase === 'goodnight') {
    const a = Math.min(1, world.phaseTime / 2.5);
    ctx.fillStyle = rgba(p.text, 0.95 * a);
    ctx.font = `300 ${Math.round(base * 0.07)}px Georgia, 'Times New Roman', serif`;
    ctx.fillText('goodnight', w / 2, h * 0.46);
    if (world.phaseTime > 2) {
      ctx.fillStyle = rgba(p.textDim, 0.85 * Math.min(1, (world.phaseTime - 2) / 1.5));
      ctx.font = `400 ${Math.round(base * 0.019)}px Georgia, 'Times New Roman', serif`;
      ctx.fillText('tap anywhere, or press R, to begin again', w / 2, h - base * 0.05);
    }
  }
  void dim;
}
