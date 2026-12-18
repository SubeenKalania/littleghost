import type { SkinId } from './types'

export interface SkinDef {
  id: SkinId
  name: string
  blurb: string
  /** Best score needed to unlock. */
  unlockAt: number
  /** Multiply tint baked into the supplied ghost frames. null keeps the original art untouched. */
  tint: string | null
  /** Glow colour as an "r,g,b" string. */
  glow: string
  swatch: string
}

export const SKINS: readonly SkinDef[] = [
  { id: 'moonlight', name: 'Moonlight', blurb: 'The classic pale ghost', unlockAt: 0, tint: null, glow: '205,190,255', swatch: '#e6dcff' },
  { id: 'amethyst', name: 'Amethyst', blurb: 'Deep violet glow', unlockAt: 15, tint: '#a35cff', glow: '170,100,255', swatch: '#a35cff' },
  { id: 'aurora', name: 'Aurora', blurb: 'Shimmering northern cyan', unlockAt: 30, tint: '#4fe8e0', glow: '90,240,230', swatch: '#4fe8e0' },
]

export const DEFAULT_SKIN: SkinId = 'moonlight'

export function getSkin(id: SkinId): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0]
}

export function isUnlockedAtBest(id: SkinId, best: number): boolean {
  return best >= getSkin(id).unlockAt
}

/** Every skin a given personal best has earned. */
export function skinsUnlockedBy(best: number): SkinId[] {
  return SKINS.filter((s) => best >= s.unlockAt).map((s) => s.id)
}
