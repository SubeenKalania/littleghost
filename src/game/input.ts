import { normalize } from './geometry'
import type { Vec2 } from './types'

const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
const UP = ['KeyW', 'ArrowUp']
const DOWN = ['KeyS', 'ArrowDown']
const MOVE_KEYS = new Set([...LEFT, ...RIGHT, ...UP, ...DOWN])

/** Keyboard plus on-screen joystick, merged into one movement vector. */
export class InputController {
  private down = new Set<string>()
  private touch: Vec2 = { x: 0, y: 0 }
  /** While true, arrow keys and space do not scroll the page. */
  captureKeys = false

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (MOVE_KEYS.has(e.code)) {
      this.down.add(e.code)
      if (this.captureKeys) e.preventDefault()
    }
  }
  private onKeyUp = (e: KeyboardEvent) => {
    this.down.delete(e.code)
  }
  /** Prevents a key released while the window was unfocused from staying "held". */
  private clear = () => {
    this.down.clear()
    this.touch = { x: 0, y: 0 }
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.clear)
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.clear)
    this.clear()
  }

  setTouchVector(x: number, y: number) {
    this.touch = { x, y }
  }

  reset() {
    this.clear()
  }

  vector(): Vec2 {
    const has = (codes: string[]) => codes.some((c) => this.down.has(c))
    const kx = (has(RIGHT) ? 1 : 0) - (has(LEFT) ? 1 : 0)
    const ky = (has(DOWN) ? 1 : 0) - (has(UP) ? 1 : 0)
    if (kx !== 0 || ky !== 0) return normalize({ x: kx, y: ky }) // diagonals are not faster
    return normalize(this.touch)
  }
}
