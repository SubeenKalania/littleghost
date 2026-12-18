import type { GameAssets } from './assets'
import { SoundManager } from './audio'
import { Effects } from './effects'
import { InputController } from './input'
import { Renderer } from './render'
import { GameSimulation } from './sim'
import { World } from './world'
import { OBSTACLES } from './obstacles'
import type { GamePhase, GameResult, HudState, SkinId } from './types'

export interface EngineCallbacks {
  onHud: (hud: HudState) => void
  onPhase: (phase: GamePhase) => void
  onGameOver: (result: GameResult) => void
}

export interface EngineOptions {
  skin: SkinId
  sound: boolean
  reducedMotion: boolean
  debug?: boolean
}

/**
 * Glue between the simulation, renderer, input and audio. Owns the requestAnimationFrame loop,
 * and tears everything down in dispose() so React strict mode never leaves duplicate loops or listeners.
 */
export class GameEngine {
  readonly input = new InputController()
  readonly sound = new SoundManager()
  readonly sim: GameSimulation
  private readonly fx: Effects
  private readonly renderer: Renderer
  private raf = 0
  private last = 0
  private running = false
  private lastHudKey = ''
  private skin: SkinId
  private reducedMotion: boolean
  private debug: boolean

  constructor(
    canvas: HTMLCanvasElement,
    assets: GameAssets,
    private readonly cb: EngineCallbacks,
    opts: EngineOptions,
  ) {
    this.skin = opts.skin
    this.reducedMotion = opts.reducedMotion
    this.debug = !!opts.debug
    this.sound.enabled = opts.sound
    this.fx = new Effects(Math.random, opts.reducedMotion)
    this.renderer = new Renderer(canvas, assets)
    const anim = assets.manifest.animation
    const world = new World(assets.manifest.walkablePolygon, OBSTACLES)
    this.sim = new GameSimulation(
      world,
      { lavender: anim['diamonds/lavender'], turquoise: anim['diamonds/turquoise'] },
      {
        onCollect: (d, points) => {
          this.fx.burst(d.x, d.y, d.kind, points)
          this.sound.collect(d.kind)
        },
        onGameOver: (result) => {
          this.input.reset()
          this.input.captureKeys = false
          this.sound.gameOver()
          this.cb.onPhase('gameover')
          this.cb.onGameOver(result)
        },
      },
    )
  }

  get phase(): GamePhase {
    return this.sim.phase
  }

  start() {
    if (this.running) return
    this.running = true
    this.input.attach()
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.input.detach()
  }

  resize(cssWidth: number, cssHeight: number, dpr: number) {
    this.renderer.resize(cssWidth, cssHeight, dpr)
    this.renderer.draw(this.sim, this.fx, this.drawOptions())
  }

  private drawOptions() {
    return { skin: this.skin, reducedMotion: this.reducedMotion, debug: this.debug }
  }

  private frame = (now: number) => {
    if (!this.running) return
    const dt = Math.max(0, (now - this.last) / 1000)
    this.last = now

    this.sim.update(dt, this.input.vector())
    if (this.sim.phase !== 'paused') this.fx.update(Math.min(dt, 0.05))
    this.renderer.draw(this.sim, this.fx, this.drawOptions())
    this.emitHud()
    this.raf = requestAnimationFrame(this.frame)
  }

  /** Only notifies React when something visible changed (score, or the time at 0.1 s resolution). */
  private emitHud() {
    const { score, timeLeft } = this.sim
    const key = `${score}|${Math.ceil(timeLeft * 10)}`
    if (key !== this.lastHudKey) {
      this.lastHudKey = key
      this.cb.onHud({ score, timeLeft })
    }
  }

  newGame() {
    this.fx.clearTransient()
    this.input.reset()
    this.input.captureKeys = true
    this.sound.unlock()
    this.sim.start()
    this.sound.start()
    this.cb.onPhase('playing')
    this.emitHud()
  }

  pause() {
    if (this.sim.phase !== 'playing') return
    this.sim.pause()
    this.input.reset()
    this.input.captureKeys = false
    this.cb.onPhase('paused')
  }

  resume() {
    if (this.sim.phase !== 'paused') return
    this.sound.unlock()
    this.sim.resume()
    this.input.captureKeys = true
    this.last = performance.now()
    this.cb.onPhase('playing')
  }

  toMenu() {
    this.fx.clearTransient()
    this.input.reset()
    this.input.captureKeys = false
    this.sim.toMenu()
    this.cb.onPhase('menu')
    this.emitHud()
  }

  setSkin(skin: SkinId) {
    this.skin = skin
  }

  setSound(on: boolean) {
    this.sound.enabled = on
  }

  setReducedMotion(on: boolean) {
    this.reducedMotion = on
    this.fx.reduced = on
  }
}
