import { useEffect, useState } from 'react'
import type { GameAssets } from '../game/assets'
import { getSkin } from '../game/skins'
import type { GameResult, SkinId } from '../game/types'
import { SkinSelector } from './SkinSelector'
import { Button, CrownIcon, GemIcon, Overlay } from './ui'

export interface RoundSummary extends GameResult {
  best: number
  newBest: boolean
  newlyUnlocked: SkinId[]
}

interface Props {
  assets: GameAssets
  summary: RoundSummary
  unlocked: SkinId[]
  skin: SkinId
  reducedMotion: boolean
  onSelectSkin: (id: SkinId) => void
  onPlayAgain: () => void
  onMenu: () => void
}

/** Counts up to the final score for a bit of ceremony, or jumps straight there when motion is reduced. */
function useCountUp(target: number, reduced: boolean) {
  const [value, setValue] = useState(reduced ? target : 0)
  useEffect(() => {
    if (reduced || target === 0) {
      setValue(target)
      return
    }
    let raf = 0
    const start = performance.now()
    const duration = Math.min(1400, 350 + target * 25)
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, reduced])
  return value
}

export function GameOver({ assets, summary, unlocked, skin, reducedMotion, onSelectSkin, onPlayAgain, onMenu }: Props) {
  const shown = useCountUp(summary.score, reducedMotion)
  const names = summary.newlyUnlocked.map((id) => getSkin(id).name)

  return (
    <Overlay label="Time is up. Game over" wide>
      <div className="grid gap-5 md:grid-cols-[1fr_1.05fr] md:gap-8 short:grid-cols-2 short:gap-4">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold text-cream drop-shadow-[0_0_18px_rgba(179,157,255,0.6)] sm:text-4xl short:text-2xl">Time's up!</h2>
          <div className="mt-3 text-xs font-bold uppercase tracking-widest text-lav-300">Your score</div>
          <div className="text-7xl short:text-6xl font-extrabold tabular-nums leading-none text-cream drop-shadow-[0_0_26px_rgba(179,157,255,0.65)] sm:text-8xl" aria-label={`Score ${summary.score}`}>
            {shown}
          </div>
          {summary.newBest ? (
            <div className="mx-auto mt-3 inline-flex animate-pop items-center gap-2 rounded-full bg-gradient-to-r from-ember to-rose px-4 py-1.5 text-sm font-extrabold text-night-950 shadow-[0_0_24px_-2px_rgba(255,160,120,0.7)]">
              <CrownIcon /> New personal best!
            </div>
          ) : (
            <div className="mt-3 text-sm text-cream-dim">
              Personal best <b className="text-cream">{summary.best}</b>
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-lav-300/20 bg-night-950/40 py-2">
              <GemIcon kind="lavender" className="h-8 w-8" />
              <span className="text-2xl font-extrabold tabular-nums">× {summary.lavender}</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-aqua/25 bg-night-950/40 py-2">
              <GemIcon kind="turquoise" className="h-8 w-8" />
              <span className="text-2xl font-extrabold tabular-nums">× {summary.turquoise}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 short:gap-2.5">
          {names.length > 0 && (
            <p role="status" className="rounded-2xl border border-aqua/40 bg-aqua/10 px-4 py-2.5 text-center text-sm font-semibold text-cream">
              ✨ {names.join(' and ')} unlocked! Pick it below.
            </p>
          )}
          <SkinSelector assets={assets} best={summary.best} unlocked={unlocked} selected={skin} onSelect={onSelectSkin} fresh={summary.newlyUnlocked} />
          <Button variant="primary" data-autofocus onClick={onPlayAgain} className="min-h-14 text-lg short:min-h-12">
            Play again
          </Button>
          <Button variant="ghost" onClick={onMenu}>
            Main menu
          </Button>
        </div>
      </div>
    </Overlay>
  )
}
