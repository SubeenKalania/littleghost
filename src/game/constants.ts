/** Native map size. All gameplay coordinates live in this space. */
export const WORLD_W = 1672
export const WORLD_H = 941
export const WORLD_ASPECT = WORLD_W / WORLD_H

/** Asset root, resolved against Vite's base so the build works from any path. */
export const ASSET_ROOT = `${import.meta.env.BASE_URL}assets/little-ghost/`

export const GAME_DURATION = 60 // seconds

export const GHOST = {
  /** Drawn width of one 384x320 frame. The visible body is about 81% of this, so ~105 px. */
  drawWidth: 130,
  /** Collision circle. Smaller than the 130 px sprite canvas. */
  hitRadius: 28,
  /** Top speed in world px per second: crossing the 1000 px wide meadow takes about 3.5 s. */
  maxSpeed: 290,
  /** Velocity easing time constant (s). Gives a soft, floaty start and stop that is frame-rate independent. */
  velocityTau: 0.1,
  /** Hover bob amplitude (px) and frequency (Hz). */
  bobAmp: 6,
  bobHz: 0.85,
  /**
   * The round head sits right of the sprite centre (the tail trails left), so the art is nudged
   * this far back, toward the tail, to centre the head on the collision circle.
   */
  bodyOffsetX: 14,
  /** Shadow sits this far below the body centre. */
  shadowOffset: 44,
  /** Seconds for the sprite to turn around when changing direction. */
  turnTime: 0.14,
  start: { x: 835, y: 485 },
} as const

export const DIAMOND = {
  minWidth: 66,
  maxWidth: 84,
  /** Collision radius as a fraction of drawn width (the sprite canvas includes glow). */
  hitFraction: 0.26,
  minCount: 6,
  maxCount: 10,
  turquoiseChance: 0.2,
  points: { lavender: 1, turquoise: 3 },
  respawnDelay: [0.45, 0.9] as const,
  /** Fresh spawns keep this distance from the ghost and each other. */
  minDistFromGhost: 170,
  minDistBetween: 130,
  /** Clearance from the walkable edge and scenery so the sprite never sits on trees and rocks. */
  clearance: 44,
} as const

export const MAX_FRAME_DT = 0.05

export const COLORS = {
  night950: '#070a1f',
  night900: '#0b1030',
  night800: '#121a45',
  lavender: '#b39dff',
  cream: '#fbf3e0',
  aqua: '#5ff0e0',
} as const
