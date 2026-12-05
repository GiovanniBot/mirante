import { Position, type Edge, type Node } from '@xyflow/react'
import type { MapBox, MapFile } from './types'

export type BoxNode = Node<MapBox>

// Turns one box from the map file into a node React Flow knows how to draw.
function boxToNode(box: MapBox): BoxNode {
  return {
    id: box.id,
    position: { x: box.x, y: box.y },
    data: box,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  }
}

// Turns the whole map file into the two lists React Flow expects.
export function toFlow(map: MapFile): { nodes: BoxNode[]; edges: Edge[] } {
  const nodes = map.boxes.map(boxToNode)

  const edges = map.links.map((link) => ({
    id: `${link.from}-${link.to}`,
    source: link.from,
    target: link.to,
    label: link.label,
  }))

  return { nodes, edges }
}
