import React, { useMemo, useState } from 'react'
import { CheckCircle2, FlaskConical, Play, Save, Search, X } from 'lucide-react'
import { getComponentSpec } from '../data/componentLibrary'
import { PRACTICAL_EXPERIMENTS } from '../data/experiments'
import { CircuitDocument, ExperimentDefinition } from '../types/circuit'
import { listExperimentResults, saveExperimentResult } from '../utils/exportCircuit'
import { computeOrthogonalPath, getEndpointWorldPosition } from '../utils/geometry'
import { ComponentSymbolSvg } from './ComponentSymbolSvg'

interface ExperimentModalProps {
  open: boolean
  onClose: () => void
  onLoadExperiment: (circuit: CircuitDocument, exp: ExperimentDefinition) => void
}

export const ExperimentModal: React.FC<ExperimentModalProps> = ({
  open,
  onClose,
  onLoadExperiment,
}) => {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [activeId, setActiveId] = useState<string>(PRACTICAL_EXPERIMENTS[0].id)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [savedCount, setSavedCount] = useState(() => listExperimentResults().length)

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(PRACTICAL_EXPERIMENTS.map(e => e.category)))],
    []
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return PRACTICAL_EXPERIMENTS.filter(
      e =>
        (selectedCategory === 'All' || e.category === selectedCategory) &&
        (!q ||
          e.name.toLowerCase().includes(q) ||
          e.aim.toLowerCase().includes(q) ||
          String(e.number).includes(q))
    )
  }, [search, selectedCategory])

  const activeExp =
    PRACTICAL_EXPERIMENTS.find(e => e.id === activeId) || PRACTICAL_EXPERIMENTS[0]

  if (!open) return null

  const handleSaveObservation = () => {
    saveExperimentResult({
      experimentId: activeExp.id,
      experimentName: `${activeExp.number}. ${activeExp.name}`,
      savedAt: new Date().toISOString(),
      summary: activeExp.expectedResults,
    })
    setSavedCount(listExperimentResults().length)
    setSavedNotice('Experiment result saved to lab log!')
    setTimeout(() => setSavedNotice(null), 2500)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-bg-secondary border border-border rounded-lg shadow-2xl w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-warning" />
            <h2 className="text-sm font-bold text-fg">
              ECE Practical Virtual Experiments ({PRACTICAL_EXPERIMENTS.length})
            </h2>
            <span className="text-[11px] font-mono text-muted ml-2">
              Saved Lab Reports: {savedCount}
            </span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-card text-muted hover:text-fg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left Experiment List */}
          <div className="w-full md:w-72 border-b md:border-b-0 md:border-r border-border flex flex-col overflow-hidden shrink-0">
            <div className="p-2.5 border-b border-border space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search 30 experiments..."
                  className="w-full pl-8 pr-2 py-1.5 text-xs bg-card border border-border rounded text-fg focus:outline-none focus:border-accent"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-card border border-border rounded text-fg focus:outline-none focus:border-accent"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filtered.map(exp => (
                <button
                  key={exp.id}
                  onClick={() => setActiveId(exp.id)}
                  className={`w-full text-left px-2.5 py-2 rounded text-xs transition-colors ${
                    exp.id === activeExp.id
                      ? 'bg-accent-dim text-accent border border-accent/40 font-semibold'
                      : 'text-fg hover:bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>
                      {exp.number}. {exp.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted mt-0.5">{exp.category}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Experiment Details */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-border">
              <div>
                <span className="text-[11px] font-mono uppercase text-warning">
                  Experiment #{activeExp.number} • {activeExp.category}
                </span>
                <h3 className="text-lg font-bold text-fg mt-0.5">{activeExp.name}</h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSaveObservation}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium bg-card border border-border hover:border-accent text-fg"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Experiment Results
                </button>
                <button
                  onClick={() => {
                    onLoadExperiment(structuredClone(activeExp.circuit), activeExp)
                    onClose()
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-semibold bg-accent text-bg hover:opacity-90"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Load Experiment into Circuit Lab
                </button>
              </div>
            </div>

            {savedNotice && (
              <div className="p-2.5 rounded border border-success/50 bg-success/10 text-xs text-success flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {savedNotice}
              </div>
            )}

            {/* Circuit Diagram Preview */}
            <div className="bg-bg border border-border rounded p-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Circuit Diagram Preview
              </div>
              <svg viewBox="40 20 700 380" className="w-full h-52 bg-bg-secondary rounded border border-border/60">
                {activeExp.circuit.wires.map(w => {
                  const p1 = getEndpointWorldPosition(
                    w.from,
                    activeExp.circuit.components,
                    activeExp.circuit.junctions,
                    getComponentSpec
                  )
                  const p2 = getEndpointWorldPosition(
                    w.to,
                    activeExp.circuit.components,
                    activeExp.circuit.junctions,
                    getComponentSpec
                  )
                  if (!p1 || !p2) return null
                  const pts = computeOrthogonalPath(p1, p2, w.waypoints)
                  const d = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ')
                  return <path key={w.id} d={d} fill="none" stroke="var(--accent)" strokeWidth={2} />
                })}
                {activeExp.circuit.junctions.map(j => (
                  <circle key={j.id} cx={j.x} cy={j.y} r={4} fill="var(--accent)" />
                ))}
                {activeExp.circuit.components.map(comp => (
                  <g key={comp.id} transform={`translate(${comp.position.x}, ${comp.position.y})`}>
                    <g transform={`rotate(${comp.rotation})`}>
                      <ComponentSymbolSvg component={comp} />
                    </g>
                    <text x={0} y={-28} textAnchor="middle" fontSize={11} fill="var(--fg)">
                      {comp.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-card border border-border rounded p-3 space-y-1.5">
                <h4 className="font-semibold text-accent uppercase tracking-wider">Aim</h4>
                <p className="text-fg/90 leading-relaxed">{activeExp.aim}</p>
              </div>
              <div className="bg-card border border-border rounded p-3 space-y-1.5">
                <h4 className="font-semibold text-accent uppercase tracking-wider">Apparatus</h4>
                <ul className="list-disc list-inside text-fg/90 space-y-0.5">
                  {activeExp.apparatus.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-card border border-border rounded p-3 space-y-2 text-xs">
              <h4 className="font-semibold text-info uppercase tracking-wider">Theory &amp; Formula</h4>
              <p className="text-fg/90 leading-relaxed">{activeExp.theory}</p>
              <div className="px-3 py-2 rounded bg-bg-secondary border border-border font-mono text-accent">
                {activeExp.formula}
              </div>
            </div>

            <div className="bg-card border border-border rounded p-3 space-y-2 text-xs">
              <h4 className="font-semibold text-fg uppercase tracking-wider">Procedure</h4>
              <ol className="list-decimal list-inside text-fg/90 space-y-1">
                {activeExp.procedure.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-card border border-border rounded p-3 space-y-1">
                <h4 className="font-semibold text-warning uppercase tracking-wider">Observations</h4>
                <p className="text-fg/90 leading-relaxed">{activeExp.expectedObservations}</p>
              </div>
              <div className="bg-card border border-border rounded p-3 space-y-1">
                <h4 className="font-semibold text-success uppercase tracking-wider">Expected Results</h4>
                <p className="text-fg/90 font-mono leading-relaxed">{activeExp.expectedResults}</p>
              </div>
              <div className="bg-card border border-border rounded p-3 space-y-1">
                <h4 className="font-semibold text-info uppercase tracking-wider">Conclusion</h4>
                <p className="text-fg/90 leading-relaxed">{activeExp.conclusion}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
