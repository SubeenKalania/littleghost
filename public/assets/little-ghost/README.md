# Little Ghost - Game Asset Pack

Original illustrated game assets generated to match the Little Ghost website concept.

## Quick start
1. Extract the ZIP.
2. Copy all contents of this folder to your web project's `public/assets/little-ghost/` directory.
3. Use `Claude-Prompt.md` as the build prompt. `manifest.json` holds the exact dimensions, frame order, animation speed, anchor points, a suggested walkable region, and waterfall overlay placement.
4. Use `previews/scene_composite.png` as visual guidance only, not as a game background.

## Included assets

| Asset | PNG frames | Frame size | Playback |
|---|---:|---|---|
| Forest map | 1 | 1672 x 941 | Static |
| Ghost | 8 | 384 x 320 | 8 FPS, loop |
| Lavender diamond | 4 | 384 x 384 | 8 FPS, ping-pong |
| Turquoise diamond | 4 | 384 x 384 | 8 FPS, ping-pong |
| Waterfall | 8 | 256 x 448 | 12 FPS, loop |

All moving sprites use real transparent RGBA PNGs. Each animated asset folder contains individual `frames/frame_00.png` files, a normalized `spritesheet.png`, and an animated `loop.webp` preview. Every sheet has 4 columns and no spacing between cells; use the manifest's dimensions. The source directory preserves the untouched generated sprite sheets. The production sheets and frames are recommended for implementation.

## Layering and alignment
Draw the map as the bottom canvas layer. Draw the waterfall as a separate animated overlay within its cliff opening (placement in manifest.json). Draw game objects after it, including collectible diamonds, ghost shadow (procedural oval), and ghost. Place collection effects and HUD on top. Scale everything together from the native 1672 x 941 coordinate system. The ghost faces right by default: flip horizontally for leftward movement. Use the suggested walkable polygon as a starting point and refine collision areas while playtesting. The waterfall placement is approximate and may benefit from a few pixels of adjustment.

Animated WebP files are optional previews; HTML5 Canvas should use the individual PNG frames or normalized sprite sheets for deterministic playback. The default ghost has one illustrated sprite animation; additional appearances can be implemented by tinting the default ghost at runtime.

The generated frames are stylized illustrations rather than mechanically exact simulations; they may show slight frame-to-frame art variations. These files are the artwork package, not a functioning website.
