import React from 'react'
import {
  BB_HOLE_PITCH,
  BB_ROW_LETTERS,
  getBreadboardGeometry,
  listBreadboardHoles,
} from '../engine/breadboardEngine'
import { BreadboardPlacement, HardwareCatalogItem, McuRuntimeState } from '../types/hardware'

interface HardwareSvgProps {
  placement: BreadboardPlacement
  spec: HardwareCatalogItem
  runtime?: McuRuntimeState | null
  hoveredStripId?: string | null
  hoveredHoleEp?: string | null
  pendingEndpoint?: string | null
  onHoleClick?: (holeId: string, x: number, y: number) => void
  onHolePointerUp?: (holeId: string) => void
  onHoleHover?: (stripId: string | null, holeEp: string | null, holePos?: { x: number; y: number }) => void
}

export const HardwareSvg: React.FC<HardwareSvgProps> = ({
  placement,
  spec,
  runtime,
  hoveredStripId,
  hoveredHoleEp,
  pendingEndpoint,
  onHoleClick,
  onHolePointerUp,
  onHoleHover,
}) => {
  // 1. Breadboard Rendering
  if (spec.group === 'Breadboards' && spec.id !== 'bb_power_module') {
    const geom = getBreadboardGeometry(spec)
    const holes = listBreadboardHoles(placement)
    const railHalfW = ((geom.cols - 1) * BB_HOLE_PITCH) / 2
    return (
      <g>
        {/* Outer ABS plastic body */}
        <rect
          x={-geom.width / 2}
          y={-geom.height / 2}
          width={geom.width}
          height={geom.height}
          rx={8}
          fill="#f1f5f9"
          stroke="#94a3b8"
          strokeWidth={2}
        />
        {/* Center DIP trench */}
        <rect
          x={-geom.width / 2 + 12}
          y={-6}
          width={geom.width - 24}
          height={12}
          rx={2}
          fill="#cbd5e1"
        />
        {/* Colored Power Rail Lines */}
        {geom.hasRails && (
          <>
            <line x1={-railHalfW} y1={-96} x2={railHalfW} y2={-96} stroke="#ef4444" strokeWidth={1.8} />
            <line x1={-railHalfW} y1={-71} x2={railHalfW} y2={-71} stroke="#2563eb" strokeWidth={1.8} />
            <line x1={-railHalfW} y1={71} x2={railHalfW} y2={71} stroke="#ef4444" strokeWidth={1.8} />
            <line x1={-railHalfW} y1={96} x2={railHalfW} y2={96} stroke="#2563eb" strokeWidth={1.8} />
            <text x={-geom.width / 2 + 10} y={-87} fontSize={9} fill="#ef4444" fontWeight="bold">+</text>
            <text x={-geom.width / 2 + 10} y={-75} fontSize={9} fill="#2563eb" fontWeight="bold">−</text>
            <text x={-geom.width / 2 + 10} y={81} fontSize={9} fill="#ef4444" fontWeight="bold">+</text>
            <text x={-geom.width / 2 + 10} y={93} fontSize={9} fill="#2563eb" fontWeight="bold">−</text>
          </>
        )}

        {/* Row Labels A-E, F-J */}
        {BB_ROW_LETTERS.map((row, idx) => {
          const yOff = geom.hasRails
            ? idx < 5
              ? -60 + idx * 12
              : 12 + (idx - 5) * 12
            : idx < 5
            ? -54 + idx * 12
            : 12 + (idx - 5) * 12
          return (
            <text
              key={row}
              x={-geom.width / 2 + 11}
              y={yOff + 3}
              fontSize={7.5}
              fill="#475569"
              fontWeight="bold"
              className="font-mono"
            >
              {row}
            </text>
          )
        })}

        {/* Column Numbers (top & bottom for easy alignment) */}
        {Array.from({ length: geom.cols }, (_, i) => i + 1)
          .filter(c => c === 1 || c % 5 === 0)
          .map(c => (
            <g key={c}>
              <text
                x={geom.startX + (c - 1) * BB_HOLE_PITCH}
                y={geom.hasRails ? -65 : -59}
                textAnchor="middle"
                fontSize={7}
                fill="#475569"
                className="font-mono"
              >
                {c}
              </text>
              <text
                x={geom.startX + (c - 1) * BB_HOLE_PITCH}
                y={69}
                textAnchor="middle"
                fontSize={7}
                fill="#475569"
                className="font-mono"
              >
                {c}
              </text>
            </g>
          ))}

        {/* Individual Tie-Point Holes (each hole has exact non-overlapping 10x10 hit target) */}
        {holes.map(h => {
          // Compute local coordinates relative to unrotated breadboard center
          const norm = ((placement.rotation % 360) + 360) % 360
          const wx = h.x - placement.x
          const wy = h.y - placement.y
          let lx = wx
          let ly = wy
          if (norm === 90) {
            lx = wy
            ly = -wx
          } else if (norm === 180) {
            lx = -wx
            ly = -wy
          } else if (norm === 270) {
            lx = -wy
            ly = wx
          }

          const ep = `hole:${placement.instanceId}:${h.holeId}`
          const stripHighlighted = hoveredStripId === `${placement.instanceId}:${h.stripId}`
          const isExactHover = hoveredHoleEp === ep
          const isPending = pendingEndpoint === ep
          return (
            <g
              key={h.holeId}
              transform={`translate(${lx}, ${ly})`}
              data-endpoint={ep}
              onPointerEnter={() => onHoleHover?.(`${placement.instanceId}:${h.stripId}`, ep, { x: h.x, y: h.y })}
              onPointerLeave={() => onHoleHover?.(null, null)}
              onPointerDown={e => {
                e.stopPropagation()
                onHoleClick?.(h.holeId, h.x, h.y)
              }}
              onPointerUp={e => {
                e.stopPropagation()
                onHolePointerUp?.(h.holeId)
              }}
              className="cursor-crosshair"
            >
              {/* Exact 10x10 non-overlapping hit cell (< 12px pitch) */}
              <rect x={-5} y={-5} width={10} height={10} fill="transparent" />
              {stripHighlighted && !isExactHover && !isPending && (
                <rect
                  x={-4.5}
                  y={-4.5}
                  width={9}
                  height={9}
                  rx={2}
                  fill="none"
                  stroke="#00d4aa"
                  strokeWidth={1.1}
                />
              )}
              <rect
                x={isExactHover || isPending ? -4.2 : -3.2}
                y={isExactHover || isPending ? -4.2 : -3.2}
                width={isExactHover || isPending ? 8.4 : 6.4}
                height={isExactHover || isPending ? 8.4 : 6.4}
                rx={1.5}
                fill={isPending ? '#ffb020' : isExactHover ? '#00d4aa' : '#1e293b'}
                stroke={isPending ? '#b45309' : isExactHover ? '#0f172a' : '#64748b'}
                strokeWidth={isExactHover || isPending ? 1.3 : 0.7}
              />
            </g>
          )
        })}
      </g>
    )
  }

  // 2. Microcontrollers & SBCs
  if (spec.group === 'Microcontrollers') {
    const pcbColor =
      spec.subCategory === 'Arduino'
        ? '#0f766e'
        : spec.subCategory === 'Raspberry Pi'
        ? '#15803d'
        : spec.subCategory === 'ESP'
        ? '#1e293b'
        : '#1d4ed8'
    const isSbc = spec.boardClass === 'Single-Board Computer'
    return (
      <g>
        <rect
          x={-spec.width / 2}
          y={-spec.height / 2}
          width={spec.width}
          height={spec.height}
          rx={6}
          fill={pcbColor}
          stroke="#94a3b8"
          strokeWidth={1.6}
        />
        {/* USB Port */}
        <rect x={-16} y={-spec.height / 2 - 4} width={32} height={14} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
        {/* Main Processor IC */}
        <rect x={-26} y={-22} width={52} height={44} rx={3} fill="#0f172a" stroke="#64748b" strokeWidth={1} />
        <text x={0} y={-2} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#f8fafc" className="font-mono">
          {spec.symbol}
        </text>
        <text x={0} y={11} textAnchor="middle" fontSize={7.5} fill="#00d4aa" className="font-mono">
          {isSbc ? 'SBC 3.3V' : `MCU ${spec.logicLevelV}V`}
        </text>
        {/* Onboard Power / Status LED */}
        <circle
          cx={0}
          cy={spec.height / 2 - 14}
          r={4}
          fill={runtime?.running ? '#22c55e' : '#14532d'}
          stroke="#0f172a"
          strokeWidth={1}
        />
      </g>
    )
  }

  // 3. LEDs
  if (spec.group === 'LEDs') {
    const hex = String(placement.properties.hex || '#ef4444')
    const actState = runtime?.actuatorStates[placement.instanceId] || ''
    const isOn = actState.startsWith('ON')
    const brightness = Number(placement.properties.brightness ?? 100) / 100
    return (
      <g>
        {isOn && <circle cx={0} cy={-4} r={22} fill={hex} opacity={0.35 * brightness} />}
        <circle
          cx={0}
          cy={-4}
          r={13}
          fill={isOn ? hex : 'var(--card)'}
          fillOpacity={isOn ? Math.max(0.35, brightness) : 1}
          stroke={hex}
          strokeWidth={2.2}
        />
        <line x1={-10} y1={9} x2={-10} y2={26} stroke="#94a3b8" strokeWidth={2} />
        <line x1={10} y1={9} x2={10} y2={26} stroke="#64748b" strokeWidth={2} />
      </g>
    )
  }

  // 4. Resistors
  if (spec.group === 'Resistors') {
    return (
      <g>
        <line x1={-20} y1={0} x2={-10} y2={26} stroke="#94a3b8" strokeWidth={2} />
        <line x1={20} y1={0} x2={10} y2={26} stroke="#94a3b8" strokeWidth={2} />
        <rect x={-24} y={-9} width={48} height={18} rx={5} fill="#e2c799" stroke="#92400e" strokeWidth={1.2} />
        <rect x={-16} y={-9} width={4} height={18} fill="#78350f" />
        <rect x={-6} y={-9} width={4} height={18} fill="#dc2626" />
        <rect x={4} y={-9} width={4} height={18} fill="#eab308" />
        <rect x={14} y={-9} width={4} height={18} fill="#ca8a04" />
      </g>
    )
  }

  // 5. Displays (LCD / OLED) with Live Text!
  if (spec.group === 'Displays') {
    const lines = runtime?.displayLines[placement.instanceId] || [
      String(placement.properties.line1 || spec.symbol),
      String(placement.properties.line2 || 'Ready'),
    ]
    const isOled = spec.id.includes('oled')
    return (
      <g>
        <rect
          x={-spec.width / 2}
          y={-spec.height / 2}
          width={spec.width}
          height={spec.height}
          rx={5}
          fill={isOled ? '#0f172a' : '#166534'}
          stroke="#64748b"
          strokeWidth={1.6}
        />
        <rect
          x={-spec.width / 2 + 8}
          y={-spec.height / 2 + 8}
          width={spec.width - 16}
          height={spec.height - 22}
          rx={3}
          fill={isOled ? '#020617' : '#84cc16'}
          stroke="#334155"
        />
        <text
          x={0}
          y={-6}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight="bold"
          fill={isOled ? '#38bdf8' : '#052e16'}
          className="font-mono"
        >
          {lines[0]?.slice(0, 16)}
        </text>
        <text
          x={0}
          y={6}
          textAnchor="middle"
          fontSize={8}
          fill={isOled ? '#00d4aa' : '#052e16'}
          className="font-mono"
        >
          {lines[1]?.slice(0, 16)}
        </text>
      </g>
    )
  }

  // 6. Sensors (HC-SR04, PIR, MQ, generic module PCB)
  if (spec.group === 'Sensors') {
    const isUltrasonic = spec.id === 'sensor_hcsr04' || spec.id === 'sensor_jsnsr04t'
    const isPir = spec.id === 'sensor_pir_hcsr501'
    return (
      <g>
        <rect
          x={-spec.width / 2}
          y={-spec.height / 2}
          width={spec.width}
          height={spec.height}
          rx={6}
          fill="#1e3a8a"
          stroke="#60a5fa"
          strokeWidth={1.5}
        />
        {isUltrasonic && (
          <>
            <circle cx={-20} cy={-4} r={14} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
            <circle cx={-20} cy={-4} r={8} fill="#1e293b" />
            <circle cx={20} cy={-4} r={14} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
            <circle cx={20} cy={-4} r={8} fill="#1e293b" />
          </>
        )}
        {isPir && (
          <circle cx={0} cy={-4} r={18} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1.5} />
        )}
        <text
          x={0}
          y={isUltrasonic || isPir ? 18 : 2}
          textAnchor="middle"
          fontSize={9}
          fontWeight="bold"
          fill="#f8fafc"
          className="font-mono"
        >
          {spec.symbol}
        </text>
      </g>
    )
  }

  // 7. Generic Hardware Modules (Power, Communication, Interfacing, Motors, Connectors)
  const moduleFill =
    spec.group === 'Power Supplies'
      ? '#7c2d12'
      : spec.group === 'Communication'
      ? '#312e81'
      : spec.group === 'Motors & Actuators'
      ? '#374151'
      : '#1e293b'

  return (
    <g>
      <rect
        x={-spec.width / 2}
        y={-spec.height / 2}
        width={spec.width}
        height={spec.height}
        rx={5}
        fill={moduleFill}
        stroke="var(--accent)"
        strokeWidth={1.5}
      />
      <text x={0} y={2} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#f8fafc" className="font-mono">
        {spec.symbol}
      </text>
      {runtime?.actuatorStates[placement.instanceId] && (
        <text x={0} y={14} textAnchor="middle" fontSize={7.5} fill="#00d4aa" className="font-mono">
          {runtime.actuatorStates[placement.instanceId].slice(0, 18)}
        </text>
      )}
    </g>
  )
}
