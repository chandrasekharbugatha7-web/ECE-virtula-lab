import React from 'react'
import { Cpu, ExternalLink, Info, Link2, ShieldAlert, X } from 'lucide-react'
import { HardwareCatalogItem } from '../types/hardware'
import { HardwareSvg } from './HardwareSvg'

interface ComponentInfoModalProps {
  spec: HardwareCatalogItem | null
  onClose: () => void
  onPlaceInWorkbench?: (spec: HardwareCatalogItem) => void
  onOpenConnectionAssistant?: (spec: HardwareCatalogItem) => void
}

export const ComponentInfoModal: React.FC<ComponentInfoModalProps> = ({
  spec,
  onClose,
  onPlaceInWorkbench,
  onOpenConnectionAssistant,
}) => {
  if (!spec) return null

  const previewPlacement = {
    instanceId: 'preview',
    catalogId: spec.id,
    label: spec.symbol,
    x: 0,
    y: 0,
    rotation: 0,
    properties: { ...spec.defaultProperties },
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-bold text-fg">{spec.name}</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-accent-dim text-accent">
              {spec.symbol}
            </span>
            {spec.boardClass && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-info/20 text-info">
                {spec.boardClass}
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-card text-muted hover:text-fg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Top Overview + Realistic SVG Image */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-bg border border-border rounded p-3 flex flex-col items-center justify-center min-h-[160px]">
              <svg
                viewBox={`${-Math.max(120, spec.width / 2 + 40)} ${-Math.max(85, spec.height / 2 + 30)} ${Math.max(240, spec.width + 80)} ${Math.max(170, spec.height + 60)}`}
                className="w-full h-40"
              >
                <HardwareSvg placement={previewPlacement} spec={spec} />
                {spec.pins.map(pin => (
                  <g key={pin.id} transform={`translate(${pin.dx}, ${pin.dy})`}>
                    <circle r={4} fill={pin.role === 'power' ? '#ef4444' : pin.role === 'ground' ? '#475569' : '#38bdf8'} />
                    <text
                      x={pin.dx < 0 ? -7 : pin.dx > 0 ? 7 : 0}
                      y={pin.dx === 0 ? 13 : 3}
                      textAnchor={pin.dx < 0 ? 'end' : pin.dx > 0 ? 'start' : 'middle'}
                      fontSize={8}
                      fill="var(--fg)"
                      className="font-mono"
                    >
                      {pin.name}
                    </text>
                  </g>
                ))}
              </svg>
              <span className="text-[10px] text-muted mt-1">Pinout &amp; Package Illustration</span>
            </div>

            <div className="md:col-span-2 bg-card border border-border rounded p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-info">
                  {spec.group} • {spec.subCategory}
                </span>
                <a
                  href={spec.datasheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                >
                  Datasheet Reference <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-fg/90 leading-relaxed">{spec.description}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border/60">
                <div>
                  <div className="text-[10px] text-muted">Operating Voltage</div>
                  <div className="font-mono font-semibold text-fg">{spec.operatingVoltage}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted">Current Requirement</div>
                  <div className="font-mono font-semibold text-fg">{spec.currentRequirement}</div>
                </div>
                <div>
                  <div className="text-[10px] text-muted">Interface</div>
                  <div className="font-mono font-semibold text-accent">{spec.interfaceType}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Simulation Support Notice */}
          <div className="p-2.5 rounded border border-info/40 bg-info/10 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-info shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-info">Simulation Capability: </span>
              <span className="text-fg/90">{spec.simulationNote}</span>
            </div>
          </div>

          {/* Working Principle & Applications */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded p-3 space-y-1.5">
              <h4 className="font-semibold text-accent uppercase tracking-wider">Working Principle</h4>
              <p className="text-fg/90 leading-relaxed">{spec.workingPrinciple}</p>
            </div>
            <div className="bg-card border border-border rounded p-3 space-y-1.5">
              <h4 className="font-semibold text-accent uppercase tracking-wider">Applications &amp; Compatibility</h4>
              <div className="text-fg/90">
                <strong>Applications:</strong> {spec.applications.join(', ')}
              </div>
              <div className="text-fg/90 pt-1">
                <strong>Compatible Boards:</strong> {spec.compatibleBoards.join(', ')}
              </div>
            </div>
          </div>

          {/* Pinout Table */}
          {spec.pins.length > 0 && (
            <div className="bg-card border border-border rounded p-3">
              <h4 className="font-semibold text-fg uppercase tracking-wider mb-2">
                Pin Configuration ({spec.pins.length} Pins)
              </h4>
              <div className="overflow-x-auto max-h-48">
                <table className="w-full text-left font-mono text-[11px] border border-border">
                  <thead className="bg-bg-secondary">
                    <tr>
                      <th className="px-2.5 py-1.5 border border-border">#</th>
                      <th className="px-2.5 py-1.5 border border-border">Pin Name</th>
                      <th className="px-2.5 py-1.5 border border-border">Signal Role</th>
                      <th className="px-2.5 py-1.5 border border-border">Voltage</th>
                      <th className="px-2.5 py-1.5 border border-border">Capabilities / Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spec.pins.map(pin => (
                      <tr key={pin.id} className="odd:bg-bg-secondary/40">
                        <td className="px-2.5 py-1 border border-border text-muted">{pin.number}</td>
                        <td className="px-2.5 py-1 border border-border text-accent font-semibold">{pin.name}</td>
                        <td className="px-2.5 py-1 border border-border uppercase">{pin.role}</td>
                        <td className="px-2.5 py-1 border border-border">{pin.voltageLevel}</td>
                        <td className="px-2.5 py-1 border border-border text-muted">
                          {pin.capabilities?.join(', ') || pin.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sample Code */}
          <div className="bg-card border border-border rounded p-3 space-y-1.5">
            <h4 className="font-semibold text-info uppercase tracking-wider">Example Code</h4>
            <pre className="p-2.5 rounded bg-bg border border-border font-mono text-[11px] text-fg overflow-x-auto">
              {spec.sampleCode}
            </pre>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-border flex items-center justify-end gap-2">
          {onOpenConnectionAssistant && (
            <button
              onClick={() => {
                onOpenConnectionAssistant(spec)
                onClose()
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-info/20 text-info border border-info/40 hover:bg-info/30"
            >
              <Link2 className="w-3.5 h-3.5" />
              Open Connection Assistant
            </button>
          )}
          {onPlaceInWorkbench && (
            <button
              onClick={() => {
                onPlaceInWorkbench(spec)
                onClose()
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded text-xs font-semibold bg-accent text-bg hover:opacity-90"
            >
              <Cpu className="w-3.5 h-3.5" />
              Place in Breadboard Lab
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
