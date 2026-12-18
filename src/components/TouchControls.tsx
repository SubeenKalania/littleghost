import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'

interface Props {
  onVector: (x: number, y: number) => void
  /** overlay floats over the map corner (landscape phones); below sits under it (portrait). */
  variant: 'overlay' | 'below'
}

const BASE = 148 // px, diameter of the joystick ring
const KNOB = 62
const DEAD_ZONE = 0.14

/** Analog virtual joystick driven by pointer events. Works with touch, pen and mouse. */
export function TouchControls({ onVector, variant }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const active = useRef<number | null>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  const update = (e: RPointerEvent) => {
    const rect = ref.current!.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const max = (BASE - KNOB) / 2
    let dx = e.clientX - cx
    let dy = e.clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > max) {
      dx = (dx / len) * max
      dy = (dy / len) * max
    }
    setKnob({ x: dx, y: dy })
    const nx = dx / max
    const ny = dy / max
    const mag = Math.hypot(nx, ny)
    if (mag < DEAD_ZONE) onVector(0, 0)
    else onVector(nx, ny)
  }

  const release = (e: RPointerEvent) => {
    if (active.current !== e.pointerId) return
    active.current = null
    setKnob({ x: 0, y: 0 })
    onVector(0, 0)
  }

  return (
    <div
      className={
        variant === 'overlay'
          ? 'pointer-events-none absolute bottom-3 left-3 z-10'
          : 'flex min-h-0 flex-1 flex-col items-center justify-center gap-3 py-3'
      }
    >
      <div
        ref={ref}
        role="group"
        aria-label="Movement joystick. Drag to float the ghost"
        className="pointer-events-auto relative touch-none select-none rounded-full border border-lav-300/35 bg-night-950/55 backdrop-blur-md"
        style={{ width: BASE, height: BASE }}
        onPointerDown={(e) => {
          if (active.current !== null) return
          active.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          update(e)
        }}
        onPointerMove={(e) => {
          if (active.current === e.pointerId) update(e)
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <div className="absolute inset-3 rounded-full border border-dashed border-lav-300/20" />
        <div
          className="absolute left-1/2 top-1/2 rounded-full border border-lav-200/60 bg-gradient-to-b from-lav-200/90 to-lav-500/80 shadow-[0_0_22px_rgba(179,157,255,0.65)]"
          style={{ width: KNOB, height: KNOB, transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        />
      </div>
      {variant === 'below' && <p className="text-xs text-cream-dim">Drag the joystick to float</p>}
    </div>
  )
}
