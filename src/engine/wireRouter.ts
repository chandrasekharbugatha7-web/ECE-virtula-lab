import { getHardwareCatalogItem } from '../data/expandedCatalog'
import { BreadboardPlacement } from '../types/hardware'
import { rotateOffset2D } from './breadboardEngine'

export type WireRoutingMode = 'orthogonal' | 'straight'

export interface Point2D {
  x: number
  y: number
}

export interface ObstacleRect {
  id: string
  left: number
  right: number
  top: number
  bottom: number
}

export function extractComponentObstacles(placements: BreadboardPlacement[]): ObstacleRect[] {
  const rects: ObstacleRect[] = []
  for (const pl of placements) {
    const spec = getHardwareCatalogItem(pl.catalogId)
    if (!spec || spec.group === 'Breadboards') continue
    const isQuarterTurn = pl.rotation === 90 || pl.rotation === 270
    const w = (isQuarterTurn ? spec.height : spec.width) - 10
    const h = (isQuarterTurn ? spec.width : spec.height) - 10
    rects.push({
      id: pl.instanceId,
      left: pl.x - w / 2,
      right: pl.x + w / 2,
      top: pl.y - h / 2,
      bottom: pl.y + h / 2,
    })
  }
  return rects
}

function segmentIntersectsRect(a: Point2D, b: Point2D, r: ObstacleRect): boolean {
  const minX = Math.min(a.x, b.x)
  const maxX = Math.max(a.x, b.x)
  const minY = Math.min(a.y, b.y)
  const maxY = Math.max(a.y, b.y)
  if (maxX <= r.left || minX >= r.right || maxY <= r.top || minY >= r.bottom) {
    return false
  }
  return true
}

function getEndpointExitStub(
  ep: string,
  pt: Point2D,
  placements: BreadboardPlacement[],
  laneStep: number
): Point2D {
  if (!ep.startsWith('pin:')) return pt
  const [, instId, pinId] = ep.split(':')
  const comp = placements.find(p => p.instanceId === instId)
  const spec = comp ? getHardwareCatalogItem(comp.catalogId) : undefined
  const pin = spec?.pins.find(p => p.id === pinId)
  if (!comp || !pin) return pt

  const rot = rotateOffset2D(pin.dx, pin.dy, comp.rotation)
  const stubDist = 14 + (laneStep % 4) * 5
  if (Math.abs(rot.dx) >= Math.abs(rot.dy)) {
    return { x: pt.x + (rot.dx >= 0 ? stubDist : -stubDist), y: pt.y }
  }
  return { x: pt.x, y: pt.y + (rot.dy >= 0 ? stubDist : -stubDist) }
}

function simplifyPath(pts: Point2D[]): Point2D[] {
  if (pts.length <= 2) return pts
  const out: Point2D[] = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1]
    const curr = pts[i]
    const next = pts[i + 1]
    if (Math.abs(prev.x - curr.x) < 0.5 && Math.abs(prev.y - curr.y) < 0.5) continue
    const sameX = Math.abs(prev.x - curr.x) < 0.5 && Math.abs(curr.x - next.x) < 0.5
    const sameY = Math.abs(prev.y - curr.y) < 0.5 && Math.abs(curr.y - next.y) < 0.5
    if (sameX || sameY) continue
    out.push(curr)
  }
  const last = pts[pts.length - 1]
  const prevOut = out[out.length - 1]
  if (Math.abs(prevOut.x - last.x) >= 0.5 || Math.abs(prevOut.y - last.y) >= 0.5) {
    out.push(last)
  }
  return out
}

function pathScore(
  pts: Point2D[],
  obstacles: ObstacleRect[],
  ignoredIds: Set<string>
): number {
  let intersections = 0
  let length = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    length += Math.abs(b.x - a.x) + Math.abs(b.y - a.y)
    for (const obs of obstacles) {
      if (ignoredIds.has(obs.id)) continue
      if (segmentIntersectsRect(a, b, obs)) {
        intersections++
      }
    }
  }
  return intersections * 2000 + length + (pts.length - 2) * 14
}

/**
 * Computes an exact, clean, short wire route from `start` to `end`.
 * Guarantees `result[0] === start` and `result[result.length - 1] === end`.
 */
export function routeWirePath(
  fromEp: string,
  toEp: string,
  start: Point2D,
  end: Point2D,
  placements: BreadboardPlacement[],
  obstacles: ObstacleRect[],
  routingMode: WireRoutingMode,
  wireIndex: number
): Point2D[] {
  if (routingMode === 'straight') {
    return [start, end]
  }

  // If almost aligned horizontally or vertically, connect cleanly in 1 segment
  if (Math.abs(start.x - end.x) < 1 || Math.abs(start.y - end.y) < 1) {
    return [start, end]
  }

  const laneOffset = ((wireIndex % 5) - 2) * 6
  const exitA = getEndpointExitStub(fromEp, start, placements, wireIndex)
  const exitB = getEndpointExitStub(toEp, end, placements, wireIndex + 2)

  const ignoredIds = new Set<string>()
  if (fromEp.startsWith('pin:')) ignoredIds.add(fromEp.split(':')[1])
  if (toEp.startsWith('pin:')) ignoredIds.add(toEp.split(':')[1])

  const midX = Math.round((exitA.x + exitB.x) / 2 + laneOffset)
  const midY = Math.round((exitA.y + exitB.y) / 2 + laneOffset)

  const candidates: Point2D[][] = [
    // Simple 1-elbow H-then-V and V-then-H
    [start, exitA, { x: exitB.x, y: exitA.y }, exitB, end],
    [start, exitA, { x: exitA.x, y: exitB.y }, exitB, end],
    // Z-shaped mid-X and mid-Y with lane stagger
    [start, exitA, { x: midX, y: exitA.y }, { x: midX, y: exitB.y }, exitB, end],
    [start, exitA, { x: exitA.x, y: midY }, { x: exitB.x, y: midY }, exitB, end],
  ]

  // Add detour routes above/below blocking obstacles if needed
  const relevantObs = obstacles.filter(o => !ignoredIds.has(o.id))
  if (relevantObs.length > 0) {
    const topDetourY =
      Math.min(...relevantObs.map(o => o.top), exitA.y, exitB.y) - 20 - (wireIndex % 4) * 7
    const botDetourY =
      Math.max(...relevantObs.map(o => o.bottom), exitA.y, exitB.y) + 20 + (wireIndex % 4) * 7
    candidates.push(
      [start, exitA, { x: exitA.x, y: topDetourY }, { x: exitB.x, y: topDetourY }, exitB, end],
      [start, exitA, { x: exitA.x, y: botDetourY }, { x: exitB.x, y: botDetourY }, exitB, end]
    )
  }

  let best = simplifyPath(candidates[0])
  let bestScore = pathScore(best, obstacles, ignoredIds)

  for (let i = 1; i < candidates.length; i++) {
    const simp = simplifyPath(candidates[i])
    const sc = pathScore(simp, obstacles, ignoredIds)
    if (sc < bestScore) {
      bestScore = sc
      best = simp
    }
  }

  // Guarantee exact start and end coordinates are preserved
  best[0] = start
  best[best.length - 1] = end
  return best
}

export function pointsToSvgPath(pts: Point2D[]): string {
  return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
}
