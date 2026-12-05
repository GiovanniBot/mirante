// Semantic zoom: the closer you get, the deeper the map shows.
// Each entry says "from this zoom on, show boxes down to this depth".
// closeBelow is a little lower than minZoom: once a depth is open, it only closes again
// below closeBelow. Without that gap, a zoom resting right on minZoom would make the
// boxes flicker open and closed.
const levels = [
  { minZoom: 0, closeBelow: 0, depth: 0 },
  { minZoom: 0.9, closeBelow: 0.85, depth: 1 },
  { minZoom: 1.5, closeBelow: 1.4, depth: 2 },
]

// currentDepth is the depth showing now, so a depth that is already open can use closeBelow.
export function depthForZoom(zoom: number, currentDepth = 0): number {
  let depth = 0
  for (const level of levels) {
    const limit = level.depth <= currentDepth ? level.closeBelow : level.minZoom
    if (zoom >= limit) depth = level.depth
  }
  return depth
}
