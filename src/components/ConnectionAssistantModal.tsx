import React, { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Link2, Play, X } from 'lucide-react'
import { EXPANDED_HARDWARE_CATALOG, getHardwareCatalogItem } from '../data/expandedCatalog'
import { MICROCONTROLLERS_CATALOG } from '../data/microcontrollersCatalog'
import { buildAutoWiredSetup, generateConnectionPlan } from '../engine/connectionAssistant'
import { BreadboardPlacement, BreadboardWire } from '../types/hardware'

interface ConnectionAssistantModalProps {
  open: boolean
  initialModuleId?: string
  onClose: () => void
  onApplyAutoWire: (
    placements: BreadboardPlacement[],
    wires: BreadboardWire[],
    sampleCode: string
  ) => void
}

export const ConnectionAssistantModal: React.FC<ConnectionAssistantModalProps> = ({
  open,
  initialModuleId,
  onClose,
  onApplyAutoWire,
}) => {
  const [mcuId, setMcuId] = useState<string>('mcu_arduino_uno_r3')
  const [moduleId, setModuleId] = useState<string>(initialModuleId || 'sensor_hcsr04')

  React.useEffect(() => {
    if (initialModuleId) setModuleId(initialModuleId)
  }, [initialModuleId])

  const connectableModules = useMemo(
    () =>
      EXPANDED_HARDWARE_CATALOG.filter(
        c =>
          c.group !== 'Microcontrollers' &&
          c.group !== 'Breadboards' &&
          c.pins.length > 0
      ),
    []
  )

  const mcu = getHardwareCatalogItem(mcuId) || MICROCONTROLLERS_CATALOG[0]
  const target = getHardwareCatalogItem(moduleId) || connectableModules[0]
  const plan = useMemo(() => generateConnectionPlan(mcu, target), [mcu, target])

  if (!open) return null

  const handleAutoWire = () => {
    const built = buildAutoWiredSetup(mcu.id, target.id)
    if (built) {
      onApplyAutoWire(built.placements, built.wires, built.plan.recommendedCode)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-bold text-fg">
              Intelligent Component Connection Assistant
            </h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-card text-muted hover:text-fg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Selector Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded p-3">
              <label className="block text-[11px] font-semibold text-accent mb-1">
                1. Select Microcontroller / SBC ({MICROCONTROLLERS_CATALOG.length} Boards)
              </label>
              <select
                value={mcu.id}
                onChange={e => setMcuId(e.target.value)}
                className="w-full px-2.5 py-2 bg-bg-secondary border border-border rounded text-fg"
              >
                {MICROCONTROLLERS_CATALOG.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.boardClass}, {b.logicLevelV}V logic)
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-muted mt-1.5">
                {mcu.boardClass} • Logic: <strong className="text-fg">{mcu.logicLevelV} V</strong> • {mcu.operatingVoltage}
              </div>
            </div>

            <div className="bg-card border border-border rounded p-3">
              <label className="block text-[11px] font-semibold text-info mb-1">
                2. Select Sensor / Display / Actuator / Module ({connectableModules.length})
              </label>
              <select
                value={target.id}
                onChange={e => setModuleId(e.target.value)}
                className="w-full px-2.5 py-2 bg-bg-secondary border border-border rounded text-fg"
              >
                {connectableModules.map(m => (
                  <option key={m.id} value={m.id}>
                    [{m.group}] {m.name} ({m.operatingVoltage})
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-muted mt-1.5">
                Interface: <strong className="text-fg">{target.interfaceType}</strong> • Supply: {target.operatingVoltage}
              </div>
            </div>
          </div>

          {/* Voltage Compatibility Banner */}
          {plan.warnings.length > 0 ? (
            <div className="p-3 rounded border border-warning/60 bg-warning/10 space-y-1">
              {plan.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-warning">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 rounded border border-success/50 bg-success/10 flex items-center gap-2 text-success">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Voltage levels compatible! {mcu.name} ({mcu.logicLevelV}V) can interface directly with {target.name}.
              </span>
            </div>
          )}

          {/* Auto-Generated SVG Wiring Diagram */}
          <div className="bg-bg border border-border rounded p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Generated Pin-to-Pin Connection Diagram
              </span>
              <button
                onClick={handleAutoWire}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent text-bg font-semibold hover:opacity-90"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Auto-Wire in Breadboard Lab
              </button>
            </div>

            <svg viewBox="0 0 640 210" className="w-full h-48 bg-bg-secondary rounded border border-border/60">
              {/* MCU Box */}
              <rect x={24} y={24} width={170} height={162} rx={6} fill="#0f766e" stroke="#94a3b8" strokeWidth={1.5} />
              <text x={109} y={46} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#f8fafc">
                {mcu.symbol}
              </text>
              <text x={109} y={60} textAnchor="middle" fontSize={8.5} fill="#00d4aa">
                {mcu.logicLevelV}V {mcu.boardClass}
              </text>

              {/* Target Module Box */}
              <rect x={446} y={24} width={170} height={162} rx={6} fill="#1e3a8a" stroke="#60a5fa" strokeWidth={1.5} />
              <text x={531} y={46} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#f8fafc">
                {target.symbol}
              </text>
              <text x={531} y={60} textAnchor="middle" fontSize={8.5} fill="#93c5fd">
                {target.operatingVoltage}
              </text>

              {plan.suggestions.map((s, idx) => {
                const y = 80 + idx * 20
                if (y > 175) return null
                return (
                  <g key={idx}>
                    <text x={184} y={y + 3} textAnchor="end" fontSize={9.5} fill="#f8fafc" className="font-mono">
                      {s.fromPin.name}
                    </text>
                    <circle cx={194} cy={y} r={3.5} fill={s.wireColor} />
                    <path
                      d={`M 194 ${y} C 280 ${y}, 360 ${y}, 446 ${y}`}
                      fill="none"
                      stroke={s.wireColor}
                      strokeWidth={2.4}
                    />
                    <circle cx={446} cy={y} r={3.5} fill={s.wireColor} />
                    <text x={456} y={y + 3} textAnchor="start" fontSize={9.5} fill="#f8fafc" className="font-mono">
                      {s.toPin.name}
                    </text>
                    <text x={320} y={y - 4} textAnchor="middle" fontSize={8} fill="#94a3b8" className="font-mono">
                      {s.rationale}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Wiring Table */}
          <div className="bg-card border border-border rounded p-3">
            <h4 className="font-semibold text-fg uppercase tracking-wider mb-2">
              Pin Mapping Table
            </h4>
            <table className="w-full text-left font-mono text-[11px] border border-border">
              <thead className="bg-bg-secondary">
                <tr>
                  <th className="px-2.5 py-1.5 border border-border">{mcu.symbol} Pin</th>
                  <th className="px-2.5 py-1.5 border border-border">→</th>
                  <th className="px-2.5 py-1.5 border border-border">{target.symbol} Pin</th>
                  <th className="px-2.5 py-1.5 border border-border">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {plan.suggestions.map((s, i) => (
                  <tr key={i} className="odd:bg-bg-secondary/40">
                    <td className="px-2.5 py-1 border border-border text-accent">{s.fromPin.name}</td>
                    <td className="px-2.5 py-1 border border-border text-muted">→</td>
                    <td className="px-2.5 py-1 border border-border text-info">{s.toPin.name}</td>
                    <td className="px-2.5 py-1 border border-border text-muted">{s.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
