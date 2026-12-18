import type { GameAssets } from '../game/assets'
import { assetUrl } from '../game/assets'
import { GAME_DURATION } from '../game/constants'
import type { SkinId } from '../game/types'
import { SkinSelector } from './SkinSelector'
import { Button, GemIcon, Overlay, PlayIcon } from './ui'

interface Props {
  assets: GameAssets
  best: number
  unlocked: SkinId[]
  skin: SkinId
  onSelectSkin: (id: SkinId) => void
  onPlay: () => void
  onHelp: () => void
}

export function StartScreen({ assets, best, unlocked, skin, onSelectSkin, onPlay, onHelp }: Props) {
  return (
    <Overlay label="Little Ghost. Start screen" wide>
      <div className="grid items-center gap-5 md:grid-cols-[1.05fr_1fr] md:gap-8 short:grid-cols-2 short:gap-4">
        <div className="flex flex-col items-center text-center md:items-start md:text-left">
          <div className="relative grid h-28 w-40 place-items-center sm:h-36 sm:w-48 short:h-20 short:w-28">
            <div aria-hidden className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,rgba(179,157,255,0.4),transparent)]" />
            <img
              src={assetUrl('ghost/loop.webp')}
              alt=""
              width={150}
              height={125}
              draggable={false}
              className="relative h-24 w-auto animate-float sm:h-32 short:h-16"
            />
          </div>
          <h2 className="mt-1 font-display text-4xl font-bold leading-none tracking-wide text-cream drop-shadow-[0_0_20px_rgba(179,157,255,0.6)] sm:text-5xl short:text-3xl">
            Little Ghost
          </h2>
          <p className="mt-3 max-w-sm text-balance text-sm leading-relaxed text-cream-dim sm:text-base short:hidden">
            Float through the enchanted forest and gather every glowing diamond before the moon runs out of time.
          </p>
          <ul className="mt-4 flex flex-wrap short:mt-2 justify-center gap-2 text-sm md:justify-start">
            <li className="flex items-center gap-1.5 rounded-full border border-lav-300/25 bg-night-950/45 py-1 pl-2 pr-3">
              <GemIcon kind="lavender" className="h-6 w-6" /> <b>+1</b>
            </li>
            <li className="flex items-center gap-1.5 rounded-full border border-aqua/30 bg-night-950/45 py-1 pl-2 pr-3">
              <GemIcon kind="turquoise" className="h-6 w-6" /> <b>+3</b> <span className="text-cream-dim">rare</span>
            </li>
            <li className="flex items-center gap-1.5 rounded-full border border-lav-300/25 bg-night-950/45 px-3 py-1">
              <b>{GAME_DURATION}</b> seconds
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-4 short:gap-2.5">
          <SkinSelector assets={assets} best={best} unlocked={unlocked} selected={skin} onSelect={onSelectSkin} />
          <div className="flex items-center justify-between rounded-2xl border border-lav-300/20 bg-night-950/40 px-4 py-2.5 text-sm">
            <span className="text-cream-dim">Personal best</span>
            <span className="text-2xl font-extrabold tabular-nums text-cream">{best}</span>
          </div>
          <Button variant="primary" data-autofocus onClick={onPlay} className="min-h-14 text-lg short:min-h-12">
            <PlayIcon /> Play
          </Button>
          <Button variant="ghost" onClick={onHelp} className="min-h-10 text-sm short:hidden">
            How to play
          </Button>
        </div>
      </div>
    </Overlay>
  )
}
