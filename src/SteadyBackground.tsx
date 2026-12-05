import { Background, useViewport } from '@xyflow/react'

const DOT_SPACING = 24 // distance between dots on screen, in pixels
const DOT_SIZE = 1.2 // dot size on screen, in pixels

// React Flow grows and shrinks the dots with the zoom. Dividing by the zoom cancels that out,
// so the dots keep the same size and spacing on screen, but still slide when the map is dragged.
export function SteadyBackground() {
  const { zoom } = useViewport()
  return <Background gap={DOT_SPACING / zoom} size={DOT_SIZE / zoom} />
}
