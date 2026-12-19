import React, { useCallback, useMemo, useRef, useState } from 'react'
import { getHardwareCatalogItem } from '../data/expandedCatalog'
import {
  formatEndpointLabel,
  getPinWorldPos,
  listBreadboardHoles,
  resolveEndpointWorldPos,
} from '../engine/breadboardEngine'
import {
  extractComponentObstacles,
  pointsToSvgPath,
  routeWirePath,
  WireRoutingMode,
} from '../engine/wireRouter'
import {
  BreadboardPlacement,
  BreadboardWire,
  HardwareCatalogItem,
  JumperWireStyle,
  McuRuntimeState,
} from '../types/hardware'
import { HardwareSvg } from './HardwareSvg'

export const JUMPER_COLORS: { name: string; hex: string }[] = [
  { name: 'Red (+V)', hex: '#ef4444' },
  { name: 'Black (GND)', hex: '#1e293b' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'White', hex: '#f8fafc' },
  { name: 'Orange', hex: '#f97316' },
]

/**
 * Converts browser client coordinates (mouse or touch) into exact SVG world coordinates
 * using getScreenCTM().inverse() when available, falling back cleanly in JSDOM/tests.
 */
export function clientToWorldCoords(
  svgEl: SVGSVGElement | null,
  worldGroupEl: SVGGElement | null,
  containerEl: HTMLElement | null,
  clientX: number,
  clientY: number,
  pan: { x: number; y: number },
  zoom: number
): { x: number; y: number } {
  if (svgEl && worldGroupEl && typeof svgEl.createSVGPoint === 'function') {
    const ctm = worldGroupEl.getScreenCTM?.()
    if (ctm) {
      const pt = svgEl.createSVGPoint()
      pt.x = clientX
      pt.y = clientY
      const transformed = pt.matrixTransform(ctm.inverse())
      return { x: transformed.x, y: transformed.y }
    }
  }
  const rect = containerEl?.getBoundingClientRect()
  const left = rect?.left ?? 0
  const top = rect?.top ?? 0
  return {
    x: (clientX - left - pan.x) / zoom,
    y: (clientY - top - pan.y) / zoom,
  }
}

interface BreadboardCanvasProps {
  placements: BreadboardPlacement[]
  wires: BreadboardWire[]
  selectedId: string | null
  selectedWireId: string | null
  armedHardware: HardwareCatalogItem | null
  wireColor: string
  wireStyle: JumperWireStyle
  routingMode: WireRoutingMode
  zoom: number
  pan: { x: number; y: number }
  runtime: McuRuntimeState | null
  onSelectPlacement: (id: string | null) => void
  onSelectWire: (id: string | null) => void
  onPlaceHardware: (spec: HardwareCatalogItem, pos: { x: number; y: number }) => void
  onMovePlacement: (id: string, pos: { x: number; y: number }, commitHistory: boolean) => void
  onAddWire: (fromEndpoint: string, toEndpoint: string) => void
  onChangePan: (pan: { x: number; y: number }) => void
  onChangeZoom: (zoom: number, nextPan?: { x: number; y: number }) => void
}

export const BreadboardCanvas: React.FC<BreadboardCanvasProps> = ({
  placements,
  wires,
  selectedId,
  selectedWireId,
  armedHardware,
  wireColor,
  wireStyle,
  routingMode,
  zoom,
  pan,
  runtime,
  onSelectPlacement,
  onSelectWire,
  onPlaceHardware,
  onMovePlacement,
  onAddWire,
  onChangePan,
  onChangeZoom,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const worldGroupRef = useRef<SVGGElement>(null)

  const [hoveredStripId, setHoveredStripId] = useState<string | null>(null)
  const [hoveredEndpoint, setHoveredEndpoint] = useState<{
    ep: string
    pos: { x: number; y: number }
  } | null>(null)
  const [pendingEp, setPendingEp] = useState<{
    ep: string
    pos: { x: number; y: number }
    dragMoved: boolean
  } | null>(null)
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [connectionBadge, setConnectionBadge] = useState<string | null>(null)

  const [drag, setDrag] = useState<
    | { kind: 'pan'; sx: number; sy: number; startPan: { x: number; y: number } }
    | {
        kind: 'comp'
        id: string
        startWorld: { x: number; y: number }
        origPos: { x: number; y: number }
        moved: boolean
      }
    | null
  >(null)

  const holePosMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>()
    for (const p of placements) {
      const spec = getHardwareCatalogItem(p.catalogId)
      if (spec?.group === 'Breadboards' && spec.id !== 'bb_power_module') {
        for (const h of listBreadboardHoles(p)) {
          map.set(`hole:${p.instanceId}:${h.holeId}`, { x: h.x, y: h.y })
        }
      }
    }
    return map
  }, [placements])

  const obstacles = useMemo(() => extractComponentObstacles(placements), [placements])

  const clientToWorld = useCallback(
    (cx: number, cy: number) =>
      clientToWorldCoords(svgRef.current, worldGroupRef.current, containerRef.current, cx, cy, pan, zoom),
    [pan, zoom]
  )

  const completeWire = useCallback(
    (fromEp: string, toEp: string) => {
      if (fromEp === toEp) return
      onAddWire(fromEp, toEp)
      const labelA = formatEndpointLabel(fromEp, placements)
      const labelB = formatEndpointLabel(toEp, placements)
      setConnectionBadge(`Connected ${labelA} → ${labelB}`)
      setTimeout(() => setConnectionBadge(null), 2600)
    },
    [onAddWire, placements]
  )

  const handleEndpointPress = useCallback(
    (ep: string, pos: { x: number; y: number }) => {
      if (!pendingEp) {
        setPendingEp({ ep, pos, dragMoved: false })
        return
      }
      if (pendingEp.ep === ep) {
        // Clicking the same pin cancels selection
        setPendingEp(null)
        return
      }
      completeWire(pendingEp.ep, ep)
      setPendingEp(null)
    },
    [pendingEp, completeWire]
  )

  const handleEndpointRelease = useCallback(
    (ep: string) => {
      if (pendingEp && pendingEp.dragMoved && pendingEp.ep !== ep) {
        completeWire(pendingEp.ep, ep)
        setPendingEp(null)
      }
    },
    [pendingEp, completeWire]
  )

  const sortedPlacements = useMemo(() => {
    return [...placements].sort((a, b) => {
      const sa = getHardwareCatalogItem(a.catalogId)?.group === 'Breadboards' ? 0 : 1
      const sb = getHardwareCatalogItem(b.catalogId)?.group === 'Breadboards' ? 0 : 1
      return sa - sb
    })
  }, [placements])

  // Compute routed wire SVG paths
  const routedWires = useMemo(() => {
    return wires
      .map((w, idx) => {
        const p1 = resolveEndpointWorldPos(w.fromEndpoint, placements, holePosMap)
        const p2 = resolveEndpointWorldPos(w.toEndpoint, placements, holePosMap)
        if (!p1 || !p2) return null
        const pts = routeWirePath(
          w.fromEndpoint,
          w.toEndpoint,
          p1,
          p2,
          placements,
          obstacles,
          routingMode,
          idx
        )
        return { wire: w, p1, p2, d: pointsToSvgPath(pts) }
      })
      .filter(Boolean) as {
      wire: BreadboardWire
      p1: { x: number; y: number }
      p2: { x: number; y: number }
      d: string
    }[]
  }, [wires, placements, holePosMap, obstacles, routingMode])

  const pendingPreviewPath = useMemo(() => {
    if (!pendingEp) return null
    const targetPos = hoveredEndpoint ? hoveredEndpoint.pos : cursorWorld
    const targetEp = hoveredEndpoint ? hoveredEndpoint.ep : 'cursor'
    const pts = routeWirePath(
      pendingEp.ep,
      targetEp,
      pendingEp.pos,
      targetPos,
      placements,
      obstacles,
      routingMode,
      wires.length
    )
    return pointsToSvgPath(pts)
  }, [pendingEp, hoveredEndpoint, cursorWorld, placements, obstacles, routingMode, wires.length])

  return (
    <div
      ref={containerRef}
      style={{ touchAction: 'none' }}
      className={`relative flex-1 overflow-hidden bg-bg select-none ${
        armedHardware || pendingEp ? 'cursor-crosshair' : 'cursor-default'
      }`}
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.preventDefault()
        const hwId = e.dataTransfer.getData('application/ece-hardware')
        if (!hwId) return
        const spec = getHardwareCatalogItem(hwId)
        if (!spec) return
        onPlaceHardware(spec, clientToWorld(e.clientX, e.clientY))
      }}
      onWheel={e => {
        e.preventDefault()
        const rect = containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const nextZoom = Math.min(2.5, Math.max(0.35, Number((zoom * (e.deltaY < 0 ? 1.1 : 0.9)).toFixed(2))))
        const mx = e.clientX - rect.left
        const my = e.clientY - rect.top
        const wx = (mx - pan.x) / zoom
        const wy = (my - pan.y) / zoom
        onChangeZoom(nextZoom, { x: mx - wx * nextZoom, y: my - wy * nextZoom })
      }}
      onPointerMove={e => {
        const w = clientToWorld(e.clientX, e.clientY)
        setCursorWorld(w)

        if (pendingEp && !pendingEp.dragMoved) {
          if (Math.hypot(w.x - pendingEp.pos.x, w.y - pendingEp.pos.y) > 8) {
            setPendingEp(prev => (prev ? { ...prev, dragMoved: true } : null))
          }
        }

        if (!drag) return
        if (drag.kind === 'pan') {
          onChangePan({
            x: drag.startPan.x + (e.clientX - drag.sx),
            y: drag.startPan.y + (e.clientY - drag.sy),
          })
        } else if (drag.kind === 'comp') {
          const nextX = Math.round((drag.origPos.x + (w.x - drag.startWorld.x)) / 4) * 4
          const nextY = Math.round((drag.origPos.y + (w.y - drag.startWorld.y)) / 4) * 4
          onMovePlacement(drag.id, { x: nextX, y: nextY }, false)
          if (!drag.moved && (nextX !== drag.origPos.x || nextY !== drag.origPos.y)) {
            setDrag({ ...drag, moved: true })
          }
        }
      }}
      onPointerUp={e => {
        // Complete drag-to-wire when released over an endpoint on touch/mouse
        if (pendingEp?.dragMoved) {
          const elUnder = document.elementFromPoint(e.clientX, e.clientY)
          const epAttr = elUnder?.closest('[data-endpoint]')?.getAttribute('data-endpoint')
          if (epAttr && epAttr !== pendingEp.ep) {
            completeWire(pendingEp.ep, epAttr)
            setPendingEp(null)
          }
        }

        if (drag?.kind === 'comp' && drag.moved) {
          const w = clientToWorld(e.clientX, e.clientY)
          onMovePlacement(
            drag.id,
            {
              x: Math.round((drag.origPos.x + (w.x - drag.startWorld.x)) / 4) * 4,
              y: Math.round((drag.origPos.y + (w.y - drag.startWorld.y)) / 4) * 4,
            },
            true
          )
        }
        setDrag(null)
      }}
    >
      {/* Active Wiring / Placement Prompt */}
      {(armedHardware || pendingEp) && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-card/95 border border-accent text-xs text-fg shadow-lg pointer-events-none flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
          {armedHardware
            ? `Click workspace to place ${armedHardware.name}`
            : `Wiring from ${formatEndpointLabel(pendingEp!.ep, placements)} — click exact target pin or hole`}
        </div>
      )}

      {/* Connection Success Indicator */}
      {connectionBadge && !pendingEp && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-success/20 border border-success text-xs text-success font-medium shadow-lg pointer-events-none">
          ✓ {connectionBadge}
        </div>
      )}

      <svg
        ref={svgRef}
        className="w-full h-full block"
        onPointerDown={e => {
          if (e.button === 1 || (e.button === 0 && e.altKey)) {
            setDrag({ kind: 'pan', sx: e.clientX, sy: e.clientY, startPan: { ...pan } })
            return
          }
          if (e.button !== 0) return
          if (armedHardware) {
            onPlaceHardware(armedHardware, clientToWorld(e.clientX, e.clientY))
            return
          }
          if (pendingEp) {
            setPendingEp(null)
            return
          }
          onSelectPlacement(null)
          onSelectWire(null)
          setDrag({ kind: 'pan', sx: e.clientX, sy: e.clientY, startPan: { ...pan } })
        }}
      >
        <defs>
          <pattern
            id="bbDotGrid"
            width={24}
            height={24}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
          >
            <circle cx={12} cy={12} r={1} fill="var(--grid-major)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bbDotGrid)" style={{ pointerEvents: 'none' }} />

        <g ref={worldGroupRef} transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Placed Breadboards & Hardware Components */}
          {sortedPlacements.map(pl => {
            const spec = getHardwareCatalogItem(pl.catalogId)
            if (!spec) return null
            const isSel = selectedId === pl.instanceId

            return (
              <g
                key={pl.instanceId}
                transform={`translate(${pl.x}, ${pl.y})`}
                onPointerDown={e => {
                  if (e.button !== 0) return
                  e.stopPropagation()
                  onSelectPlacement(pl.instanceId)
                  onSelectWire(null)
                  setDrag({
                    kind: 'comp',
                    id: pl.instanceId,
                    startWorld: clientToWorld(e.clientX, e.clientY),
                    origPos: { x: pl.x, y: pl.y },
                    moved: false,
                  })
                }}
                className="cursor-move"
              >
                {isSel && (
                  <rect
                    x={-spec.width / 2 - 5}
                    y={-spec.height / 2 - 5}
                    width={spec.width + 10}
                    height={spec.height + 10}
                    rx={8}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    strokeDasharray="5,3"
                  />
                )}

                <g transform={`rotate(${pl.rotation})`}>
                  <HardwareSvg
                    placement={pl}
                    spec={spec}
                    runtime={runtime}
                    hoveredStripId={hoveredStripId}
                    hoveredHoleEp={hoveredEndpoint?.ep}
                    pendingEndpoint={pendingEp?.ep}
                    onHoleHover={(stripId, holeEp, holePos) => {
                      setHoveredStripId(stripId)
                      setHoveredEndpoint(holeEp && holePos ? { ep: holeEp, pos: holePos } : null)
                    }}
                    onHoleClick={(holeId, hx, hy) =>
                      handleEndpointPress(`hole:${pl.instanceId}:${holeId}`, { x: hx, y: hy })
                    }
                    onHolePointerUp={holeId => handleEndpointRelease(`hole:${pl.instanceId}:${holeId}`)}
                  />
                </g>

                {/* Label above component */}
                <text
                  x={0}
                  y={-spec.height / 2 - 10}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={600}
                  fill="var(--fg)"
                  style={{ pointerEvents: 'none' }}
                >
                  {pl.label}
                </text>

                {/* Component Pins (non-overlapping exact hit targets) */}
                {spec.pins.map(pin => {
                  const worldPos = getPinWorldPos(pl, pin)
                  const lx = worldPos.x - pl.x
                  const ly = worldPos.y - pl.y
                  const ep = `pin:${pl.instanceId}:${pin.id}`
                  const isHov = hoveredEndpoint?.ep === ep
                  const isPend = pendingEp?.ep === ep
                  const pinV = runtime?.pinOutputs[`${pl.instanceId}:${pin.id}`]
                  const pinFill =
                    isPend
                      ? '#ffb020'
                      : isHov
                      ? '#00d4aa'
                      : pin.role === 'power'
                      ? '#ef4444'
                      : pin.role === 'ground'
                      ? '#334155'
                      : pinV && pinV > 0.5
                      ? '#00d4aa'
                      : '#38bdf8'

                  return (
                    <g
                      key={pin.id}
                      transform={`translate(${lx}, ${ly})`}
                      data-endpoint={ep}
                      onPointerEnter={() => setHoveredEndpoint({ ep, pos: worldPos })}
                      onPointerLeave={() =>
                        setHoveredEndpoint(curr => (curr?.ep === ep ? null : curr))
                      }
                      onPointerDown={e => {
                        e.stopPropagation()
                        handleEndpointPress(ep, worldPos)
                      }}
                      onPointerUp={e => {
                        e.stopPropagation()
                        handleEndpointRelease(ep)
                      }}
                      className="cursor-crosshair"
                    >
                      {/* 13px diameter hit circle < 18px pin pitch -> zero adjacent pin overlap */}
                      <circle r={6.5} fill="transparent" />
                      <circle
                        r={isHov || isPend ? 5.2 : 3.8}
                        fill={pinFill}
                        stroke={isHov || isPend ? '#ffffff' : '#0b0e14'}
                        strokeWidth={isHov || isPend ? 1.5 : 1.1}
                      />
                      {(spec.group === 'Microcontrollers' || spec.pins.length <= 5) && (
                        <text
                          x={lx < 0 ? -8 : lx > 0 ? 8 : 0}
                          y={lx === 0 ? 13 : 3}
                          textAnchor={lx < 0 ? 'end' : lx > 0 ? 'start' : 'middle'}
                          fontSize={7.8}
                          fontWeight={isHov ? 'bold' : 'normal'}
                          fill={isHov ? 'var(--accent)' : 'var(--muted)'}
                          className="font-mono"
                          style={{ pointerEvents: 'none' }}
                        >
                          {pin.name}
                        </text>
                      )}
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* Routed Color-Coded Jumper Wires */}
          {routedWires.map(({ wire: w, p1, p2, d }) => {
            const isSel = selectedWireId === w.id
            return (
              <g
                key={w.id}
                onPointerDown={e => {
                  e.stopPropagation()
                  onSelectWire(w.id)
                  onSelectPlacement(null)
                }}
                className="cursor-pointer"
              >
                <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
                <path
                  d={d}
                  fill="none"
                  stroke={isSel ? '#ffb020' : w.color}
                  strokeWidth={isSel ? 4.2 : 2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={w.style === 'F-F' ? '7,3' : undefined}
                />
                <circle cx={p1.x} cy={p1.y} r={3.4} fill={w.color} stroke="#0b0e14" strokeWidth={1} />
                <circle cx={p2.x} cy={p2.y} r={3.4} fill={w.color} stroke="#0b0e14" strokeWidth={1} />
              </g>
            )
          })}

          {/* Live Routed Pending Jumper Wire Preview */}
          {pendingPreviewPath && (
            <path
              d={pendingPreviewPath}
              fill="none"
              stroke={wireColor}
              strokeWidth={2.5}
              strokeDasharray="5,4"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ pointerEvents: 'none' }}
            />
          )}

          {/* Crisp Floating Pin / Hole Hover Tooltip */}
          {hoveredEndpoint && (
            <g
              transform={`translate(${hoveredEndpoint.pos.x + 10}, ${hoveredEndpoint.pos.y - 16})`}
              style={{ pointerEvents: 'none' }}
            >
              <rect
                x={-4}
                y={-11}
                width={formatEndpointLabel(hoveredEndpoint.ep, placements).length * 6.5 + 10}
                height={16}
                rx={4}
                fill="#0b0e14"
                stroke="#00d4aa"
                strokeWidth={1}
                opacity={0.92}
              />
              <text x={1} y={0} fontSize={9.5} fill="#00d4aa" className="font-mono" fontWeight="bold">
                {formatEndpointLabel(hoveredEndpoint.ep, placements)}
              </text>
            </g>
          )}
        </g>
      </svg>

      <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-card/90 border border-border text-[11px] font-mono text-muted pointer-events-none">
        Breadboard Lab ({routingMode}) • Zoom {Math.round(zoom * 100)}% • Parts {placements.length} • Wires {wires.length}
      </div>
    </div>
  )
}
