import { useMemo, useState } from 'react'
import { Controls, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './App.css'
import { BoxNodeView } from './BoxNodeView'
import { SteadyBackground } from './SteadyBackground'
import { toFlow, type BoxNode } from './map/toFlow'
import type { MapFile } from './map/types'
import { depthForZoom } from './map/zoom'
import demoMap from './examples/mirante.json'

const map: MapFile = demoMap

// Tells React Flow which component draws each node type.
const nodeTypes = { box: BoxNodeView }

function App() {
  // The box the user clicked last. null means "nothing selected", so the panel stays closed.
  const [selected, setSelected] = useState<BoxNode | null>(null)

  // How deep the map is showing right now. It changes as the user zooms.
  const [depth, setDepth] = useState(0)

  // Rebuild the boxes and arrows only when the depth changes, not on every frame of the zoom.
  const { nodes, edges } = useMemo(() => toFlow(map, depth), [depth])

  return (
    <div className="layout">
      <div className="canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ maxZoom: 0.8 }}
          onInit={(flow) => setDepth(depthForZoom(flow.getZoom()))}
          onMove={(_event, viewport) => setDepth(depthForZoom(viewport.zoom))}
          onNodeClick={(_event, node) => setSelected(node as BoxNode)}
          onPaneClick={() => setSelected(null)}
        >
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
