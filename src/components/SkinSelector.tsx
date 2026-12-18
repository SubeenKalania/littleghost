import { useEffect, useRef } from 'react'
import { frameRect } from '../game/animation'
import type { GameAssets } from '../game/assets'
import { SKINS, type SkinDef } from '../game/skins'
import type { SkinId } from '../game/types'
import { LockIcon } from './ui'

function SkinPreview({ assets, skin, locked }: { assets: GameAssets; skin: SkinDef; locked: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const W = 84
    const H = 70
    c.width = W * dpr
    c.height = H * dpr
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.imageSmoothingQuality = 'high'
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 1.6)
    g.addColorStop(0, `rgba(${skin.glow},0.45)`)
    g.addColorStop(1, `rgba(${skin.glow},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    const sheet = assets.ghost[skin.id]
    const r = frameRect(sheet.def, 3)
    ctx.drawImage(sheet.image, r.sx, r.sy, r.sw, r.sh, 0, 0, W, (W * r.sh) / r.sw)
  }, [assets, skin])
  return <canvas ref={ref} aria-hidden style={{ width: 84, height: 70 }} className={locked ? 'opacity-45 grayscale' : ''} />
}

interface Props {
  assets: GameAssets
  best: number
  unlocked: SkinId[]
  selected: SkinId
  onSelect: (id: SkinId) => void
  /** Skins unlocked by the round that just ended get a "New" tag. */
  fresh?: SkinId[]
}

export function SkinSelector({ assets, best, unlocked, selected, onSelect, fresh = [] }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-bold uppercase tracking-widest text-lav-300">Appearance</legend>
      <div role="radiogroup" aria-label="Ghost appearance" className="grid grid-cols-3 gap-2">
        {SKINS.map((skin) => {
          const isUnlocked = unlocked.includes(skin.id)
          const isSelected = selected === skin.id
          const need = skin.unlockAt
          return (
            <button
              key={skin.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-disabled={!isUnlocked}
              aria-label={isUnlocked ? `${skin.name}. ${skin.blurb}` : `${skin.name}, locked. Reach a best score of ${need} to unlock`}
              onClick={() => isUnlocked && onSelect(skin.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-2xl border px-1.5 pb-2 pt-1.5 text-center transition
                ${isSelected ? 'border-lav-300 bg-lav-400/15 shadow-[0_0_22px_-4px_rgba(179,157,255,0.8)]' : 'border-lav-300/20 bg-night-950/40'}
                ${isUnlocked ? 'hover:border-lav-300/60 hover:bg-lav-400/10 active:scale-[0.97]' : 'cursor-not-allowed'}`}
            >
              <SkinPreview assets={assets} skin={skin} locked={!isUnlocked} />
              <span className="text-sm font-bold leading-tight text-cream">{skin.name}</span>
              <span className="text-[11px] leading-tight text-cream-dim">
                {isUnlocked ? (isSelected ? 'Selected' : 'Unlocked') : `Best ${Math.min(best, need)} / ${need}`}
              </span>
              {!isUnlocked && (
                <span className="absolute right-1.5 top-1.5 rounded-full bg-night-950/80 p-1 text-lav-300">
                  <LockIcon />
                </span>
              )}
              {fresh.includes(skin.id) && (
                <span className="absolute -right-1 -top-2 rounded-full bg-aqua px-2 py-0.5 text-[10px] font-extrabold uppercase text-night-950 shadow-[0_0_14px_rgba(95,240,224,0.8)]">
                  New
                </span>
              )}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
