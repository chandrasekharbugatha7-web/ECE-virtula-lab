import React from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Info,
  Terminal,
} from 'lucide-react'
import { McuRuntimeState } from '../types/hardware'

export type McuBottomTab = 'code' | 'serial' | 'results' | 'errors'

interface McuBottomPanelProps {
  activeTab: McuBottomTab
  collapsed: boolean
  code: string
  runtime: McuRuntimeState | null
  onSelectTab: (tab: McuBottomTab) => void
  onToggleCollapse: () => void
  onChangeCode: (code: string) => void
  onClearSerial: () => void
}

export const McuBottomPanel: React.FC<McuBottomPanelProps> = ({
  activeTab,
  collapsed,
  code,
  runtime,
  onSelectTab,
  onToggleCollapse,
  onChangeCode,
  onClearSerial,
}) => {
  const errCount =
    runtime?.warnings.filter(w => w.severity === 'error' || w.severity === 'warning').length ?? 0

  const tabs: { id: McuBottomTab; label: string; icon: React.ReactNode }[] = [
    { id: 'code', label: 'Code Editor', icon: <Code2 className="w-3.5 h-3.5" /> },
    { id: 'serial', label: 'Serial Monitor', icon: <Terminal className="w-3.5 h-3.5" /> },
    { id: 'results', label: 'Simulation Results', icon: <Cpu className="w-3.5 h-3.5" /> },
    {
      id: 'errors',
      label: `Errors & Safety${errCount > 0 ? ` (${errCount})` : ''}`,
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
  ]

  return (
    <div
      className={`bg-bg-secondary border-t border-border flex flex-col shrink-0 transition-all ${
        collapsed ? 'h-9' : 'h-60'
      }`}
    >
      <div className="h-9 px-3 border-b border-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => {
                onSelectTab(t.id)
                if (collapsed) onToggleCollapse()
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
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

        <button
          onClick={onToggleCollapse}
          className="p-1 rounded hover:bg-card text-muted hover:text-fg"
          title={collapsed ? 'Expand Panel' : 'Collapse Panel'}
        >
          {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto p-3">
          {activeTab === 'code' && (
            <textarea
              value={code}
              onChange={e => onChangeCode(e.target.value)}
              spellCheck={false}
              className="w-full h-full min-h-[160px] p-2.5 rounded bg-bg border border-border font-mono text-xs text-fg focus:outline-none focus:border-accent resize-none"
              placeholder="// Write Arduino C++ or MicroPython code here..."
            />
          )}

          {activeTab === 'serial' && (
            <div className="space-y-2 h-full flex flex-col">
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>Serial Monitor @ 9600 / 115200 baud</span>
                <button
                  onClick={onClearSerial}
                  className="px-2 py-0.5 rounded bg-card border border-border text-fg hover:border-accent"
                >
                  Clear
                </button>
              </div>
              <div className="flex-1 bg-bg border border-border rounded p-2.5 font-mono text-xs overflow-y-auto space-y-1">
                {!runtime || runtime.serialOutput.length === 0 ? (
                  <div className="text-muted">Click Run to stream live sensor &amp; MCU Serial output...</div>
                ) : (
                  runtime.serialOutput.map((line, i) => (
                    <div key={i} className="text-accent">
                      {line}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-card border border-border rounded p-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Actuator &amp; LED States
                </div>
                {!runtime || Object.keys(runtime.actuatorStates).length === 0 ? (
                  <div className="text-muted">No active LEDs or actuators evaluated yet.</div>
                ) : (
                  <div className="space-y-1 font-mono">
                    {Object.entries(runtime.actuatorStates).map(([id, state]) => (
                      <div key={id} className="flex justify-between">
                        <span className="text-muted">{id}</span>
                        <span className="text-accent">{state}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="bg-card border border-border rounded p-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Display Buffers
                </div>
                {!runtime || Object.keys(runtime.displayLines).length === 0 ? (
                  <div className="text-muted">Place an LCD 16x2 or OLED 0.96" to view live output.</div>
                ) : (
                  <div className="space-y-1 font-mono">
                    {Object.entries(runtime.displayLines).map(([id, lines]) => (
                      <div key={id} className="p-1.5 rounded bg-bg border border-border">
                        <div className="text-[10px] text-info">{id}</div>
                        <div>{lines.join(' | ')}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'errors' && (
            <div className="space-y-2 text-xs">
              {!runtime || runtime.warnings.length === 0 ? (
                <div className="text-success">No electrical or compatibility errors detected.</div>
              ) : (
                runtime.warnings.map((w, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded border flex items-start gap-2 ${
                      w.severity === 'error'
                        ? 'bg-error/10 border-error text-error'
                        : w.severity === 'warning'
                        ? 'bg-warning/10 border-warning text-warning'
                        : 'bg-info/10 border-info/40 text-info'
                    }`}
                  >
                    {w.severity === 'info' ? (
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold">{w.title}</div>
                      <div>{w.message}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
