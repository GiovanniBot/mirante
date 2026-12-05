// Semantic zoom: the closer you get, the deeper the map shows.
// Each entry says "from this zoom on, show boxes down to this depth".
const levels = [
  { minZoom: 0, depth: 0 },
  { minZoom: 0.9, depth: 1 },
  { minZoom: 1.5, depth: 2 },
]

export function depthForZoom(zoom: number): number {
  let depth = 0
  for (const level of levels) {
    if (zoom >= level.minZoom) depth = level.depth
  }
  return depth
}
