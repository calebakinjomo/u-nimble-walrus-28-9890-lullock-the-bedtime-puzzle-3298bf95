// Lullock — configuration: every tuning knob for the wind-down lives here,
// so the feel of the session (pace, dimming, breathing) can be read at a glance.
export const CONFIG = {
  // One session is one slow turn of the ring that settles seven lights.
  moteCount: 7,
  // A mote settles when the ring's turn brings it this close to its socket.
  snapRadians: 0.08,
  // Inside this distance the mote and its socket start to glow, guiding the hand.
  nearRadians: 0.45,
  // The ring may turn no faster than this, however hard the player drags:
  // the piece turns at a gentle pace, never a spin.
  maxTurnSpeed: 0.55, // radians per second
  // Keyboard turning speed, radians per second while an arrow key is held.
  keyTurnSpeed: 0.5,
  // How quickly the scene's light follows the settled count (per second).
  dimEase: 0.35,
  // How quickly the hum follows the light (per second).
  volumeEase: 0.3,
  // Pause after the last light settles before the breathing cue begins.
  settlePauseSeconds: 1.6,
  // The breathing cue: slow breaths in and out, three of them.
  breathInSeconds: 4,
  breathOutSeconds: 6,
  breathCount: 3,
  // Ring geometry, as a fraction of the smaller canvas side.
  ringRadius: 0.3,
  socketRadius: 0.3,
  // The ring's sockets sit evenly around the dial; each light starts offset
  // from its socket, so one slow full turn settles them one after another.
  // Offsets are spread around the circle in settling order.
  moteOffsets: [0.55, 1.35, 2.15, 2.95, 3.75, 4.55, 5.35],
  palette: {
    skyTop: '#232c52',
    skyMid: '#121a38',
    skyBottom: '#070a18',
    ring: '#c9a86a',
    ringFaint: '#8d7a52',
    moteCore: '#ffe9bd',
    moteGlow: '#ffcf7d',
    socket: '#b49b62',
    text: '#f2e8d5',
    textDim: '#c9bfa8',
    moon: '#f4ead2',
    breathRing: '#e8cf9a',
  },
};
