import { Background, Controls, Position, ReactFlow, type Edge, type Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'

// Each box on the map is a "node". React Flow needs an id, a position and the data to show.
const nodes: Node[] = [
  { id: 'web', position: { x: 0, y: 0 }, data: { label: 'Web app' }, sourcePosition: Position.Right },
  { id: 'api', position: { x: 250, y: 0 }, data: { label: 'API' }, targetPosition: Position.Left },
]

// Each arrow is an "edge": it goes from one node (source) to another (target).
const edges: Edge[] = [{ id: 'web-api', source: 'web', target: 'api', label: 'HTTP requests' }]

function App() {
  return (
    <ReactFlow nodes={nodes} edges={edges} fitView>
      <Background />
      <Controls />
    </ReactFlow>
  )
}

export default App
