import { DIAMOND, GHOST, WORLD_H, WORLD_W } from './constants'
import { dist, pointInPolygon, randInt, type Rng } from './geometry'
import type { Obstacle } from './obstacles'
import type { Vec2 } from './types'

type Poly = readonly (readonly [number, number])[]

const CELL = 10
const RING_POINTS = 12

/**
 * The playable meadow: manifest polygon plus circular scenery. Answers "can a body of radius r
 * stand here", moves bodies with sliding, and picks reachable spawn points.
 */
export class World {
  private readonly cols = Math.ceil(WORLD_W / CELL)
  private readonly rows = Math.ceil(WORLD_H / CELL)
  /** Cells the ghost can occupy and reach from its start point. */
  private readonly reachable: Uint8Array
  /** Subset of reachable cells with extra clearance, where diamonds may appear. */
  private readonly spawnCells: number[] = []

  constructor(
    readonly polygon: Poly,
    readonly obstacles: readonly Obstacle[],
    start: Vec2 = GHOST.start,
  ) {
    this.reachable = this.floodFrom(start)
    this.buildSpawnCells()
  }

  /** True if a circle of radius r centred here lies fully inside the polygon. */
  insidePolygon(x: number, y: number, r: number): boolean {
    if (!pointInPolygon(x, y, this.polygon)) return false
    for (let i = 0; i < RING_POINTS; i++) {
      const a = (i / RING_POINTS) * Math.PI * 2
      if (!pointInPolygon(x + Math.cos(a) * r, y + Math.sin(a) * r, this.polygon)) return false
    }
    return true
  }

  hitsObstacle(x: number, y: number, r: number, extra = 0): Obstacle | null {
    for (const o of this.obstacles) {
      if (dist(x, y, o.x, o.y) < o.r + r + extra) return o
    }
    return null
  }

  canStand(x: number, y: number, r: number): boolean {
    return this.insidePolygon(x, y, r) && !this.hitsObstacle(x, y, r)
  }

  /** Pushes a circle out of any overlapping scenery along the contact normal (gives natural sliding). */
  private pushOut(x: number, y: number, r: number): Vec2 {
    let px = x
    let py = y
    for (let pass = 0; pass < 6; pass++) {
      let moved = false
      for (const o of this.obstacles) {
        const dx = px - o.x
        const dy = py - o.y
        const d = Math.hypot(dx, dy)
        const min = o.r + r
        if (d < min) {
          const nx = d > 1e-6 ? dx / d : 1
          const ny = d > 1e-6 ? dy / d : 0
          px = o.x + nx * min
          py = o.y + ny * min
          moved = true
        }
      }
      if (!moved) break
    }
    return { x: px, y: py }
  }

  /**
   * Moves a body toward a target and slides along the meadow edge and scenery instead of sticking.
   * Falls back to single axis motion, then to staying put.
   */
  move(fromX: number, fromY: number, toX: number, toY: number, r: number): Vec2 {
    const attempt = (x: number, y: number): Vec2 | null => {
      const p = this.pushOut(x, y, r)
      // reject spots where two touching obstacles could not both be cleared
      return this.insidePolygon(p.x, p.y, r) && !this.hitsObstacle(p.x, p.y, r, -0.5) ? p : null
    }
    return attempt(toX, toY) ?? attempt(toX, fromY) ?? attempt(fromX, toY) ?? { x: fromX, y: fromY }
  }

  private idx(cx: number, cy: number) {
    return cy * this.cols + cx
  }

  private floodFrom(start: Vec2): Uint8Array {
    const ok = new Uint8Array(this.cols * this.rows)
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        ok[this.idx(cx, cy)] = this.canStand(cx * CELL + CELL / 2, cy * CELL + CELL / 2, GHOST.hitRadius) ? 1 : 0
      }
    }
    const seen = new Uint8Array(ok.length)
    const sx = Math.floor(start.x / CELL)
    const sy = Math.floor(start.y / CELL)
    if (!ok[this.idx(sx, sy)]) return seen
    const stack = [this.idx(sx, sy)]
    seen[stack[0]] = 1
    while (stack.length) {
      const i = stack.pop()!
      const cx = i % this.cols
      const cy = (i - cx) / this.cols
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = cx + dx
        const ny = cy + dy
        if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue
        const ni = this.idx(nx, ny)
        if (ok[ni] && !seen[ni]) {
          seen[ni] = 1
          stack.push(ni)
        }
      }
    }
    return seen
  }

  private buildSpawnCells() {
    const margin = DIAMOND.clearance
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        const i = this.idx(cx, cy)
        if (!this.reachable[i]) continue
        const x = cx * CELL + CELL / 2
        const y = cy * CELL + CELL / 2
        if (this.insidePolygon(x, y, margin) && !this.hitsObstacle(x, y, margin)) this.spawnCells.push(i)
      }
    }
  }

  /** Whether a point is in a cell the ghost can actually reach. */
  isReachable(x: number, y: number): boolean {
    const cx = Math.floor(x / CELL)
    const cy = Math.floor(y / CELL)
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return false
    return this.reachable[this.idx(cx, cy)] === 1
  }

  get spawnCellCount() {
    return this.spawnCells.length
  }

  /**
   * Random point where a diamond may appear: reachable, clear of scenery and the meadow edge,
   * and away from the ghost and other diamonds. Relaxes the spacing rules if the meadow is crowded.
   */
  pickSpawn(rng: Rng, avoid: readonly (Vec2 & { minDist: number })[]): Vec2 {
    for (let attempt = 0; attempt < 80; attempt++) {
      const p = this.randomSpawnCell(rng)
      if (avoid.every((a) => dist(p.x, p.y, a.x, a.y) >= a.minDist)) return p
    }
    return this.randomSpawnCell(rng)
  }

  private randomSpawnCell(rng: Rng): Vec2 {
    const i = this.spawnCells[randInt(rng, 0, this.spawnCells.length - 1)]
    const cx = i % this.cols
    const cy = (i - cx) / this.cols
    // jitter inside the cell so positions are not on a visible grid
    return { x: cx * CELL + rng() * CELL, y: cy * CELL + rng() * CELL }
  }
}
