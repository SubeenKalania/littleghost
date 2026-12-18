import type { DiamondKind } from './types'

type AudioCtor = typeof AudioContext

/**
 * Tiny original synth: sine and triangle voices through a soft echo. No audio files involved.
 */
export class SoundManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  enabled = true

  /** Must be called from a user gesture (click or key) to satisfy autoplay rules. */
  unlock() {
    if (!this.enabled) return
    if (!this.ctx) {
      const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
      if (!Ctor) return
      this.ctx = new Ctor()
      const master = this.ctx.createGain()
      master.gain.value = 0.22
      const delay = this.ctx.createDelay(0.5)
      delay.delayTime.value = 0.13
      const feedback = this.ctx.createGain()
      feedback.gain.value = 0.32
      const wet = this.ctx.createGain()
      wet.gain.value = 0.35
      master.connect(this.ctx.destination)
      master.connect(delay)
      delay.connect(feedback)
      feedback.connect(delay)
      delay.connect(wet)
      wet.connect(this.ctx.destination)
      this.master = master
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  private note(freq: number, start: number, length: number, volume: number, type: OscillatorType = 'sine') {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime + start
    const osc = this.ctx.createOscillator()
    const overtone = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    overtone.type = 'sine'
    osc.frequency.value = freq
    overtone.frequency.value = freq * 2.01
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    const over = this.ctx.createGain()
    over.gain.value = 0.25
    osc.connect(gain)
    overtone.connect(over)
    over.connect(gain)
    gain.connect(this.master)
    osc.start(t)
    overtone.start(t)
    osc.stop(t + length + 0.05)
    overtone.stop(t + length + 0.05)
  }

  private get ready() {
    return this.enabled && !!this.ctx && this.ctx.state === 'running'
  }

  collect(kind: DiamondKind) {
    if (!this.ready) return
    if (kind === 'turquoise') {
      // brighter three note run for the rare gem
      this.note(1046.5, 0, 0.5, 0.5)
      this.note(1318.5, 0.07, 0.5, 0.45)
      this.note(1568, 0.14, 0.7, 0.45)
    } else {
      const pool = [659.25, 783.99, 880, 987.77]
      this.note(pool[Math.floor(Math.random() * pool.length)], 0, 0.45, 0.5)
      this.note(1318.5, 0.06, 0.4, 0.2)
    }
  }

  start() {
    if (!this.ready) return
    this.note(523.25, 0, 0.35, 0.35, 'triangle')
    this.note(783.99, 0.09, 0.5, 0.35, 'triangle')
  }

  gameOver() {
    if (!this.ready) return
    ;[784, 659.25, 587.33, 523.25].forEach((f, i) => this.note(f, i * 0.16, 0.7, 0.4, 'triangle'))
  }

  unlockJingle() {
    if (!this.ready) return
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.note(f, 0.7 + i * 0.1, 0.6, 0.35))
  }
}
