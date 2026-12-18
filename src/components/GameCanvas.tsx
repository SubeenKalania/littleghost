import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import type { GameAssets } from '../game/assets'
import { WORLD_ASPECT } from '../game/constants'
import { GameEngine, type EngineCallbacks } from '../game/engine'
import type { SkinId } from '../game/types'

interface Props {
  assets: GameAssets
  engineRef: MutableRefObject<GameEngine | null>
  callbacks: EngineCallbacks
  skin: SkinId
  sound: boolean
  reducedMotion: boolean
  /** When true the stage hugs the map's aspect ratio by width (portrait phones). */
  fitWidth: boolean
  children?: ReactNode
}

/**
 * Fits the 1672x941 map into the available space without cropping or stretching, owns the
 * canvas and the engine's lifetime, and hosts overlays (HUD, joystick) aligned to the map.
 */
export function GameCanvas({ assets, engineRef, callbacks, skin, sound, reducedMotion, fitWidth, children }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cbRef = useRef(callbacks)
  cbRef.current = callbacks
  const [size, setSize] = useState({ w: 0, h: 0 })
  const initial = useRef({ skin, sound, reducedMotion })
  const sizeRef = useRef(size)
  sizeRef.current = size

  // engine lifetime: created once per canvas, fully torn down on unmount
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new GameEngine(
      canvas,
      assets,
      {
        onHud: (h) => cbRef.current.onHud(h),
        onPhase: (p) => cbRef.current.onPhase(p),
        onGameOver: (r) => cbRef.current.onGameOver(r),
      },
      { ...initial.current, debug: new URLSearchParams(window.location.search).has('debug') },
    )
    engineRef.current = engine
    // ?debug draws hitboxes and exposes the engine for manual playtesting from the console
    if (new URLSearchParams(window.location.search).has('debug')) (window as unknown as { __littleGhost?: GameEngine }).__littleGhost = engine
    engine.start()
    return () => {
      engine.dispose()
      if (engineRef.current === engine) engineRef.current = null
    }
  }, [assets, engineRef])

  useEffect(() => engineRef.current?.setSkin(skin), [skin, engineRef])
  useEffect(() => engineRef.current?.setSound(sound), [sound, engineRef])
  useEffect(() => engineRef.current?.setReducedMotion(reducedMotion), [reducedMotion, engineRef])

  // measure the available box and fit the map inside it
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const measure = () => {
      const { width, height } = wrap.getBoundingClientRect()
      if (width < 1) return
      let w = width
      let h = w / WORLD_ASPECT
      if (!fitWidth && h > height) {
        h = height
        w = h * WORLD_ASPECT
      }
      setSize((prev) => (Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 ? prev : { w, h }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(wrap)
    window.addEventListener('resize', measure)
    // dragging the window to a screen with a different pixel density changes DPR without changing size
    let mq: MediaQueryList | null = null
    const watchDpr = () => {
      mq?.removeEventListener('change', onDpr)
      mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      mq.addEventListener('change', onDpr)
    }
    const onDpr = () => {
      engineRef.current?.resize(sizeRef.current.w, sizeRef.current.h, window.devicePixelRatio || 1)
      watchDpr()
    }
    watchDpr()
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      mq?.removeEventListener('change', onDpr)
    }
  }, [fitWidth, engineRef])

  useEffect(() => {
    if (size.w > 0) engineRef.current?.resize(size.w, size.h, window.devicePixelRatio || 1)
  }, [size, assets, engineRef])

  return (
    <div
      ref={wrapRef}
      className={`flex w-full items-center justify-center ${fitWidth ? '' : 'min-h-0 flex-1'}`}
      style={fitWidth ? { aspectRatio: String(WORLD_ASPECT) } : undefined}
    >
      <div
        className="@container relative overflow-hidden rounded-2xl bg-night-950 shadow-glow ring-1 ring-lav-300/25 sm:rounded-3xl"
        style={{ width: size.w, height: size.h, visibility: size.w ? 'visible' : 'hidden' }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          role="img"
          aria-label="Game map: an enchanted night forest with a little ghost, glowing diamonds and a waterfall"
        />
        {children}
      </div>
    </div>
  )
}
