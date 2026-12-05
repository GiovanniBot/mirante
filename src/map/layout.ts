import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk.bundled.js'
import { getParents } from './tree'
import type { MapBox, MapFile } from './types'

// Size of a box that holds no other boxes.
const LEAF_WIDTH = 180
const LEAF_HEIGHT = 56

// Settings for the whole map. "layered" puts boxes in columns, left to right, following the arrows,
// and tries hard to keep arrows from crossing. INCLUDE_CHILDREN lays out every level in one go,
// so arrows that cross box borders are taken into account too.
const rootOptions = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.spacing.nodeNode': '40', // between boxes in the same column
  'elk.layered.spacing.nodeNodeBetweenLayers': '90', // between columns, room for the arrow labels
  'elk.spacing.componentComponent': '80', // between groups of boxes not linked to each other
}

// Room inside a box that holds other boxes: the top leaves space for its label.
const parentOptions = {
  'elk.padding': '[top=50,left=30,bottom=30,right=30]',
}

const elk = new ELK()

// Places every box automatically. Positions and sizes written in the map file are ignored.
// Returns a copy of the map with x, y (inside the parent box) and width, height filled in.
export async function layoutMap(map: MapFile): Promise<MapFile> {
  const parents = getParents(map.boxes)

  // Builds the ELK node for one box, with the boxes inside it as children.
  function toElkNode(box: MapBox): ElkNode {
    const children = map.boxes.filter((child) => child.parent === box.id).map(toElkNode)
    if (children.length === 0) {
      return { id: box.id, width: LEAF_WIDTH, height: LEAF_HEIGHT }
    }
    return { id: box.id, children, layoutOptions: parentOptions }
  }

  // True when "inner" sits somewhere inside "outer". ELK can't draw an arrow from a box to its own parent.
  function isInside(inner: string, outer: string): boolean {
    let current = parents[inner]
    while (current) {
      if (current === outer) return true
      current = parents[current]
    }
    return false
  }

  const edges: ElkExtendedEdge[] = map.links
    .filter((link) => !isInside(link.from, link.to) && !isInside(link.to, link.from))
    .map((link, index) => ({ id: `link-${index}`, sources: [link.from], targets: [link.to] }))

  const graph: ElkNode = {
    id: 'root',
    layoutOptions: rootOptions,
    children: map.boxes.filter((box) => !box.parent).map(toElkNode),
    edges,
  }

  const result = await elk.layout(graph)

  // ELK answers with the same tree, now with x, y, width and height. Collect them by box id.
  const placed: Record<string, ElkNode> = {}
  function collect(node: ElkNode) {
    placed[node.id] = node
    node.children?.forEach(collect)
  }
  collect(result)

  return {
    ...map,
    boxes: map.boxes.map((box) => {
      const node = placed[box.id]
      return { ...box, x: node.x, y: node.y, width: node.width, height: node.height }
    }),
  }
}
