// The format of a map file. It belongs to Mirante, not to React Flow:
// if we ever swap the drawing library, map files keep working.

export type MapBox = {
  id: string
  label: string
  description: string
  x: number // position inside the parent box, or on the canvas for top-level boxes
  y: number
  parent?: string // id of the box this one lives inside; empty for top-level boxes
  width?: number // boxes that hold other boxes need a size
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
