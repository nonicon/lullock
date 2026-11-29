// The screenshot scenes behind ?shot=start|play|dimmed|breath. Each one plays the real rules
// forward from a fresh puzzle for a fixed number of steps, steered by a simple autopilot that
// turns the piece toward the lit slot and settles it when it is close, so the frame is what a
// real session looks like and the same seed always gives the same frame.
import { BREATH, PIECES_PER_SESSION, STEP } from './config.js';
import { EVENT_BREATHING, EVENT_DONE, wrapAngle } from './puzzle.js';
import { SCREEN_BREATHING, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 120;
const DIMMED_SECONDS = 300;
const BREATH_SECONDS = 6;

/** Turn toward the lit slot, never faster than the gentle pace the player may use. */
function autopilot(puzzle) {
  const state = puzzle.state;
  const target = puzzle.slotAngle(state.targetSlot);
  const gap = wrapAngle(target - state.angle);
  if (Math.abs(gap) < 0.02) return 0;
  return gap > 0 ? 0.5 : -0.5;
}

function advance(puzzle, seconds, settleWhenClose, stopAtSettled) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const state = puzzle.state;
    const target = puzzle.slotAngle(state.targetSlot);
    const gap = Math.abs(wrapAngle(target - state.angle));
    const settle = settleWhenClose && gap < 0.05;
    const events = puzzle.step(STEP, autopilot(puzzle), settle);
    if (events & EVENT_BREATHING) break;
    if (events & EVENT_DONE) break;
    if (stopAtSettled !== undefined && state.settled >= stopAtSettled) break;
  }
  // Let the piece drift on, without settling, so the dimming catches up with the progress.
  for (let index = 0; index < 25 / STEP; index += 1) {
    puzzle.step(STEP, 0, false);
    if (puzzle.state.breathPhase !== 'off') break;
  }
}

/**
 * Set `puzzle` to the named scene and return the screen to draw over it.
 * start: the title over a fresh, bright sky. play: two lights settled, still bright.
 * dimmed: six lights settled, the scene deep in its dimming. breath: the closing cue.
 */
export function stageShot(name, puzzle) {
  puzzle.reset();
  if (name === 'play') {
    advance(puzzle, PLAY_SECONDS, true, 2);
    return { screen: puzzle.state.settled >= 1 ? SCREEN_PLAY : SCREEN_TITLE };
  }
  if (name === 'dimmed') {
    advance(puzzle, DIMMED_SECONDS, true, 6);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    while (puzzle.state.settled < PIECES_PER_SESSION) {
      advance(puzzle, 90, true);
      if (puzzle.state.breathPhase !== 'off') break;
    }
    // Rest inside the breathing cue, partway through the first slow breath.
    for (let index = 0; index < BREATH_SECONDS / STEP; index += 1) {
      puzzle.step(STEP, 0, false);
    }
    return { screen: puzzle.state.breathPhase === 'done' ? SCREEN_DONE : SCREEN_BREATHING };
  }
  advance(puzzle, START_SECONDS, false);
  return { screen: SCREEN_TITLE };
}
