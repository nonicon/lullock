[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/nonicon/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/nonicon/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

![Lullock](https://github.com/nonicon/lullock/raw/main/screenshots/1-start.jpg)

Lullock is a calm, original web puzzle for one slow evening. A single crescent
petal drifts around a ring of twelve slots beneath a crescent moon. Turn the
petal — with the arrow keys, or by dragging it — and settle it on the golden
light when it meets it. Each settled piece lights a star in the sky, and the
scene gradually dims while the sound gradually quiets. There is no score, no
timer, no fail state and no fast action: the whole point is to wind down.

After seven little lights are lit, the session closes on a short guided
breathing cue — three slow breaths, in, hold, out — and then wishes you good
night.

## Play

Open `game/index.html` in desktop Chrome. No install, no network, no account.

- **Arrow keys / A, D** — turn the petal, slowly, either way.
- **Drag** — turn the petal with the pointer; it still moves at a gentle pace.
- **Space, Enter, or a tap** — settle the petal on the golden light.
- **M** — mute the sound.

A settle that lands plays a soft chime and lights a star. One that misses only
wobbles softly and lets the petal drift on.

## Sound

All sound is synthesised in the browser with WebAudio: a warm, slow pad and a
pentatonic chime. It starts on your first gesture, as browsers require, and
fades to a whisper as the evening dims.

## Structure

- `game/index.html` — the page, a full-window canvas.
- `game/src/config.js` — every tuning number and colour.
- `game/src/random.js` — the seeded generator behind the sky and the slots.
- `game/src/puzzle.js` — the drifting piece, the settle rule, the dimming, the breathing close.
- `game/src/audio.js` — the WebAudio pad, chime and breathing tones.
- `game/src/render.js` — drawing only: sky, moon, ring, petal, breath, good night.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/shots.js` — the staged scenes behind `?shot=start|play|dimmed|breath`.
- `game/src/main.js` — boot and the one loop.

## Screenshots

The four screenshots in `screenshots/` are real renders of the app in a
browser: the bright opening, a settled piece mid-session, the dimmed late
evening, and the closing breathing cue. They are staged with
`?shot=<name>&seed=7`, as listed in `shots.json`.

## License

MIT. See [LICENSE](LICENSE).
