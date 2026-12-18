export interface Obstacle {
  x: number
  y: number
  r: number
  /** Which piece of scenery in the map art this circle covers. */
  label: string
}

/**
 * Circles that sit exactly over solid scenery already painted into the map (trees, rocks,
 * stump, ruin, flower thickets). Nothing is invisible: each one hugs a visible object.
 * Coordinates are in the native 1672x941 map space.
 */
export const OBSTACLES: readonly Obstacle[] = [
  { x: 692, y: 266, r: 46, label: 'tree stump' },
  { x: 640, y: 302, r: 28, label: 'stump flowers' },
  { x: 505, y: 318, r: 30, label: 'pine trunk' },
  { x: 332, y: 396, r: 42, label: 'ruin steps' },
  { x: 560, y: 506, r: 36, label: 'flower thicket west' },
  { x: 980, y: 416, r: 42, label: 'flower thicket north' },
  { x: 1078, y: 552, r: 38, label: 'flower thicket south' },
  { x: 612, y: 638, r: 30, label: 'flower thicket low' },
  { x: 375, y: 590, r: 40, label: 'pine west upper' },
  { x: 410, y: 632, r: 40, label: 'pine west lower' },
  { x: 492, y: 676, r: 50, label: 'mossy boulder' },
  { x: 905, y: 690, r: 38, label: 'pine south tip' },
  { x: 905, y: 738, r: 56, label: 'pine south' },
  { x: 1190, y: 382, r: 34, label: 'cliff boulder west' },
  { x: 1242, y: 372, r: 38, label: 'cliff boulder east' },
  { x: 946, y: 202, r: 40, label: 'path flowers' },
]
