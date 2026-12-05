import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { BoxNode } from './map/toFlow'

// How one box looks on the canvas. React Flow calls this component for every node of type "box".
export function BoxNodeView({ data, selected }: NodeProps<BoxNode>) {
  const classes = ['box']
  if (data.expanded) classes.push('box-expanded')
  if (selected) classes.push('box-selected')

  return (
    <div className={classes.join(' ')}>
      <Handle type="target" position={Position.Left} />
      <span className="box-label">{data.label}</span>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
