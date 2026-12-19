import React, { useEffect, useState } from 'react'
import { AlertCircle, Info, Sliders, Cpu } from 'lucide-react'
import { getComponentSpec } from '../data/componentLibrary'
import {
  AnalysisMode,
  ComponentInstance,
  SimulationResult,
  SimulationSettings,
} from '../types/circuit'
import {
  formatCurrent,
  formatPower,
  formatVoltage,
  parseEngineeringValue,
  validatePositiveEngineeringValue,
} from '../utils/units'

interface PropertiesPanelProps {
  selectedComponent: ComponentInstance | null
  selectedCount: number
  simulationResult: SimulationResult | null
  settings: SimulationSettings
  onUpdateComponent: (id: string, patch: Partial<ComponentInstance>) => void
  onUpdateSettings: (settings: Partial<SimulationSettings>) => void
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedComponent,
  selectedCount,
  simulationResult,
  settings,
  onUpdateComponent,
  onUpdateSettings,
}) => {
  const [draftProps, setDraftProps] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!selectedComponent) {
      setDraftProps({})
      setErrors({})
      return
    }
    const next: Record<string, string> = {}
    for (const [k, v] of Object.entries(selectedComponent.properties)) {
      next[k] = String(v)
    }
    setDraftProps(next)
    setErrors({})
  }, [selectedComponent?.id, selectedComponent?.properties])

  const spec = selectedComponent ? getComponentSpec(selectedComponent.type) : undefined

  const handleFieldChange = (key: string, label: string, rawValue: string, fieldType: string) => {
    setDraftProps(prev => ({ ...prev, [key]: rawValue }))
    if (!selectedComponent) return

    if (fieldType === 'engineering') {
      const allowZero = key === 'initialVoltage' || key === 'offset' || key === 'voltage' || key === 'current' || key === 'vee'
      const err = allowZero
        ? parseEngineeringValue(rawValue) === null
          ? `${label}: invalid engineering value (e.g. 1k, 100µ, 4.7m)`
          : null
        : validatePositiveEngineeringValue(rawValue, label, false)

      if (err) {
        setErrors(prev => ({ ...prev, [key]: err }))
        return
      }
      setErrors(prev => {
        const copy = { ...prev }
        delete copy[key]
        return copy
      })
    }

    onUpdateComponent(selectedComponent.id, {
      properties: {
        ...selectedComponent.properties,
        [key]: rawValue,
      },
    })
  }

  return (
    <aside className="w-80 bg-bg-secondary border-l border-border flex flex-col h-full shrink-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Component Properties */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-accent" />
              Component Properties
            </h3>
            {selectedCount > 1 && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-accent/20 text-accent font-mono">
                {selectedCount} selected
              </span>
            )}
          </div>

          {!selectedComponent || !spec ? (
            <div className="p-3 rounded border border-border bg-card/50 text-xs text-muted">
              Select a component on the canvas to inspect and edit its electrical parameters.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Header card */}
              <div className="p-2.5 rounded border border-border bg-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">{spec.name}</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-accent-dim text-accent">
                    {spec.category}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-muted mb-1">Designator</label>
                    <input
                      type="text"
                      value={selectedComponent.label}
                      onChange={e =>
                        onUpdateComponent(selectedComponent.id, { label: e.target.value })
                      }
                      className="w-full px-2 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted mb-1">Rotation</label>
                    <select
                      value={selectedComponent.rotation}
                      onChange={e =>
                        onUpdateComponent(selectedComponent.id, {
                          rotation: Number(e.target.value),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                    >
                      <option value={0}>0°</option>
                      <option value={90}>90°</option>
                      <option value={180}>180°</option>
                      <option value={270}>270°</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Dynamic Electrical Fields */}
              {spec.propertySchema.length > 0 && (
                <div className="p-2.5 rounded border border-border bg-card space-y-2.5">
                  {spec.propertySchema.map(field => {
                    const currentVal =
                      draftProps[field.key] ?? String(selectedComponent.properties[field.key] ?? '')
                    const fieldErr = errors[field.key]

                    if (field.type === 'select' && field.options) {
                      return (
                        <div key={field.key}>
                          <label className="block text-[11px] text-muted mb-1">{field.label}</label>
                          <select
                            value={currentVal}
                            onChange={e =>
                              handleFieldChange(field.key, field.label, e.target.value, field.type)
                            }
                            className="w-full px-2 py-1.5 text-xs bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                          >
                            {field.options.map(opt => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      )
                    }

                    if (field.type === 'boolean') {
                      const checked = Boolean(selectedComponent.properties[field.key])
                      return (
                        <label key={field.key} className="flex items-center justify-between text-xs text-fg cursor-pointer">
                          <span>{field.label}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={e =>
                              onUpdateComponent(selectedComponent.id, {
                                properties: {
                                  ...selectedComponent.properties,
                                  [field.key]: e.target.checked,
                                },
                              })
                            }
                            className="accent-accent"
                          />
                        </label>
                      )
                    }

                    if (field.key === 'wiperPosition') {
                      const num = Number(currentVal) || 50
                      return (
                        <div key={field.key}>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-muted">{field.label}</span>
                            <span className="font-mono text-accent">{num}%</span>
                          </div>
                          <input
                            type="range"
                            min={field.min ?? 1}
                            max={field.max ?? 99}
                            value={num}
                            onChange={e =>
                              onUpdateComponent(selectedComponent.id, {
                                properties: {
                                  ...selectedComponent.properties,
                                  [field.key]: Number(e.target.value),
                                },
                              })
                            }
                            className="w-full accent-accent"
                          />
                        </div>
                      )
                    }

                    return (
                      <div key={field.key}>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] text-muted">{field.label}</label>
                          {field.unit && (
                            <span className="text-[10px] font-mono text-muted">{field.unit}</span>
                          )}
                        </div>
                        <input
                          type={field.type === 'number' ? 'number' : 'text'}
                          value={currentVal}
                          min={field.min}
                          max={field.max}
                          placeholder={field.placeholder}
                          onChange={e =>
                            handleFieldChange(field.key, field.label, e.target.value, field.type)
                          }
                          className={`w-full px-2 py-1.5 text-xs font-mono bg-bg-secondary border rounded text-fg focus:outline-none ${
                            fieldErr ? 'border-error' : 'border-border focus:border-accent'
                          }`}
                        />
                        {fieldErr && (
                          <p className="text-[11px] text-error mt-1 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{fieldErr}</span>
                          </p>
                        )}
                      </div>
                    )
                  })}
                  <p className="text-[10px] text-muted">
                    Supports SI prefixes: p, n, µ, m, k, M, G
                  </p>
                </div>
              )}

              {/* Live Measurements for selected component */}
              {simulationResult && (
                <div className="p-2.5 rounded border border-accent/40 bg-accent-dim space-y-1">
                  <div className="text-[11px] font-semibold text-accent uppercase tracking-wider">
                    Live Operating Point
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Voltage Drop</span>
                    <span className="font-mono text-fg">
                      {formatVoltage(simulationResult.branchVoltages[selectedComponent.id] ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Branch Current</span>
                    <span className="font-mono text-fg">
                      {formatCurrent(simulationResult.branchCurrents[selectedComponent.id] ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Power</span>
                    <span className="font-mono text-fg">
                      {formatPower(simulationResult.componentPower[selectedComponent.id] ?? 0)}
                    </span>
                  </div>
                </div>
              )}

              {/* Component Info & Simulation Model */}
              <div className="p-2.5 rounded border border-border bg-card/60 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-fg">
                  <Info className="w-3.5 h-3.5 text-info" />
                  Component Information
                </div>
                <p className="text-[11px] text-muted leading-relaxed">{spec.description}</p>
                <div className="pt-1 border-t border-border/60 text-[10px] font-mono text-info">
                  Model: {spec.simulationModel}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Simulation Settings */}
        <section className="pt-3 border-t border-border">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-fg flex items-center gap-1.5 mb-2">
            <Cpu className="w-3.5 h-3.5 text-accent" />
            Simulation Settings
          </h3>

          <div className="p-2.5 rounded border border-border bg-card space-y-2.5">
            <div>
              <label className="block text-[11px] text-muted mb-1">Analysis Mode</label>
              <div className="grid grid-cols-4 gap-1">
                {(['dc', 'transient', 'ac', 'digital'] as AnalysisMode[]).map(mode => (
                  <button
                    key={mode}
                    onClick={() => onUpdateSettings({ mode })}
                    className={`py-1.5 text-xs font-medium rounded border transition-colors uppercase ${
                      settings.mode === mode
                        ? 'bg-accent text-bg border-accent font-semibold'
                        : 'bg-bg-secondary text-muted border-border hover:text-fg'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {settings.mode === 'ac' && (
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="block text-[10px] text-muted mb-1">Start (Hz)</label>
                  <input
                    type="number"
                    min="0.1"
                    value={settings.acStartFreq ?? 10}
                    onChange={e =>
                      onUpdateSettings({ acStartFreq: Math.max(0.1, Number(e.target.value) || 10) })
                    }
                    className="w-full px-1.5 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-muted mb-1">Stop (Hz)</label>
                  <input
                    type="number"
                    min="1"
                    value={settings.acStopFreq ?? 100000}
                    onChange={e =>
                      onUpdateSettings({ acStopFreq: Math.max(10, Number(e.target.value) || 100000) })
                    }
                    className="w-full px-1.5 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-muted mb-1">Pts/Dec</label>
                  <input
                    type="number"
                    min="5"
                    max="40"
                    value={settings.acPointsPerDecade ?? 15}
                    onChange={e =>
                      onUpdateSettings({
                        acPointsPerDecade: Math.max(5, Math.min(40, Number(e.target.value) || 15)),
                      })
                    }
                    className="w-full px-1.5 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            )}

            {settings.mode === 'transient' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-muted mb-1">Duration (s)</label>
                  <input
                    type="number"
                    step="0.005"
                    min="0.0001"
                    value={settings.duration}
                    onChange={e =>
                      onUpdateSettings({ duration: Math.max(0.0001, Number(e.target.value) || 0.05) })
                    }
                    className="w-full px-2 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Time Step (s)</label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.00001"
                    value={settings.timeStep}
                    onChange={e =>
                      onUpdateSettings({ timeStep: Math.max(0.00001, Number(e.target.value) || 0.0005) })
                    }
                    className="w-full px-2 py-1 text-xs font-mono bg-bg-secondary border border-border rounded text-fg focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </aside>
  )
}
