import { describe, expect, it } from 'vitest'
import { AnimationController, frameAtTime, frameRect } from './animation'
import { DIAMOND, GAME_DURATION, GHOST, MAX_FRAME_DT } from './constants'
import { dist, mulberry32, pointInPolygon } from './geometry'
import { OBSTACLES } from './obstacles'
import { SKINS, skinsUnlockedBy } from './skins'
import { applyRound, defaultSave, loadSave, STORAGE_KEY, writeSave } from './storage'
import { MANIFEST, makeSim, makeWorld } from './test-helpers'
import type { SaveData } from './types'

const fakeStorage = (initial?: string) => {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  }
}

describe('manifest driven animation', () => {
  const a = MANIFEST.animation
  it('maps ghost frames to a 4x2 sheet of 384x320 cells', () => {
    expect(frameRect(a.ghost, 0)).toEqual({ sx: 0, sy: 0, sw: 384, sh: 320 })
    expect(frameRect(a.ghost, 5)).toEqual({ sx: 384, sy: 320, sw: 384, sh: 320 })
    expect(frameRect(a.ghost, 7)).toEqual({ sx: 1152, sy: 320, sw: 384, sh: 320 })
  })
  it('plays diamonds 0,1,2,3,2,1 at 8 fps', () => {
    const seq = Array.from({ length: 12 }, (_, i) => frameAtTime(a['diamonds/lavender'], i / 8 + 0.001))
    expect(seq).toEqual([0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1])
  })
  it('plays the waterfall 0..7 at 12 fps', () => {
    expect(frameAtTime(a.waterfall, 0.001)).toBe(0)
    expect(frameAtTime(a.waterfall, 7 / 12 + 0.001)).toBe(7)
    expect(frameAtTime(a.waterfall, 8 / 12 + 0.001)).toBe(0)
  })
  it('staggers collectibles through their own phase', () => {
    const x = new AnimationController(a['diamonds/turquoise'], 0)
    const y = new AnimationController(a['diamonds/turquoise'], 3 / 8)
    expect(x.frame).not.toBe(y.frame)
  })
})

describe('world', () => {
  const world = makeWorld()
  it('lets the ghost stand at its start position', () => {
    expect(world.canStand(GHOST.start.x, GHOST.start.y, GHOST.hitRadius)).toBe(true)
  })
  it('only spawns reachable, clear points inside the walkable polygon', () => {
    const rng = mulberry32(42)
    expect(world.spawnCellCount).toBeGreaterThan(500)
    for (let i = 0; i < 400; i++) {
      const p = world.pickSpawn(rng, [])
      expect(pointInPolygon(p.x, p.y, MANIFEST.walkablePolygon)).toBe(true)
      expect(world.isReachable(p.x, p.y)).toBe(true)
      for (const o of OBSTACLES) expect(dist(p.x, p.y, o.x, o.y)).toBeGreaterThan(o.r + DIAMOND.clearance - 8)
    }
  })
  it('never lets a random walk leave the meadow or enter scenery', () => {
    const rng = mulberry32(7)
    let x: number = GHOST.start.x
    let y: number = GHOST.start.y
    for (let i = 0; i < 6000; i++) {
      const a = rng() * Math.PI * 2
      const p = world.move(x, y, x + Math.cos(a) * 14, y + Math.sin(a) * 14, GHOST.hitRadius)
      x = p.x
      y = p.y
      expect(pointInPolygon(x, y, MANIFEST.walkablePolygon)).toBe(true)
      for (const o of OBSTACLES) expect(dist(x, y, o.x, o.y)).toBeGreaterThanOrEqual(o.r + GHOST.hitRadius - 0.6)
    }
  })
  it('stops the ghost at the stump instead of passing through it', () => {
    let x = 760
    let y = 380
    for (let i = 0; i < 200; i++) {
      const dx = 692 - x
      const dy = 266 - y
      const d = Math.hypot(dx, dy)
      const p = world.move(x, y, x + (dx / d) * 8, y + (dy / d) * 8, GHOST.hitRadius)
      x = p.x
      y = p.y
    }
    expect(dist(x, y, 692, 266)).toBeGreaterThanOrEqual(46 + GHOST.hitRadius - 0.01)
  })
})

describe('simulation', () => {
  const step = (sim: ReturnType<typeof makeSim>, seconds: number, dt = 1 / 60, input = { x: 0, y: 0 }) => {
    for (let t = 0; t < seconds - 1e-9; t += dt) sim.update(dt, input)
  }

  it('starts a 60 second round with 6 to 10 reachable diamonds', () => {
    for (let seed = 1; seed < 30; seed++) {
      const sim = makeSim(seed)
      sim.start()
      expect(sim.phase).toBe('playing')
      expect(sim.timeLeft).toBe(GAME_DURATION)
      expect(sim.diamonds.length).toBeGreaterThanOrEqual(6)
      expect(sim.diamonds.length).toBeLessThanOrEqual(10)
      sim.diamonds.forEach((d) => {
        expect(sim.world.isReachable(d.x, d.y)).toBe(true)
        expect(d.size).toBeGreaterThanOrEqual(DIAMOND.minWidth)
        expect(d.size).toBeLessThanOrEqual(DIAMOND.maxWidth)
      })
    }
  })

  it('ends exactly after 60 seconds and reports the result once', () => {
    let calls = 0
    const sim = makeSim(3, { onGameOver: () => calls++ })
    sim.start()
    step(sim, 59.5)
    expect(sim.phase).toBe('playing')
    step(sim, 1)
    expect(sim.phase).toBe('gameover')
    expect(sim.timeLeft).toBe(0)
    step(sim, 2)
    expect(calls).toBe(1)
  })

  it('stops the clock while paused and resumes where it left off', () => {
    const sim = makeSim(4)
    sim.start()
    step(sim, 10)
    const before = sim.timeLeft
    sim.pause()
    step(sim, 30)
    expect(sim.phase).toBe('paused')
    expect(sim.timeLeft).toBe(before)
    sim.resume()
    step(sim, 5)
    expect(sim.timeLeft).toBeCloseTo(before - 5, 1)
  })

  it('does not let one long frame skip time', () => {
    const sim = makeSim(5)
    sim.start()
    sim.update(5, { x: 0, y: 0 })
    expect(sim.timeLeft).toBeCloseTo(GAME_DURATION - MAX_FRAME_DT, 5)
  })

  it('awards 1 for lavender and 3 for turquoise, then respawns', () => {
    const sim = makeSim(6)
    sim.start()
    const count = sim.diamonds.length
    const d = sim.diamonds[0]
    d.kind = 'lavender'
    d.x = sim.ghost.x
    d.y = sim.ghost.y
    sim.update(1 / 60)
    expect(sim.score).toBe(1)
    const t = sim.diamonds[0]
    t.kind = 'turquoise'
    t.x = sim.ghost.x
    t.y = sim.ghost.y
    sim.update(1 / 60)
    expect(sim.score).toBe(4)
    expect(sim.collected).toEqual({ lavender: 1, turquoise: 1 })
    expect(sim.diamonds.length).toBe(count - 2)
    step(sim, 1.2)
    expect(sim.diamonds.length).toBe(count)
  })

  it('uses hitboxes smaller than the sprite canvases', () => {
    const sim = makeSim(8)
    sim.start()
    const d = sim.diamonds[0]
    const reach = GHOST.hitRadius + sim.diamondRadius(d)
    expect(GHOST.hitRadius * 2).toBeLessThan(GHOST.drawWidth)
    expect(sim.diamondRadius(d) * 2).toBeLessThan(d.size)
    // just outside reach: not collected; just inside: collected
    d.x = sim.ghost.x + reach + 2
    d.y = sim.ghost.y
    sim.update(1 / 60)
    expect(sim.score).toBe(0)
    d.x = sim.ghost.x + reach - 2
    sim.update(1 / 60)
    expect(sim.score).toBeGreaterThan(0)
  })

  it('does not move faster on diagonals', () => {
    const sim = makeSim(9)
    sim.start()
    sim.diamonds.length = 0
    step(sim, 0.8, 1 / 60, { x: 1, y: 1 })
    const speed = Math.hypot(sim.ghost.vx, sim.ghost.vy)
    expect(speed).toBeLessThanOrEqual(GHOST.maxSpeed + 1)
  })

  it('travels the same distance at 30 and 120 fps', () => {
    const run = (fps: number) => {
      const sim = makeSim(10)
      sim.start()
      sim.diamonds.length = 0
      sim.ghost.x = 700
      sim.ghost.y = 480
      const x0 = sim.ghost.x
      for (let i = 0; i < fps * 0.6; i++) sim.update(1 / fps, { x: 1, y: 0 })
      return sim.ghost.x - x0
    }
    expect(Math.abs(run(30) - run(120))).toBeLessThan(6)
  })

  it('faces the direction of travel', () => {
    const sim = makeSim(11)
    sim.start()
    sim.diamonds.length = 0
    step(sim, 0.4, 1 / 60, { x: -1, y: 0 })
    expect(sim.ghost.dir).toBe(-1)
    expect(sim.ghost.facing).toBeLessThan(0)
    step(sim, 0.4, 1 / 60, { x: 1, y: 0 })
    expect(sim.ghost.dir).toBe(1)
  })

  it('keeps diamonds apart from the ghost when they appear', () => {
    const sim = makeSim(12)
    sim.start()
    step(sim, 3)
    for (const d of sim.diamonds) expect(dist(d.x, d.y, 0, 0)).toBeGreaterThan(0)
  })
})

describe('save, restore and unlocks', () => {
  it('starts with defaults when nothing is stored', () => {
    expect(loadSave(fakeStorage())).toEqual(defaultSave())
  })
  it('round trips through storage', () => {
    const s = fakeStorage()
    const save: SaveData = { version: 1, best: 31, unlocked: ['moonlight', 'amethyst', 'aurora'], skin: 'aurora', sound: false }
    expect(writeSave(save, s)).toBe(true)
    expect(loadSave(s)).toEqual(save)
  })
  it('survives corrupted data', () => {
    expect(loadSave(fakeStorage('{not json'))).toEqual(defaultSave())
    const odd = loadSave(fakeStorage(JSON.stringify({ best: 'many', unlocked: ['nope'], skin: 'aurora', sound: 3 })))
    expect(odd.best).toBe(0)
    expect(odd.skin).toBe('moonlight')
    expect(odd.sound).toBe(true)
  })
  it('re-derives unlocks from the personal best and rejects a locked selected skin', () => {
    const r = loadSave(fakeStorage(JSON.stringify({ best: 16, unlocked: [], skin: 'aurora', sound: true })))
    expect(r.unlocked).toEqual(['moonlight', 'amethyst'])
    expect(r.skin).toBe('moonlight')
  })
  it('unlocks Amethyst at 15 and Aurora at 30', () => {
    expect(SKINS.map((s) => s.unlockAt)).toEqual([0, 15, 30])
    expect(skinsUnlockedBy(14)).toEqual(['moonlight'])
    expect(skinsUnlockedBy(15)).toEqual(['moonlight', 'amethyst'])
    expect(skinsUnlockedBy(29)).toEqual(['moonlight', 'amethyst'])
    expect(skinsUnlockedBy(30)).toEqual(['moonlight', 'amethyst', 'aurora'])
  })
  it('applies a finished round', () => {
    const base = defaultSave()
    const a = applyRound(base, 15)
    expect(a.newBest).toBe(true)
    expect(a.newlyUnlocked).toEqual(['amethyst'])
    const b = applyRound(a.save, 9)
    expect(b.newBest).toBe(false)
    expect(b.save.best).toBe(15)
    expect(b.newlyUnlocked).toEqual([])
    const c = applyRound(b.save, 40)
    expect(c.newlyUnlocked).toEqual(['aurora'])
    expect(c.save.best).toBe(40)
  })
  it('does not throw when storage is unavailable or full', () => {
    expect(writeSave(defaultSave(), { setItem: () => { throw new Error('quota') } })).toBe(false)
    expect(writeSave(defaultSave(), null)).toBe(false)
    expect(loadSave(null)).toEqual(defaultSave())
  })
})
