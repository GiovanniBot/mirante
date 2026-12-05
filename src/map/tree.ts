import type { MapBox } from './types'

// For each box id, the id of the box it lives inside (undefined for top-level boxes).
export function getParents(boxes: MapBox[]): Record<string, string | undefined> {
  const parents: Record<string, string | undefined> = {}
  for (const box of boxes) {
    parents[box.id] = box.parent
  }
  return parents
}

// For each box id, how deep it sits: 0 = top level, 1 = inside a top-level box, and so on.
export function getDepths(boxes: MapBox[]): Record<string, number> {
  const parents = getParents(boxes)
  const depths: Record<string, number> = {}

  for (const box of boxes) {
    let depth = 0
    let parent = box.parent
    // Climb up one parent at a time, counting the steps until the top.
    while (parent) {
      depth = depth + 1
      parent = parents[parent]
    }
    depths[box.id] = depth
  }

  return depths
}

// Starting from a box, climbs up to the first box that is showing at this depth.
// A box hidden inside a closed parent is "represented" by that parent.
export function visibleAncestor(
  id: string,
  parents: Record<string, string | undefined>,
  depths: Record<string, number>,
  maxDepth: number,
): string {
  let current = id
  while (depths[current] > maxDepth) {
    current = parents[current]!
  }
  return current
}
