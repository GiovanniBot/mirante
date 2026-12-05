import type { Edge, Node } from '@xyflow/react'
import { getDepths, getParents, visibleAncestor } from './tree'
import type { MapBox, MapFile } from './types'

// What each box carries on screen: everything from the map file, plus whether
// its inner boxes are showing (then its label moves to the top corner).
export type BoxData = MapBox & { expanded: boolean }
export type BoxNode = Node<BoxData, 'box'>

// Turns the map file into the two lists React Flow expects,
// showing boxes only down to maxDepth (0 = top level only).
export function toFlow(map: MapFile, maxDepth: number): { nodes: BoxNode[]; edges: Edge[] } {
  const depths = getDepths(map.boxes)
  const parents = getParents(map.boxes)
  const hasChildren = (id: string) => map.boxes.some((box) => box.parent === id)

  // React Flow needs every parent box to come before the boxes inside it.
  const sorted = [...map.boxes].sort((a, b) => depths[a.id] - depths[b.id])

  const nodes: BoxNode[] = sorted.map((box) => ({
    id: box.id,
    type: 'box',
    position: { x: box.x ?? 0, y: box.y ?? 0 },
    data: { ...box, expanded: hasChildren(box.id) && depths[box.id] < maxDepth },
    parentId: box.parent,
    extent: box.parent ? 'parent' : undefined,
    style: box.width ? { width: box.width, height: box.height } : undefined,
    hidden: depths[box.id] > maxDepth,
  }))

  // A link to a hidden box is redrawn to the closest box that is showing.
  // Several links can end up between the same two boxes, so we keep only the first.
  const edges: Edge[] = []
  const seen = new Set<string>()

  for (const link of map.links) {
    const source = visibleAncestor(link.from, parents, depths, maxDepth)
    const target = visibleAncestor(link.to, parents, depths, maxDepth)
    const id = `${source}-${target}`

    if (source === target || seen.has(id)) continue // a link inside one closed box, or a repeat
    seen.add(id)
    edges.push({ id, source, target, label: link.label })
  }

  return { nodes, edges }
}
