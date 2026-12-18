import type { GamePhase, HudState } from '../game/types'
import { GAME_DURATION } from '../game/constants'
import { ClockIcon, CrownIcon, GemIcon, PauseIcon } from './ui'

interface Props {
  hud: HudState
  best: number
  phase: GamePhase
  onPause: () => void
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const CHIP =
  'flex items-center gap-1.5 rounded-2xl border border-lav-300/25 bg-night-950/65 px-2.5 py-1 backdrop-blur-md ' +
  '@2xl:gap-2 @2xl:px-3.5 @2xl:py-1.5'

/** Score, countdown, personal best and pause. Sits over the top of the map and scales with the stage. */
export function GameHUD({ hud, best, phase, onPause }: Props) {
  const low = hud.timeLeft <= 10
  const critical = hud.timeLeft <= 5
  const pct = Math.max(0, Math.min(1, hud.timeLeft / GAME_DURATION)) * 100
  const liveBest = Math.max(best, hud.score)
  const barColor = critical ? 'bg-rose' : low ? 'bg-ember' : 'bg-lav-400'

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-1.5 p-1.5 text-cream @2xl:gap-3 @2xl:p-3">
      <div className={`${CHIP} min-w-0`} aria-label={`Score ${hud.score}`}>
        <GemIcon kind="lavender" className="h-5 w-5 @2xl:h-7 @2xl:w-7" />
        <div className="leading-none">
          <div className="hidden text-[10px] font-bold uppercase tracking-widest text-lav-300 @md:block">Score</div>
          <div key={hud.score} className="animate-pop text-lg font-extrabold tabular-nums @2xl:text-3xl">
            {hud.score}
          </div>
        </div>
      </div>

      <div
        className={`${CHIP} min-w-[5.5rem] flex-col items-stretch !gap-1 @2xl:min-w-[9rem] ${critical ? 'animate-urgent border-rose/60' : low ? 'border-ember/60' : ''}`}
        role="timer"
        aria-label={`${Math.ceil(hud.timeLeft)} seconds left`}
      >
        <div className="flex items-center justify-center gap-1.5 leading-none">
          <span className={critical ? 'text-rose' : low ? 'text-ember' : 'text-lav-300'}>
            <ClockIcon />
          </span>
          <span className="text-lg font-extrabold tabular-nums @2xl:text-3xl">{formatTime(hud.timeLeft)}</span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-white/10 @2xl:h-1.5">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%`, transition: 'width 0.12s linear' }} />
        </div>
      </div>

      <div className="pointer-events-auto flex items-start gap-1.5 @2xl:gap-2">
        <div className={`${CHIP} pointer-events-none`} aria-label={`Personal best ${liveBest}`}>
          <span className="text-ember">
            <CrownIcon />
          </span>
          <div className="leading-none">
            <div className="hidden text-[10px] font-bold uppercase tracking-widest text-lav-300 @md:block">Best</div>
            <div className="text-lg font-extrabold tabular-nums @2xl:text-3xl">{liveBest}</div>
          </div>
        </div>
        <button
          type="button"
          data-no-restore
          onClick={onPause}
          disabled={phase !== 'playing'}
          aria-label="Pause game"
          title="Pause (P or Esc)"
          className="grid h-9 w-9 place-items-center rounded-2xl border border-lav-300/25 bg-night-950/65 text-cream backdrop-blur-md
            transition hover:border-lav-300/60 hover:bg-night-800/80 active:scale-95 disabled:opacity-40 @2xl:h-12 @2xl:w-12"
        >
          <PauseIcon />
        </button>
      </div>
    </div>
  )
}
