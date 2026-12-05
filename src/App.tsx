import { useState } from 'react'
import { Background, Controls, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './App.css'
import { BoxNodeView } from './BoxNodeView'
import { toFlow, type BoxNode } from './map/toFlow'
import type { MapFile } from './map/types'
import demoMap from './examples/mirante.json'

const map: MapFile = demoMap
const { nodes, edges } = toFlow(map)

// Tells React Flow which component draws each node type.
const nodeTypes = { box: BoxNodeView }

function App() {
  // The box the user clicked last. null means "nothing selected", so the panel stays closed.
  const [selected, setSelected] = useState<BoxNode | null>(null)

  return (
    <div className="layout">
      <div className="canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          onNodeClick={(_event, node) => setSelected(node as BoxNode)}
          onPaneClick={() => setSelected(null)}
        >
          <Background />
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
