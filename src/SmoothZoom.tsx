import { useEffect, type RefObject } from 'react'
import { ControlButton, Controls, useReactFlow, type FitViewOptions, type Viewport } from '@xyflow/react'

// How much one mouse wheel notch zooms: 8%. Trackpads send many small deltas instead
// of one big notch, and each one zooms in proportion, so a slow scroll zooms slowly.
const ZOOM_PER_NOTCH = 1.08
const NOTCH = 100 // the deltaY of one mouse wheel notch, in pixels

// Each frame the view covers this share of the distance still left to the target (at 60 fps).
// Big steps first, smaller ones as it gets close: the zoom glides and settles softly.
const FOLLOW_PER_FRAME = 0.2

// Starts fast and slows down at the end, which feels natural for a zoom.
const easeOut = (t: number) => 1 - (1 - t) ** 3

// React Flow's own wheel zoom jumps one step per wheel notch. This replaces it:
// each wheel event only moves a target view, and an animation loop makes the real view
// follow that target a little every frame. Scrolling more moves the target further;
// stopping lets the view settle where the target is.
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

    let target: Viewport | null = null // where the view is heading; null when it is standing still
    let shown: Viewport | null = null // the last view this loop drew
    let frame = 0 // the id of the next animation frame, 0 when the loop is stopped
    let lastTime = 0

    function step(time: number) {
      frame = 0
      if (!target || !shown) return

      // Someone else moved the view meanwhile (a drag, or a zoom button): let them have it.
      const now = getViewport()
      if (Math.abs(now.x - shown.x) > 0.5 || Math.abs(now.y - shown.y) > 0.5 || now.zoom !== shown.zoom) {
        target = null
        return
      }

      // The share of the distance to cover this frame, the same per second at any frame rate.
      const frames = Math.min((time - lastTime) / (1000 / 60), 4)
      const share = 1 - (1 - FOLLOW_PER_FRAME) ** frames
      lastTime = time

      // Moving x, y and zoom by the same share keeps the point under the cursor in place.
      let next = {
        x: shown.x + (target.x - shown.x) * share,
        y: shown.y + (target.y - shown.y) * share,
        zoom: shown.zoom + (target.zoom - shown.zoom) * share,
      }

      // Close enough: land exactly on the target and stop the loop.
      const done =
        Math.abs(target.zoom - next.zoom) < target.zoom * 0.001 &&
        Math.abs(target.x - next.x) < 0.5 &&
        Math.abs(target.y - next.y) < 0.5
      if (done) next = target

      setViewport(next)
      shown = next
      if (done) {
        target = null
      } else {
        frame = requestAnimationFrame(step)
      }
    }

    function onWheel(event: WheelEvent) {
      // Stops the browser from scrolling or zooming the page (a trackpad pinch counts as ctrl + wheel).
      event.preventDefault()

      // Start from where the view is heading if it is still moving, so wheel events add up.
      const base = target ?? getViewport()

      // deltaMode 1 means the delta is in lines, not pixels (about 33 px each).
      // A pinch sends tiny deltas, so it gets a bigger multiplier.
      const pixels = event.deltaY * (event.deltaMode === 1 ? 33 : 1) * (event.ctrlKey ? 10 : 1)
      const factor = ZOOM_PER_NOTCH ** (-pixels / NOTCH)
      const zoom = Math.min(maxZoom, Math.max(minZoom, base.zoom * factor))

      // Keep the map point under the cursor in the same place on screen after zooming.
      const rect = element!.getBoundingClientRect()
      const cursorX = event.clientX - rect.left
      const cursorY = event.clientY - rect.top
      target = {
        x: cursorX - ((cursorX - base.x) / base.zoom) * zoom,
        y: cursorY - ((cursorY - base.y) / base.zoom) * zoom,
        zoom,
      }

      // Start the loop if it isn't running yet.
      if (!frame) {
        shown = getViewport()
        lastTime = performance.now()
        frame = requestAnimationFrame(step)
      }
    }

    // passive: false is needed for preventDefault to work on wheel events.
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      element.removeEventListener('wheel', onWheel)
      cancelAnimationFrame(frame)
    }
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
