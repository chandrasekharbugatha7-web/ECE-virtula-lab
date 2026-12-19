import { ComponentInstance, ComponentSpec, TerminalSpec, WireEndpoint } from '../types/circuit'

export const GRID_SIZE = 20

export function snapToGrid(value: number, gridSize = GRID_SIZE): number {
  return Math.round(value / gridSize) * gridSize
}

export function snapPointToGrid(pt: { x: number; y: number }, gridSize = GRID_SIZE) {
  return {
    x: snapToGrid(pt.x, gridSize),
    y: snapToGrid(pt.y, gridSize),
  }
}

/**
 * Compute rotated local offset (dx, dy) for a component rotation (0, 90, 180, 270 deg).
 */
export function rotateOffset(dx: number, dy: number, rotation: number): { dx: number; dy: number } {
  const norm = ((rotation % 360) + 360) % 360
  switch (norm) {
    case 90:
      return { dx: -dy, dy: dx }
    case 180:
      return { dx: -dx, dy: -dy }
    case 270:
      return { dx: dy, dy: -dx }
    default:
      return { dx, dy }
  }
}

export function getTerminalWorldPosition(
  component: ComponentInstance,
  terminal: TerminalSpec
): { x: number; y: number } {
  const rotated = rotateOffset(terminal.dx, terminal.dy, component.rotation)
  return {
    x: component.position.x + rotated.dx,
    y: component.position.y + rotated.dy,
  }
}

export function serializeEndpoint(ep: WireEndpoint): string {
  if (ep.kind === 'junction' && ep.junctionId) {
    return `j:${ep.junctionId}`
  }
  return `${ep.componentId ?? ''}:${ep.terminalId ?? ''}`
}

export function getEndpointWorldPosition(
  ep: WireEndpoint,
  components: ComponentInstance[],
  junctions: { id: string; x: number; y: number }[],
  getSpec: (type: ComponentInstance['type']) => ComponentSpec | undefined
): { x: number; y: number } | null {
  if (ep.kind === 'junction') {
    const j = junctions.find(item => item.id === ep.junctionId)
    return j ? { x: j.x, y: j.y } : null
  }
  const comp = components.find(c => c.id === ep.componentId)
  if (!comp) return null
  const spec = getSpec(comp.type)
  if (!spec) return null
  const term = spec.terminals.find(t => t.id === ep.terminalId || t.name === ep.terminalId)
  if (!term) return null
  return getTerminalWorldPosition(comp, term)
}

/**
 * Compute orthogonal Manhattan routing points between start and end, respecting user waypoints.
 */
export function computeOrthogonalPath(
  start: { x: number; y: number },
  end: { x: number; y: number },
  waypoints?: { x: number; y: number }[]
): { x: number; y: number }[] {
  if (waypoints && waypoints.length > 0) {
    const raw = [start, ...waypoints, end]
    const orthogonal: { x: number; y: number }[] = [raw[0]]
    for (let i = 1; i < raw.length; i++) {
      const prev = orthogonal[orthogonal.length - 1]
      const curr = raw[i]
      if (prev.x !== curr.x && prev.y !== curr.y) {
        orthogonal.push({ x: curr.x, y: prev.y })
      }
      orthogonal.push(curr)
    }
    return orthogonal
  }

  if (start.x === end.x || start.y === end.y) {
    return [start, end]
  }
  const midX = snapToGrid((start.x + end.x) / 2)
  return [
    start,
    { x: midX, y: start.y },
    { x: midX, y: end.y },
    end,
  ]
}

export function distanceToSegment(
  p: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number }
): { dist: number; closest: { x: number; y: number } } {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) {
    return { dist: Math.hypot(p.x - a.x, p.y - a.y), closest: a }
  }
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  const closest = { x: a.x + t * dx, y: a.y + t * dy }
  return { dist: Math.hypot(p.x - closest.x, p.y - closest.y), closest }
}
