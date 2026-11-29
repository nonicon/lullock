// The puzzle itself: one drifting piece on a ring of slots, seven lights to settle, and the
// slow dimming that follows the session. Nothing here can fail the player: a settle that lands
// lights a star, one that misses only wobbles softly and lets the piece drift on.
import { BREATH, DRIFT_SECONDS_PER_TURN, MAX_TURN_RATE, PIECES_PER_SESSION, RING, SESSION_DIM_SECONDS, SETTLE_TOLERANCE } from './config.js';

export const EVENT_SETTLED = 1;
export const EVENT_MISSED = 2;
export const EVENT_BREATHING = 4;
export const EVENT_DONE = 8;

/** A gentle ease-out for the settle animation and the breathing circle. */
export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/** Keep an angle inside (-PI, PI]. */
export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle <= -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function createPuzzle(random) {
  const state = {
    angle: -Math.PI / 2,
    drift: (Math.PI * 2) / DRIFT_SECONDS_PER_TURN,
    targetSlot: 0,
    settled: 0,
    // Seconds since the session began; the scene dims on time as well as on progress.
    elapsed: 0,
    // 0 at the bright opening, 1 at the dimmest end of the session.
    dim: 0,
    // A short wobble after a missed settle, in seconds left.
    wobble: 0,
    // A soft pulse on the piece just after a settle, in seconds left.
    glow: 0,
    // The breathing close: 'off' | 'breathing' | 'done'.
    breathPhase: 'off',
    breathTime: 0,
    breathRound: 0,
    // Stars the player has lit, one per settled piece, placed in the sky.
    stars: [],
  };

  /** The angle of a slot on the ring, measured from the centre. */
  function slotAngle(slot) {
    return -Math.PI / 2 + (slot * Math.PI * 2) / RING.slots;
  }

  /** Pick the next lit slot: never the one just settled, never adjacent to it. */
  function pickTarget() {
    let next = state.targetSlot;
    while (next === state.targetSlot || Math.abs(((next - state.targetSlot + RING.slots + 6) % RING.slots) - 6) < 3) {
      next = Math.floor(random() * RING.slots);
    }
    state.targetSlot = next;
  }

  function reset() {
    state.angle = -Math.PI / 2;
    state.targetSlot = Math.floor(random() * RING.slots);
    state.settled = 0;
    state.elapsed = 0;
    state.dim = 0;
    state.wobble = 0;
    state.glow = 0;
    state.breathPhase = 'off';
    state.breathTime = 0;
    state.breathRound = 0;
    state.stars = [];
    for (let index = 0; index < PIECES_PER_SESSION; index += 1) {
      state.stars.push({
        x: 90 + random() * 1100,
        y: 60 + random() * 180,
        size: 2 + random() * 2.5,
        phase: random() * Math.PI * 2,
        lit: false,
      });
    }
  }

  /**
   * Advance the session one fixed step. `turn` is the extra turn rate in radians a second
   * (from the keys, or from a drag), capped to a gentle pace; `settle` is true on the frame
   * the player asks to settle the piece.
   * Returns a bitmask of EVENT_* flags.
   */
  function step(dt, turn, settle) {
    let events = 0;
    if (state.breathPhase === 'breathing') {
      state.breathTime += dt;
      const round = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;
      if (state.breathTime >= round) {
        state.breathTime = 0;
        state.breathRound += 1;
        if (state.breathRound >= BREATH.rounds) {
          state.breathPhase = 'done';
          events |= EVENT_DONE;
        }
      }
      return events;
    }
    if (state.breathPhase === 'done') return events;

    state.elapsed += dt;
    if (state.wobble > 0) state.wobble = Math.max(0, state.wobble - dt);
    if (state.glow > 0) state.glow = Math.max(0, state.glow - dt);

    // The piece drifts on its own, and the player may turn it, never faster than a gentle pace.
    const wanted = state.drift + Math.max(-MAX_TURN_RATE, Math.min(MAX_TURN_RATE, turn));
    state.angle = wrapAngle(state.angle + wanted * dt);

    // Dimming builds from two slow sources: the pieces settled and the minutes passing.
    const byPieces = state.settled / PIECES_PER_SESSION;
    const byTime = Math.min(1, state.elapsed / SESSION_DIM_SECONDS);
    const target = Math.max(byPieces, byTime);
    state.dim += (target - state.dim) * Math.min(1, dt * 0.25);

    if (settle) {
      const gap = Math.abs(wrapAngle(state.angle - slotAngle(state.targetSlot)));
      if (gap <= SETTLE_TOLERANCE) {
        state.settled += 1;
        state.stars[state.settled - 1].lit = true;
        state.glow = 1.2;
        events |= EVENT_SETTLED;
        if (state.settled >= PIECES_PER_SESSION) {
          state.breathPhase = 'breathing';
          state.breathTime = 0;
          state.breathRound = 0;
          events |= EVENT_BREATHING;
        } else {
          pickTarget();
        }
      } else {
        state.wobble = 0.6;
        events |= EVENT_MISSED;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, slotAngle };
}
