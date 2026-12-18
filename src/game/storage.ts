import { DEFAULT_SKIN, SKINS, skinsUnlockedBy } from './skins'
import type { SaveData, SkinId } from './types'

export const STORAGE_KEY = 'little-ghost:v1'

const validSkin = (v: unknown): v is SkinId => SKINS.some((s) => s.id === v)

export function defaultSave(): SaveData {
  return { version: 1, best: 0, unlocked: ['moonlight'], skin: DEFAULT_SKIN, sound: true }
}

/** Restores progress and repairs anything missing or tampered with. Never throws. */
export function loadSave(storage: Pick<Storage, 'getItem'> | null = safeStorage()): SaveData {
  const base = defaultSave()
  if (!storage) return base
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return base
    const parsed = JSON.parse(raw) as Partial<SaveData>
    const best = typeof parsed.best === 'number' && Number.isFinite(parsed.best) ? Math.max(0, Math.floor(parsed.best)) : 0
    const stored = Array.isArray(parsed.unlocked) ? parsed.unlocked.filter(validSkin) : []
    // a personal best always implies its unlocks, even if the unlocked list was lost
    const unlocked = Array.from(new Set<SkinId>(['moonlight', ...stored, ...skinsUnlockedBy(best)]))
    const skin = validSkin(parsed.skin) && unlocked.includes(parsed.skin) ? parsed.skin : DEFAULT_SKIN
    const sound = typeof parsed.sound === 'boolean' ? parsed.sound : true
    return { version: 1, best, unlocked, skin, sound }
  } catch {
    return base
  }
}

export function writeSave(data: SaveData, storage: Pick<Storage, 'setItem'> | null = safeStorage()): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false // private mode or quota: the game still plays, it just won't remember
  }
}

/** Applies a finished round and returns the new save plus what changed. */
export function applyRound(save: SaveData, score: number): { save: SaveData; newBest: boolean; newlyUnlocked: SkinId[] } {
  const newBest = score > save.best
  const best = Math.max(save.best, score)
  const unlocked = Array.from(new Set<SkinId>([...save.unlocked, ...skinsUnlockedBy(best)]))
  const newlyUnlocked = unlocked.filter((id) => !save.unlocked.includes(id))
  return { save: { ...save, best, unlocked }, newBest, newlyUnlocked }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}
