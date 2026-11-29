// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many drifting pieces a session settles before the breathing close. */
export const PIECES_PER_SESSION = 7;

/** The ring the piece drifts around, and the twelve slots set into it. */
export const RING = {
  centreX: 640,
  centreY: 375,
  radius: 195,
  slots: 12,
  slotRadius: 26,
};

/** How fast the piece drifts on its own: one slow revolution takes this many seconds. */
export const DRIFT_SECONDS_PER_TURN = 48;

/** The fastest the player may turn the piece by dragging or holding a key, radians a second. */
export const MAX_TURN_RATE = 0.55;

/** How close, in radians, the piece must be to the lit slot for a settle to land. */
export const SETTLE_TOLERANCE = 0.24;

/** Seconds of a session before the scene has dimmed fully on time alone. */
export const SESSION_DIM_SECONDS = 360;

/** The breathing close: three slow breaths, in / hold / out, in seconds. */
export const BREATH = {
  inSeconds: 4,
  holdSeconds: 4,
  outSeconds: 6,
  rounds: 3,
};

export const PALETTE = {
  skyTop: '#2c3560',
  skyBottom: '#141a38',
  skyTopDim: '#141830',
  skyBottomDim: '#070a1c',
  moon: '#f4e9c8',
  moonGlow: '#f4e9c8',
  ring: '#4a5578',
  slot: '#3a4468',
  slotLit: '#f2c94c',
  piece: '#a8c8e8',
  pieceGlow: '#a8c8e8',
  star: '#e8ecff',
  starLit: '#ffd98a',
  text: '#eef1f5',
  muted: '#aab3cc',
  veil: '#05070f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
