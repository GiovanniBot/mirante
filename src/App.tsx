import { useEffect, useMemo, useRef, useState } from 'react'
import { Panel, ReactFlow, type FitViewOptions } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './App.css'
import { BoxNodeView } from './BoxNodeView'
import { SmoothWheelZoom, ZoomControls } from './SmoothZoom'
import { SteadyBackground } from './SteadyBackground'
import { layoutMap } from './map/layout'
import { toFlow } from './map/toFlow'
import type { MapFile } from './map/types'
import { depthForZoom } from './map/zoom'
import demoMap from './examples/mirante.json'

// Where the browser remembers the last map the user opened, so a reload keeps it.
const STORAGE_KEY = 'mirante:last-map'

function loadSavedMap(): MapFile {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved ? JSON.parse(saved) : demoMap
}

// Tells React Flow which component draws each node type.
const nodeTypes = { box: BoxNodeView }

// How far the user can zoom out and in.
const MIN_ZOOM = 0.05
const MAX_ZOOM = 2

// Used when the map opens and by the "fit" button: show the whole map, but not too close.
const fitViewOptions: FitViewOptions = { maxZoom: 0.8 }

function App() {
  // The map on screen. It starts with the last one opened, or the demo.
  const [map, setMap] = useState<MapFile>(loadSavedMap)

  // The map after the automatic layout, together with the map it came from.
  // While they don't match, the layout for the current map is still running.
  const [laidOut, setLaidOut] = useState<{ source: MapFile; result: MapFile } | null>(null)
  const ready = laidOut?.source === map ? laidOut.result : null

  // Lay out each map once, when it opens. Zooming reuses the same result.
  useEffect(() => {
    let cancelled = false
    layoutMap(map).then((result) => {
      // If another map opened while this one was still being laid out, drop this result.
      if (!cancelled) setLaidOut({ source: map, result })
    })
    return () => {
      cancelled = true
    }
  }, [map])

  // Changes every time a new map opens, so React Flow starts over and fits the new map on screen.
  const [mapVersion, setMapVersion] = useState(0)

  // The id of the box the user clicked last. It is kept after the panel closes,
  // so the panel can still show its text while it slides away.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const selectedBox = ready?.boxes.find((box) => box.id === selectedId)

  // The box that counts as selected on the map: none once the panel is closed.
  const activeId = panelOpen ? selectedId : null

  // How deep the map is showing right now. It changes as the user zooms.
  const [depth, setDepth] = useState(0)

  // Rebuild the boxes and arrows only when the depth or the selection changes, not on every frame of the zoom.
  const { nodes, edges } = useMemo(
    () => (ready ? toFlow(ready, depth, activeId) : { nodes: [], edges: [] }),
    [ready, depth, activeId],
  )

  // The element that holds the map, where the smooth wheel zoom listens.
  const canvasRef = useRef<HTMLDivElement>(null)

  function select(id: string) {
    setSelectedId(id)
    setPanelOpen(true)
  }

  function closePanel() {
    setPanelOpen(false)
  }

  async function openFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const opened: MapFile = JSON.parse(text)
      localStorage.setItem(STORAGE_KEY, text)
      setMap(opened)
      closePanel()
      setMapVersion(mapVersion + 1)
    } catch {
      alert(`${file.name} is not a valid map file.`)
    }
    event.target.value = ''
  }

  function showDemo() {
    localStorage.removeItem(STORAGE_KEY)
    setMap(demoMap)
    closePanel()
    setMapVersion(mapVersion + 1)
  }

  return (
    <div className="layout">
      <div className="canvas" ref={canvasRef}>
        {!ready && <div className="loading">Laying out…</div>}
        {/* Only mount the canvas once the layout is ready, so fitView sees the final positions. */}
        {ready && (
          <ReactFlow
            key={mapVersion}
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={fitViewOptions}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            // Boxes are placed by the automatic layout, so they can't be dragged or linked by hand.
            // Dragging anywhere, boxes included, moves the map instead.
            nodesDraggable={false}
            nodesConnectable={false}
            // SmoothWheelZoom below takes care of the wheel and the trackpad pinch.
            zoomOnScroll={false}
            zoomOnPinch={false}
            onInit={(flow) => setDepth(depthForZoom(flow.getZoom()))}
            // Passes the depth showing now, so an open depth stays open a bit below its threshold.
            onMove={(_event, viewport) => setDepth((current) => depthForZoom(viewport.zoom, current))}
            onNodeClick={(_event, node) => select(node.id)}
            onPaneClick={closePanel}
          >
            <Panel position="top-left" className="toolbar">
              <strong>{map.title}</strong>
              <label className="toolbar-button">
                Open map…
                <input type="file" accept=".json,application/json" onChange={openFile} hidden />
              </label>
              <button className="toolbar-button" onClick={showDemo}>
                Demo
              </button>
            </Panel>
            <SteadyBackground />
            <SmoothWheelZoom container={canvasRef} minZoom={MIN_ZOOM} maxZoom={MAX_ZOOM} />
            <ZoomControls fitViewOptions={fitViewOptions} />
          </ReactFlow>
        )}
      </div>

      {/* Always on the page, so it can slide in and out. inert keeps the closed panel out of the tab order. */}
      <aside className={panelOpen ? 'panel panel-open' : 'panel'} inert={!panelOpen}>
        <button className="panel-close" onClick={closePanel} aria-label="Close panel">
          ×
        </button>
        <h2>{selectedBox?.label}</h2>
        <p>{selectedBox?.description}</p>
      </aside>
    </div>
  )
}

export default App
