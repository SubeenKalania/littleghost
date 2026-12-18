import { useCallback, useEffect, useRef, useState } from 'react'
import { GameCanvas } from './components/GameCanvas'
import { GameHUD } from './components/GameHUD'
import { GameOver, type RoundSummary } from './components/GameOver'
import { Header } from './components/Header'
import { HowToPlay } from './components/HowToPlay'
import { KeyboardHelp } from './components/KeyboardHelp'
import { LoadingScreen } from './components/LoadingScreen'
import { PauseScreen } from './components/PauseScreen'
import { StartScreen } from './components/StartScreen'
import { TouchControls } from './components/TouchControls'
import { AssetLoadError, assetUrl, loadAssets, type AssetFailure, type GameAssets } from './game/assets'
import { GAME_DURATION } from './game/constants'
import type { GameEngine } from './game/engine'
import { applyRound, loadSave, writeSave } from './game/storage'
import type { GamePhase, GameResult, HudState, SaveData, SkinId } from './game/types'
import { useMediaQuery, useReducedMotion, useTouchDevice } from './hooks/useMediaQuery'
import { exitApp, useNativeApp } from './hooks/useNativeApp'

const INITIAL_HUD: HudState = { score: 0, timeLeft: GAME_DURATION }

export default function App() {
  const [assets, setAssets] = useState<GameAssets | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 5, label: 'the forest' })
  const [failures, setFailures] = useState<AssetFailure[] | null>(null)
  const [loadMessage, setLoadMessage] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const [save, setSave] = useState<SaveData>(() => loadSave())
  const [phase, setPhase] = useState<GamePhase>('menu')
  const [hud, setHud] = useState<HudState>(INITIAL_HUD)
  const [summary, setSummary] = useState<RoundSummary | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)

  const engineRef = useRef<GameEngine | null>(null)
  const saveRef = useRef(save)
  saveRef.current = save

  const reducedMotion = useReducedMotion()
  const touch = useTouchDevice()
  const portrait = useMediaQuery('(orientation: portrait)')

  // load and validate the supplied art once, with a retry path for failures
  useEffect(() => {
    let cancelled = false
    setFailures(null)
    setLoadMessage(null)
    loadAssets((done, total, label) => !cancelled && setProgress({ done, total, label }))
      .then((a) => !cancelled && setAssets(a))
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof AssetLoadError) setFailures(err.failures)
        else setLoadMessage(err instanceof Error ? err.message : 'Something went wrong while loading.')
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  // persist best score, unlocks, appearance and sound
  useEffect(() => {
    writeSave(save)
  }, [save])

  const onGameOver = useCallback((result: GameResult) => {
    const round = applyRound(saveRef.current, result.score)
    setSave(round.save)
    setSummary({ ...result, best: round.save.best, newBest: round.newBest, newlyUnlocked: round.newlyUnlocked })
    if (round.newlyUnlocked.length) engineRef.current?.sound.unlockJingle()
  }, [])

  const callbacks = useRef({ onHud: setHud, onPhase: setPhase, onGameOver })
  callbacks.current.onGameOver = onGameOver

  const play = useCallback(() => {
    setHelpOpen(false)
    setSummary(null)
    engineRef.current?.newGame()
  }, [])
  const pause = useCallback(() => engineRef.current?.pause(), [])
  const resume = useCallback(() => engineRef.current?.resume(), [])
  const toMenu = useCallback(() => {
    setHelpOpen(false)
    setSummary(null)
    engineRef.current?.toMenu()
  }, [])
  const toggleSound = useCallback(() => {
    const next = !saveRef.current.sound
    const engine = engineRef.current
    if (engine) {
      engine.sound.enabled = next
      if (next) engine.sound.unlock() // runs inside the click or key press, so browsers allow audio
    }
    setSave((s) => ({ ...s, sound: next }))
  }, [])
  const selectSkin = useCallback((skin: SkinId) => setSave((s) => (s.unlocked.includes(skin) ? { ...s, skin } : s)), [])
  const openHelp = useCallback(() => {
    engineRef.current?.pause() // opening help mid game never costs time
    setHelpOpen(true)
  }, [])

  // global shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const engine = engineRef.current
      if (!engine) return
      if (e.code === 'Escape') {
        if (helpOpen) setHelpOpen(false)
        else if (engine.phase === 'playing') engine.pause()
        else if (engine.phase === 'paused') engine.resume()
      } else if (e.code === 'KeyP' && !helpOpen) {
        if (engine.phase === 'playing') engine.pause()
        else if (engine.phase === 'paused') engine.resume()
      } else if (e.code === 'KeyR' && !helpOpen && engine.phase !== 'menu') {
        play()
      } else if (e.code === 'KeyM') {
        toggleSound()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [helpOpen, play, toggleSound])

  // leaving the tab pauses instead of silently burning the clock
  useEffect(() => {
    const onHide = () => document.hidden && engineRef.current?.pause()
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  // Android back button: close help, pause, resume from pause, leave game over, then exit from the menu
  useNativeApp({
    onBack: () => {
      const engine = engineRef.current
      if (helpOpen) setHelpOpen(false)
      else if (!engine || engine.phase === 'menu') exitApp()
      else if (engine.phase === 'playing') engine.pause()
      else if (engine.phase === 'paused') engine.resume()
      else toMenu()
    },
    onBackground: () => engineRef.current?.pause(),
  })

  if (!assets) {
    return (
      <LoadingScreen
        progress={progress}
        failures={failures}
        message={loadMessage}
        onRetry={() => {
          setProgress({ done: 0, total: 5, label: 'the forest' })
          setAttempt((n) => n + 1)
        }}
      />
    )
  }

  const joystickBelow = touch && portrait
  const joystickOverlay = touch && !portrait

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* soft blurred copy of the map keeps the page in the same moonlit palette */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 scale-110 bg-cover bg-center opacity-60 blur-2xl"
        style={{ backgroundImage: `linear-gradient(rgba(7,10,31,0.72), rgba(7,10,31,0.86)), url(${assetUrl('background/enchanted_forest.png')})` }}
      />
      <Header soundOn={save.sound} onToggleSound={toggleSound} onHelp={openHelp} />

      <main className="relative z-10 flex min-h-0 flex-1 flex-col px-2 pb-2 sm:px-6 sm:pb-3">
        <GameCanvas
          assets={assets}
          engineRef={engineRef}
          callbacks={callbacks.current}
          skin={save.skin}
          sound={save.sound}
          reducedMotion={reducedMotion}
          fitWidth={joystickBelow}
        >
          <GameHUD hud={hud} best={save.best} phase={phase} onPause={pause} />
          {joystickOverlay && phase === 'playing' && <TouchControls variant="overlay" onVector={(x, y) => engineRef.current?.input.setTouchVector(x, y)} />}
        </GameCanvas>

        {joystickBelow ? (
          <TouchControls variant="below" onVector={(x, y) => engineRef.current?.input.setTouchVector(x, y)} />
        ) : (
          !touch && <KeyboardHelp />
        )}
      </main>

      {phase === 'menu' && !helpOpen && (
        <StartScreen assets={assets} best={save.best} unlocked={save.unlocked} skin={save.skin} onSelectSkin={selectSkin} onPlay={play} onHelp={openHelp} />
      )}
      {phase === 'paused' && !helpOpen && <PauseScreen hud={hud} onResume={resume} onRestart={play} onMenu={toMenu} onHelp={openHelp} />}
      {phase === 'gameover' && summary && !helpOpen && (
        <GameOver
          assets={assets}
          summary={summary}
          unlocked={save.unlocked}
          skin={save.skin}
          reducedMotion={reducedMotion}
          onSelectSkin={selectSkin}
          onPlayAgain={play}
          onMenu={toMenu}
        />
      )}
      {helpOpen && <HowToPlay onClose={() => setHelpOpen(false)} />}
    </div>
  )
}
