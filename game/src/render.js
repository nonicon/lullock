// Drawing only: the puzzle's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the night colour.
// Soft shapes, low contrast, nothing flashes: the picture itself is part of the wind-down.
import { BREATH, FIELD, FONT, FONT_UI, PALETTE, PIECES_PER_SESSION, RING } from './config.js';
import { easeOutCubic, wrapAngle } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_DONE = 'done';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function parseHex(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixColour(a, b, t) {
  const ca = parseHex(a);
  const cb = parseHex(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))}, ${Math.round(lerp(ca[1], cb[1], t))}, ${Math.round(lerp(ca[2], cb[2], t))})`;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  // A quiet field of background stars, fixed for the session.
  const skyStars = [];
  for (let index = 0; index < 140; index += 1) {
    skyStars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 0.6 + random() * 1.6,
      phase: random() * Math.PI * 2,
      speed: 0.3 + random() * 0.7,
    });
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(width / FIELD.width, height / FIELD.height);
    offsetX = (width - FIELD.width * scale) / 2;
    offsetY = (height - FIELD.height * scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  /** The night sky's gradient, reused so a crescent's bite blends back into the sky. */
  function skyGradient(dim) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mixColour(PALETTE.skyTop, PALETTE.skyTopDim, dim));
    gradient.addColorStop(1, mixColour(PALETTE.skyBottom, PALETTE.skyBottomDim, dim));
    return gradient;
  }

  function drawSky(state, time) {
    const dim = state.dim;
    ctx.fillStyle = skyGradient(dim);
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const star of skyStars) {
      const twinkle = 0.35 + 0.3 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = Math.max(0.06, twinkle * (1 - dim * 0.55));
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(state) {
    const dim = state.dim;
    const { centreX, centreY } = RING;
    ctx.save();
    ctx.globalAlpha = 1 - dim * 0.35;
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 60 * (1 - dim * 0.5);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(centreX, centreY, 74, 0, Math.PI * 2);
    ctx.fill();
    // The crescent: the night takes a bite out of the moon, painted back in sky colours.
    ctx.shadowBlur = 0;
    ctx.fillStyle = skyGradient(dim);
    ctx.beginPath();
    ctx.arc(centreX + 34, centreY - 14, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRing(state, time) {
    const dim = state.dim;
    const { centreX, centreY, radius, slots, slotRadius } = RING;
    ctx.save();
    ctx.globalAlpha = 0.8 - dim * 0.3;
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    for (let slot = 0; slot < slots; slot += 1) {
      const angle = -Math.PI / 2 + (slot * Math.PI * 2) / slots;
      const x = centreX + Math.cos(angle) * radius;
      const y = centreY + Math.sin(angle) * radius;
      const lit = slot === state.targetSlot && state.breathPhase === 'off';
      ctx.save();
      if (lit) {
        const pulse = 0.55 + 0.25 * Math.sin(time * 1.2);
        ctx.shadowColor = PALETTE.slotLit;
        ctx.shadowBlur = 26;
        ctx.globalAlpha = pulse * (1 - dim * 0.2);
        ctx.fillStyle = PALETTE.slotLit;
      } else {
        ctx.globalAlpha = 0.55 - dim * 0.2;
        ctx.fillStyle = PALETTE.slot;
      }
      ctx.beginPath();
      ctx.arc(x, y, slotRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (lit) {
        ctx.save();
        ctx.globalAlpha = 0.9 - dim * 0.25;
        ctx.fillStyle = '#fff7dd';
        ctx.beginPath();
        ctx.arc(x, y, slotRadius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawPiece(state, time) {
    if (state.breathPhase !== 'off') return;
    const { centreX, centreY, radius } = RING;
    const wobble = state.wobble > 0 ? Math.sin(time * 22) * 0.05 * (state.wobble / 0.6) : 0;
    const angle = state.angle + wobble;
    const x = centreX + Math.cos(angle) * radius;
    const y = centreY + Math.sin(angle) * radius;
    const glow = 0.5 + (state.glow > 0 ? easeOutCubic(1 - state.glow / 1.2) * 0.5 : 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.shadowColor = PALETTE.pieceGlow;
    ctx.shadowBlur = 30 * glow;
    ctx.globalAlpha = 0.95 - state.dim * 0.15;
    // A crescent petal: the outer disc minus the offset inner disc, drawn as one path
    // with the even-odd rule, so no sky is erased.
    ctx.fillStyle = PALETTE.piece;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.arc(13, -8, 26, 0, Math.PI * 2);
    ctx.fill('evenodd');
    ctx.restore();

    // A soft thread from the moon to the piece, so the eye follows the drift.
    ctx.save();
    ctx.globalAlpha = 0.18 - state.dim * 0.08;
    ctx.strokeStyle = PALETTE.piece;
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 14]);
    ctx.beginPath();
    ctx.moveTo(centreX, centreY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawLitStars(state, time) {
    for (const star of state.stars) {
      if (!star.lit) continue;
      const twinkle = 0.7 + 0.3 * Math.sin(time * 0.8 + star.phase);
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.shadowColor = PALETTE.starLit;
      ctx.shadowBlur = 14;
      ctx.fillStyle = PALETTE.starLit;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawProgress(state) {
    const spacing = 34;
    const total = (PIECES_PER_SESSION - 1) * spacing;
    const startX = FIELD.width / 2 - total / 2;
    const y = FIELD.height - 52;
    for (let index = 0; index < PIECES_PER_SESSION; index += 1) {
      const lit = index < state.settled;
      ctx.save();
      if (lit) {
        ctx.shadowColor = PALETTE.starLit;
        ctx.shadowBlur = 12;
        ctx.fillStyle = PALETTE.starLit;
      } else {
        ctx.fillStyle = PALETTE.slot;
      }
      ctx.globalAlpha = lit ? 1 : 0.7;
      ctx.beginPath();
      ctx.arc(startX + index * spacing, y, lit ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('seven little lights, one slow evening', FIELD.width / 2, y + 30);
    ctx.restore();
  }

  function drawHint(state) {
    ctx.save();
    ctx.globalAlpha = 0.9 - state.dim * 0.25;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT_UI}`;
    ctx.textAlign = 'center';
    const gap = Math.abs(wrapAngle(state.angle - (-Math.PI / 2 + (state.targetSlot * Math.PI * 2) / RING.slots)));
    const near = gap < 0.5;
    ctx.fillText(
      near ? 'Now — tap, or press Space, to settle it' : 'Turn the petal with the arrow keys, or drag it, and settle it on the golden light',
      FIELD.width / 2,
      64,
    );
    ctx.restore();
  }

  function drawTitle(state, time) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = PALETTE.text;
    // The title sits high enough that the petal and the top slot, which reach
    // up to about y=150 at the top of the ring, never touch the subtitle.
    ctx.font = `64px ${FONT}`;
    ctx.fillText('Lullock', FIELD.width / 2, 100);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT_UI}`;
    ctx.fillText('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 136);
    const breathe = 0.55 + 0.25 * Math.sin(time * 0.9);
    ctx.globalAlpha = breathe;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT_UI}`;
    ctx.fillText('Press Space, or click, to begin', FIELD.width / 2, 640);
    ctx.restore();
  }

  function drawBreathing(state) {
    const round = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;
    const t = state.breathTime;
    let label = 'Breathe in';
    let radiusT = 0.55;
    if (t < BREATH.inSeconds) {
      label = 'Breathe in';
      radiusT = 0.55 + 0.45 * easeOutCubic(t / BREATH.inSeconds);
    } else if (t < BREATH.inSeconds + BREATH.holdSeconds) {
      label = 'Hold, softly';
      radiusT = 1;
    } else {
      label = 'Breathe out';
      radiusT = 1 - 0.45 * easeOutCubic((t - BREATH.inSeconds - BREATH.holdSeconds) / BREATH.outSeconds);
    }
    const radius = 46 + radiusT * 110;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `30px ${FONT}`;
    ctx.fillText('The puzzle is done. Now, just breathe.', FIELD.width / 2, 150);
    ctx.strokeStyle = PALETTE.piece;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, FIELD.height / 2, 168, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.shadowColor = PALETTE.pieceGlow;
    ctx.shadowBlur = 34;
    ctx.fillStyle = PALETTE.piece;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2, FIELD.height / 2, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `26px ${FONT}`;
    ctx.fillText(label, FIELD.width / 2, FIELD.height / 2 + 9);
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT_UI}`;
    ctx.fillText(`Breath ${Math.min(state.breathRound + 1, BREATH.rounds)} of ${BREATH.rounds}`, FIELD.width / 2, 620);
    ctx.restore();
  }

  function drawDone() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `52px ${FONT}`;
    ctx.fillText('Good night.', FIELD.width / 2, 300);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT_UI}`;
    ctx.fillText('Seven lights are lit. The room is dim, the sound is low.', FIELD.width / 2, 348);
    ctx.fillText('Press Space, or click, to begin a new evening — or simply rest.', FIELD.width / 2, 382);
    ctx.restore();
  }

  function drawVeil(state) {
    if (state.dim <= 0) return;
    ctx.save();
    ctx.globalAlpha = state.dim * 0.42;
    ctx.fillStyle = PALETTE.veil;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.restore();
  }

  function draw(state, screen, time) {
    resize();
    const ratio = window.devicePixelRatio || 1;
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * offsetX, ratio * offsetY);
    drawSky(state, time);
    drawLitStars(state, time);
    drawMoon(state);
    if (screen === SCREEN_TITLE) {
      drawRing(state, time);
      drawPiece(state, time);
      drawTitle(state, time);
    } else if (screen === SCREEN_PLAY) {
      drawRing(state, time);
      drawPiece(state, time);
      drawHint(state);
      drawProgress(state);
    } else if (screen === SCREEN_BREATHING) {
      drawBreathing(state);
    } else if (screen === SCREEN_DONE) {
      drawDone();
    }
    drawVeil(state);
  }

  return { draw, resize, toLogical };
}
