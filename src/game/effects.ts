import { WORLD_H, WORLD_W } from './constants'
import { randRange, type Rng } from './geometry'
import type { DiamondKind } from './types'

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  /** Diameter in world px. */
  size: number
  rgb: string
  star: boolean
}

export interface Floater {
  x: number
  y: number
  text: string
  life: number
  maxLife: number
  rgb: string
}

export interface Ring {
  x: number
  y: number
  life: number
  maxLife: number
  rgb: string
}

export interface Mote {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  phase: number
  speed: number
  rgb: string
}

const PALETTE: Record<DiamondKind, { main: string; accent: string; label: string }> = {
  lavender: { main: '196,170,255', accent: '255,244,220', label: '236,224,255' },
  turquoise: { main: '95,240,224', accent: '210,255,250', label: '160,255,244' },
}

/** Pure data for pickup bursts, floating labels and ambient motes. Drawing lives in the renderer. */
export class Effects {
  particles: Particle[] = []
  floaters: Floater[] = []
  rings: Ring[] = []
  motes: Mote[] = []
  reduced: boolean

  constructor(
    private readonly rng: Rng = Math.random,
    reduced = false,
  ) {
    this.reduced = reduced
    this.seedMotes(36)
  }

  private seedMotes(count: number) {
    const warm = '255,226,140'
    const cool = '205,185,255'
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: this.rng() * WORLD_W,
        y: 120 + this.rng() * (WORLD_H - 160),
        vx: randRange(this.rng, -9, 9),
        vy: randRange(this.rng, -14, -3),
        size: randRange(this.rng, 14, 34),
        phase: this.rng() * Math.PI * 2,
        speed: randRange(this.rng, 0.6, 1.6),
        rgb: this.rng() < 0.65 ? warm : cool,
      })
    }
  }

  burst(x: number, y: number, kind: DiamondKind, points: number) {
    const pal = PALETTE[kind]
    const count = this.reduced ? 6 : kind === 'turquoise' ? 30 : 18
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const speed = randRange(this.rng, 80, kind === 'turquoise' ? 360 : 280)
      const maxLife = randRange(this.rng, 0.5, 1.0)
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 30,
        life: maxLife,
        maxLife,
        size: randRange(this.rng, 10, 26),
        rgb: this.rng() < 0.35 ? pal.accent : pal.main,
        star: this.rng() < 0.3,
      })
    }
    this.rings.push({ x, y, life: 0.55, maxLife: 0.55, rgb: pal.main })
    this.floaters.push({ x, y: y - 36, text: `+${points}`, life: 1.1, maxLife: 1.1, rgb: pal.label })
  }

  update(dt: number) {
    const drag = Math.exp(-3 * dt)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= dt
      if (p.life <= 0) {
        this.particles.splice(i, 1)
        continue
      }
      p.vx *= drag
      p.vy = p.vy * drag - 20 * dt // floats gently upward like embers
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i]
      f.life -= dt
      if (f.life <= 0) this.floaters.splice(i, 1)
      else f.y -= 46 * dt
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt
      if (this.rings[i].life <= 0) this.rings.splice(i, 1)
    }
    if (!this.reduced) {
      for (const m of this.motes) {
        m.x += m.vx * dt
        m.y += m.vy * dt
        if (m.x < -40) m.x = WORLD_W + 40
        if (m.x > WORLD_W + 40) m.x = -40
        if (m.y < 60) m.y = WORLD_H - 40
      }
    }
  }

  clearTransient() {
    this.particles = []
    this.floaters = []
    this.rings = []
  }
}
