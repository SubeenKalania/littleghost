import { useEffect, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window === 'undefined' ? false : window.matchMedia(query).matches))
  useEffect(() => {
    const mq = window.matchMedia(query)
    const update = () => setMatches(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [query])
  return matches
}

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)')

/** True on phones and tablets, or as soon as the first touch is seen (covers touch laptops and emulators). */
export function useTouchDevice(): boolean {
  const coarse = useMediaQuery('(pointer: coarse)')
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    const onTouch = () => setTouched(true)
    window.addEventListener('touchstart', onTouch, { once: true, passive: true })
    return () => window.removeEventListener('touchstart', onTouch)
  }, [])
  return coarse || touched
}
