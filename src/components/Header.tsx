import { assetUrl } from '../game/assets'
import { HelpIcon, SoundOffIcon, SoundOnIcon } from './ui'

interface Props {
  soundOn: boolean
  onToggleSound: () => void
  onHelp: () => void
}

const BTN =
  'inline-flex min-h-10 items-center gap-2 rounded-full border border-lav-300/25 bg-night-800/60 px-3.5 text-sm font-semibold ' +
  'text-cream transition hover:border-lav-300/60 hover:bg-night-700/70 active:scale-95'

export function Header({ soundOn, onToggleSound, onHelp }: Props) {
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 px-3 py-2 sm:px-6 [@media(max-height:480px)]:py-1">
      <div className="flex items-center gap-2.5">
        <img src={assetUrl('ghost/frames/frame_03.png')} alt="" width={44} height={37} draggable={false} className="h-8 w-auto drop-shadow-[0_0_10px_rgba(179,157,255,0.8)]" />
        <h1 className="font-display text-xl font-bold tracking-wide text-cream drop-shadow-[0_0_14px_rgba(179,157,255,0.55)] sm:text-2xl">
          Little Ghost
        </h1>
      </div>
      <nav className="flex items-center gap-2" aria-label="Game options">
        <button type="button" className={BTN} onClick={onHelp} aria-label="How to play">
          <HelpIcon />
          <span className="hidden sm:inline">How to Play</span>
        </button>
        <button
          type="button"
          className={`${BTN} px-3`}
          onClick={onToggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Sound on. Press to mute' : 'Sound off. Press to unmute'}
        >
          {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
        </button>
      </nav>
    </header>
  )
}
