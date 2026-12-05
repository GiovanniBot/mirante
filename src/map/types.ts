// The format of a map file. It belongs to Mirante, not to React Flow:
// if we ever swap the drawing library, map files keep working.

export type MapBox = {
  id: string
  label: string
  description: string
  parent?: string // id of the box this one lives inside; empty for top-level boxes
  // Filled in by the automatic layout (layout.ts). Values written in the file are ignored.
  x?: number // position inside the parent box, or on the canvas for top-level boxes
  y?: number
  width?: number
  height?: number
}

export type MapLink = {
  from: string
  to: string
  label?: string // the "?" means this field is optional
}

export type MapFile = {
  title: string
  boxes: MapBox[]
  links: MapLink[]
}
