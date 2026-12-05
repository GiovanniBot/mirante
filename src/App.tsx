import { useState } from 'react'
import { Background, Controls, Position, ReactFlow, type Edge, type Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './App.css'

// The shape of the information each box carries.
type BoxData = {
  label: string
  description: string
}

type BoxNode = Node<BoxData>

// Each box on the map is a "node". React Flow needs an id, a position and the data to show.
const nodes: BoxNode[] = [
  {
    id: 'web',
    position: { x: 0, y: 0 },
    data: {
      label: 'Web app',
      description: 'The dashboard managers open in the browser. It asks the API for data and draws the screens.',
    },
    sourcePosition: Position.Right,
  },
  {
    id: 'api',
    position: { x: 250, y: 0 },
    data: {
      label: 'API',
      description: 'Receives requests from the web app, checks who is asking and reads or writes the database.',
    },
    targetPosition: Position.Left,
  },
]

// Each arrow is an "edge": it goes from one node (source) to another (target).
const edges: Edge[] = [{ id: 'web-api', source: 'web', target: 'api', label: 'HTTP requests' }]

function App() {
  // The box the user clicked last. null means "nothing selected", so the panel stays closed.
  const [selected, setSelected] = useState<BoxNode | null>(null)

  return (
    <div className="layout">
      <div className="canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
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
