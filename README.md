[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/katsumitasachiko-afk/kart-racer-20261223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/katsumitasachiko-afk/kart-racer-20261223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# BATIK TERRACE GP

Race the flooded rice terraces beneath a smoking volcano in an original, pseudo-3D kart racer. BATIK TERRACE GP pairs a hand-built chase camera with vivid tropical scenery, eight colourful drivers, flowing bends, terrace shortcuts, and a little racing luck. Every visual is drawn on a 2D canvas and every sound is synthesized with WebAudio; the game needs no libraries, remote assets, or network connection.

## How to play

Pick a course and press **Enter** or click **Start Race**. Hold accelerate through the bends, keep a clean racing line, and hold drift while steering to charge a mini-turbo. Release your drift to kick forward. Drive through the glowing flower-marked item boxes, then use your item before a rival or hazard closes in. Finish all three laps ahead of the field. Start the three-track cup to carry points from one course to the next.

## Controls

| Action | Keyboard / mouse |
| --- | --- |
| Accelerate | Up arrow or W |
| Brake / reverse | Down arrow or S |
| Steer | Left / right arrows or A / D |
| Drift | Hold Shift or Space while steering |
| Use item | E |
| Pause / resume | P or Escape |
| Mute / unmute | M |
| Restart race | R |
| Confirm / continue | Enter |
| Menu controls | Click the visible track and race buttons |

The race is keyboard-first. The input module also supports optional mouse steering for a future settings toggle.

## The three tracks

1. **Batik Terraces** — the signature flooded paddies, patterned banners, bamboo gates, and a daring inside terrace cut.
2. **Bamboo Mangrove Run** — denser green banks and a winding mangrove cut between the water and the bamboo.
3. **Volcano Rim** — bigger elevation changes, a close view of the crater, and a fast line along the rim.

Each course has its own segment curves and hills, palette, item rows, boost pads, shortcut zone, minimap outline, and scenery density.

## Items

| Item | Effect |
| --- | --- |
| **Chili Boost** | A fiery burst of speed. |
| **Coconut Shield** | Blocks one impact. |
| **Durian Drop** | Leaves a spiky hazard behind the kart. |
| **Kite Draft** | Tugs toward the racer ahead and adds a burst of speed. |

Item weighting helps racers further back, while rivals steer toward boxes, use their items, and respond to traffic.

## Racing, drift, and the cup

Hold Shift or Space while steering to build drift charge. Releasing a charged drift triggers a mini-turbo; smoke and sparks show the charge in progress. Boost pads add speed on marked lanes. The signed inside shortcut on every track is a terrace cut: take its marked line to avoid the usual off-road slowdown. The game tracks position, lap and race time, best lap, finish order, and cup points across all three tracks.

## Technology and modules

The game runs offline as plain ES modules in a desktop browser. It uses a 1280 × 480 logical canvas scaled with a centred letterbox, code-drawn scenery and karts, and procedural WebAudio. `main.js` boots and renders; `race-simulation.js` handles driving, AI, items, and results; `road-renderer.js` projects the segmented course; `kart-art.js` draws racers and effects; `hud.js` draws race and menu screens; `input.js` handles keyboard and pointer input; `tracks.js` holds the course data; and `audio.js` synthesizes engine and event sounds.

## Deterministic scene mode

Open the game with one of these query values to compose a frozen race frame using the real canvas renderer and HUD:

| Query | Scene |
| --- | --- |
| `?scene=cover&seed=62026` | Mid-drift cover composition with rivals and item/boost scenery |
| `?scene=grid&seed=62026` | Eight-kart starting grid and countdown |
| `?scene=items&seed=62026` | Shield, boost, rival, item, and hazard composition |
| `?scene=finish&seed=62026` | First-place finish-line composition |

The optional `seed` parameter fixes the composed race state for repeatable captures.

## Screenshots

- `screenshots/01-cover.jpg` — the mid-drift cover frame.
- `screenshots/02-grid.jpg` — the starting grid and countdown.
- `screenshots/03-items.jpg` — the item-chaos race frame.
- `screenshots/04-finish.jpg` — the finish-line frame.

Capture them with `PYTHONPATH=/home/hatch/.local/lib/python3.12/site-packages python3 tools/make-screenshots.py` after installing Playwright and a Chromium browser. Build the make.fun dossier with `node main.ts`.
