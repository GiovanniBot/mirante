import { useMemo, useState } from 'react'
import { Controls, Panel, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './App.css'
import { BoxNodeView } from './BoxNodeView'
import { SteadyBackground } from './SteadyBackground'
import { toFlow, type BoxNode } from './map/toFlow'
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

function App() {
  // The map on screen. It starts with the last one opened, or the demo.
  const [map, setMap] = useState<MapFile>(loadSavedMap)

  // Changes every time a new map opens, so React Flow starts over and fits the new map on screen.
  const [mapVersion, setMapVersion] = useState(0)

  // The box the user clicked last. null means "nothing selected", so the panel stays closed.
  const [selected, setSelected] = useState<BoxNode | null>(null)

  // How deep the map is showing right now. It changes as the user zooms.
  const [depth, setDepth] = useState(0)

  // Rebuild the boxes and arrows only when the depth changes, not on every frame of the zoom.
  const { nodes, edges } = useMemo(() => toFlow(map, depth), [map, depth])

  async function openFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const opened: MapFile = JSON.parse(text)
      localStorage.setItem(STORAGE_KEY, text)
      setMap(opened)
      setSelected(null)
      setMapVersion(mapVersion + 1)
    } catch {
      alert(`${file.name} is not a valid map file.`)
    }
    event.target.value = ''
  }

  function showDemo() {
    localStorage.removeItem(STORAGE_KEY)
    setMap(demoMap)
    setSelected(null)
    setMapVersion(mapVersion + 1)
  }

  return (
    <div className="layout">
      <div className="canvas">
        <ReactFlow
          key={mapVersion}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ maxZoom: 0.8 }}
          minZoom={0.05}
          onInit={(flow) => setDepth(depthForZoom(flow.getZoom()))}
          onMove={(_event, viewport) => setDepth(depthForZoom(viewport.zoom))}
          onNodeClick={(_event, node) => setSelected(node as BoxNode)}
          onPaneClick={() => setSelected(null)}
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
          <Controls />
        </ReactFlow>
      </div>

      {selected && (
        <aside className="panel">
          <button className="panel-close" onClick={() => setSelected(null)} aria-label="Close panel">
            ×
          </button>
          <h2>{selected.data.label}</h2>
          <p>{selected.data.description}</p>
        </aside>
      )}
    </div>
  )
}

export default App
