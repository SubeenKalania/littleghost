export type SkinId = 'moonlight' | 'amethyst' | 'aurora'
export type DiamondKind = 'lavender' | 'turquoise'
export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover'

export interface SheetManifest {
  sheet: string
  frames: string[]
  preview: string
  frameWidth: number
  frameHeight: number
  columns: number
  rows: number
  fps: number
  sequence: number[]
  anchor: { x: number; y: number }
}

export interface Manifest {
  name: string
  background: { path: string; width: number; height: number }
  waterfallPlacement: { x: number; y: number; width: number; height: number }
  walkablePolygon: [number, number][]
  animation: {
    ghost: SheetManifest
    'diamonds/lavender': SheetManifest
    'diamonds/turquoise': SheetManifest
    waterfall: SheetManifest
  }
}

export interface Vec2 {
  x: number
  y: number
}

export interface HudState {
  score: number
  timeLeft: number
}

export interface GameResult {
  score: number
  lavender: number
  turquoise: number
}

export interface SaveData {
  version: 1
  best: number
  unlocked: SkinId[]
  skin: SkinId
  sound: boolean
}
