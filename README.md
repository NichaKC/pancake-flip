# 🥞 Pancake Flip

A mobile web game where **your phone is the frying pan**. Flick the phone up to toss the pancake, then tilt to slide the pan under its **shadow** and catch it.

**▶ Play:** https://nichakc.github.io/pancake-flip/ (open it on your phone)

<p align="center">
  <img src="docs/demo.gif" alt="Pancake Flip gameplay: charging a flip, catching the pancake by its shadow, and switching between English and Thai" width="280">
</p>

HTML + vanilla JS (ES modules) + Canvas 2D. No framework, no build step.
English by default, with a 🌐 button to switch to Thai (ภาษาไทย) on the start screen and in-game. You can also open it with `?lang=th`.

## How to play

1. Open the site on your phone (it must be **HTTPS**, e.g. GitHub Pages, or the browser won't expose motion sensors) and tap **Start**.
   - iPhone asks for "Motion & Orientation" access. Tap **Allow**.
2. Hold the phone screen-up and still for 1.5 s to calibrate (🎯 recalibrates at any time).
3. **Flip:** tilt the pan (top edge of the screen) down a little, then **flick it up fast**.
   - Harder flick = higher toss and more spins.
   - Tilting left/right while flicking sends the pancake that way.
4. While the pancake is in the air you only see its **shadow**: higher = smaller and fainter, about to land = bigger and darker.
   A flat, squashed shadow means the pancake is edge-on mid-spin.
5. Tilt the phone to slide the pan under the shadow (like a rolling-marble game). The dashed ring is the catch zone; it turns green when the shadow is inside it.
6. Landing results:
   - Clean flip → **Perfect** (Perfects in a row build a combo multiplier)
   - On its side → **Ok**
   - Not flipped / off the pan → **Miss**. Three misses and the game is over.

⚠️ Hold your phone tight, don't let go, and play away from people and breakable things.

### Playing on a computer (desktop fallback)

Without motion sensors the game switches to keyboard/mouse mode automatically (or force it with `?desktop=1`).

- **Mouse** (position relative to the pan centre) or **arrow keys / WASD** = tilt the pan
- **Hold Space and release** (or click and hold) = flip. Longer hold = stronger flick (the ring around the pan shows the charge).

## Run locally

```bash
npx serve .
```

Then open `http://localhost:3000` (ES modules need a server, not `file://`).
To test on a phone you need HTTPS (deploy to GitHub Pages or use a tunnel).

## Files

| File | Purpose |
|---|---|
| `index.html`, `style.css` | Screens, HUD, start/calibrate/game-over screens, debug panel |
| `src/i18n.js` | English/Thai strings, language switch (remembered in localStorage) |
| `src/config.js` | **All tunable values** + slider list + localStorage persistence |
| `src/sensors.js` | DeviceOrientation/DeviceMotion, iOS permission, calibration, low-pass filter, flick state machine, desktop fallback |
| `src/physics.js` | Launch (height/spins/drift), flight, pan movement, landing judgement |
| `src/game.js` | Score, combo, lives, pancake state |
| `src/render.js` | All Canvas 2D drawing |
| `src/audio.js` | Synthesized sounds (Web Audio API) + vibration |
| `src/debug.js` | Debug overlay (live values, graph, sliders) |
| `src/main.js` | Wires everything together, orientation lock, wake lock, main loop |

## Tuning

Tap 🛠️ in the top-right corner (or open with `?debug=1`) to see:

- Live values: `beta` (pitch), `gamma` (roll), rotationRate α/β/γ, flick state (`IDLE → ARMED → FLICKING → COOLDOWN`, `BLOCKED` while the pancake is airborne), last peak
- A 3-second rotationRate graph. Yellow dashed line = `flickThreshold`, red dashed line = `strongFlick`.
- Sliders. Changes apply instantly and are **saved in localStorage** ("Reset" restores the defaults).

Suggested order when tuning on a real phone:

1. **Is the flick detected?** Flick gently and watch the state. It must pass through `ARMED` first.
   If it never reaches `ARMED`, lower `armAngle`; if it arms while you're just holding it, raise `armAngle`.
2. **Watch the green (β) line** while flicking. If it goes *down* when you flick up, your device reports the axis reversed: set `flickSign = -1`.
   If β barely moves but α/γ spike, try `flickAxis = mag`.
3. **Set `flickThreshold`** above the noise when holding normally but below a gentle flick.
4. **Set `strongFlick`** to roughly the peak of your "medium" flick (see `last`). Lower = full height with less effort.
5. If the pan slides too fast or slow, adjust `tiltMaxDeg`, `panAccel`, `panDamping`; if it jitters, raise `tiltFilterTau`.
6. Difficulty: `catchRadius`, `gravity` (lower = longer airtime), `spinAssist` (higher = easier Perfects), `perfectTol`, `okTol`.

Every other value is documented in the comments in `src/config.js`.

## Notes

- Portrait lock uses `screen.orientation.lock` (only some browsers, in fullscreen). If it can't lock, the game asks you to turn off auto-rotate.
- Requests a Wake Lock so the screen stays on while playing (where supported).
- iOS doesn't support vibration (`navigator.vibrate`); the game skips it.
- If the device has an orientation sensor but no gyroscope, rotation rate is estimated from the derivative of beta.
