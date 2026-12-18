import { useEffect, useRef } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as NativeApp } from '@capacitor/app'

interface NativeHandlers {
  /** Android system back button or back gesture. */
  onBack: () => void
  /** The app went to the background (home button, app switcher, incoming call). */
  onBackground: () => void
}

/**
 * Hooks into the Android app shell. In a normal browser this does nothing, so the web build
 * behaves exactly as before.
 */
export function useNativeApp(handlers: NativeHandlers) {
  const ref = useRef(handlers)
  ref.current = handlers

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const back = NativeApp.addListener('backButton', () => ref.current.onBack())
    const state = NativeApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) ref.current.onBackground()
    })
    return () => {
      void back.then((listener) => listener.remove())
      void state.then((listener) => listener.remove())
    }
  }, [])
}

/** Closes the app from the main menu, the same as backing out of any Android app. */
export const exitApp = () => void NativeApp.exitApp()
