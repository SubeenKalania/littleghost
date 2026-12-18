import { Keycap } from './ui'

/** Compact key reference shown under the map on desktop. */
export function KeyboardHelp() {
  return (
    <ul className="flex shrink-0 flex-wrap items-center justify-center gap-x-6 gap-y-2 px-3 py-2.5 text-sm text-cream-dim" aria-label="Keyboard controls">
      <li className="flex items-center gap-2">
        <span className="flex gap-1">
          <Keycap>W</Keycap>
          <Keycap>A</Keycap>
          <Keycap>S</Keycap>
          <Keycap>D</Keycap>
        </span>
        <span>or</span>
        <span className="flex gap-1">
          <Keycap>←</Keycap>
          <Keycap>↑</Keycap>
          <Keycap>↓</Keycap>
          <Keycap>→</Keycap>
        </span>
        <span>float</span>
      </li>
      <li className="flex items-center gap-2">
        <Keycap>P</Keycap> / <Keycap>Esc</Keycap> <span>pause</span>
      </li>
      <li className="flex items-center gap-2">
        <Keycap>R</Keycap> <span>restart</span>
      </li>
      <li className="flex items-center gap-2">
        <Keycap>M</Keycap> <span>sound</span>
      </li>
    </ul>
  )
}
