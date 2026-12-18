# Build Little Ghost - browser game with supplied assets

Build a fully functional, polished browser game called **Little Ghost** using React, TypeScript, Tailwind CSS, Vite, and HTML5 Canvas. The player controls an adorable little ghost floating through an enchanted nighttime forest and collects glowing diamonds within a 60-second time limit.

The supplied Little-Ghost-Assets ZIP contains the actual original game artwork. Use these assets; do not replace them with emojis, SVG approximations, placeholder shapes, generic stock imagery, or a static screenshot. Create the working application, not just a UI mockup.

## 1. Asset integration (mandatory)

Extract the ZIP and copy the contents of the Little-Ghost-Assets folder into `public/assets/little-ghost/`. Use the root URL `/assets/little-ghost/`. Read `manifest.json` before implementing rendering. It contains exact frame dimensions, paths, sequences, frame rates, and the waterfall placement.

- **Map:** `background/enchanted_forest.png` (1672 × 941 pixels). Render it as a static background. It deliberately contains no ghost, diamonds, UI, or falling water.
- **Ghost:** `ghost/spritesheet.png` (4 columns × 2 rows, 384 × 320 px per frame) or `ghost/frames/frame_00.png` to `frame_07.png`. Animate at 8 FPS. Draw at approximately 105–130 world pixels wide while preserving aspect ratio. Flip horizontally when moving left; keep a subtle shadow below and allow smooth WASD / arrow movement.
- **Lavender diamonds:** `diamonds/lavender/spritesheet.png` (4 columns × 1 row, 384 × 384 px each) or four individual frames in `diamonds/lavender/frames/`. Animate in the order 0, 1, 2, 3, 2, 1 at 8 FPS.
- **Turquoise diamonds:** `diamonds/turquoise/spritesheet.png` (same frame layout and playback) or four frames in `diamonds/turquoise/frames/`. Render randomized diamonds at approximately 65–85 world pixels wide, including glow. Stagger animation timing per collectible. Lavender gems award 1 point and rarer turquoise gems award 3 points.
- **Waterfall:** `waterfall/spritesheet.png` (4 columns × 2 rows, 256 × 448 px per frame) or eight individual frames in `waterfall/frames/`. Loop frames 0–7 at 12 FPS. Draw behind the ghost and collectibles at x=1385, y=169, width=169, height=209 in the native map pixel coordinate system, aligned with the empty upper-right cliff opening. Fine-tune placement if needed. Never bake the waterfall into the background.
- **Visual reference:** `previews/scene_composite.png` demonstrates asset layering. Use it only as a reference. The original mockup defines the UI direction. Do not display the composited preview as the game itself.

Preload all required sprites and the map, display a loading state, and report useful asset loading errors. For Canvas animation use the frame sequences or sprite sheet source rectangles; do not rely on the animation of a DOM image or WebP playing inside the canvas. The included animated WebP files are previews. Do not load the raw generated sheets in `source/`; use the normalized production assets instead.

## 2. Core gameplay

- Smooth movement using WASD and arrow keys; normalize diagonal movement and use delta time for consistent speeds.
- On mobile, provide responsive touch controls, such as an on-screen directional pad or virtual joystick.
- Use a 60-second timer that begins on Play, stops on pause or game over, and resumes correctly. Display the remaining time and score.
- Randomly place 6–10 diamonds within valid reachable paths. Prevent spawning in scenery, obstacles, waterfall, or river. Respawn diamonds in eligible positions after collection.
- Keep player and collectible hitboxes smaller than their transparent sprite canvases. Use sensible collisions and the suggested walkable polygon in the manifest to keep the ghost on playable land; refine it as needed. Add rock or tree obstacles matching the environment, avoiding artificial invisible barriers where possible.
- Animate collectible pickups with a burst of original glowing particles, a +1 or +3 floating label and a short, optional original synthesized chime. No existing copyrighted audio.
- Include welcoming start, pause/resume, restart, and game-over screens.
- Show score, remaining time, and personal best in a clean HUD.
- Provide three unlockable appearance options: Moonlight (default white/lavender), Amethyst (purple tint, unlock at 15 best score) and Aurora (cyan tint, unlock at 30 best score). Use the supplied ghost frames for all appearances, with a subtle runtime recolor/glow for the two alternatives, rather than inventing inconsistent artwork. Include selection controls.
- Save best score, unlocked appearances, current appearance, and sound preference in localStorage. No backend or user accounts.

## 3. Design direction

Match the original mockup and supplied art: deep midnight navy, lavender accents, soft cream text, polished rounded dark panels, restrained borders and a warm magical fantasy look.

- Header: Little Ghost identity, How to Play and sound toggle.
- Main game viewport: large responsive landscape map, top HUD with score, timer, best and pause.
- Keep the map and animated assets visually dominant. Do not clutter the view with unnecessary explanatory copy.
- Keyboard help below the desktop game area; touch controls below/on the mobile game area.
- Use floating particles, a subtle ghost hover, and satisfying animations without obscuring gameplay.
- Use responsive sizing, crisp rendering for high-DPI screens, and accessible buttons with keyboard focus, descriptive labels and sufficient contrast.
- Support desktop and mobile portrait and landscape layouts without stretching or cropping away playable map regions.

## 4. Technical architecture

Use TypeScript types and modular React components. Suggested modules: `GameCanvas`, `GameHUD`, `GameOver`, `StartScreen`, `SkinSelector`, `TouchControls`, asset loader, animation controller, game engine, spawn/collision logic, and localStorage utilities.

Use the map's native 1672 × 941 world coordinates. Scale the canvas to the viewport while maintaining its aspect ratio. In the render loop, draw background, waterfall, ground effects, diamonds, ghost and effects in that order. Keep the UI overlay as React elements when appropriate. Use requestAnimationFrame with time deltas, cancel the loop on teardown, prevent duplicated listeners and timers, and respect reduced-motion preferences for nonessential effects.

Make all buttons functional and test keyboard controls, mobile touch, pause/resume, restart, scoring, hitboxes, save/restore, unlocking, timing and exact asset loads. Include a README with setup instructions (`npm install`, `npm run dev`, `npm run build`) and confirm a production build succeeds.

Do not introduce unnecessary backend functionality, authentication, external APIs, paid services, stock game artwork or unneeded dependencies. Deliver a complete, playable, polished game.
