import { frameAtTime, frameRect } from './animation'
import type { GameAssets, SpriteSheet } from './assets'
import { GHOST, WORLD_H, WORLD_W } from './constants'
import type { Effects } from './effects'
import { clamp, easeOutBack } from './geometry'
import { getSkin } from './skins'
import type { Diamond, GameSimulation } from './sim'
import type { SkinId } from './types'

export interface DrawOptions {
  skin: SkinId
  reducedMotion: boolean
  debug: boolean
}

const KIND_GLOW = { lavender: '190,160,255', turquoise: '90,240,224' } as const

/** Warm and magical light sources already painted into the map. Added as faint, flickering glows. */
const MAP_LIGHTS: { x: number; y: number; r: number; rgb: string; a: number }[] = [
  { x: 1318, y: 447, r: 85, rgb: '255,205,120', a: 0.26 },
  { x: 1560, y: 534, r: 85, rgb: '255,205,120', a: 0.26 },
  { x: 343, y: 322, r: 70, rgb: '255,205,120', a: 0.22 },
  { x: 241, y: 390, r: 70, rgb: '255,205,120', a: 0.22 },
  { x: 232, y: 585, r: 120, rgb: '200,150,255', a: 0.22 },
  { x: 1508, y: 636, r: 90, rgb: '200,150,255', a: 0.2 },
]

const glowCache = new Map<string, HTMLCanvasElement>()

/** A soft radial dot, cached per colour, drawn additively for every glow in the game. */
function glowSprite(rgb: string): HTMLCanvasElement {
  let c = glowCache.get(rgb)
  if (c) return c
  c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, `rgba(${rgb},1)`)
  grad.addColorStop(0.25, `rgba(${rgb},0.55)`)
  grad.addColorStop(0.6, `rgba(${rgb},0.12)`)
  grad.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  glowCache.set(rgb, c)
  return c
}

export class Renderer {
  private ctx: CanvasRenderingContext2D
  private scale = 1
  private vignette: HTMLCanvasElement | null = null

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly assets: GameAssets,
  ) {
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('This browser does not support HTML5 canvas 2D.')
    this.ctx = ctx
  }

  /** Match the backing store to the CSS size and device pixel ratio so art stays crisp on high-DPI screens. */
  resize(cssWidth: number, cssHeight: number, dpr: number) {
    // 2x is already sharp on phones; going higher costs fill rate and battery for no visible gain
    const ratio = clamp(dpr, 1, 2)
    this.canvas.width = Math.max(1, Math.round(cssWidth * ratio))
    this.canvas.height = Math.max(1, Math.round(cssHeight * ratio))
    this.scale = this.canvas.width / WORLD_W
    this.buildVignette()
  }

  private buildVignette() {
    const { width: w, height: h } = this.canvas
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(w / 2, h * 0.52, h * 0.3, w / 2, h * 0.52, Math.hypot(w, h) * 0.56)
    grad.addColorStop(0, 'rgba(8,10,40,0)')
    grad.addColorStop(1, 'rgba(6,8,34,0.5)')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    this.vignette = c
  }

  draw(sim: GameSimulation, fx: Effects, opts: DrawOptions) {
    const { ctx, assets } = this
    const t = sim.clock
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'

    // 1. map
    ctx.drawImage(assets.background, 0, 0, WORLD_W, WORLD_H)

    // 2. waterfall, drawn at the manifest placement and never baked into the map
    this.drawWaterfall(t)

    // 3. painted light sources
    this.drawMapLights(t, opts.reducedMotion)

    // 4. ground effects: gem pools of light, ghost shadow
    for (const d of sim.diamonds) this.drawDiamondGround(d, t)
    this.drawShadow(sim, opts.reducedMotion)

    // 5. diamonds, then ghost on top
    for (const d of sim.diamonds) this.drawDiamond(d, t)
    this.drawGhost(sim, opts)

    // 6. pickup effects
    this.drawEffects(fx)

    // 7. atmosphere: moonlight, floating motes, vignette
    this.drawAtmosphere(fx, t)

    if (opts.debug) this.drawDebug(sim)
  }

  private drawSprite(sheet: SpriteSheet, frame: number, cx: number, cy: number, width: number, flip = 1) {
    const { def, image } = sheet
    const r = frameRect(def, frame)
    const h = (width * def.frameHeight) / def.frameWidth
    const { ctx } = this
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(flip, 1)
    ctx.drawImage(image, r.sx, r.sy, r.sw, r.sh, -width * def.anchor.x, -h * def.anchor.y, width, h)
    ctx.restore()
  }

  private glow(rgb: string, x: number, y: number, diameter: number, alpha: number) {
    const { ctx } = this
    ctx.globalAlpha = clamp(alpha, 0, 1)
    ctx.drawImage(glowSprite(rgb), x - diameter / 2, y - diameter / 2, diameter, diameter)
    ctx.globalAlpha = 1
  }

  private drawWaterfall(t: number) {
    const { ctx, assets } = this
    const p = assets.manifest.waterfallPlacement
    const def = assets.waterfall.def
    const r = frameRect(def, frameAtTime(def, t))
    ctx.drawImage(assets.waterfall.image, r.sx, r.sy, r.sw, r.sh, p.x, p.y, p.width, p.height)
    // faint mist where the water meets the river
    ctx.globalCompositeOperation = 'lighter'
    this.glow('120,245,235', p.x + p.width * 0.52, p.y + p.height * 0.93, 190, 0.28 + 0.06 * Math.sin(t * 2.4))
    ctx.globalCompositeOperation = 'source-over'
  }

  private drawMapLights(t: number, reduced: boolean) {
    const { ctx } = this
    ctx.globalCompositeOperation = 'lighter'
    MAP_LIGHTS.forEach((l, i) => {
      const flicker = reduced ? 0 : Math.sin(t * 3.1 + i * 1.7) * 0.5 + Math.sin(t * 7.3 + i) * 0.5
      this.glow(l.rgb, l.x, l.y, l.r * 2, l.a * (0.85 + 0.15 * flicker))
    })
    ctx.globalCompositeOperation = 'source-over'
  }

  private diamondBob(d: Diamond, t: number) {
    return Math.sin(t * 2.2 + d.bobPhase) * 5
  }

  private drawDiamondGround(d: Diamond, t: number) {
    const { ctx } = this
    const s = easeOutBack(d.age / 0.45)
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.2 + d.bobPhase)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.translate(d.x, d.y + d.size * 0.4)
    ctx.scale(1, 0.34)
    this.glow(KIND_GLOW[d.kind], 0, 0, d.size * 1.7 * s, 0.5 * pulse)
    ctx.restore()
  }

  private drawDiamond(d: Diamond, t: number) {
    const sheet = d.kind === 'lavender' ? this.assets.lavender : this.assets.turquoise
    const s = Math.max(0.001, easeOutBack(d.age / 0.45))
    const bob = this.diamondBob(d, t)
    const { ctx } = this
    ctx.globalCompositeOperation = 'lighter'
    this.glow(KIND_GLOW[d.kind], d.x, d.y + bob, d.size * 1.9 * s, 0.34 + 0.1 * Math.sin(t * 3 + d.bobPhase))
    ctx.globalCompositeOperation = 'source-over'
    this.drawSprite(sheet, d.anim.frame, d.x, d.y + bob, d.size * s)
  }

  private drawShadow(sim: GameSimulation, reduced: boolean) {
    const g = sim.ghost
    const { ctx } = this
    const lift = reduced ? 0 : Math.sin(sim.clock * Math.PI * 2 * GHOST.bobHz) // -1 low, 1 high
    const w = 62 * (1 - 0.1 * lift)
    ctx.save()
    ctx.translate(g.x, g.y + GHOST.shadowOffset)
    ctx.scale(1, 0.26)
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, w)
    grad.addColorStop(0, `rgba(4,3,24,${0.5 - 0.07 * lift})`)
    grad.addColorStop(1, 'rgba(4,3,24,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(0, 0, w, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawGhost(sim: GameSimulation, opts: DrawOptions) {
    const g = sim.ghost
    const { ctx, assets } = this
    const skin = getSkin(opts.skin)
    const bob = opts.reducedMotion ? 0 : Math.sin(sim.clock * Math.PI * 2 * GHOST.bobHz) * GHOST.bobAmp
    const pop = 1 + 0.16 * g.pulse * g.pulse
    const lean = clamp(g.vx / GHOST.maxSpeed, -1, 1) * 0.1

    // lantern glow in the skin colour
    ctx.globalCompositeOperation = 'lighter'
    this.glow(skin.glow, g.x, g.y + bob, 250, 0.3 + 0.05 * Math.sin(sim.clock * 2.6))
    ctx.globalCompositeOperation = 'source-over'

    const sheet = assets.ghost[opts.skin]
    const frame = frameAtTime(sheet.def, sim.clock)
    ctx.save()
    ctx.translate(g.x, g.y + bob)
    ctx.rotate(lean)
    ctx.scale(pop, pop)
    this.drawSprite(sheet, frame, -GHOST.bodyOffsetX * g.facing, 0, GHOST.drawWidth, g.facing)
    ctx.restore()
  }

  private drawEffects(fx: Effects) {
    const { ctx } = this
    for (const r of fx.rings) {
      const k = 1 - r.life / r.maxLife
      ctx.save()
      ctx.translate(r.x, r.y)
      ctx.scale(1, 0.62)
      ctx.strokeStyle = `rgba(${r.rgb},${0.7 * (1 - k)})`
      ctx.lineWidth = 5 * (1 - k) + 1
      ctx.beginPath()
      ctx.arc(0, 0, 20 + 80 * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    ctx.globalCompositeOperation = 'lighter'
    for (const p of fx.particles) {
      const k = p.life / p.maxLife
      if (p.star) {
        this.star(p.x, p.y, p.size * 0.55 * (0.4 + k), `rgba(${p.rgb},${k})`)
      } else {
        this.glow(p.rgb, p.x, p.y, p.size * (0.5 + k), k)
      }
    }
    ctx.globalCompositeOperation = 'source-over'

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const f of fx.floaters) {
      const age = 1 - f.life / f.maxLife
      const s = easeOutBack(Math.min(1, age * 5))
      const alpha = f.life < 0.35 ? f.life / 0.35 : 1
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.scale(s, s)
      ctx.globalAlpha = alpha
      ctx.font = '800 40px ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 7
      ctx.strokeStyle = 'rgba(12,10,52,0.85)'
      ctx.strokeText(f.text, 0, 0)
      ctx.shadowColor = `rgba(${f.rgb},0.95)`
      ctx.shadowBlur = 14
      ctx.fillStyle = '#fff8e6'
      ctx.fillText(f.text, 0, 0)
      ctx.restore()
    }
  }

  private star(x: number, y: number, r: number, fill: string) {
    const { ctx } = this
    ctx.fillStyle = fill
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.28
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2
      const px = x + Math.cos(a) * rad
      const py = y + Math.sin(a) * rad
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  }

  private drawAtmosphere(fx: Effects, t: number) {
    const { ctx } = this
    ctx.globalCompositeOperation = 'lighter'
    // moonlight spilling from the top of the map
    this.glow('190,170,255', 872, 60, 760, 0.2)
    for (const m of fx.motes) {
      const twinkle = fx.reduced ? 0.7 : 0.45 + 0.55 * Math.sin(t * m.speed * 2 + m.phase)
      this.glow(m.rgb, m.x, m.y, m.size, clamp(twinkle, 0, 1) * 0.75)
    }
    ctx.globalCompositeOperation = 'source-over'
    if (this.vignette) {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(this.vignette, 0, 0)
      ctx.restore()
    }
  }

  private drawDebug(sim: GameSimulation) {
    const { ctx } = this
    const w = sim.world
    ctx.save()
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255,255,0,0.9)'
    ctx.beginPath()
    w.polygon.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.closePath()
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,60,90,0.95)'
    for (const o of w.obstacles) {
      ctx.beginPath()
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(80,255,160,0.95)'
    ctx.beginPath()
    ctx.arc(sim.ghost.x, sim.ghost.y, GHOST.hitRadius, 0, Math.PI * 2)
    ctx.stroke()
    for (const d of sim.diamonds) {
      ctx.beginPath()
      ctx.arc(d.x, d.y, sim.diamondRadius(d), 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }
}
