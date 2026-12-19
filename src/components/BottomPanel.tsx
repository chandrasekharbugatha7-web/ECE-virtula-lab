import React from 'react'
import {
  Activity,
  AlertTriangle,
  Binary,
  ChevronDown,
  ChevronUp,
  Download,
  Gauge,
  LineChart,
  Terminal,
} from 'lucide-react'
import { ComponentInstance, SimulationResult } from '../types/circuit'
import { formatCurrent, formatPower, formatResistance, formatVoltage } from '../utils/units'
import { BodePlotView } from './BodePlotView'
import { OscilloscopeView } from './OscilloscopeView'

export type BottomTab = 'measurements' | 'oscilloscope' | 'bode' | 'digital' | 'console'

interface BottomPanelProps {
  activeTab: BottomTab
  collapsed: boolean
  components: ComponentInstance[]
  simulationResult: SimulationResult | null
  simulationError: string | null
  consoleLogs: string[]
  isTransientRunning: boolean
  onSelectTab: (tab: BottomTab) => void
  onToggleCollapse: () => void
  onStartScope: () => void
  onStopScope: () => void
  onClearScope: () => void
  onStepClock: () => void
  onRunAcSweep: () => void
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  activeTab,
  collapsed,
  components,
  simulationResult,
  simulationError,
  consoleLogs,
  isTransientRunning,
  onSelectTab,
  onToggleCollapse,
  onStartScope,
  onStopScope,
  onClearScope,
  onStepClock,
  onRunAcSweep,
}) => {
  const labelOf = (id: string) => components.find(c => c.id === id)?.label || id

  const handleExportCsv = () => {
    if (!simulationResult) return
    const rows: string[] = ['Type,Name,Voltage(V),Current(A),Power(W)']
    for (const [nodeId, v] of Object.entries(simulationResult.nodeVoltages)) {
      rows.push(`Node,${nodeId},${v.toFixed(6)},,`)
    }
    for (const c of components) {
      const v = simulationResult.branchVoltages[c.id]
      const i = simulationResult.branchCurrents[c.id]
      const p = simulationResult.componentPower[c.id]
      if (v !== undefined || i !== undefined || p !== undefined) {
        rows.push(
          `Component,${c.label},${(v ?? 0).toFixed(6)},${(i ?? 0).toFixed(6)},${(p ?? 0).toFixed(6)}`
        )
      }
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ece_simulation_results.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const tabs: { id: BottomTab; label: string; icon: React.ReactNode }[] = [
    { id: 'measurements', label: 'Measurements', icon: <Gauge className="w-3.5 h-3.5" /> },
    { id: 'oscilloscope', label: 'Oscilloscope', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'bode', label: 'AC Bode Plot', icon: <LineChart className="w-3.5 h-3.5" /> },
    { id: 'digital', label: 'Digital & Truth Table', icon: <Binary className="w-3.5 h-3.5" /> },
    {
      id: 'console',
      label: `Console${simulationError ? ' (!)' : ''}`,
      icon: <Terminal className="w-3.5 h-3.5" />,
    },
  ]

  return (
    <div
      className={`bg-bg-secondary border-t border-border flex flex-col shrink-0 transition-all ${
        collapsed ? 'h-9' : 'h-64'
      }`}
    >
      {/* Tab Header */}
      <div className="h-9 px-3 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => {
                onSelectTab(t.id)
                if (collapsed) onToggleCollapse()
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === t.id && !collapsed
                  ? 'bg-accent-dim text-accent border border-accent/40'
                  : 'text-muted hover:text-fg'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {simulationResult?.equivalentResistance !== undefined && (
            <span className="text-xs font-mono text-accent hidden sm:inline">
              Req = {formatResistance(simulationResult.equivalentResistance)}
            </span>
          )}
          {simulationResult && activeTab === 'measurements' && !collapsed && (
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-card border border-border text-fg hover:border-accent"
              title="Export Simulation Measurements as CSV"
            >
              <Download className="w-3 h-3" />
              CSV
            </button>
          )}
          <button
            onClick={onToggleCollapse}
            className="p-1 rounded hover:bg-card text-muted hover:text-fg"
            title={collapsed ? 'Expand Panel' : 'Collapse Panel'}
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto">
          {simulationError && activeTab !== 'console' && (
            <div className="m-2 p-2.5 rounded border border-error bg-error/10 flex items-start gap-2 text-xs text-error">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Simulation Error</div>
                <div>{simulationError}</div>
              </div>
            </div>
          )}

          {activeTab === 'measurements' && (
            <div className="p-3">
              {!simulationResult ? (
                <p className="text-xs text-muted">
                  Click <strong>Run</strong> in the toolbar to calculate node voltages, branch currents, and component power.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Node Voltages */}
                  <div className="bg-card border border-border rounded p-2.5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                      Node Voltages
                    </h4>
                    <div className="space-y-1 text-xs font-mono max-h-36 overflow-y-auto">
                      {Object.entries(simulationResult.nodeVoltages).map(([nodeId, v]) => (
                        <div key={nodeId} className="flex justify-between">
                          <span className="text-muted">{nodeId}</span>
                          <span className="text-accent font-semibold">{formatVoltage(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Branch Currents & Voltages */}
                  <div className="bg-card border border-border rounded p-2.5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                      Branch Currents
                    </h4>
                    <div className="space-y-1 text-xs font-mono max-h-36 overflow-y-auto">
                      {Object.entries(simulationResult.branchCurrents).map(([cid, i]) => (
                        <div key={cid} className="flex justify-between">
                          <span className="text-muted">{labelOf(cid)}</span>
                          <span className="text-fg">{formatCurrent(i)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Component Power & Summary */}
                  <div className="bg-card border border-border rounded p-2.5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                      Power &amp; Equivalents
                    </h4>
                    <div className="space-y-1 text-xs font-mono max-h-36 overflow-y-auto">
                      {simulationResult.equivalentResistance !== undefined && (
                        <div className="flex justify-between pb-1 mb-1 border-b border-border">
                          <span className="text-info">Equivalent R</span>
                          <span className="text-info font-semibold">
                            {formatResistance(simulationResult.equivalentResistance)}
                          </span>
                        </div>
                      )}
                      {Object.entries(simulationResult.componentPower).map(([cid, p]) => (
                        <div key={cid} className="flex justify-between">
                          <span className="text-muted">{labelOf(cid)}</span>
                          <span className={p < 0 ? 'text-warning' : 'text-fg'}>
                            {formatPower(p)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'oscilloscope' && (
            <OscilloscopeView
              simulationResult={simulationResult}
              isTransientRunning={isTransientRunning}
              onStartScope={onStartScope}
              onStopScope={onStopScope}
              onClearScope={onClearScope}
            />
          )}

          {activeTab === 'bode' && (
            <BodePlotView
              simulationResult={simulationResult}
              onRunAcSweep={onRunAcSweep}
            />
          )}

          {activeTab === 'digital' && (
            <div className="p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted">
                  Digital Logic State &amp; Combinational Truth Table
                  {simulationResult?.digitalResult && (
                    <span className="ml-2 font-mono text-accent">
                      Clock Cycle: {simulationResult.digitalResult.clockCycle}
                    </span>
                  )}
                </div>
                <button
                  onClick={onStepClock}
                  className="px-2.5 py-1 rounded text-xs font-medium bg-info/20 text-info border border-info/40 hover:bg-info/30"
                >
                  Pulse Clock (↑CLK)
                </button>
              </div>

              {simulationResult?.digitalResult?.truthTable ? (
                <div className="overflow-x-auto">
                  <table className="w-full max-w-xl text-xs font-mono border border-border">
                    <thead className="bg-card">
                      <tr>
                        {simulationResult.digitalResult.truthTable.inputs.map((inp, idx) => (
                          <th key={`in-${idx}`} className="px-3 py-1.5 border border-border text-info">
                            {inp}
                          </th>
                        ))}
                        {simulationResult.digitalResult.truthTable.outputs.map((out, idx) => (
                          <th key={`out-${idx}`} className="px-3 py-1.5 border border-border text-accent">
                            {out}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {simulationResult.digitalResult.truthTable.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="odd:bg-card/30">
                          {row.map((bit, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3 py-1 border border-border text-center ${
                                bit === 1 ? 'text-accent font-bold' : 'text-muted'
                              }`}
                            >
                              {bit}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Switch Analysis Mode to <strong>Digital</strong> and run a circuit with Logic Inputs &amp; Logic Outputs to generate live states and truth tables.
                </p>
              )}
            </div>
          )}

          {activeTab === 'console' && (
            <div className="p-3 font-mono text-xs space-y-1">
              {simulationError && (
                <div className="text-error">[ERROR] {simulationError}</div>
              )}
              {simulationResult?.warnings.map((w, i) => (
                <div key={`warn-${i}`} className="text-warning">[WARN] {w}</div>
              ))}
              {consoleLogs.length === 0 && !simulationError ? (
                <div className="text-muted">Console ready.</div>
              ) : (
                consoleLogs.map((line, i) => (
                  <div key={i} className="text-fg/90">{line}</div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
