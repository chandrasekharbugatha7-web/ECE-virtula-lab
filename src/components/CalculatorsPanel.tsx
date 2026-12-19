import React, { useEffect, useState } from 'react'
import { Calculator, X } from 'lucide-react'
import { CalculatorId, ECE_CALCULATORS } from '../engine/calculators'

interface CalculatorsPanelProps {
  open: boolean
  onClose: () => void
}

export const CalculatorsPanel: React.FC<CalculatorsPanelProps> = ({ open, onClose }) => {
  const [selectedId, setSelectedId] = useState<CalculatorId>('ohms_law')
  const [values, setValues] = useState<Record<string, string>>({})

  const activeCalc = ECE_CALCULATORS.find(c => c.id === selectedId) || ECE_CALCULATORS[0]

  useEffect(() => {
    const defaults: Record<string, string> = {}
    for (const inp of activeCalc.inputs) {
      defaults[inp.key] = inp.defaultValue ?? ''
    }
    setValues(defaults)
  }, [activeCalc.id])

  if (!open) return null

  const { results, error } = activeCalc.compute(values)

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-info" />
            <h2 className="text-sm font-bold text-fg">
              ECE Engineering Calculators ({ECE_CALCULATORS.length})
            </h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-card text-muted hover:text-fg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Calculator List */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border p-2 overflow-y-auto space-y-1">
            {ECE_CALCULATORS.map(calc => (
              <button
                key={calc.id}
                onClick={() => setSelectedId(calc.id)}
                className={`w-full text-left px-3 py-2 rounded text-xs font-medium transition-colors ${
                  calc.id === selectedId
                    ? 'bg-accent-dim text-accent border border-accent/40'
                    : 'text-fg hover:bg-card'
                }`}
              >
                {calc.title}
              </button>
            ))}
          </div>

          {/* Active Calculator Workspace */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            <div>
              <h3 className="text-base font-bold text-fg">{activeCalc.title}</h3>
              <div className="mt-1 inline-block px-2.5 py-1 rounded bg-card border border-border font-mono text-xs text-info">
                {activeCalc.formula}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeCalc.inputs.map(inp => (
                <div key={inp.key} className="sm:col-span-1">
                  <label className="block text-xs text-muted mb-1">{inp.label}</label>
                  {inp.type === 'select' && inp.options ? (
                    <select
                      value={values[inp.key] ?? inp.defaultValue ?? inp.options[0]}
                      onChange={e => setValues(prev => ({ ...prev, [inp.key]: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-card border border-border rounded text-fg focus:outline-none focus:border-accent"
                    >
                      {inp.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={values[inp.key] ?? ''}
                      placeholder={inp.placeholder}
                      onChange={e => setValues(prev => ({ ...prev, [inp.key]: e.target.value }))}
                      className="w-full px-3 py-2 text-xs font-mono bg-card border border-border rounded text-fg focus:outline-none focus:border-accent"
                    />
                  )}
                </div>
              ))}
            </div>

            {error ? (
              <div className="p-3 rounded border border-warning/50 bg-warning/10 text-xs text-warning">
                {error}
              </div>
            ) : (
              <div className="bg-card border border-border rounded p-4 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Calculated Output
                </div>
                {results.map((r, i) => (
                  <div key={i} className="flex items-center justify-between border-b border-border/50 pb-2 last:border-b-0 last:pb-0">
                    <span className="text-xs text-muted">{r.label}</span>
                    <div className="flex items-center gap-2">
                      {r.colorSwatch && (
                        <div className="flex items-center gap-1">
                          {r.colorSwatch.map((hex, bi) => (
                            <span
                              key={bi}
                              className="w-4 h-4 rounded-sm border border-border inline-block"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      )}
                      <span className="text-sm font-mono font-bold text-fg">{r.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] text-muted">
              Supports engineering suffixes: p (10⁻¹²), n (10⁻⁹), µ (10⁻⁶), m (10⁻³), k (10³), M (10⁶), G (10⁹).
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
