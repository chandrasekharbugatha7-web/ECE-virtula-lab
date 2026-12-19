import React, { useMemo, useState } from 'react'
import { Play, Square, Trash2 } from 'lucide-react'
import { estimateFrequency } from '../engine/mnaSimulator'
import { NodeId, SimulationResult } from '../types/circuit'
import { formatFrequency, formatTime, formatVoltage } from '../utils/units'

interface OscilloscopeViewProps {
  simulationResult: SimulationResult | null
  isTransientRunning: boolean
  onStartScope: () => void
  onStopScope: () => void
  onClearScope: () => void
}

export const OscilloscopeView: React.FC<OscilloscopeViewProps> = ({
  simulationResult,
  isTransientRunning,
  onStartScope,
  onStopScope,
  onClearScope,
}) => {
  const nonGroundNodes = useMemo(() => {
    if (!simulationResult) return []
    return simulationResult.nodes.filter(n => !n.isGround).map(n => n.id)
  }, [simulationResult])

  const [chANode, setChANode] = useState<NodeId>('N1')
  const [chBNode, setChBNode] = useState<NodeId>('N2')
  const [voltsPerDiv, setVoltsPerDiv] = useState<number>(2)
  const [timeDivMs, setTimeDivMs] = useState<number>(5)
  const [triggerEnabled, setTriggerEnabled] = useState<boolean>(true)
  const [triggerLevel, setTriggerLevel] = useState<number>(0)
  const [triggerEdge, setTriggerEdge] = useState<'rising' | 'falling'>('rising')

  const activeChA = nonGroundNodes.includes(chANode) ? chANode : nonGroundNodes[0] || ''
  const activeChB = nonGroundNodes.includes(chBNode)
    ? chBNode
    : nonGroundNodes[1] || nonGroundNodes[0] || ''

  const samples = useMemo(() => {
    if (!simulationResult) return []
    if (simulationResult.transientData && simulationResult.transientData.length > 0) {
      return simulationResult.transientData
    }
    // In DC mode, synthesize a flat steady-state trace over 10 divisions
    const totalT = (timeDivMs / 1000) * 10
    return Array.from({ length: 50 }, (_, idx) => ({
      time: (idx / 49) * totalT,
      nodeVoltages: simulationResult.nodeVoltages,
      branchCurrents: simulationResult.branchCurrents,
    }))
  }, [simulationResult, timeDivMs])

  // Apply trigger alignment
  const triggeredSamples = useMemo(() => {
    if (samples.length < 2) return samples
    if (!triggerEnabled || !activeChA) return samples
    let startIdx = 0
    for (let i = 1; i < samples.length - 10; i++) {
      const vPrev = samples[i - 1].nodeVoltages[activeChA] ?? 0
      const vCurr = samples[i].nodeVoltages[activeChA] ?? 0
      const hit =
        triggerEdge === 'rising'
          ? vPrev < triggerLevel && vCurr >= triggerLevel
          : vPrev > triggerLevel && vCurr <= triggerLevel
      if (hit) {
        startIdx = i
        break
      }
    }
    const t0 = samples[startIdx].time
    return samples.slice(startIdx).map(s => ({ ...s, time: s.time - t0 }))
  }, [samples, triggerEnabled, triggerLevel, triggerEdge, activeChA])

  const width = 680
  const height = 180
  const totalTimeSpan = (timeDivMs / 1000) * 10 // 10 horizontal divisions
  const totalVoltSpan = voltsPerDiv * 8 // 8 vertical divisions (+/- 4 div)

  const buildPolyline = (nodeId: string) => {
    if (!nodeId || triggeredSamples.length === 0) return ''
    return triggeredSamples
      .filter(s => s.time <= totalTimeSpan * 1.02)
      .map(s => {
        const x = (s.time / totalTimeSpan) * width
        const v = s.nodeVoltages[nodeId] ?? 0
        const y = height / 2 - (v / totalVoltSpan) * height
        return `${x.toFixed(1)},${Math.max(2, Math.min(height - 2, y)).toFixed(1)}`
      })
      .join(' ')
  }

  const measureStats = (nodeId: string) => {
    if (!nodeId || samples.length === 0) {
      return { freq: 0, period: 0, vpp: 0, vmax: 0 }
    }
    let minV = Infinity
    let maxV = -Infinity
    const series: { t: number; v: number }[] = []
    for (const s of samples) {
      const v = s.nodeVoltages[nodeId] ?? 0
      if (v < minV) minV = v
      if (v > maxV) maxV = v
      series.push({ t: s.time, v })
    }
    const freq = estimateFrequency(series)
    return {
      freq,
      period: freq > 0 ? 1 / freq : 0,
      vpp: maxV - minV,
      vmax: maxV,
    }
  }

  const statsA = useMemo(() => measureStats(activeChA), [samples, activeChA])
  const statsB = useMemo(() => measureStats(activeChB), [samples, activeChB])

  return (
    <div className="flex flex-col lg:flex-row gap-3 h-full p-2">
      {/* Scope Screen */}
      <div className="flex-1 bg-[#06090f] border border-border rounded relative overflow-hidden flex items-center justify-center min-h-[180px]">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
          {/* 10x8 graticule */}
          {Array.from({ length: 11 }, (_, i) => (
            <line
              key={`vx${i}`}
              x1={(i * width) / 10}
              y1={0}
              x2={(i * width) / 10}
              y2={height}
              stroke={i === 5 ? '#334155' : '#1e293b'}
              strokeWidth={1}
            />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line
              key={`hy${i}`}
              x1={0}
              y1={(i * height) / 8}
              x2={width}
              y2={(i * height) / 8}
              stroke={i === 4 ? '#334155' : '#1e293b'}
              strokeWidth={1}
            />
          ))}

          {/* Trigger Level Line */}
          {triggerEnabled && (
            <line
              x1={0}
              y1={height / 2 - (triggerLevel / totalVoltSpan) * height}
              x2={width}
              y2={height / 2 - (triggerLevel / totalVoltSpan) * height}
              stroke="#ffb020"
              strokeWidth={1}
              strokeDasharray="4,4"
              opacity={0.7}
            />
          )}

          {/* Channel A Trace */}
          {activeChA && (
            <polyline
              points={buildPolyline(activeChA)}
              fill="none"
              stroke="#00d4aa"
              strokeWidth={2}
            />
          )}

          {/* Channel B Trace */}
          {activeChB && activeChB !== activeChA && (
            <polyline
              points={buildPolyline(activeChB)}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={2}
            />
          )}
        </svg>

        {!simulationResult && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted bg-bg/60">
            Run Transient or DC simulation to capture waveforms
          </div>
        )}
      </div>

      {/* Controls & Measurements */}
      <div className="w-full lg:w-80 shrink-0 bg-card border border-border rounded p-2.5 space-y-2 text-xs overflow-y-auto">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              onClick={onStartScope}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-accent text-bg font-semibold"
            >
              <Play className="w-3 h-3" /> Start
            </button>
            <button
              onClick={onStopScope}
              disabled={!isTransientRunning}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-bg-secondary border border-border text-fg disabled:opacity-40"
            >
              <Square className="w-3 h-3" /> Stop
            </button>
            <button
              onClick={onClearScope}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-bg-secondary border border-border text-muted hover:text-fg"
            >
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-accent mb-0.5">Channel A Node</label>
            <select
              value={activeChA}
              onChange={e => setChANode(e.target.value)}
              className="w-full px-1.5 py-1 bg-bg-secondary border border-border rounded text-fg font-mono"
            >
              {nonGroundNodes.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-info mb-0.5">Channel B Node</label>
            <select
              value={activeChB}
              onChange={e => setChBNode(e.target.value)}
              className="w-full px-1.5 py-1 bg-bg-secondary border border-border rounded text-fg font-mono"
            >
              {nonGroundNodes.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-muted mb-0.5">Time / Div</label>
            <select
              value={timeDivMs}
              onChange={e => setTimeDivMs(Number(e.target.value))}
              className="w-full px-1.5 py-1 bg-bg-secondary border border-border rounded text-fg font-mono"
            >
              <option value={0.5}>0.5 ms</option>
              <option value={1}>1 ms</option>
              <option value={2}>2 ms</option>
              <option value={5}>5 ms</option>
              <option value={10}>10 ms</option>
              <option value={50}>50 ms</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-muted mb-0.5">Volts / Div</label>
            <select
              value={voltsPerDiv}
              onChange={e => setVoltsPerDiv(Number(e.target.value))}
              className="w-full px-1.5 py-1 bg-bg-secondary border border-border rounded text-fg font-mono"
            >
              <option value={0.5}>0.5 V</option>
              <option value={1}>1 V</option>
              <option value={2}>2 V</option>
              <option value={5}>5 V</option>
              <option value={10}>10 V</option>
            </select>
          </div>
        </div>

        {/* Trigger Controls */}
        <div className="flex items-center gap-2 pt-1 border-t border-border">
          <label className="flex items-center gap-1 text-[11px] text-warning cursor-pointer">
            <input
              type="checkbox"
              checked={triggerEnabled}
              onChange={e => setTriggerEnabled(e.target.checked)}
              className="accent-warning"
            />
            Trig
          </label>
          <input
            type="number"
            step="0.5"
            value={triggerLevel}
            onChange={e => setTriggerLevel(Number(e.target.value) || 0)}
            className="w-16 px-1.5 py-0.5 bg-bg-secondary border border-border rounded text-fg font-mono"
            title="Trigger Level (V)"
          />
          <select
            value={triggerEdge}
            onChange={e => setTriggerEdge(e.target.value as 'rising' | 'falling')}
            className="flex-1 px-1.5 py-0.5 bg-bg-secondary border border-border rounded text-fg"
          >
            <option value="rising">Rising ↑</option>
            <option value="falling">Falling ↓</option>
          </select>
        </div>

        {/* Measurements */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border text-[11px] font-mono">
          <div>
            <div className="text-accent font-semibold">CH A ({activeChA || '—'})</div>
            <div>Vpp: {formatVoltage(statsA.vpp)}</div>
            <div>Vmax: {formatVoltage(statsA.vmax)}</div>
            <div>Freq: {statsA.freq > 0 ? formatFrequency(statsA.freq) : 'DC'}</div>
            <div>T: {statsA.period > 0 ? formatTime(statsA.period) : '—'}</div>
          </div>
          <div>
            <div className="text-info font-semibold">CH B ({activeChB || '—'})</div>
            <div>Vpp: {formatVoltage(statsB.vpp)}</div>
            <div>Vmax: {formatVoltage(statsB.vmax)}</div>
            <div>Freq: {statsB.freq > 0 ? formatFrequency(statsB.freq) : 'DC'}</div>
            <div>T: {statsB.period > 0 ? formatTime(statsB.period) : '—'}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
