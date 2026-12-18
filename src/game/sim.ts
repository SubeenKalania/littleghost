import { AnimationController } from './animation'
import { DIAMOND, GAME_DURATION, GHOST, MAX_FRAME_DT } from './constants'
import { clamp, dist, normalize, randInt, randRange, type Rng } from './geometry'
import type { DiamondKind, GamePhase, GameResult, SheetManifest, Vec2 } from './types'
import type { World } from './world'

export interface Diamond {
  id: number
  kind: DiamondKind
  x: number
  y: number
  /** Drawn width in world px (the sprite canvas, glow included). */
  size: number
  bobPhase: number
  /** Seconds since it appeared, drives the pop-in. */
  age: number
  anim: AnimationController
}

export interface GhostState {
  x: number
  y: number
  vx: number
  vy: number
  /** Direction the ghost faces: 1 right, -1 left. */
  dir: 1 | -1
  /** Smoothed horizontal scale used to animate the turn-around (-1..1). */
  facing: number
  /** 0..1 happy squash after a pickup. */
  pulse: number
}

export interface SimHooks {
  onCollect?: (d: Diamond, points: number) => void
  onGameOver?: (result: GameResult) => void
}

export interface DiamondAnimDefs {
  lavender: SheetManifest
  turquoise: SheetManifest
}

/**
 * All game rules, with no DOM or canvas access, so timing, scoring and collisions are unit tested.
 */
export class GameSimulation {
  phase: GamePhase = 'menu'
  score = 0
  timeLeft = GAME_DURATION
  /** Visual clock that only advances while the game is not paused. */
  clock = 0
  ghost: GhostState = this.freshGhost()
  diamonds: Diamond[] = []
  collected = { lavender: 0, turquoise: 0 }

  private targetCount: number = DIAMOND.minCount
  private respawn: number[] = []
  private nextId = 1

  constructor(
    readonly world: World,
    private readonly anims: DiamondAnimDefs,
    private readonly hooks: SimHooks = {},
    private readonly rng: Rng = Math.random,
  ) {
    this.resetScene()
  }

  private freshGhost(): GhostState {
    return { x: GHOST.start.x, y: GHOST.start.y, vx: 0, vy: 0, dir: 1, facing: 1, pulse: 0 }
  }

  /** Puts the ghost at the start and fills the meadow with a fresh random set of diamonds. */
  resetScene() {
    this.ghost = this.freshGhost()
    this.diamonds = []
    this.respawn = []
    this.targetCount = randInt(this.rng, DIAMOND.minCount, DIAMOND.maxCount)
    for (let i = 0; i < this.targetCount; i++) this.diamonds.push(this.spawnDiamond())
  }

  start() {
    this.resetScene()
    this.score = 0
    this.timeLeft = GAME_DURATION
    this.collected = { lavender: 0, turquoise: 0 }
    this.phase = 'playing'
  }

  pause() {
    if (this.phase === 'playing') this.phase = 'paused'
  }

  resume() {
    if (this.phase === 'paused') this.phase = 'playing'
  }

  toMenu() {
    this.resetScene()
    this.score = 0
    this.timeLeft = GAME_DURATION
    this.collected = { lavender: 0, turquoise: 0 }
    this.phase = 'menu'
  }

  get result(): GameResult {
    return { score: this.score, lavender: this.collected.lavender, turquoise: this.collected.turquoise }
  }

  private spawnDiamond(): Diamond {
    const kind: DiamondKind = this.rng() < DIAMOND.turquoiseChance ? 'turquoise' : 'lavender'
    const avoid = [
      { x: this.ghost.x, y: this.ghost.y, minDist: DIAMOND.minDistFromGhost },
      ...this.diamonds.map((d) => ({ x: d.x, y: d.y, minDist: DIAMOND.minDistBetween })),
    ]
    const p = this.world.pickSpawn(this.rng, avoid)
    return {
      id: this.nextId++,
      kind,
      x: p.x,
      y: p.y,
      size: randRange(this.rng, DIAMOND.minWidth, DIAMOND.maxWidth),
      bobPhase: this.rng() * Math.PI * 2,
      age: 0,
      // random start phase so neighbours never animate in sync
      anim: new AnimationController(this.anims[kind], this.rng() * 10),
    }
  }

  diamondRadius(d: Diamond) {
    return d.size * DIAMOND.hitFraction
  }

  /** Advance the world by dt seconds. `input` is a vector with length up to 1. */
  update(rawDt: number, input: Vec2 = { x: 0, y: 0 }) {
    if (this.phase === 'paused') return
    const dt = clamp(rawDt, 0, MAX_FRAME_DT)
    if (dt === 0) return
    this.clock += dt

    for (const d of this.diamonds) {
      d.anim.update(dt)
      d.age += dt
    }
    this.ghost.pulse = Math.max(0, this.ghost.pulse - dt * 4)

    this.moveGhost(dt, this.phase === 'playing' ? normalize(input) : { x: 0, y: 0 })
    if (this.phase !== 'playing') return

    this.timeLeft -= dt
    this.collectTouching()
    this.tickRespawns(dt)

    if (this.timeLeft <= 0) {
      this.timeLeft = 0
      this.phase = 'gameover'
      this.hooks.onGameOver?.(this.result)
    }
  }

  private moveGhost(dt: number, dir: Vec2) {
    const g = this.ghost
    const k = 1 - Math.exp(-dt / GHOST.velocityTau)
    g.vx += (dir.x * GHOST.maxSpeed - g.vx) * k
    g.vy += (dir.y * GHOST.maxSpeed - g.vy) * k

    const p = this.world.move(g.x, g.y, g.x + g.vx * dt, g.y + g.vy * dt, GHOST.hitRadius)
    // Velocity follows the position that was actually reached, so pushing into a wall does not wind up speed.
    g.vx = (p.x - g.x) / dt
    g.vy = (p.y - g.y) / dt
    g.x = p.x
    g.y = p.y

    if (g.vx > 12) g.dir = 1
    else if (g.vx < -12) g.dir = -1
    const step = (2 / GHOST.turnTime) * dt
    g.facing += clamp(g.dir - g.facing, -step, step)
  }

  private collectTouching() {
    const g = this.ghost
    for (let i = this.diamonds.length - 1; i >= 0; i--) {
      const d = this.diamonds[i]
      if (dist(g.x, g.y, d.x, d.y) <= GHOST.hitRadius + this.diamondRadius(d)) {
        const points = DIAMOND.points[d.kind]
        this.score += points
        this.collected[d.kind] += 1
        this.diamonds.splice(i, 1)
        this.respawn.push(randRange(this.rng, DIAMOND.respawnDelay[0], DIAMOND.respawnDelay[1]))
        g.pulse = 1
        this.hooks.onCollect?.(d, points)
      }
    }
  }

  private tickRespawns(dt: number) {
    for (let i = this.respawn.length - 1; i >= 0; i--) {
      this.respawn[i] -= dt
      if (this.respawn[i] <= 0) {
        this.respawn.splice(i, 1)
        this.diamonds.push(this.spawnDiamond())
      }
    }
  }
}
