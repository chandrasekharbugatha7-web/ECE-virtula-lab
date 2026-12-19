import React from 'react'
import { AlertTriangle, BookOpen, Link2, Sliders, Trash2 } from 'lucide-react'
import { getHardwareCatalogItem } from '../data/expandedCatalog'
import { LED_COLORS } from '../data/hardwareModulesCatalog'
import {
  BreadboardPlacement,
  HardwareCatalogItem,
  McuRuntimeState,
} from '../types/hardware'

interface WorkbenchRightPanelProps {
  selectedPlacement: BreadboardPlacement | null
  runtime: McuRuntimeState | null
  onUpdatePlacement: (id: string, patch: Partial<BreadboardPlacement>) => void
  onDeletePlacement: (id: string) => void
  onOpenInfo: (spec: HardwareCatalogItem) => void
  onOpenAssistant: (spec?: HardwareCatalogItem) => void
}

export const WorkbenchRightPanel: React.FC<WorkbenchRightPanelProps> = ({
  selectedPlacement,
  runtime,
  onUpdatePlacement,
  onDeletePlacement,
  onOpenInfo,
  onOpenAssistant,
}) => {
  const spec = selectedPlacement ? getHardwareCatalogItem(selectedPlacement.catalogId) : undefined

  return (
    <aside className="w-80 bg-bg-secondary border-l border-border flex flex-col h-full shrink-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-fg flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-accent" />
            Hardware Inspector
          </h3>
          <button
            onClick={() => onOpenAssistant(spec)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-accent-dim text-accent border border-accent/40 hover:bg-accent hover:text-bg transition-colors"
          >
            <Link2 className="w-3 h-3" />
            Wizard
          </button>
        </div>

        {!selectedPlacement || !spec ? (
          <div className="p-3 rounded border border-border bg-card/50 text-xs text-muted space-y-2">
            <p>Select any breadboard, microcontroller, sensor, LED, or module to edit properties and inspect pinouts.</p>
            <p className="text-[11px]">
              Tip: Click any breadboard hole or component pin and click another to connect a color-coded jumper wire.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Summary Card */}
            <div className="p-2.5 rounded border border-border bg-card space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-fg">{spec.name}</div>
                  <div className="text-[10px] font-mono text-info">
                    {spec.boardClass || spec.subCategory} • {spec.operatingVoltage}
                  </div>
                </div>
                <button
                  onClick={() => onDeletePlacement(selectedPlacement.instanceId)}
                  className="p-1 rounded text-muted hover:text-error hover:bg-error/10"
                  title="Remove from workbench"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-muted mb-0.5">Label</label>
                  <input
                    type="text"
                    value={selectedPlacement.label}
                    onChange={e =>
                      onUpdatePlacement(selectedPlacement.instanceId, { label: e.target.value })
                    }
                    className="w-full px-2 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-muted mb-0.5">Rotation</label>
                  <select
                    value={selectedPlacement.rotation}
                    onChange={e =>
                      onUpdatePlacement(selectedPlacement.instanceId, {
                        rotation: Number(e.target.value),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg"
                  >
                    <option value={0}>0°</option>
                    <option value={90}>90°</option>
                    <option value={180}>180°</option>
                    <option value={270}>270°</option>
                  </select>
                </div>
              </div>

              <button
                onClick={() => onOpenInfo(spec)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium bg-bg-secondary border border-border hover:border-accent text-fg"
              >
                <BookOpen className="w-3.5 h-3.5 text-accent" />
                Full Pinout, Datasheet &amp; Code
              </button>
            </div>

            {/* Interactive Controls (LED Color/Brightness, Sensor Sliders, Passive Values) */}
            <div className="p-2.5 rounded border border-border bg-card space-y-2.5 text-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Live Properties &amp; Environment
              </div>

              {spec.group === 'LEDs' && (
                <>
                  <div>
                    <label className="block text-[11px] text-muted mb-1">LED Colour</label>
                    <select
                      value={String(selectedPlacement.properties.color || 'Red')}
                      onChange={e => {
                        const found = LED_COLORS.find(c => c.name === e.target.value)
                        onUpdatePlacement(selectedPlacement.instanceId, {
                          properties: {
                            ...selectedPlacement.properties,
                            color: e.target.value,
                            hex: found?.hex || '#ef4444',
                            forwardVoltage: found?.vf || 2.0,
                          },
                        })
                      }}
                      className="w-full px-2 py-1.5 bg-bg-secondary border border-border rounded text-fg"
                    >
                      {LED_COLORS.map(c => (
                        <option key={c.name} value={c.name}>
                          {c.name} (Vf ≈ {c.vf}V)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-muted">Brightness</span>
                      <span className="font-mono text-accent">
                        {selectedPlacement.properties.brightness ?? 100}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Number(selectedPlacement.properties.brightness ?? 100)}
                      onChange={e =>
                        onUpdatePlacement(selectedPlacement.instanceId, {
                          properties: {
                            ...selectedPlacement.properties,
                            brightness: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full accent-accent"
                    />
                  </div>
                </>
              )}

              {Object.entries(selectedPlacement.properties)
                .filter(([k]) => !['hex', 'color', 'brightness', 'cols', 'hasRails', 'style', 'boardClass', 'logicLevelV'].includes(k))
                .map(([key, val]) => {
                  if (typeof val === 'boolean') {
                    return (
                      <label key={key} className="flex items-center justify-between cursor-pointer">
                        <span className="text-muted">{key}</span>
                        <input
                          type="checkbox"
                          checked={val}
                          onChange={e =>
                            onUpdatePlacement(selectedPlacement.instanceId, {
                              properties: { ...selectedPlacement.properties, [key]: e.target.checked },
                            })
                          }
                          className="accent-accent"
                        />
                      </label>
                    )
                  }
                  if (typeof val === 'number') {
                    const max =
                      key.includes('distanceMm')
                        ? 4000
                        : key.includes('distance')
                        ? 400
                        : key.includes('lux') || key.includes('Ppm')
                        ? 1000
                        : key.includes('angle')
                        ? 180
                        : 100
                    return (
                      <div key={key}>
                        <div className="flex justify-between text-[11px] mb-0.5">
                          <span className="text-muted">{key}</span>
                          <span className="font-mono text-accent">{val}</span>
                        </div>
                        <input
                          type="range"
                          min={key.includes('temperature') ? -20 : 0}
                          max={max}
                          step={key.includes('voltage') || key.includes('current') ? 0.1 : 1}
                          value={val}
                          onChange={e =>
                            onUpdatePlacement(selectedPlacement.instanceId, {
                              properties: {
                                ...selectedPlacement.properties,
                                [key]: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full accent-accent"
                        />
                      </div>
                    )
                  }
                  return (
                    <div key={key}>
                      <label className="block text-[11px] text-muted mb-0.5">{key}</label>
                      <input
                        type="text"
                        value={String(val)}
                        onChange={e =>
                          onUpdatePlacement(selectedPlacement.instanceId, {
                            properties: { ...selectedPlacement.properties, [key]: e.target.value },
                          })
                        }
                        className="w-full px-2 py-1 font-mono bg-bg-secondary border border-border rounded text-fg"
                      />
                    </div>
                  )
                })}
            </div>

            {/* Electrical Specs & Pin Configuration */}
            <div className="p-2.5 rounded border border-border bg-card space-y-1.5 text-[11px]">
              <div className="font-semibold text-fg uppercase tracking-wider">
                Electrical &amp; Pinout
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Operating Voltage</span>
                <span className="font-mono text-fg">{spec.operatingVoltage}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Current Draw</span>
                <span className="font-mono text-fg">{spec.currentRequirement}</span>
              </div>
              {spec.pins.length > 0 && (
                <div className="pt-1.5 border-t border-border/60 max-h-36 overflow-y-auto space-y-0.5 font-mono">
                  {spec.pins.map(pin => (
                    <div key={pin.id} className="flex justify-between text-[10px]">
                      <span className="text-accent">{pin.name}</span>
                      <span className="text-muted">{pin.role} ({pin.voltageLevel})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Live Connection Validation Summary */}
        {runtime && runtime.warnings.length > 0 && (
          <div className="p-2.5 rounded border border-warning/50 bg-warning/10 space-y-1.5 text-[11px]">
            <div className="font-semibold text-warning flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Connection Checks ({runtime.warnings.length})
            </div>
            {runtime.warnings.slice(0, 3).map((w, idx) => (
              <div key={idx} className="text-fg/90 leading-snug">
                • <strong>{w.title}:</strong> {w.message}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
