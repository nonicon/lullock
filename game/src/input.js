// Keyboard and pointer input: arrows or a drag turn the piece, Space or a tap settles it.
// A drag is measured as an angle around the ring's centre, so the piece follows the hand, and
// a drag that moved is never mistaken for a tap.
import { MAX_TURN_RATE, RING } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

/**
 * `canvas` is the game canvas; `toLogical` maps a client point into the 1280x720 playfield.
 */
export function createInput(canvas, toLogical) {
  let keys = { left: false, right: false };
  let actions = 0;
  let dragging = false;
  let lastDragAngle = 0;
  let dragRate = 0;
  let downX = 0;
  let downY = 0;

  function angleOf(event) {
    const point = toLogical(event.clientX, event.clientY);
    return Math.atan2(point.y - RING.centreY, point.x - RING.centreX);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') keys.left = true;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') keys.right = true;
    else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') keys.left = false;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') keys.right = false;
  }

  function onPointerDown(event) {
    dragging = true;
    downX = event.clientX;
    downY = event.clientY;
    lastDragAngle = angleOf(event);
    dragRate = 0;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const angle = angleOf(event);
    let delta = angle - lastDragAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    lastDragAngle = angle;
    // A drag is a rate, not a jump: the piece still turns at a gentle pace.
    dragRate = Math.max(-MAX_TURN_RATE, Math.min(MAX_TURN_RATE, delta * 60));
  }

  function onPointerUp(event) {
    if (!dragging) return;
    dragging = false;
    dragRate = 0;
    // A short tap (the pointer barely moved) settles the piece, like pressing Space.
    const moved = Math.hypot(event.clientX - downX, event.clientY - downY);
    if (moved < 8) actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);

  /** The turn rate the player is asking for right now, in radians a second. */
  function turnRate() {
    if (dragging) return dragRate;
    if (keys.left && !keys.right) return -MAX_TURN_RATE;
    if (keys.right && !keys.left) return MAX_TURN_RATE;
    return 0;
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { turnRate, takeActions };
}
