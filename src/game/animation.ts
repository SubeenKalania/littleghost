import type { SheetManifest } from './types'

export interface FrameRect {
  sx: number
  sy: number
  sw: number
  sh: number
}

/** Source rectangle of a frame inside its spritesheet (row-major, no spacing). */
export function frameRect(def: SheetManifest, frame: number): FrameRect {
  const col = frame % def.columns
  const row = Math.floor(frame / def.columns)
  return { sx: col * def.frameWidth, sy: row * def.frameHeight, sw: def.frameWidth, sh: def.frameHeight }
}

/**
 * Plays a manifest sequence at the manifest frame rate. Each instance owns its clock, so
 * collectibles can start at different phases and never pulse in lockstep.
 */
export class AnimationController {
  private time: number

  constructor(
    private readonly def: SheetManifest,
    phase = 0,
  ) {
    this.time = phase
  }

  update(dt: number) {
    this.time += dt
  }

  /** Index into the spritesheet for the current step of the sequence. */
  get frame(): number {
    const seq = this.def.sequence
    const step = Math.floor(this.time * this.def.fps)
    return seq[((step % seq.length) + seq.length) % seq.length]
  }

  get rect(): FrameRect {
    return frameRect(this.def, this.frame)
  }
}

/** Stateless variant for animations that simply follow the global clock (ghost, waterfall). */
export function frameAtTime(def: SheetManifest, time: number): number {
  const seq = def.sequence
  const step = Math.floor(time * def.fps)
  return seq[((step % seq.length) + seq.length) % seq.length]
}
