// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between four screens: title, play, breathing and good night. There is no score,
// no timer and no fail state anywhere in the session.
//
// ?seed=N fixes the sky and the slots. ?shot=start|play|dimmed|breath (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, EVENT_BREATHING, EVENT_DONE, EVENT_MISSED, EVENT_SETTLED } from './puzzle.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_BREATHING, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const renderer = createRenderer(canvas, createRandom(seed + 1));
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle.state, scene.screen, 12);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let muted = false;
  let lastBreathRound = -1;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    puzzle.reset();
    screen = SCREEN_PLAY;
    audio.ensure();
    audio.resume();
    announce('Playing. Turn the petal, and settle it on the golden light when it meets it.');
  }

  function handleEvents(events) {
    if (events & EVENT_SETTLED) {
      audio.chime(puzzle.state.settled - 1);
      announce(`A light is lit. ${puzzle.state.settled} of 7.`);
    }
    if (events & EVENT_MISSED) {
      audio.miss();
      announce('Not quite yet. Let it drift a little more.');
    }
    if (events & EVENT_BREATHING) {
      screen = SCREEN_BREATHING;
      lastBreathRound = -1;
      announce('The puzzle is done. Now, just breathe.');
    }
    if (events & EVENT_DONE) {
      screen = SCREEN_DONE;
      announce('Good night. Press Space, or click, to begin a new evening, or simply rest.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = !muted;
      if (muted) audio.suspend();
      else audio.resume();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (!(actions & ACTION_CONFIRM)) return false;
    audio.ensure();
    if (screen === SCREEN_TITLE || screen === SCREEN_DONE) startSession();
    return true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const confirm = handleActions();
    let settle = false;
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        puzzle.step(STEP, 0, false);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      settle = confirm;
      while (accumulator >= STEP) {
        const events = puzzle.step(STEP, input.turnRate(), settle);
        settle = false;
        handleEvents(events);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_BREATHING) {
      while (accumulator >= STEP) {
        const events = puzzle.step(STEP, 0, false);
        if (puzzle.state.breathRound !== lastBreathRound) {
          lastBreathRound = puzzle.state.breathRound;
          audio.breathTone(lastBreathRound);
        }
        handleEvents(events);
        accumulator -= STEP;
      }
    }
    audio.setQuiet(puzzle.state.dim);
    renderer.draw(puzzle.state, screen, now / 1000);
  }

  // Leaving the tab quiets the sound rather than letting it play unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.suspend();
    else if (!muted) audio.resume();
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
