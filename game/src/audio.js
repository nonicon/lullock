// Sound only: a soft WebAudio pad that quiets as the scene dims, a gentle chime when a piece
// settles, and a low hum when a settle misses. Everything is synthesised in the browser; there
// are no audio files and no network. Audio starts on the first user gesture, as browsers require.
import { BREATH } from './config.js';

/** The pentatonic notes the settle chime climbs, one per piece settled. */
const CHIME_NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];

export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let padStarted = false;
  let started = false;

  /** Build the context and the ever-present pad on the first gesture. */
  function ensure() {
    if (started) return true;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);

      // Two detuned triangle voices through a low-pass filter: a warm, slow bed of sound.
      padGain = context.createGain();
      padGain.gain.value = 0.05;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      padGain.connect(filter);
      filter.connect(master);
      for (const frequency of [110, 164.81, 220]) {
        const voice = context.createOscillator();
        voice.type = 'triangle';
        voice.frequency.value = frequency;
        voice.detune.value = (Math.random() - 0.5) * 6;
        voice.connect(padGain);
        voice.start();
      }
      // A slow swell on the pad, one breath-long cycle, so the sound never sits still.
      const swell = context.createOscillator();
      swell.frequency.value = 1 / 12;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.018;
      swell.connect(swellGain);
      swellGain.connect(padGain.gain);
      swell.start();
      padStarted = true;
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  /** The pad and the master fade together as the scene dims: 1 is full, 0 is silent. */
  function setQuiet(level) {
    if (!started || !context || !master || !padGain) return;
    const now = context.currentTime;
    const target = 1 - level * 0.75;
    master.gain.setTargetAtTime(Math.max(0.12, target), now, 1.5);
    padGain.gain.setTargetAtTime(0.05 * Math.max(0.25, target), now, 1.5);
  }

  /** One soft chime, higher with each piece settled. */
  function chime(pieceIndex) {
    if (!started || !context || !master) return;
    const now = context.currentTime;
    const frequency = CHIME_NOTES[Math.min(pieceIndex, CHIME_NOTES.length - 1)];
    for (const [partial, level] of [[1, 0.16], [2, 0.06], [3, 0.025]]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency * partial;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      voice.connect(gain);
      gain.connect(master);
      voice.start(now);
      voice.stop(now + 2.6);
    }
  }

  /** A low, short hum for a settle that misses: soft, never startling. */
  function miss() {
    if (!started || !context || !master) return;
    const now = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = 196;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    voice.connect(gain);
    gain.connect(master);
    voice.start(now);
    voice.stop(now + 1);
  }

  /** A single soft tone that opens each breath of the closing cue. */
  function breathTone(round) {
    if (!started || !context || !master) return;
    const now = context.currentTime;
    const frequency = [392, 370, 349.23][round % 3];
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    voice.connect(gain);
    gain.connect(master);
    voice.start(now);
    voice.stop(now + 3.6);
  }

  function suspend() {
    if (context && context.state === 'running') context.suspend().catch(() => {});
  }

  function resume() {
    if (context && context.state === 'suspended') context.resume().catch(() => {});
  }

  return { ensure, setQuiet, chime, miss, breathTone, suspend, resume, get ready() { return started; } };
}
