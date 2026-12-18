import { SKINS } from '../game/skins'
import { GAME_DURATION } from '../game/constants'
import { Button, GemIcon, Keycap, Overlay } from './ui'

export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <Overlay label="How to play" wide>
      <h2 className="text-center font-display text-3xl font-bold text-cream drop-shadow-[0_0_18px_rgba(179,157,255,0.6)]">How to Play</h2>
      <div className="mt-5 grid gap-4 text-sm text-cream-dim sm:grid-cols-2 short:mt-3 short:gap-3 short:text-xs">
        <section className="rounded-2xl border border-lav-300/20 bg-night-950/40 p-4 short:p-3">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-lav-300">Goal</h3>
          <p>
            Float around the meadow and touch glowing diamonds. You have <b className="text-cream">{GAME_DURATION} seconds</b>. Beat your personal best to
            unlock new ghost looks.
          </p>
          <ul className="mt-3 space-y-2">
            <li className="flex items-center gap-2">
              <GemIcon kind="lavender" /> Lavender diamond <b className="text-cream">+1</b>
            </li>
            <li className="flex items-center gap-2">
              <GemIcon kind="turquoise" /> Turquoise diamond, rarer <b className="text-cream">+3</b>
            </li>
          </ul>
          <p className="mt-3">Trees, rocks and flower thickets are solid. The river and cliffs are out of bounds.</p>
        </section>

        <section className="rounded-2xl border border-lav-300/20 bg-night-950/40 p-4 short:p-3">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-lav-300">Controls</h3>
          <ul className="space-y-2">
            <li className="flex flex-wrap items-center gap-1.5">
              <Keycap>W</Keycap>
              <Keycap>A</Keycap>
              <Keycap>S</Keycap>
              <Keycap>D</Keycap> or arrow keys to move
            </li>
            <li className="flex flex-wrap items-center gap-1.5">
              <Keycap>P</Keycap> or <Keycap>Esc</Keycap> pause and resume
            </li>
            <li className="flex flex-wrap items-center gap-1.5">
              <Keycap>R</Keycap> restart · <Keycap>M</Keycap> sound
            </li>
            <li>On a phone or tablet, drag the joystick.</li>
          </ul>
          <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-widest text-lav-300">Appearances</h3>
          <ul className="space-y-1">
            {SKINS.map((s) => (
              <li key={s.id}>
                <b className="text-cream">{s.name}</b>: {s.unlockAt === 0 ? 'available from the start' : `unlocks at a best score of ${s.unlockAt}`}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="mt-5 flex justify-center short:mt-3">
        <Button variant="primary" data-autofocus onClick={onClose} className="min-w-40">
          Got it
        </Button>
      </div>
    </Overlay>
  )
}
