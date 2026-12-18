import { formatTime } from './GameHUD'
import type { HudState } from '../game/types'
import { Button, Overlay, PlayIcon } from './ui'

interface Props {
  hud: HudState
  onResume: () => void
  onRestart: () => void
  onMenu: () => void
  onHelp: () => void
}

export function PauseScreen({ hud, onResume, onRestart, onMenu, onHelp }: Props) {
  return (
    <Overlay label="Game paused">
      <div className="text-center">
        <h2 className="font-display text-4xl font-bold text-cream drop-shadow-[0_0_18px_rgba(179,157,255,0.6)]">Paused</h2>
        <p className="mt-2 text-cream-dim">
          Score <b className="text-cream">{hud.score}</b> · <b className="text-cream">{formatTime(hud.timeLeft)}</b> left
        </p>
        <div className="mt-6 flex flex-col gap-3 short:mt-3 short:gap-2">
          <Button variant="primary" data-autofocus onClick={onResume} className="min-h-14 text-lg short:min-h-12">
            <PlayIcon /> Resume
          </Button>
          <div className="flex flex-col gap-3 short:flex-row short:gap-2">
            <Button onClick={onRestart} className="short:flex-1 short:px-3">
              Restart
            </Button>
            <Button onClick={onHelp} className="short:flex-1 short:px-3">
              How to play
            </Button>
            <Button variant="ghost" onClick={onMenu} className="short:flex-1 short:px-3">
              Main menu
            </Button>
          </div>
        </div>
        <p className="mt-4 text-xs text-cream-dim short:hidden">Press Esc or P to resume</p>
      </div>
    </Overlay>
  )
}
