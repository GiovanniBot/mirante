import { useEffect, type RefObject } from 'react'
import { ControlButton, Controls, useReactFlow, type FitViewOptions, type Viewport } from '@xyflow/react'

// How long each zoom animation takes, in milliseconds.
const ZOOM_DURATION = 220

// Starts fast and slows down at the end, which feels natural for a zoom.
const easeOut = (t: number) => 1 - (1 - t) ** 3

// React Flow's own wheel zoom jumps one step per wheel notch. This replaces it:
// each wheel event starts a short animation towards the new zoom instead.
// Render it inside <ReactFlow> with zoomOnScroll and zoomOnPinch turned off.
export function SmoothWheelZoom({
  container,
  minZoom,
  maxZoom,
}: {
  container: RefObject<HTMLElement | null> // the element that holds the map
  minZoom: number
  maxZoom: number
}) {
  const { getViewport, setViewport } = useReactFlow()

  useEffect(() => {
    const element = container.current
    if (!element) return

    // Where the running animation is heading, and when the last wheel event came in.
    let target: Viewport | null = null
    let lastWheel = 0

    function onWheel(event: WheelEvent) {
      // Stops the browser from scrolling or zooming the page (a trackpad pinch counts as ctrl + wheel).
      event.preventDefault()

      // While an animation is still running, build on where it is heading,
      // so several quick wheel notches add up instead of restarting from halfway.
      const now = performance.now()
      const base = target && now - lastWheel < ZOOM_DURATION ? target : getViewport()
      lastWheel = now

      // Same zoom speed as React Flow: a mouse notch zooms about 13%. A pinch sends tiny
      // deltas, so it gets a bigger multiplier. deltaMode 1 means the delta is in lines, not pixels.
      const speed = (event.deltaMode === 1 ? 0.05 : 0.002) * (event.ctrlKey ? 10 : 1)
      const zoom = Math.min(maxZoom, Math.max(minZoom, base.zoom * 2 ** (-event.deltaY * speed)))

      // Keep the map point under the cursor in the same place on screen after zooming.
      const rect = element!.getBoundingClientRect()
      const cursorX = event.clientX - rect.left
      const cursorY = event.clientY - rect.top
      const x = cursorX - ((cursorX - base.x) / base.zoom) * zoom
      const y = cursorY - ((cursorY - base.y) / base.zoom) * zoom

      target = { x, y, zoom }
      // "linear" moves position and zoom at the same pace, which keeps the cursor point steady.
      setViewport(target, { duration: ZOOM_DURATION, ease: easeOut, interpolate: 'linear' })
    }

    // passive: false is needed for preventDefault to work on wheel events.
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [container, minZoom, maxZoom, getViewport, setViewport])

  return null
}

// The zoom buttons in the corner, animated like the wheel zoom.
// React Flow's built-in buttons jump straight to the new zoom.
export function ZoomControls({ fitViewOptions }: { fitViewOptions: FitViewOptions }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()

  return (
    <Controls showZoom={false} showFitView={false} showInteractive={false}>
      <ControlButton onClick={() => zoomIn({ duration: 300, ease: easeOut })} title="Zoom in" aria-label="Zoom in">
        <svg viewBox="0 0 12 12">
          <path d="M5 0h2v5h5v2H7v5H5V7H0V5h5z" />
        </svg>
      </ControlButton>
      <ControlButton onClick={() => zoomOut({ duration: 300, ease: easeOut })} title="Zoom out" aria-label="Zoom out">
        <svg viewBox="0 0 12 12">
          <path d="M0 5h12v2H0z" />
        </svg>
      </ControlButton>
      <ControlButton
        onClick={() => fitView({ ...fitViewOptions, duration: 400, ease: easeOut })}
        title="Fit the whole map"
        aria-label="Fit the whole map"
      >
        <svg viewBox="0 0 12 12">
          <path d="M0 0h4v1.5H1.5V4H0zM8 0h4v4h-1.5V1.5H8zM0 8h1.5v2.5H4V12H0zM10.5 8H12v4H8v-1.5h2.5z" />
        </svg>
      </ControlButton>
    </Controls>
  )
}
