import type { Edge, Node } from '@xyflow/react'
import { getDepths, getParents, visibleAncestor } from './tree'
import type { MapBox, MapFile } from './types'

// What each box carries on screen: everything from the map file, plus whether
// its inner boxes are showing (then its label moves to the top corner).
export type BoxData = MapBox & { expanded: boolean }
export type BoxNode = Node<BoxData, 'box'>

// Turns the map file into the two lists React Flow expects, showing boxes only down to
// maxDepth (0 = top level only).
//
// Boxes and arrows deeper than maxDepth are not removed, only marked with a CSS class.
// That way they stay on screen and can fade in and out when the depth changes
// (a removed element would just pop away with no animation).
export function toFlow(
  map: MapFile,
  maxDepth: number,
): { nodes: BoxNode[]; edges: Edge[] } {
  const depths = getDepths(map.boxes)
  const parents = getParents(map.boxes)
  const hasChildren = (id: string) => map.boxes.some((box) => box.parent === id)

  // React Flow needs every parent box to come before the boxes inside it.
  const sorted = [...map.boxes].sort((a, b) => depths[a.id] - depths[b.id])

  const nodes: BoxNode[] = sorted.map((box) => {
    const showing = depths[box.id] <= maxDepth
    const expanded = hasChildren(box.id) && depths[box.id] < maxDepth
    return {
      id: box.id,
      type: 'box',
      position: { x: box.x ?? 0, y: box.y ?? 0 },
      data: { ...box, expanded },
      parentId: box.parent,
      extent: box.parent ? 'parent' : undefined,
      style: box.width ? { width: box.width, height: box.height } : undefined,
      className: showing ? undefined : 'node-hidden',
      selectable: showing, // a faded-out box can't be clicked
    }
  })

  // The arrows of every depth, so an arrow that disappears can fade out instead of vanishing.
  // A link to a hidden box is redrawn to the closest box that is showing, so the same link
  // gives a different arrow at each depth. Arrows are keyed by "source-target": an arrow
  // that exists at several depths is one single arrow that just stays on screen.
  const maxTreeDepth = Math.max(0, ...Object.values(depths))
  const arrows = new Map<string, { source: string; target: string; label?: string; depths: number[] }>()

  for (let depth = 0; depth <= maxTreeDepth; depth++) {
    for (const link of map.links) {
      const source = visibleAncestor(link.from, parents, depths, depth)
      const target = visibleAncestor(link.to, parents, depths, depth)
      if (source === target) continue // a link inside one closed box

      const id = `${source}-${target}`
      const arrow = arrows.get(id)
      if (!arrow) {
        arrows.set(id, { source, target, label: link.label, depths: [depth] })
      } else if (!arrow.depths.includes(depth)) {
        arrow.depths.push(depth) // several links can land on the same arrow; keep the first label
      }
    }
  }

  const edges: Edge[] = [...arrows].map(([id, arrow]) => {
    // An arrow that doesn't exist at this depth stays on the page, faded out.
    const className = arrow.depths.includes(maxDepth) ? '' : 'edge-hidden'
    return {
      id,
      source: arrow.source,
      target: arrow.target,
      label: arrow.label,
      className,
    }
  })

  return { nodes, edges }
}
