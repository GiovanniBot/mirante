// The format of a map file. It belongs to Mirante, not to React Flow:
// if we ever swap the drawing library, map files keep working.

export type MapBox = {
  id: string
  label: string
  description: string
  x: number
  y: number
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
