# Little Ghost

A browser game built with React, TypeScript, Tailwind CSS and HTML5 Canvas. You play a little ghost floating through an enchanted night forest, gathering glowing diamonds before 60 seconds run out.

## Setup

```bash
npm install
npm run dev       # development server with hot reload
npm run build     # type check and production build into dist/
npm run preview   # serve the production build locally
npm test          # unit tests for the game rules
```

Requires Node 20 or newer. There is no backend, no account system and no external API.

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | W A S D or arrow keys | Drag the joystick |
| Pause or resume | P or Esc | Pause button |
| Restart | R | Pause menu, Play again |
| Sound on or off | M | Speaker button |

* Lavender diamond: 1 point. Turquoise diamond (rarer): 3 points.
* Trees, rocks, the stump, ruin steps and flower thickets are solid. The river and cliffs are out of bounds.
* Appearances: Moonlight is always available. Amethyst unlocks at a best score of 15, Aurora at 30.
* Best score, unlocked appearances, selected appearance and the sound setting are saved in `localStorage` under `little-ghost:v1`.

Add `?debug` to the URL to draw the walkable polygon, scenery circles and hitboxes, and to expose the engine as `window.__littleGhost` for playtesting.

## Assets

The supplied pack lives in `public/assets/little-ghost/` and is served from `/assets/little-ghost/`. `manifest.json` is fetched at startup and drives everything: sheet paths, frame sizes, sequences, frame rates, the waterfall rectangle and the walkable polygon. Every image is validated against the manifest dimensions, and a readable error screen with a retry button is shown if a file is missing or the wrong size.

| Layer (drawn in this order) | Source | Playback |
| --- | --- | --- |
| Map | `background/enchanted_forest.png` | Static |
| Waterfall | `waterfall/spritesheet.png` at x 1385, y 169, 169 by 209 | Frames 0 to 7 at 12 FPS |
| Diamond pools of light, ghost shadow | Procedural | Pulse |
| Diamonds | `diamonds/lavender` and `diamonds/turquoise` sheets | 0, 1, 2, 3, 2, 1 at 8 FPS, random phase per gem |
| Ghost | `ghost/spritesheet.png` | Frames 0 to 7 at 8 FPS, flipped when moving left |
| Pickup bursts, floating labels | Procedural | Particles |
| Moonlight, floating motes, vignette | Procedural | Twinkle and drift |

Canvas drawing uses source rectangles cut from the spritesheets, never the animated WebP files. The WebP previews are only used as decoration on the start screen. The raw `source/` sheets and the composite preview are never loaded by the game.

The Amethyst and Aurora looks are the same supplied ghost frames, tinted once at load with a multiply blend that keeps alpha and shading, plus a coloured glow.

## Project layout

```
src/
  App.tsx                  screens, shortcuts, save/restore wiring
  components/              GameCanvas, GameHUD, StartScreen, PauseScreen, GameOver,
                           SkinSelector, TouchControls, KeyboardHelp, HowToPlay, Header, LoadingScreen
  hooks/                   media queries, reduced motion, focus trap
  game/
    assets.ts              manifest and image loading, validation, skin tinting
    animation.ts           frame rectangles and sequence playback
    world.ts               walkable polygon, sliding collisions, reachable spawn points
    obstacles.ts           circles over scenery painted into the map
    sim.ts                 all rules (timer, scoring, respawn), no DOM access
    render.ts              canvas drawing and lighting
    effects.ts             particles, labels, ambient motes
    engine.ts              requestAnimationFrame loop gluing it all together
    input.ts, audio.ts     keyboard and joystick input, synthesised sound
    storage.ts, skins.ts   localStorage save with repair, appearances
```

## Design notes

* Movement is framerate independent: velocity eases toward the target with an exponential time constant, and diagonal input is normalised.
* The world uses the map's native 1672 by 941 space. The canvas is scaled to fit without cropping and rendered at the device pixel ratio.
* Obstacles are circles placed over scenery that is already painted into the map, so there are no invisible walls. The ghost slides around them and along the meadow edge.
* Diamonds only spawn on cells found by a flood fill from the ghost's start point, so each one is reachable and clear of scenery, the river and the waterfall.
* The hitboxes (ghost radius 28, diamond about 26 percent of its drawn width) are smaller than the sprite canvases.
* The timer runs on simulation time, so it stops while paused, while the tab is hidden and during dialogs. Hiding the tab pauses the game automatically.
* Reduced motion preferences turn off hover bob, ambient drift, flicker and shrink the pickup burst. All sound is original synthesis (Web Audio), with no audio files.

## Tuning

Gameplay numbers live in `src/game/constants.ts` (speed, hitboxes, diamond counts, rarity, spawn spacing). Appearances and unlock scores are in `src/game/skins.ts`. Scenery circles are in `src/game/obstacles.ts`; use `?debug` to see them over the map while adjusting.
