import type { Edge, Node } from '@xyflow/react'
import { getDepths, getParents, visibleAncestor } from './tree'
import type { MapBox, MapFile } from './types'

// What each box carries on screen: everything from the map file, plus whether
// its inner boxes are showing (then its label moves to the top corner).
export type BoxData = MapBox & { expanded: boolean }
export type BoxNode = Node<BoxData, 'box'>

// Boxes and arrows already built for each map, by a key that holds everything that can change.
// Handing React Flow the very same object as last time tells it "nothing changed here",
// so on a big map it only redraws the few boxes that changed when the depth changes.
const built = new WeakMap<MapFile, Map<string, BoxNode | Edge>>()

function reuse<T extends BoxNode | Edge>(map: MapFile, key: string, fresh: T): T {
  let cache = built.get(map)
  if (!cache) {
    cache = new Map()
    built.set(map, cache)
  }
  const old = cache.get(key)
  if (old) return old as T
  cache.set(key, fresh)
  return fresh
}

// Turns the map file into the two lists React Flow expects, showing boxes only down to
// maxDepth (0 = top level only). selectedId is the box the user clicked, if any.
//
// Boxes and arrows deeper than maxDepth are not removed, only marked with a CSS class.
// That way they stay on screen and can fade in and out when the depth changes
// (a removed element would just pop away with no animation).
export function toFlow(
  map: MapFile,
  maxDepth: number,
  selectedId: string | null,
): { nodes: BoxNode[]; edges: Edge[] } {
  const depths = getDepths(map.boxes)
  const parents = getParents(map.boxes)
  const hasChildren = (id: string) => map.boxes.some((box) => box.parent === id)

  // React Flow needs every parent box to come before the boxes inside it.
  const sorted = [...map.boxes].sort((a, b) => depths[a.id] - depths[b.id])

  const nodes: BoxNode[] = sorted.map((box) => {
    const showing = depths[box.id] <= maxDepth
    const expanded = hasChildren(box.id) && depths[box.id] < maxDepth
    const selected = box.id === selectedId
    return reuse(map, `node:${box.id}:${showing}:${expanded}:${selected}`, {
      id: box.id,
      type: 'box',
      position: { x: box.x ?? 0, y: box.y ?? 0 },
      data: { ...box, expanded },
      parentId: box.parent,
      extent: box.parent ? 'parent' : undefined,
      style: box.width ? { width: box.width, height: box.height } : undefined,
      className: showing ? undefined : 'node-hidden',
      selectable: showing, // a faded-out box can't be clicked
      selected,
    })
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

  // The selected box may be inside a closed box right now; then the closed box stands in for it.
  const selectedShowing = selectedId
    ? visibleAncestor(selectedId, parents, depths, maxDepth)
    : null

  const edges: Edge[] = [...arrows].map(([id, arrow]) => {
    const classes: string[] = []
    if (!arrow.depths.includes(maxDepth)) {
      classes.push('edge-hidden')
    } else if (selectedShowing) {
      // Light up the arrows of the selected box and dim the rest, so its connections stand out.
      const touches = arrow.source === selectedShowing || arrow.target === selectedShowing
      classes.push(touches ? 'edge-active' : 'edge-dim')
    }
    const className = classes.join(' ')
    return reuse(map, `edge:${id}:${className}`, {
      id,
      source: arrow.source,
      target: arrow.target,
      label: arrow.label,
      className,
    })
  })

  return { nodes, edges }
}
