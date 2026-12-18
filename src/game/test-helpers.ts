import manifest from '../../public/assets/little-ghost/manifest.json'
import type { Manifest } from './types'
import { OBSTACLES } from './obstacles'
import { mulberry32 } from './geometry'
import { GameSimulation, type SimHooks } from './sim'
import { World } from './world'

export const MANIFEST = manifest as unknown as Manifest

export function makeWorld() {
  return new World(MANIFEST.walkablePolygon, OBSTACLES)
}

export function makeSim(seed = 1, hooks: SimHooks = {}) {
  const a = MANIFEST.animation
  return new GameSimulation(makeWorld(), { lavender: a['diamonds/lavender'], turquoise: a['diamonds/turquoise'] }, hooks, mulberry32(seed))
}
