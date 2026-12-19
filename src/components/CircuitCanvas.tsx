import React, { useCallback, useMemo, useRef, useState } from 'react'
import { getComponentSpec } from '../data/componentLibrary'
import {
  ComponentInstance,
  ComponentSpec,
  ComponentType,
  SimulationResult,
  Wire,
  WireEndpoint,
  WireJunction,
} from '../types/circuit'
import {
  computeOrthogonalPath,
  distanceToSegment,
  getEndpointWorldPosition,
  getTerminalWorldPosition,
  GRID_SIZE,
  serializeEndpoint,
  snapPointToGrid,
  snapToGrid,
} from '../utils/geometry'
import { formatVoltage } from '../utils/units'
import { ComponentSymbolSvg } from './ComponentSymbolSvg'

export type CanvasTool = 'select' | 'pan' | 'junction'

interface CircuitCanvasProps {
  svgRef: React.RefObject<SVGSVGElement>
  components: ComponentInstance[]
  wires: Wire[]
  junctions: WireJunction[]
  selectedIds: string[]
  selectedWireId: string | null
  zoom: number
  pan: { x: number; y: number }
  tool: CanvasTool
  armedSpec: ComponentSpec | null
  showNodeVoltages: boolean
  simulationResult: SimulationResult | null
  onSelectComponents: (ids: string[]) => void
  onSelectWire: (wireId: string | null) => void
  onMoveComponents: (moves: { id: string; x: number; y: number }[], recordHistory: boolean) => void
  onPlaceComponent: (spec: ComponentSpec, pos: { x: number; y: number }) => void
  onAddWire: (from: WireEndpoint, to: WireEndpoint) => void
  onSplitWireWithJunction: (wireId: string, point: { x: number; y: number }, connectFrom?: WireEndpoint) => void
  onMoveJunction: (id: string, pos: { x: number; y: number }, recordHistory: boolean) => void
  onUpdateWireWaypoints: (wireId: string, waypoints: { x: number; y: number }[]) => void
  onToggleInteractiveComponent: (componentId: string) => void
  onChangePan: (pan: { x: number; y: number }) => void
  onChangeZoom: (zoom: number, pan?: { x: number; y: number }) => void
}

interface PendingWire {
  from: WireEndpoint
  startPos: { x: number; y: number }
  cursorPos: { x: number; y: number }
  dragMoved: boolean
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  svgRef,
  components,
  wires,
  junctions,
  selectedIds,
  selectedWireId,
  zoom,
  pan,
  tool,
  armedSpec,
  showNodeVoltages,
  simulationResult,
  onSelectComponents,
  onSelectWire,
  onMoveComponents,
  onPlaceComponent,
  onAddWire,
  onSplitWireWithJunction,
  onMoveJunction,
  onUpdateWireWaypoints,
  onToggleInteractiveComponent,
  onChangePan,
  onChangeZoom,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [pendingWire, setPendingWire] = useState<PendingWire | null>(null)
  const [hoverEndpointKey, setHoverEndpointKey] = useState<string | null>(null)

  const [dragState, setDragState] = useState<
    | { kind: 'pan'; startClientX: number; startClientY: number; startPan: { x: number; y: number } }
    | {
        kind: 'move'
        startWorld: { x: number; y: number }
        initialPositions: Map<string, { x: number; y: number }>
        moved: boolean
      }
    | { kind: 'junction'; id: string; moved: boolean }
    | { kind: 'marquee'; startWorld: { x: number; y: number }; currentWorld: { x: number; y: number } }
    | { kind: 'wireSegment'; wireId: string; moved: boolean }
    | null
  >(null)

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      }
    },
    [pan, zoom]
  )

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const factor = e.deltaY < 0 ? 1.12 : 0.89
    const nextZoom = Math.min(3, Math.max(0.25, Number((zoom * factor).toFixed(3))))
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    const worldX = (mouseX - pan.x) / zoom
    const worldY = (mouseY - pan.y) / zoom
    onChangeZoom(nextZoom, {
      x: mouseX - worldX * nextZoom,
      y: mouseY - worldY * nextZoom,
    })
  }

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const typeId = e.dataTransfer.getData('application/ece-component') as ComponentType
    if (!typeId) return
    const spec = getComponentSpec(typeId)
    if (!spec) return
    const world = snapPointToGrid(clientToWorld(e.clientX, e.clientY))
    onPlaceComponent(spec, world)
  }

  const handleBackgroundMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && (tool === 'pan' || e.altKey))) {
      setDragState({
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPan: { ...pan },
      })
      return
    }

    if (e.button !== 0) return

    const world = clientToWorld(e.clientX, e.clientY)
    const snapped = snapPointToGrid(world)

    if (armedSpec) {
      onPlaceComponent(armedSpec, snapped)
      return
    }

    if (pendingWire) {
      // Cancel pending wire on empty background click
      setPendingWire(null)
      return
    }

    onSelectWire(null)
    if (!e.shiftKey) {
      onSelectComponents([])
    }
    setDragState({
      kind: 'marquee',
      startWorld: world,
      currentWorld: world,
    })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    const world = clientToWorld(e.clientX, e.clientY)

    if (pendingWire) {
      const snapped = snapPointToGrid(world)
      const moved =
        pendingWire.dragMoved ||
        Math.hypot(snapped.x - pendingWire.startPos.x, snapped.y - pendingWire.startPos.y) > 8
      setPendingWire(prev => (prev ? { ...prev, cursorPos: snapped, dragMoved: moved } : null))
    }

    if (!dragState) return

    if (dragState.kind === 'pan') {
      onChangePan({
        x: dragState.startPan.x + (e.clientX - dragState.startClientX),
        y: dragState.startPan.y + (e.clientY - dragState.startClientY),
      })
    } else if (dragState.kind === 'move') {
      const dx = snapToGrid(world.x - dragState.startWorld.x)
      const dy = snapToGrid(world.y - dragState.startWorld.y)
      const moves: { id: string; x: number; y: number }[] = []
      dragState.initialPositions.forEach((pos, id) => {
        moves.push({ id, x: pos.x + dx, y: pos.y + dy })
      })
      onMoveComponents(moves, false)
      if (!dragState.moved && (dx !== 0 || dy !== 0)) {
        setDragState({ ...dragState, moved: true })
      }
    } else if (dragState.kind === 'junction') {
      const snapped = snapPointToGrid(world)
      onMoveJunction(dragState.id, snapped, false)
      if (!dragState.moved) setDragState({ ...dragState, moved: true })
    } else if (dragState.kind === 'wireSegment') {
      const snapped = snapPointToGrid(world)
      onUpdateWireWaypoints(dragState.wireId, [snapped])
      if (!dragState.moved) setDragState({ ...dragState, moved: true })
    } else if (dragState.kind === 'marquee') {
      setDragState({ ...dragState, currentWorld: world })
    }
  }

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!dragState) return

    if (dragState.kind === 'move' && dragState.moved) {
      const world = clientToWorld(e.clientX, e.clientY)
      const dx = snapToGrid(world.x - dragState.startWorld.x)
      const dy = snapToGrid(world.y - dragState.startWorld.y)
      const moves: { id: string; x: number; y: number }[] = []
      dragState.initialPositions.forEach((pos, id) => {
        moves.push({ id, x: pos.x + dx, y: pos.y + dy })
      })
      onMoveComponents(moves, true)
    } else if (dragState.kind === 'junction' && dragState.moved) {
      onMoveJunction(dragState.id, snapPointToGrid(clientToWorld(e.clientX, e.clientY)), true)
    } else if (dragState.kind === 'marquee') {
      const minX = Math.min(dragState.startWorld.x, dragState.currentWorld.x)
      const maxX = Math.max(dragState.startWorld.x, dragState.currentWorld.x)
      const minY = Math.min(dragState.startWorld.y, dragState.currentWorld.y)
      const maxY = Math.max(dragState.startWorld.y, dragState.currentWorld.y)
      if (maxX - minX > 8 || maxY - minY > 8) {
        const hitIds = components
          .filter(
            c => c.position.x >= minX && c.position.x <= maxX && c.position.y >= minY && c.position.y <= maxY
          )
          .map(c => c.id)
        onSelectComponents(hitIds)
      }
    }

    setDragState(null)
  }

  const handleEndpointMouseDown = (
    e: React.MouseEvent,
    ep: WireEndpoint,
    pos: { x: number; y: number }
  ) => {
    if (e.button !== 0) return
    e.stopPropagation()
    if (!pendingWire) {
      setPendingWire({ from: ep, startPos: pos, cursorPos: pos, dragMoved: false })
    }
  }

  const handleEndpointMouseUp = (e: React.MouseEvent, ep: WireEndpoint) => {
    if (!pendingWire || !pendingWire.dragMoved) return
    e.stopPropagation()
    if (serializeEndpoint(pendingWire.from) !== serializeEndpoint(ep)) {
      onAddWire(pendingWire.from, ep)
    }
    setPendingWire(null)
  }

  const handleEndpointClick = (e: React.MouseEvent, ep: WireEndpoint, pos: { x: number; y: number }) => {
    e.stopPropagation()
    if (!pendingWire) {
      setPendingWire({ from: ep, startPos: pos, cursorPos: pos, dragMoved: false })
    } else {
      const same = serializeEndpoint(pendingWire.from) === serializeEndpoint(ep)
      if (!same) {
        onAddWire(pendingWire.from, ep)
        setPendingWire(null)
      }
    }
  }

  const handleWireClick = (e: React.MouseEvent, wire: Wire, pts: { x: number; y: number }[]) => {
    e.stopPropagation()
    const world = clientToWorld(e.clientX, e.clientY)
    let bestPt = snapPointToGrid(world)
    let minD = Infinity
    for (let i = 0; i < pts.length - 1; i++) {
      const { dist, closest } = distanceToSegment(world, pts[i], pts[i + 1])
      if (dist < minD) {
        minD = dist
        bestPt = snapPointToGrid(closest)
      }
    }

    if (pendingWire) {
      onSplitWireWithJunction(wire.id, bestPt, pendingWire.from)
      setPendingWire(null)
      return
    }

    if (tool === 'junction') {
      onSplitWireWithJunction(wire.id, bestPt)
      return
    }

    onSelectWire(wire.id)
    onSelectComponents([])
  }

  const renderedWires = useMemo(() => {
    return wires
      .map(wire => {
        const p1 = getEndpointWorldPosition(wire.from, components, junctions, getComponentSpec)
        const p2 = getEndpointWorldPosition(wire.to, components, junctions, getComponentSpec)
        if (!p1 || !p2) return null
        const pts = computeOrthogonalPath(p1, p2, wire.waypoints)
        const d = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ')

        // Color wire according to simulation node voltage / digital state
        let wireColor = 'var(--muted)'
        if (simulationResult) {
          const epKey = serializeEndpoint(wire.from)
          const nodeId = simulationResult.terminalNodeMap[epKey]
          if (simulationResult.digitalResult && nodeId) {
            wireColor = simulationResult.digitalResult.nodeStates[nodeId] === 1 ? '#00d4aa' : '#475569'
          } else if (nodeId) {
            const v = simulationResult.nodeVoltages[nodeId] ?? 0
            if (v > 0.1) wireColor = '#00d4aa'
            else if (v < -0.1) wireColor = '#38bdf8'
            else wireColor = '#64748b'
          }
        }
        return { wire, pts, d, wireColor }
      })
      .filter(Boolean) as {
      wire: Wire
      pts: { x: number; y: number }[]
      d: string
      wireColor: string
    }[]
  }, [wires, components, junctions, simulationResult])

  const getPrimaryValueLabel = (comp: ComponentInstance) => {
    const p = comp.properties
    if (p.resistance) return `${p.resistance}Ω`
    if (p.capacitance) return `${p.capacitance}F`
    if (p.inductance) return `${p.inductance}H`
    if (p.voltage) return `${p.voltage}V`
    if (p.amplitude) return `${p.amplitude}V @ ${p.frequency || ''}Hz`
    if (p.current) return `${p.current}A`
    if (p.zenerVoltage) return `Vz=${p.zenerVoltage}V`
    if (p.model) return String(p.model)
    return ''
  }

  const pendingPath = pendingWire
    ? computeOrthogonalPath(pendingWire.startPos, pendingWire.cursorPos)
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
        .join(' ')
    : null

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 overflow-hidden bg-bg select-none ${
        tool === 'pan'
          ? 'cursor-grab active:cursor-grabbing'
          : armedSpec || pendingWire || tool === 'junction'
          ? 'cursor-crosshair'
          : 'cursor-default'
      }`}
      onDragOver={e => e.preventDefault()}
      onDrop={handleCanvasDrop}
      onWheel={handleWheel}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Status Banner inside canvas */}
      {(armedSpec || pendingWire || tool === 'junction') && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-card/95 border border-accent text-xs text-fg shadow-lg flex items-center gap-2 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          {armedSpec
            ? `Click on canvas to place ${armedSpec.name}`
            : pendingWire
            ? 'Click target terminal, junction, or wire to complete connection (click empty space to cancel)'
            : 'Junction tool: Click any wire to add a branching junction'}
        </div>
      )}

      <svg
        ref={svgRef}
        className="w-full h-full block"
        onMouseDown={handleBackgroundMouseDown}
      >
        <defs>
          <pattern
            id="minorGrid"
            width={GRID_SIZE}
            height={GRID_SIZE}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
          >
            <path
              d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`}
              fill="none"
              stroke="var(--grid-minor)"
              strokeWidth={1 / zoom}
            />
          </pattern>
          <pattern
            id="majorGrid"
            width={GRID_SIZE * 5}
            height={GRID_SIZE * 5}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
          >
            <rect width={GRID_SIZE * 5} height={GRID_SIZE * 5} fill="url(#minorGrid)" />
            <path
              d={`M ${GRID_SIZE * 5} 0 L 0 0 0 ${GRID_SIZE * 5}`}
              fill="none"
              stroke="var(--grid-major)"
              strokeWidth={1.2 / zoom}
            />
          </pattern>
        </defs>

        {/* Infinite Grid Background */}
        <rect
          width="100%"
          height="100%"
          fill="url(#majorGrid)"
          style={{ pointerEvents: 'none' }}
        />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Wires */}
          {renderedWires.map(({ wire, pts, d, wireColor }) => {
            const isSel = selectedWireId === wire.id
            const mid = pts[Math.floor(pts.length / 2)]
            return (
              <g key={wire.id}>
                {/* Wide invisible hit target */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={12}
                  className="cursor-pointer"
                  onMouseDown={e => {
                    if (e.button === 0 && !pendingWire && tool !== 'junction') {
                      e.stopPropagation()
                      onSelectWire(wire.id)
                      onSelectComponents([])
                    }
                  }}
                  onClick={e => handleWireClick(e, wire, pts)}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={isSel ? 'var(--warning)' : wireColor}
                  strokeWidth={isSel ? 3 : 2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ pointerEvents: 'none' }}
                />
                {isSel && mid && (
                  <circle
                    cx={mid.x}
                    cy={mid.y}
                    r={5}
                    fill="var(--warning)"
                    stroke="var(--bg)"
                    strokeWidth={1.5}
                    className="cursor-move"
                    onMouseDown={e => {
                      e.stopPropagation()
                      setDragState({ kind: 'wireSegment', wireId: wire.id, moved: false })
                    }}
                  />
                )}
              </g>
            )
          })}

          {/* Pending Wire Preview */}
          {pendingPath && (
            <path
              d={pendingPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeDasharray="5,4"
              style={{ pointerEvents: 'none' }}
            />
          )}

          {/* Junctions */}
          {junctions.map(j => {
            const ep: WireEndpoint = { kind: 'junction', junctionId: j.id }
            const key = serializeEndpoint(ep)
            const hovered = hoverEndpointKey === key
            return (
              <g
                key={j.id}
                transform={`translate(${j.x}, ${j.y})`}
                onMouseEnter={() => setHoverEndpointKey(key)}
                onMouseLeave={() => setHoverEndpointKey(null)}
                onMouseDown={e => {
                  if (e.button === 0 && !pendingWire) {
                    e.stopPropagation()
                    setDragState({ kind: 'junction', id: j.id, moved: false })
                  }
                }}
                onClick={e => handleEndpointClick(e, ep, { x: j.x, y: j.y })}
                className="cursor-pointer"
              >
                <circle r={hovered ? 7 : 4.5} fill="var(--accent)" stroke="var(--bg)" strokeWidth={1.5} />
              </g>
            )
          })}

          {/* Components */}
          {components.map(comp => {
            const spec = getComponentSpec(comp.type)
            if (!spec) return null
            const isSelected = selectedIds.includes(comp.id)
            const branchCurrent = simulationResult?.branchCurrents[comp.id] ?? 0
            const digitalOut = simulationResult?.digitalResult?.componentOutputs[comp.id]?.['t1']
            const instReading = simulationResult?.instrumentReadings[comp.id]

            return (
              <g
                key={comp.id}
                transform={`translate(${comp.position.x}, ${comp.position.y})`}
                onMouseDown={e => {
                  if (e.button !== 0 || tool === 'pan') return
                  e.stopPropagation()
                  onSelectWire(null)
                  let nextSel = selectedIds
                  if (e.shiftKey) {
                    nextSel = isSelected
                      ? selectedIds.filter(id => id !== comp.id)
                      : [...selectedIds, comp.id]
                    onSelectComponents(nextSel)
                  } else if (!isSelected) {
                    nextSel = [comp.id]
                    onSelectComponents(nextSel)
                  }
                  const initialPositions = new Map<string, { x: number; y: number }>()
                  for (const id of nextSel) {
                    const found = components.find(c => c.id === id)
                    if (found) initialPositions.set(id, { ...found.position })
                  }
                  setDragState({
                    kind: 'move',
                    startWorld: clientToWorld(e.clientX, e.clientY),
                    initialPositions,
                    moved: false,
                  })
                }}
                onDoubleClick={e => {
                  e.stopPropagation()
                  onToggleInteractiveComponent(comp.id)
                }}
                className="cursor-move"
              >
                {/* Selection highlight */}
                {isSelected && (
                  <rect
                    x={-spec.width / 2 - 6}
                    y={-spec.height / 2 - 6}
                    width={spec.width + 12}
                    height={spec.height + 12}
                    rx={6}
                    fill="var(--accent-dim)"
                    stroke="var(--accent)"
                    strokeWidth={1.5}
                    strokeDasharray="4,3"
                  />
                )}

                {/* Rotated SVG symbol */}
                <g transform={`rotate(${comp.rotation})`}>
                  <ComponentSymbolSvg
                    component={comp}
                    branchCurrent={branchCurrent}
                    digitalState={digitalOut}
                    instrumentReading={instReading}
                    isSelected={isSelected}
                  />
                </g>

                {/* Label and Value (unrotated for readability) */}
                {comp.type !== ComponentType.Ground && (
                  <text
                    x={0}
                    y={-spec.height / 2 - 8}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="var(--fg)"
                    style={{ pointerEvents: 'none' }}
                  >
                    {comp.label}
                  </text>
                )}
                {getPrimaryValueLabel(comp) && (
                  <text
                    x={0}
                    y={spec.height / 2 + 16}
                    textAnchor="middle"
                    fontSize={10}
                    fill="var(--muted)"
                    className="font-mono"
                    style={{ pointerEvents: 'none' }}
                  >
                    {getPrimaryValueLabel(comp)}
                  </text>
                )}

                {/* Terminals */}
                {spec.terminals.map(term => {
                  const worldPos = getTerminalWorldPosition(comp, term)
                  const localX = worldPos.x - comp.position.x
                  const localY = worldPos.y - comp.position.y
                  const ep: WireEndpoint = {
                    kind: 'terminal',
                    componentId: comp.id,
                    terminalId: term.id,
                  }
                  const epKey = serializeEndpoint(ep)
                  const isHovered = hoverEndpointKey === epKey
                  const isPendingStart =
                    pendingWire && serializeEndpoint(pendingWire.from) === epKey
                  const nodeId = simulationResult?.terminalNodeMap[`${comp.id}:${term.id}`]
                  const nodeV = nodeId ? simulationResult?.nodeVoltages[nodeId] : undefined

                  return (
                    <g
                      key={term.id}
                      transform={`translate(${localX}, ${localY})`}
                      onMouseEnter={() => setHoverEndpointKey(epKey)}
                      onMouseLeave={() => setHoverEndpointKey(null)}
                      onMouseDown={e => handleEndpointMouseDown(e, ep, worldPos)}
                      onMouseUp={e => handleEndpointMouseUp(e, ep)}
                      onClick={e => handleEndpointClick(e, ep, worldPos)}
                      className="cursor-crosshair"
                    >
                      <circle r={10} fill="transparent" />
                      <circle
                        r={isHovered || isPendingStart ? 5.5 : 3.5}
                        fill={
                          isPendingStart
                            ? 'var(--warning)'
                            : isHovered
                            ? 'var(--accent)'
                            : 'var(--bg-secondary)'
                        }
                        stroke="var(--accent)"
                        strokeWidth={1.6}
                      />
                      {(isHovered || (showNodeVoltages && nodeV !== undefined && nodeId !== 'GND' && term.id === 't1')) && (
                        <text
                          x={8}
                          y={-6}
                          fontSize={10}
                          fill="var(--accent)"
                          className="font-mono"
                          style={{ pointerEvents: 'none' }}
                        >
                          {isHovered ? term.label : nodeId}
                          {nodeV !== undefined ? ` (${formatVoltage(nodeV)})` : ''}
                        </text>
                      )}
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* Marquee selection box */}
          {dragState?.kind === 'marquee' && (
            <rect
              x={Math.min(dragState.startWorld.x, dragState.currentWorld.x)}
              y={Math.min(dragState.startWorld.y, dragState.currentWorld.y)}
              width={Math.abs(dragState.currentWorld.x - dragState.startWorld.x)}
              height={Math.abs(dragState.currentWorld.y - dragState.startWorld.y)}
              fill="var(--accent-dim)"
              stroke="var(--accent)"
              strokeWidth={1 / zoom}
              strokeDasharray="4,3"
            />
          )}
        </g>
      </svg>

      {/* Canvas HUD */}
      <div className="absolute bottom-3 right-3 flex items-center gap-2 px-2.5 py-1 rounded bg-card/90 border border-border text-[11px] text-muted font-mono pointer-events-none">
        <span>Zoom: {Math.round(zoom * 100)}%</span>
        <span>•</span>
        <span>Components: {components.length}</span>
        <span>•</span>
        <span>Wires: {wires.length}</span>
      </div>
    </div>
  )
}
