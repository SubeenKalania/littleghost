import { ASSET_ROOT } from './constants'
import { SKINS } from './skins'
import type { Manifest, SheetManifest, SkinId } from './types'

/** Anything drawImage accepts that also has known dimensions. */
export type Drawable = HTMLImageElement | HTMLCanvasElement

export interface SpriteSheet {
  image: Drawable
  def: SheetManifest
}

export interface GameAssets {
  manifest: Manifest
  background: HTMLImageElement
  /** One baked sheet per appearance, all built from the supplied ghost spritesheet. */
  ghost: Record<SkinId, SpriteSheet>
  lavender: SpriteSheet
  turquoise: SpriteSheet
  waterfall: SpriteSheet
}

export interface AssetFailure {
  path: string
  url: string
  reason: string
}

export class AssetLoadError extends Error {
  failures: AssetFailure[]
  constructor(failures: AssetFailure[]) {
    super(
      `Could not load ${failures.length} game asset${failures.length === 1 ? '' : 's'}:\n` +
        failures.map((f) => `• ${f.path} (${f.reason})`).join('\n'),
    )
    this.name = 'AssetLoadError'
    this.failures = failures
  }
}

export const assetUrl = (path: string) => `${ASSET_ROOT}${path}`

function loadImage(path: string): Promise<HTMLImageElement> {
  const url = assetUrl(path)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () =>
      reject({ path, url, reason: 'the file is missing or is not a valid image. Check public/assets/little-ghost/' } satisfies AssetFailure)
    img.src = url
  })
}

async function loadManifest(): Promise<Manifest> {
  const url = assetUrl('manifest.json')
  let res: Response
  try {
    res = await fetch(url)
  } catch {
    throw new AssetLoadError([{ path: 'manifest.json', url, reason: 'network request failed' }])
  }
  if (!res.ok) {
    throw new AssetLoadError([{ path: 'manifest.json', url, reason: `HTTP ${res.status}. Copy the asset pack into public/assets/little-ghost/` }])
  }
  try {
    return (await res.json()) as Manifest
  } catch {
    throw new AssetLoadError([{ path: 'manifest.json', url, reason: 'the file is not valid JSON' }])
  }
}

function checkSheet(name: string, img: HTMLImageElement, def: SheetManifest, failures: AssetFailure[]) {
  const w = def.frameWidth * def.columns
  const h = def.frameHeight * def.rows
  if (img.naturalWidth !== w || img.naturalHeight !== h) {
    failures.push({
      path: def.sheet,
      url: assetUrl(def.sheet),
      reason: `${name} sheet is ${img.naturalWidth}x${img.naturalHeight} but manifest.json expects ${w}x${h}`,
    })
  }
}

/** Multiply-tints a spritesheet while keeping its alpha and shading, so the art stays consistent across skins. */
export function bakeTintedSheet(src: HTMLImageElement, tint: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = src.naturalWidth
  c.height = src.naturalHeight
  const ctx = c.getContext('2d')!
  ctx.drawImage(src, 0, 0)
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, c.width, c.height)
  // multiply paints over transparent pixels too, so restore the original silhouette
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(src, 0, 0)
  return c
}

export async function loadAssets(onProgress?: (done: number, total: number, label: string) => void): Promise<GameAssets> {
  const manifest = await loadManifest()
  const anim = manifest.animation

  const wanted = [
    { key: 'background', path: manifest.background.path, label: 'enchanted forest' },
    { key: 'ghost', path: anim.ghost.sheet, label: 'little ghost' },
    { key: 'lavender', path: anim['diamonds/lavender'].sheet, label: 'lavender diamonds' },
    { key: 'turquoise', path: anim['diamonds/turquoise'].sheet, label: 'turquoise diamonds' },
    { key: 'waterfall', path: anim.waterfall.sheet, label: 'waterfall' },
  ] as const

  const total = wanted.length
  let done = 0
  onProgress?.(0, total, 'Opening the forest')

  const results = await Promise.allSettled(
    wanted.map((w) =>
      loadImage(w.path).then((img) => {
        done += 1
        onProgress?.(done, total, w.label)
        return img
      }),
    ),
  )

  const failures: AssetFailure[] = []
  results.forEach((r) => {
    if (r.status === 'rejected') failures.push(r.reason as AssetFailure)
  })
  if (failures.length) throw new AssetLoadError(failures)

  const [bg, ghost, lav, turq, fall] = results.map((r) => (r as PromiseFulfilledResult<HTMLImageElement>).value)

  if (bg.naturalWidth !== manifest.background.width || bg.naturalHeight !== manifest.background.height) {
    failures.push({
      path: manifest.background.path,
      url: assetUrl(manifest.background.path),
      reason: `map is ${bg.naturalWidth}x${bg.naturalHeight} but manifest.json expects ${manifest.background.width}x${manifest.background.height}`,
    })
  }
  checkSheet('ghost', ghost, anim.ghost, failures)
  checkSheet('lavender diamond', lav, anim['diamonds/lavender'], failures)
  checkSheet('turquoise diamond', turq, anim['diamonds/turquoise'], failures)
  checkSheet('waterfall', fall, anim.waterfall, failures)
  if (failures.length) throw new AssetLoadError(failures)

  const ghostSheets = {} as Record<SkinId, SpriteSheet>
  for (const skin of SKINS) {
    ghostSheets[skin.id] = { image: skin.tint ? bakeTintedSheet(ghost, skin.tint) : ghost, def: anim.ghost }
  }

  return {
    manifest,
    background: bg,
    ghost: ghostSheets,
    lavender: { image: lav, def: anim['diamonds/lavender'] },
    turquoise: { image: turq, def: anim['diamonds/turquoise'] },
    waterfall: { image: fall, def: anim.waterfall },
  }
}
