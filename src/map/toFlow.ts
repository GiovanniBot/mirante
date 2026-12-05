import type { Edge, Node } from '@xyflow/react'
import { getDepths } from './tree'
import type { MapBox, MapFile } from './types'

// What each box carries on screen: everything from the map file, plus whether
// its inner boxes are showing (then its label moves to the top corner).
export type BoxData = MapBox & { expanded: boolean }
export type BoxNode = Node<BoxData, 'box'>

// Turns the whole map file into the two lists React Flow expects.
export function toFlow(map: MapFile): { nodes: BoxNode[]; edges: Edge[] } {
  const depths = getDepths(map.boxes)
  const hasChildren = (id: string) => map.boxes.some((box) => box.parent === id)

  // React Flow needs every parent box to come before the boxes inside it.
  const sorted = [...map.boxes].sort((a, b) => depths[a.id] - depths[b.id])

  const nodes: BoxNode[] = sorted.map((box) => ({
    id: box.id,
    type: 'box',
    position: { x: box.x, y: box.y },
    data: { ...box, expanded: hasChildren(box.id) },
    parentId: box.parent,
    extent: box.parent ? 'parent' : undefined,
    style: box.width ? { width: box.width, height: box.height } : undefined,
  }))

  const edges: Edge[] = map.links.map((link) => ({
    id: `${link.from}-${link.to}`,
    source: link.from,
    target: link.to,
    label: link.label,
  }))

  return { nodes, edges }
}
