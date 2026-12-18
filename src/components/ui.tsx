import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { assetUrl } from '../game/assets'
import { useFocusTrap } from '../hooks/useFocusTrap'

type Variant = 'primary' | 'secondary' | 'ghost'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-wide transition select-none ' +
  'active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100 min-h-11 px-6'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-gradient-to-b from-cream to-lav-300 text-night-950 shadow-[0_0_28px_-4px_rgba(179,157,255,0.75)] ' +
    'hover:from-white hover:to-lav-200 hover:shadow-[0_0_36px_-2px_rgba(179,157,255,0.95)]',
  secondary: 'border border-lav-300/35 bg-night-800/70 text-cream hover:bg-night-700/80 hover:border-lav-300/60',
  ghost: 'text-cream-dim hover:text-cream hover:bg-white/5',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" {...props} className={`${BASE} ${VARIANTS[variant]} ${className}`} />
}

// the backdrop covers the whole screen, but the dialog itself stays clear of notches and the gesture bar
const SAFE_PADDING = {
  padding:
    'max(0.75rem, env(safe-area-inset-top)) ' +
    'max(0.75rem, env(safe-area-inset-right)) ' +
    'max(0.75rem, env(safe-area-inset-bottom)) ' +
    'max(0.75rem, env(safe-area-inset-left))',
}

/** Modal shell: dimmed, blurred backdrop over the game with a trapped-focus dialog. */
export function Overlay({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  const ref = useFocusTrap<HTMLDivElement>()
  return (
    <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-night-950/65 p-3 backdrop-blur-[3px] animate-fade" style={SAFE_PADDING}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`relative my-auto w-full ${wide ? 'max-w-3xl' : 'max-w-md'} animate-rise rounded-3xl border border-lav-300/25
          bg-gradient-to-b from-night-800/95 to-night-900/95 p-5 shadow-glow sm:p-7 short:p-4`}
      >
        {children}
      </div>
    </div>
  )
}

export function GemIcon({ kind, className = 'h-6 w-6' }: { kind: 'lavender' | 'turquoise'; className?: string }) {
  return <img src={assetUrl(`diamonds/${kind}/frames/frame_00.png`)} alt="" draggable={false} className={`${className} object-contain`} />
}

export function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid min-h-7 min-w-7 place-items-center rounded-md border border-lav-300/30 border-b-2 bg-night-800 px-1.5 text-xs font-bold text-cream shadow-sm">
      {children}
    </kbd>
  )
}

const icon = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const PauseIcon = () => (
  <svg {...icon}>
    <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
    <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
  </svg>
)
export const PlayIcon = () => (
  <svg {...icon}>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
  </svg>
)
export const SoundOnIcon = () => (
  <svg {...icon}>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
)
export const SoundOffIcon = () => (
  <svg {...icon}>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
    <path d="M16 9.5l5 5M21 9.5l-5 5" />
  </svg>
)
export const HelpIcon = () => (
  <svg {...icon}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01" />
  </svg>
)
export const LockIcon = () => (
  <svg {...icon} width={16} height={16}>
    <rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)
export const ClockIcon = () => (
  <svg {...icon} width={18} height={18}>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M9.5 3h5" />
  </svg>
)
export const CrownIcon = () => (
  <svg {...icon} width={18} height={18}>
    <path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z" fill="currentColor" />
  </svg>
)
