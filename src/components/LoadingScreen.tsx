import type { AssetFailure } from '../game/assets'
import { Button } from './ui'

interface Props {
  progress: { done: number; total: number; label: string }
  failures: AssetFailure[] | null
  message: string | null
  onRetry: () => void
}

export function LoadingScreen({ progress, failures, message, onRetry }: Props) {
  const pct = progress.total ? (progress.done / progress.total) * 100 : 0
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="w-full max-w-md text-center">
        <h1 className="font-display text-4xl font-bold text-cream drop-shadow-[0_0_18px_rgba(179,157,255,0.6)]">Little Ghost</h1>
        {failures || message ? (
          <div role="alert" className="mt-6 rounded-3xl border border-rose/40 bg-night-800/80 p-5 text-left shadow-glow">
            <h2 className="font-bold text-rose">The forest could not be loaded</h2>
            {failures ? (
              <ul className="mt-3 space-y-2 text-sm text-cream-dim">
                {failures.map((f) => (
                  <li key={f.path}>
                    <code className="break-all text-cream">{f.url}</code>
                    <div>{f.reason}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-cream-dim">{message}</p>
            )}
            <Button variant="primary" onClick={onRetry} className="mt-5 w-full">
              Try again
            </Button>
          </div>
        ) : (
          <div className="mt-8" role="status" aria-live="polite">
            <div className="relative mx-auto h-16 w-16 animate-orbit" aria-hidden>
              <span className="absolute left-1/2 top-0 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-lav-300 shadow-[0_0_16px_rgba(201,185,255,0.95)]" />
              <span className="absolute bottom-1 left-2 h-2.5 w-2.5 rounded-full bg-aqua shadow-[0_0_14px_rgba(95,240,224,0.95)]" />
              <span className="absolute bottom-1 right-2 h-2.5 w-2.5 rounded-full bg-cream shadow-[0_0_14px_rgba(251,243,224,0.95)]" />
            </div>
            <p className="mt-5 text-cream-dim">Loading {progress.label}…</p>
            <div className="mx-auto mt-3 h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-lav-500 to-aqua transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
