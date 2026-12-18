import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, [tabindex]:not([tabindex="-1"])'

/**
 * Keeps keyboard focus inside a dialog, focuses its [data-autofocus] element (or first control),
 * and hands focus back when it closes unless the opener opted out with data-no-restore.
 */
export function useFocusTrap<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const opener = document.activeElement as HTMLElement | null
    const items = () => Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE))
    const first = node.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0]
    first?.focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const list = items()
      if (!list.length) return
      const head = list[0]
      const tail = list[list.length - 1]
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault()
        tail.focus()
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault()
        head.focus()
      }
    }
    node.addEventListener('keydown', onKey)
    return () => {
      node.removeEventListener('keydown', onKey)
      if (opener && opener.isConnected && !opener.hasAttribute('data-no-restore')) opener.focus({ preventScroll: true })
    }
  }, [])
  return ref
}
